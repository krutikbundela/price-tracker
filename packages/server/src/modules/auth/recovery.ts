import { randomUUID } from 'node:crypto';
import { RecoveryInput, ResendInput, Flow } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { canonicalEmail, IdentityInputError } from './identity.js';
import {
  flowFingerprints,
  findFlow,
  lockChallenge,
  sameFlow,
  type ChallengeRow,
} from './challenge-lookup.js';
import { publishEmailChallenge } from './challenge-publication.js';
import { newOpaqueSecret, newEmailCode } from './random.js';

export type RecoveryResult =
  | { status: 'accepted'; flow: Flow }
  | { status: 'invalid' }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
interface Account {
  id: string;
  email_address: string | null;
  revision: string;
  security_epoch: string;
  credential_revision: string | null;
  status: string;
  verified: boolean;
  effects_enabled: boolean;
}
const projection = `u.id,u.email_address,u.revision::text,u.security_epoch::text,u.status,
  u.email_verified_at IS NOT NULL AS verified,u.external_effects_enabled AS effects_enabled,
  (SELECT c.revision::text FROM app.password_credentials c WHERE c.user_id=u.id) AS credential_revision`;
const eligible = (a: Account | null): a is Account =>
  a !== null &&
  a.status === 'active' &&
  a.verified &&
  a.effects_enabled &&
  a.email_address !== null &&
  a.credential_revision !== null;
const unavailable = (): RecoveryResult => ({ status: 'unavailable' });
const time = (at: Date) => {
  if (!(at instanceof Date) || !Number.isFinite(at.getTime()))
    throw Error('Recovery clock unavailable');
  return at.getTime();
};
function current(row: ChallengeRow, a: Account | null, at: Date) {
  return (
    eligible(a) &&
    row.user_id === a.id &&
    row.purpose === 'password_recovery' &&
    row.state === 'issued' &&
    row.superseded_by_id === null &&
    row.credential_revision === a.credential_revision &&
    row.account_revision === a.revision &&
    row.security_epoch === a.security_epoch &&
    row.code_key_id !== null &&
    row.code_digest !== null &&
    row.candidate_password_phc === null &&
    time(row.issued_at) <= time(at) &&
    time(row.expires_at) > time(at)
  );
}
/** API-only durable intent creation. No sender, account mutation or session issuance. */
export class RecoveryService {
  constructor(
    private readonly input: { db: Database; crypto: AuthCrypto; admission: AbuseAdmission },
  ) {
    if (input.db.config.role !== 'api') throw Error('Recovery API role required');
  }
  async request(ticket: RequestAdmission, raw: unknown): Promise<RecoveryResult> {
    assertOutsideTransaction();
    const value = RecoveryInput.parse(raw),
      identity = canonicalEmail(value.email);
    const admission = await this.input.admission.operation(ticket, {
      kind: 'message',
      email: identity.canonical,
      purpose: 'password_recovery',
    });
    if (admission.status !== 'admitted') return admission;
    return this.#issue(ticket, { canonical: identity.canonical });
  }
  async resend(ticket: RequestAdmission, raw: unknown): Promise<RecoveryResult> {
    assertOutsideTransaction();
    const value = ResendInput.parse(raw);
    try {
      const found = await findFlow(this.input.db, this.input.crypto, value.flowHandle),
        old = found.row;
      if (!old || old.purpose !== 'password_recovery' || time(old.expires_at) <= time(found.now))
        return { status: 'invalid' };
      if (time(old.issued_at) > time(found.now)) return unavailable();
      const admission = await this.input.admission.operation(ticket, {
        kind: 'resend',
        admissionId: old.id,
        purpose: 'password_recovery',
      });
      if (admission.status !== 'admitted') return admission;
      return this.#issue(ticket, { old });
    } catch {
      return unavailable();
    }
  }
  async #issue(
    ticket: RequestAdmission,
    source: { canonical: string; old?: never } | { old: ChallengeRow; canonical?: never },
  ): Promise<RecoveryResult> {
    const { db, crypto, admission } = this.input;
    try {
      const issued = admission.operationTime(ticket),
        challengeId = admission.admissionId(ticket);
      if (!issued || !challengeId) return unavailable();
      const snapshot = await db.connection(async (client) => {
        const row =
          (
            await client.query<Account>(
              'SELECT ' +
                projection +
                ' FROM app.users u WHERE ' +
                (source.canonical !== undefined ? 'u.canonical_email=$1' : 'u.id=$1'),
              [source.canonical ?? source.old.user_id ?? randomUUID()],
            )
          ).rows[0] ?? null;
        const at = (
          await client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (!at || time(at) < time(issued)) throw Error('Recovery clock unavailable');
        return { account: row, at };
      });
      const a = snapshot.account,
        owner = a?.id ?? randomUUID(),
        handle = newOpaqueSecret(),
        code = newEmailCode(),
        deliveryId = randomUUID(),
        messageIdentity = randomUUID();
      const expiry = new Date(time(issued) + 600000),
        flow = Flow.parse({
          flowHandle: handle,
          purpose: 'password_recovery',
          expiresAt: expiry.toISOString(),
          resendAvailableAt: new Date(time(issued) + 60000).toISOString(),
          acknowledgement: 'request_accepted',
        });
      const digest = flowFingerprints(crypto, handle)[0];
      const codeDigest = crypto.fingerprints(
        'email_code',
        {
          ownerId: owner,
          recordId: challengeId,
          securityEpoch: a?.security_epoch ?? '1',
          revision: a?.revision ?? '1',
          transport: null,
          context: 'password_recovery',
        },
        code,
      )[0];
      if (!digest || !codeDigest) return unavailable();
      const allowed = eligible(a) && (!source.old || current(source.old, a, snapshot.at));
      const prepared = allowed
        ? await crypto.prepare(
            {
              purpose: 'account_mail',
              ownerId: owner,
              recordId: deliveryId,
              envelopeRevision: '1',
            },
            {
              schemaVersion: 1,
              email: a.email_address,
              code,
              purpose: 'password_recovery',
              expiresAt: expiry.toISOString(),
              messageIdentity,
            },
          )
        : null;
      if (!admission.isLive(ticket)) return unavailable();
      const result = await db.transaction<RecoveryResult>(async (tx) => {
        await crypto.lockSelection(tx, ['email_flow', 'email_code', 'account_mail']);
        const envelope = prepared ? await prepared.fieldsForWrite(tx) : null;
        const locked =
          (
            await tx.client.query<Account>(
              'SELECT ' + projection + ' FROM app.users u WHERE u.id=$1 FOR UPDATE OF u',
              [owner],
            )
          ).rows[0] ?? null;
        const prior = source.old ? await lockChallenge(tx, source.old.id) : null;
        const at = (
          await tx.client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (!at || time(at) < time(issued) || time(at) >= time(expiry) || !admission.isLive(ticket))
          throw Error('Recovery admission unavailable');
        if (
          source.old &&
          (!prior || !sameFlow(prior, source.old) || time(prior.expires_at) <= time(at))
        )
          return { status: 'invalid' };
        const real =
          allowed &&
          envelope !== null &&
          eligible(locked) &&
          locked.id === a?.id &&
          locked.revision === a.revision &&
          locked.security_epoch === a.security_epoch &&
          locked.credential_revision === a.credential_revision &&
          (!source.old || (prior !== null && current(prior, locked, at)));
        if (real && locked.credential_revision) {
          await publishEmailChallenge(tx, {
            candidateId: owner,
            challengeId,
            deliveryId,
            messageIdentity,
            flowDigest: digest,
            codeDigest,
            expectedEpoch: locked.security_epoch,
            expectedRevision: locked.revision,
            credentialRevision: locked.credential_revision,
            purpose: 'password_recovery',
            issued,
            expiry,
            now: at,
            envelope,
            ...(prior ? { expectedPriorId: prior.id } : {}),
          });
        } else {
          await tx.client.query(
            "INSERT INTO app.auth_challenges(id,flow_key_id,flow_digest,purpose,state,issued_at,expires_at,created_at,updated_at) VALUES($1,$2,$3,'password_recovery','decoy',$4,$5,$4,$4)",
            [challengeId, digest.keyId, digest.digest, issued, expiry],
          );
        }
        const completedAt = (
          await tx.client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (
          !completedAt ||
          time(completedAt) < time(at) ||
          time(completedAt) >= time(expiry) ||
          !admission.isLive(ticket)
        )
          throw Error('Recovery admission expired');
        return { status: 'accepted', flow };
      });
      return admission.isLive(ticket) ? result : unavailable();
    } catch (error) {
      if (error instanceof IdentityInputError) throw error;
      return unavailable();
    }
  }
  toJSON(): never {
    throw Error('Recovery service is not serializable');
  }
}
