import { createHash, randomUUID } from 'node:crypto';
import { SignupInput, Flow } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import { insertOutbox } from '../../jobs/outbox.js';
import { AuthCrypto, type PreparedEncryption } from './crypto.js';
import { canonicalEmail, normalizePassword, IdentityInputError } from './identity.js';
import { newOpaqueSecret, newEmailCode } from './random.js';
import { PasswordService, passwordPolicyVersion, blocklistVersion } from './passwords.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { RegistrationPolicy } from './registration-policy.js';

export type RegistrationResult =
  | { status: 'accepted'; flow: Flow }
  | { status: 'disabled' }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
interface Account {
  id: string;
  email_address: string;
  status: string;
  pending_expires_at: Date | null;
  revision: string;
  security_epoch: string;
  control_revision: string;
}
const projection =
  'id,email_address,status,pending_expires_at,revision::text,security_epoch::text,control_revision::text';
const lookupBinding = Object.freeze({
  ownerId: null,
  recordId: null,
  securityEpoch: null,
  revision: null,
  transport: null,
  context: 'auth_flow_lookup_v1',
});
export function flowFingerprints(crypto: AuthCrypto, handle: string) {
  // The opaque handle contains no owner/record identifier. Lookup uses this
  // domain; purpose/lifecycle/owner checks follow on the discovered locked row.
  return crypto.fingerprints('email_flow', lookupBinding, handle);
}
function time(value: Date): number {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime()))
    throw new Error('Invalid database time');
  return value.getTime();
}
function livePending(account: Account, now: Date): boolean {
  return (
    account.status === 'pending_verification' &&
    account.pending_expires_at !== null &&
    time(account.pending_expires_at) > time(now)
  );
}
const unavailable = (): RegistrationResult => ({ status: 'unavailable' });

export class RegistrationService {
  #db: Database;
  #crypto: AuthCrypto;
  #passwords: Pick<PasswordService, 'hashNew'>;
  #admission: AbuseAdmission;
  #policy: RegistrationPolicy;
  constructor(input: {
    db: Database;
    crypto: AuthCrypto;
    passwords: Pick<PasswordService, 'hashNew'>;
    admission: AbuseAdmission;
    policy: RegistrationPolicy;
  }) {
    if (input.db.config.role !== 'api' || !input.policy.matches(input.db.config))
      throw new Error('Registration composition unavailable');
    this.#db = input.db;
    this.#crypto = input.crypto;
    this.#passwords = input.passwords;
    this.#admission = input.admission;
    this.#policy = input.policy;
  }
  async request(ticket: RequestAdmission, input: unknown): Promise<RegistrationResult> {
    assertOutsideTransaction();
    if (!this.#policy.enabled) return { status: 'disabled' };
    const value = SignupInput.parse(input),
      identity = canonicalEmail(value.email);
    normalizePassword(value.password, 'new');
    const admitted = await this.#admission.operation(ticket, {
      kind: 'message',
      email: identity.canonical,
      purpose: 'registration',
    });
    if (admitted.status !== 'admitted') return admitted;
    const admittedAt = this.#admission.operationTime(ticket);
    if (!admittedAt) return unavailable();
    try {
      // Both eligible and decoy requests take the same admitted hashing path.
      const phc = await this.#passwords.hashNew(value.password, identity.canonical);
      if (!this.#admission.isLive(ticket)) return unavailable();
      const snapshot = await this.#db.connection(async (client) => {
        const now = (
          await client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
        ).rows[0]?.now;
        const account =
          (
            await client.query<Account>(
              'SELECT ' + projection + ' FROM app.users WHERE canonical_email=$1',
              [identity.canonical],
            )
          ).rows[0] ?? null;
        if (!now) throw new Error('Database clock unavailable');
        time(now);
        return { now, account };
      });
      if (time(snapshot.now) < time(admittedAt)) return unavailable();
      const candidateId = snapshot.account?.id ?? randomUUID(),
        challengeId = randomUUID(),
        deliveryId = randomUUID();
      const handle = newOpaqueSecret(),
        code = newEmailCode(),
        messageIdentity = randomUUID();
      const issued = admittedAt,
        expiry = new Date(time(issued) + 600000);
      const flow = Flow.parse({
        flowHandle: handle,
        purpose: 'registration',
        expiresAt: expiry.toISOString(),
        resendAvailableAt: new Date(time(issued) + 60000).toISOString(),
        acknowledgement: 'request_accepted',
      });
      const flowDigest = flowFingerprints(this.#crypto, handle)[0];
      const locks = this.#crypto
        .fingerprints(
          'abuse_email',
          { ...lookupBinding, context: 'registration_identity_v1' },
          identity.canonical,
        )
        .map((alias) =>
          createHash('sha256')
            .update(
              JSON.stringify([
                'pt.registration.lock.v1',
                alias.keyId,
                alias.digest.toString('hex'),
              ]),
            )
            .digest()
            .readBigInt64BE(),
        )
        .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      if (!flowDigest) return unavailable();
      const allowed =
        this.#policy.allows(identity.canonical) &&
        (snapshot.account === null || livePending(snapshot.account, snapshot.now));
      const expectedRevision = snapshot.account?.revision ?? '1',
        expectedEpoch = snapshot.account?.security_epoch ?? '1';
      const codeDigest = this.#crypto.fingerprints(
        'email_code',
        {
          ownerId: candidateId,
          recordId: challengeId,
          securityEpoch: expectedEpoch,
          revision: expectedRevision,
          transport: null,
          context: 'registration',
        },
        code,
      )[0];
      if (!codeDigest) return unavailable();
      let encrypted: PreparedEncryption | null = null;
      if (allowed)
        encrypted = await this.#crypto.prepare(
          {
            purpose: 'account_mail',
            ownerId: candidateId,
            recordId: deliveryId,
            envelopeRevision: '1',
          },
          {
            schemaVersion: 1,
            email: snapshot.account?.email_address ?? identity.address,
            code,
            purpose: 'registration',
            expiresAt: expiry.toISOString(),
            messageIdentity,
          },
        );
      if (!this.#admission.isLive(ticket)) return unavailable();
      const result = await this.#db.transaction<RegistrationResult>(async (transaction) => {
        // Account-only signup does not participate in browser session replacement.
        // Key selection and publication precede any account/challenge locks.
        await this.#crypto.lockSelection(transaction, [
          'email_flow',
          'email_code',
          'abuse_email',
          'account_mail',
        ]);
        const envelope = encrypted ? await encrypted.fieldsForWrite(transaction) : null;
        for (const lock of locks)
          await transaction.client.query('SELECT pg_advisory_xact_lock($1::bigint)', [
            lock.toString(),
          ]);
        const existing =
          (
            await transaction.client.query<Account>(
              'SELECT ' + projection + ' FROM app.users WHERE canonical_email=$1 FOR UPDATE',
              [identity.canonical],
            )
          ).rows[0] ?? null;
        const now = (
          await transaction.client.query<{ now: Date }>(
            'SELECT clock_timestamp()::timestamptz(3) AS now',
          )
        ).rows[0]?.now;
        if (
          !now ||
          time(now) < time(issued) ||
          time(now) >= time(expiry) ||
          !this.#admission.isLive(ticket)
        )
          throw new Error('Signup admission expired');
        const real =
          allowed &&
          envelope !== null &&
          (existing === null
            ? snapshot.account === null
            : existing.id === candidateId &&
              livePending(existing, now) &&
              existing.revision === expectedRevision &&
              existing.security_epoch === expectedEpoch &&
              existing.control_revision === snapshot.account?.control_revision);
        if (!real) {
          // A race or ineligible identity receives an inert flow, never an account
          // mutation, active credential, mail record or provider effect.
          await transaction.client.query(
            `INSERT INTO app.auth_challenges(id,flow_key_id,flow_digest,purpose,state,issued_at,expires_at,created_at,updated_at)
            VALUES($1,$2,$3,'registration','decoy',$4,$5,$4,$4)`,
            [challengeId, flowDigest.keyId, flowDigest.digest, issued, expiry],
          );
          return { status: 'accepted', flow };
        }
        if (!existing) {
          await transaction.client.query(
            `INSERT INTO app.users(id,email_address,canonical_email,pending_expires_at,created_at,updated_at)
            VALUES($1,$2,$3,$4,$5,$5)`,
            [
              candidateId,
              identity.address,
              identity.canonical,
              new Date(time(issued) + 172800000),
              issued,
            ],
          );
          await transaction.client.query(
            'INSERT INTO app.user_preferences(user_id,created_at,updated_at) VALUES($1,$2,$2)',
            [candidateId, issued],
          );
        }
        const old = await transaction.client.query<{ id: string }>(
          `UPDATE app.auth_challenges SET state='superseded',code_key_id=NULL,code_digest=NULL,
          candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,updated_at=$2,revision=revision+1
          WHERE user_id=$1 AND purpose='registration' AND state='issued' RETURNING id`,
          [candidateId, now],
        );
        const previous = old.rows.map((row) => row.id);
        if (previous.length > 1) throw new Error('Inconsistent challenge ownership');
        await cancelChallengeMail(transaction, candidateId, previous, now);
        await transaction.client.query(
          `INSERT INTO app.auth_challenges(id,user_id,flow_key_id,flow_digest,purpose,state,security_epoch,account_revision,
          code_key_id,code_digest,candidate_password_phc,password_policy_version,blocklist_version,issued_at,expires_at,created_at,updated_at)
          VALUES($1,$2,$3,$4,'registration','issued',$5,$6,$7,$8,$9,$10,$11,$12,$13,$12,$12)`,
          [
            challengeId,
            candidateId,
            flowDigest.keyId,
            flowDigest.digest,
            expectedEpoch,
            expectedRevision,
            codeDigest.keyId,
            codeDigest.digest,
            phc,
            passwordPolicyVersion,
            blocklistVersion,
            issued,
            expiry,
          ],
        );
        if (previous.length)
          await transaction.client.query(
            'UPDATE app.auth_challenges SET superseded_by_id=$1 WHERE id=ANY($2::uuid[])',
            [challengeId, previous],
          );
        await transaction.client.query(
          `INSERT INTO app.account_message_deliveries(id,user_id,challenge_id,message_identity,purpose,not_before,expires_at,account_revision,security_epoch,
          payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision,created_at,updated_at)
          VALUES($1,$2,$3,$4,'registration',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$5,$5)`,
          [
            deliveryId,
            candidateId,
            challengeId,
            messageIdentity,
            issued,
            expiry,
            expectedRevision,
            expectedEpoch,
            envelope.cryptoVersion,
            envelope.keyId,
            envelope.nonce,
            envelope.ciphertext,
            envelope.tag,
            envelope.envelopeRevision,
          ],
        );
        await insertOutbox(transaction, {
          kind: 'account_mail',
          aggregateId: deliveryId,
          deduplicationKey: 'account-mail:' + deliveryId + ':1',
          payload: {
            schemaVersion: 1,
            workKind: 'account_mail',
            recordId: deliveryId,
            revision: '1',
            generation: null,
            continuationReference: null,
          },
          notBefore: issued.toISOString(),
          expiresAt: expiry.toISOString(),
        });
        if (!this.#admission.isLive(ticket)) throw new Error('Signup admission expired');
        return { status: 'accepted', flow };
      });
      return this.#admission.isLive(ticket) ? result : unavailable();
    } catch (error) {
      if (error instanceof IdentityInputError) throw error;
      return unavailable(); // No provider/driver/request dump or secret-like response.
    }
  }
  toJSON(): never {
    throw new Error('Registration service is not serializable');
  }
}

// Caller already holds account then challenge locks. Attempts keep their own
// recorded outcomes; cancellation never claims an in-flight SMTP send was undone.
export async function cancelChallengeMail(
  transaction: Transaction,
  owner: string,
  challenges: readonly string[],
  now: Date,
): Promise<void> {
  if (!challenges.length) return;
  await transaction.client.query(
    `UPDATE app.account_message_deliveries SET state='cancelled',terminal_at=$3,last_reason='proof_superseded',
    payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,
    claim_generation=claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,revision=revision+1,updated_at=$3
    WHERE user_id=$1 AND challenge_id=ANY($2::uuid[]) AND state IN ('pending','deferred','in_progress','uncertain')`,
    [owner, challenges, now],
  );
  // API can insert/read the outbox, but only the worker mutates it. A queued
  // stable ID conveys no sending authority; its handler must recheck the now
  // cancelled delivery and current challenge before external authorization.
}
