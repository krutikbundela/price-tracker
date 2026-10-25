import { createHash, randomUUID } from 'node:crypto';
import { SignupInput, Flow, ResendInput } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { publishRegistrationChallenge } from './challenge-publication.js';
import { AuthCrypto, type PreparedEncryption } from './crypto.js';
import { canonicalEmail, normalizePassword, IdentityInputError } from './identity.js';
import { newOpaqueSecret, newEmailCode } from './random.js';
import { PasswordService, passwordPolicyVersion, blocklistVersion } from './passwords.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { RegistrationPolicy } from './registration-policy.js';
import {
  flowFingerprints,
  findFlow,
  lockChallenge,
  sameFlow,
  type ChallengeRow,
} from './challenge-lookup.js';

export type RegistrationResult =
  | { status: 'accepted'; flow: Flow }
  | { status: 'disabled' }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
export type ResendResult = RegistrationResult | { status: 'invalid' };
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
class InvalidFlow extends Error {}
function resendEligible(
  row: ChallengeRow,
  account: Account | null,
  now: Date,
  policy: RegistrationPolicy,
): boolean {
  return (
    account !== null &&
    row.user_id === account.id &&
    row.purpose === 'registration' &&
    row.state === 'issued' &&
    row.superseded_by_id === null &&
    row.candidate_password_phc !== null &&
    row.password_policy_version === passwordPolicyVersion &&
    row.blocklist_version === blocklistVersion &&
    row.account_revision === account.revision &&
    row.security_epoch === account.security_epoch &&
    livePending(account, now) &&
    time(row.issued_at) <= time(now) &&
    time(row.expires_at) > time(now) &&
    policy.allows(canonicalEmail(account.email_address).canonical)
  );
}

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
    const challengeId = this.#admission.admissionId(ticket);
    if (!admittedAt || !challengeId) return unavailable();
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
        await publishRegistrationChallenge(transaction, {
          candidateId,
          challengeId,
          deliveryId,
          messageIdentity,
          flowDigest,
          codeDigest,
          expectedEpoch,
          expectedRevision,
          phc,
          issued,
          expiry,
          now,
          envelope,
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
  async resend(ticket: RequestAdmission, input: unknown): Promise<ResendResult> {
    assertOutsideTransaction();
    if (!this.#policy.enabled) return { status: 'disabled' };
    const value = ResendInput.parse(input);
    try {
      const snapshot = await findFlow(this.#db, this.#crypto, value.flowHandle),
        old = snapshot.row;
      if (!old || time(old.expires_at) <= time(snapshot.now)) return { status: 'invalid' };
      if (time(old.issued_at) > time(snapshot.now)) return unavailable();
      // Recovery issuance/credential reset is registered by its owning S03 task.
      if (old.purpose !== 'registration') return { status: 'disabled' };
      const admitted = await this.#admission.operation(ticket, {
        kind: 'resend',
        admissionId: old.id,
        purpose: old.purpose,
      });
      if (admitted.status !== 'admitted') return admitted;
      const issued = this.#admission.operationTime(ticket),
        challengeId = this.#admission.admissionId(ticket);
      if (!issued || !challengeId) return unavailable();
      const account =
        old.user_id === null
          ? null
          : ((
              await this.#db.connection((client) =>
                client.query<Account>('SELECT ' + projection + ' FROM app.users WHERE id=$1', [
                  old.user_id,
                ]),
              )
            ).rows[0] ?? null);
      const eligible = resendEligible(old, account, issued, this.#policy);
      const expiry = new Date(time(issued) + 600000),
        handle = newOpaqueSecret(),
        deliveryId = randomUUID(),
        messageIdentity = randomUUID(),
        code = newEmailCode();
      const flow = Flow.parse({
        flowHandle: handle,
        purpose: 'registration',
        expiresAt: expiry.toISOString(),
        resendAvailableAt: new Date(time(issued) + 60000).toISOString(),
        acknowledgement: 'request_accepted',
      });
      const flowDigest = flowFingerprints(this.#crypto, handle)[0];
      if (!flowDigest) return unavailable();
      const codeDigest =
        eligible && account
          ? this.#crypto.fingerprints(
              'email_code',
              {
                ownerId: account.id,
                recordId: challengeId,
                securityEpoch: account.security_epoch,
                revision: account.revision,
                transport: null,
                context: 'registration',
              },
              code,
            )[0]
          : null;
      const encrypted =
        eligible && account
          ? await this.#crypto.prepare(
              {
                purpose: 'account_mail',
                ownerId: account.id,
                recordId: deliveryId,
                envelopeRevision: '1',
              },
              {
                schemaVersion: 1,
                email: account.email_address,
                code,
                purpose: 'registration',
                expiresAt: expiry.toISOString(),
                messageIdentity,
              },
            )
          : null;
      if (!this.#admission.isLive(ticket)) return unavailable();
      const result = await this.#db.transaction<ResendResult>(async (tx) => {
        await this.#crypto.lockSelection(tx, [
          'email_flow',
          'email_code',
          'abuse_email',
          'account_mail',
        ]);
        const envelope = encrypted ? await encrypted.fieldsForWrite(tx) : null;
        const lockedAccount =
          old.user_id === null
            ? null
            : ((
                await tx.client.query<Account>(
                  'SELECT ' + projection + ' FROM app.users WHERE id=$1 FOR UPDATE',
                  [old.user_id],
                )
              ).rows[0] ?? null);
        const current = await lockChallenge(tx, old.id),
          now = (
            await tx.client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
          ).rows[0]?.now;
        if (!current || !sameFlow(current, old) || !now || time(current.expires_at) <= time(now))
          throw new InvalidFlow();
        if (time(now) < time(issued) || !this.#admission.isLive(ticket))
          throw new Error('Resend admission unavailable');
        const real =
          envelope !== null &&
          codeDigest !== null &&
          codeDigest !== undefined &&
          eligible &&
          resendEligible(current, lockedAccount, now, this.#policy) &&
          current.candidate_password_phc === old.candidate_password_phc &&
          current.account_revision === old.account_revision &&
          current.security_epoch === old.security_epoch;
        if (real && lockedAccount && current.candidate_password_phc) {
          await publishRegistrationChallenge(tx, {
            candidateId: lockedAccount.id,
            challengeId,
            deliveryId,
            messageIdentity,
            flowDigest,
            codeDigest,
            expectedEpoch: lockedAccount.security_epoch,
            expectedRevision: lockedAccount.revision,
            phc: current.candidate_password_phc,
            issued,
            expiry,
            now,
            envelope,
            expectedPriorId: current.id,
          });
        } else {
          // Noncurrent/ineligible flows receive the same acknowledgement. They
          // cannot replace a newer real candidate or cause a message to be sent.
          await tx.client.query(
            `INSERT INTO app.auth_challenges(id,flow_key_id,flow_digest,purpose,state,issued_at,expires_at,created_at,updated_at)
            VALUES($1,$2,$3,'registration','decoy',$4,$5,$4,$4)`,
            [challengeId, flowDigest.keyId, flowDigest.digest, issued, expiry],
          );
        }
        if (!this.#admission.isLive(ticket)) throw new Error('Resend admission expired');
        return { status: 'accepted', flow };
      });
      return this.#admission.isLive(ticket) ? result : unavailable();
    } catch (error) {
      return error instanceof InvalidFlow ? { status: 'invalid' } : unavailable();
    }
  }
  toJSON(): never {
    throw new Error('Registration service is not serializable');
  }
}
