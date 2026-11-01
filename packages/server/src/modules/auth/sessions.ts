import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Id, Revision, LoginInput } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { CredentialCheck } from './credential-check.js';
import { normalizePassword, canonicalEmail } from './identity.js';
import type { PasswordService } from './passwords.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { withAuthScope } from './persistence.js';
import { newOpaqueSecret } from './random.js';
import { sessionFingerprints } from './session-tokens.js';
import { sessionUnexpired } from './session-deadlines.js';
import {
  accessPresentation,
  accountScope,
  type Transport,
  type AuthHeaders,
  type AccessScope,
} from './session-transport.js';

const Login = LoginInput;
interface Candidate {
  id: string;
  status: string;
  revision: string;
  security_epoch: string;
  control_revision: string;
  credential_revision: string;
  password_phc: string;
  email_verified_at: Date | null;
}
export interface BrowserLoginPermit {
  readonly browserLogin: true;
}
interface BrowserOperation {
  id: string;
  revision: string;
  preauthContextId: string | null;
}
export interface IssuedCredentials {
  readonly accountId: string;
  readonly sessionId: string;
  readonly transport: Transport;
  readonly accessSecret: string;
  readonly renewalSecret: string;
  readonly accessExpiresAt: string;
  readonly renewalExpiresAt: string;
  readonly absoluteExpiresAt: string;
  readonly idleExpiresAt: string;
  readonly rotationVersion: '1';
  toJSON(): never;
}
export type LoginResult =
  | { status: 'issued'; credentials: IssuedCredentials }
  | { status: 'rejected' | 'invalid' | 'coordination_conflict' }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
export interface SessionPrincipal {
  readonly accountId: string;
  readonly sessionId: string;
  readonly transport: Transport;
  readonly securityEpoch: string;
  readonly accountRevision: string;
  readonly controlRevision: string;
  readonly sessionRevision: string;
  readonly rotationVersion: string;
  readonly csrfRevision: string;
  readonly accessExpiresAt: string;
  readonly idleExpiresAt: string;
  readonly absoluteExpiresAt: string;
}
export type AuthorizationResult =
  | { status: 'authorized'; principal: SessionPrincipal }
  | { status: 'invalid' | 'ambiguous' | 'required' | 'context_changed' | 'unavailable' };
class Rejected extends Error {}
class CoordinationConflict extends Error {}
async function now(transaction: Transaction): Promise<Date> {
  const result = await transaction.client.query<{ now: Date }>(
    "SELECT date_trunc('milliseconds',clock_timestamp()) AS now",
  );
  const value = result.rows[0]?.now;
  if (!(value instanceof Date) || !Number.isFinite(value.getTime()))
    throw new Error('Clock unavailable');
  return value;
}
export async function revokeSessionFamily(
  transaction: Transaction,
  id: string,
  reason: string,
  time: Date,
) {
  await transaction.client.query(
    `UPDATE app.sessions SET state='revoked',revoked_at=$2,revocation_reason=$3,
       updated_at=$2,revision=revision+1 WHERE id=$1 AND state='active'`,
    [id, time, reason],
  );
  await transaction.client.query(
    `UPDATE app.session_tokens SET state='revoked',revoked_at=$2
     WHERE session_id=$1 AND state='current'`,
    [id, time],
  );
  await transaction.client.query(
    `UPDATE app.session_rotation_replays SET payload_crypto_version=NULL,
    payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL
    WHERE session_id=$1 AND payload_ciphertext IS NOT NULL`,
    [id],
  );
  await transaction.client.query(
    `UPDATE app.reauth_grants SET invalidated_at=$2
    WHERE session_id=$1 AND invalidated_at IS NULL AND consumed_at IS NULL`,
    [id, time],
  );
}

// Inert, API-scoped composition. No default keys, session cache, request-selected
// database or network effects. Browser adapters must establish CSRF/context proof
// before calling admitBrowserLogin with an internally resolved context identity.
export class SessionService {
  #browser = new WeakMap<BrowserLoginPermit, BrowserOperation>();
  private constructor(
    private readonly db: Database,
    private readonly crypto: AuthCrypto,
    private readonly admission: AbuseAdmission,
    private readonly checks: CredentialCheck,
    private readonly passwords: Pick<PasswordService, 'rehashCurrent'>,
  ) {}
  static async create(input: {
    db: Database;
    crypto: AuthCrypto;
    admission: AbuseAdmission;
    passwords: Pick<PasswordService, 'hashNew' | 'verifyCurrent' | 'rehashCurrent'>;
  }): Promise<SessionService> {
    assertOutsideTransaction();
    if (input.db.config.role !== 'api') throw new Error('Session role unavailable');
    return new SessionService(
      input.db,
      input.crypto,
      input.admission,
      await CredentialCheck.create(input.admission, input.passwords),
      input.passwords,
    );
  }
  async admitBrowserLogin(
    contextId: string,
    expectedRevision: string,
    preauthContextId: string | null = null,
  ): Promise<
    | { status: 'admitted'; permit: BrowserLoginPermit }
    | { status: 'coordination_conflict' | 'unavailable' }
  > {
    try {
      Id.parse(contextId);
      Revision.parse(expectedRevision);
      if (preauthContextId !== null) Id.parse(preauthContextId);
      const revision = await this.db.transaction(async (transaction) => {
        const context = (
          await transaction.client.query<{ revision: string; live: boolean }>(
            `SELECT operation_revision::text AS revision,expires_at>clock_timestamp() AND proof_erased_at IS NULL AS live
           FROM app.browser_auth_contexts WHERE id=$1 FOR UPDATE`,
            [contextId],
          )
        ).rows[0];
        if (!context?.live || context.revision !== expectedRevision)
          throw new CoordinationConflict();
        return (
          await transaction.client.query<{ revision: string }>(
            `UPDATE app.browser_auth_contexts SET operation_revision=operation_revision+1,
             last_operation='login',last_operation_at=clock_timestamp(),
             updated_at=clock_timestamp(),revision=revision+1 WHERE id=$1
           RETURNING operation_revision::text AS revision`,
            [contextId],
          )
        ).rows[0]?.revision;
      });
      if (!revision) return { status: 'unavailable' };
      const permit = Object.freeze({ browserLogin: true as const });
      this.#browser.set(permit, { id: contextId, revision, preauthContextId });
      return { status: 'admitted', permit };
    } catch (error) {
      return {
        status: error instanceof CoordinationConflict ? 'coordination_conflict' : 'unavailable',
      };
    }
  }
  async login(
    ticket: RequestAdmission,
    input: unknown,
    transport: Transport,
    browserPermit?: BrowserLoginPermit,
  ): Promise<LoginResult> {
    assertOutsideTransaction();
    const browser = browserPermit ? this.#browser.get(browserPermit) : undefined;
    if (browserPermit) this.#browser.delete(browserPermit);
    if (
      (transport !== 'web' && transport !== 'native') ||
      (transport === 'web' && !browser) ||
      (transport === 'native' && browserPermit)
    )
      return { status: 'invalid' };
    let value: z.infer<typeof Login>;
    try {
      value = Login.parse(input);
      canonicalEmail(value.email);
      normalizePassword(value.password, 'current');
    } catch {
      return { status: 'invalid' };
    }
    let captured: Candidate | null = null;
    const checked = await this.checks.verify(ticket, value.email, value.password, async (email) => {
      const candidate = (
        await this.db.connection((client) =>
          client.query<Candidate>(
            `SELECT u.id,u.status,u.revision::text,u.security_epoch::text,u.control_revision::text,
           u.email_verified_at,c.revision::text AS credential_revision,c.password_phc
         FROM app.users u LEFT JOIN app.password_credentials c ON c.user_id=u.id
         WHERE u.canonical_email=$1`,
            [email],
          ),
        )
      ).rows[0];
      if (!candidate) return { state: 'absent' };
      if (candidate.status !== 'active' || !candidate.email_verified_at || !candidate.password_phc)
        return { state: 'ineligible' };
      captured = candidate;
      return { state: 'eligible', phc: candidate.password_phc };
    });
    if (checked.status !== 'password_matched') return checked;
    const snapshot = captured as Candidate | null;
    if (!snapshot) return { status: 'unavailable' };
    try {
      const rehash = checked.needsRehash
        ? await this.passwords.rehashCurrent(value.password)
        : null;
      const sessionId = randomUUID(),
        accessSecret = newOpaqueSecret(),
        renewalSecret = newOpaqueSecret();
      const access = sessionFingerprints(this.crypto, 'access', transport, accessSecret)[0],
        renewal = sessionFingerprints(this.crypto, 'renewal', transport, renewalSecret)[0];
      if (!access || !renewal) throw new Error('Token key unavailable');
      const credentials = await withAuthScope(
        this.db,
        {
          browserContextId: browser?.id ?? null,
          accountIds: [snapshot.id],
          lockCrypto: async (transaction) => {
            if (
              browser?.preauthContextId &&
              !(
                await transaction.client.query(
                  `SELECT id FROM app.preauth_contexts WHERE id=$1 AND consumed_at IS NULL
                 AND expires_at>clock_timestamp() FOR UPDATE`,
                  [browser.preauthContextId],
                )
              ).rowCount
            )
              throw new CoordinationConflict();
            await this.crypto.lockSelection(transaction, ['session_access', 'session_renewal']);
          },
        },
        async (scope) => {
          const { transaction } = scope,
            account = scope.accounts.find((a) => a.id === snapshot.id);
          if (!this.admission.isLive(ticket)) throw new Error('Admission expired');
          if (
            browser &&
            (scope.browser?.operationRevision !== browser.revision ||
              !(
                await transaction.client.query(
                  "SELECT id FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL AND last_operation='login' AND expires_at>clock_timestamp()",
                  [browser.id],
                )
              ).rowCount)
          )
            throw new CoordinationConflict();
          if (
            !account ||
            account.status !== 'active' ||
            account.revision !== snapshot.revision ||
            account.securityEpoch !== snapshot.security_epoch ||
            account.controlRevision !== snapshot.control_revision
          )
            throw new Rejected();
          const credential = (
            await transaction.client.query<{ revision: string; password_phc: string }>(
              'SELECT revision::text,password_phc FROM app.password_credentials WHERE user_id=$1 FOR UPDATE',
              [account.id],
            )
          ).rows[0];
          if (
            !credential ||
            credential.revision !== snapshot.credential_revision ||
            credential.password_phc !== snapshot.password_phc
          )
            throw new Rejected();
          const time = await now(transaction);
          const families = (
            await transaction.client.query<{ id: string }>(
              `SELECT id FROM app.sessions WHERE user_id=$1 AND state='active' AND security_epoch=$2
             AND absolute_expires_at>$3 AND idle_expires_at>$3
             AND (transport='native' OR EXISTS(SELECT 1 FROM app.browser_auth_contexts c
               WHERE c.id=sessions.browser_context_id AND c.proof_erased_at IS NULL AND c.expires_at>$3
               AND c.current_session_id=sessions.id AND c.current_user_id=sessions.user_id))
           ORDER BY issued_at,id LIMIT 11 FOR UPDATE`,
              [account.id, account.securityEpoch, time],
            )
          ).rows;
          if (families.length > 10) throw new Error('Family invariant unavailable');
          const previous = scope.browser?.currentSessionId;
          if (previous) await revokeSessionFamily(transaction, previous, 'browser_replaced', time);
          const remaining = families.filter((f) => f.id !== previous);
          if (remaining.length === 10 && remaining[0])
            await revokeSessionFamily(transaction, remaining[0].id, 'session_limit', time);
          const absolute = new Date(time.getTime() + 30 * 86400000),
            idle = new Date(time.getTime() + 7 * 86400000),
            accessExpiry = new Date(time.getTime() + 15 * 60000);
          await transaction.client.query(
            `INSERT INTO app.sessions(id,user_id,transport,security_epoch,issued_at,
             absolute_expires_at,idle_expires_at,last_used_at,client_label,browser_context_id)
           VALUES($1,$2,$3,$4,$5,$6,$7,$5,$8,$9)`,
            [
              sessionId,
              account.id,
              transport,
              account.securityEpoch,
              time,
              absolute,
              idle,
              value.clientLabel ?? null,
              browser?.id ?? null,
            ],
          );
          for (const [kind, fingerprint, expiry] of [
            ['access', access, accessExpiry],
            ['renewal', renewal, idle],
          ] as const)
            await transaction.client.query(
              `INSERT INTO app.session_tokens(id,user_id,session_id,kind,transport,digest_key_id,
             token_digest,rotation_version,state,issued_at,expires_at)
           VALUES($1,$2,$3,$4,$5,$6,$7,1,'current',$8,$9)`,
              [
                randomUUID(),
                account.id,
                sessionId,
                kind,
                transport,
                fingerprint.keyId,
                fingerprint.digest,
                time,
                expiry,
              ],
            );
          if (browser)
            await transaction.client.query(
              `UPDATE app.browser_auth_contexts SET current_session_id=$2,current_user_id=$3,
             updated_at=$4,revision=revision+1 WHERE id=$1`,
              [browser.id, sessionId, account.id, time],
            );
          if (
            browser?.preauthContextId &&
            !(
              await transaction.client.query(
                `UPDATE app.preauth_contexts SET consumed_at=$2 WHERE id=$1 AND consumed_at IS NULL
               AND expires_at>$2 RETURNING id`,
                [browser.preauthContextId, time],
              )
            ).rowCount
          )
            throw new CoordinationConflict();
          if (rehash)
            await transaction.client.query(
              `UPDATE app.password_credentials SET password_phc=$2,revision=revision+1,updated_at=$3
           WHERE user_id=$1 AND revision=$4`,
              [account.id, rehash, time, snapshot.credential_revision],
            );
          return Object.freeze({
            accountId: account.id,
            sessionId,
            transport,
            accessSecret,
            renewalSecret,
            accessExpiresAt: accessExpiry.toISOString(),
            renewalExpiresAt: idle.toISOString(),
            absoluteExpiresAt: absolute.toISOString(),
            idleExpiresAt: idle.toISOString(),
            rotationVersion: '1' as const,
            toJSON(): never {
              throw new Error('Credentials require explicit transport serialization');
            },
          });
        },
      );
      return { status: 'issued', credentials };
    } catch (error) {
      return {
        status:
          error instanceof CoordinationConflict
            ? 'coordination_conflict'
            : error instanceof Rejected
              ? 'rejected'
              : 'unavailable',
      };
    }
  }
  async authorize(
    headers: AuthHeaders,
    input: { scope: AccessScope; activity: 'foreground' | 'none' },
  ): Promise<AuthorizationResult> {
    const presented = accessPresentation(headers);
    if (presented.status !== 'present')
      return { status: presented.status === 'missing' ? 'required' : presented.status };
    const scope = accountScope(headers, presented.transport, input.scope);
    if (scope.status !== 'ok' || !['foreground', 'none'].includes(input.activity))
      return { status: 'invalid' };
    try {
      const fingerprints = sessionFingerprints(
        this.crypto,
        'access',
        presented.transport,
        presented.secret,
      );
      return await this.db.transaction(async (transaction) => {
        await this.crypto.lockSelection(transaction, ['session_access']);
        const hint = (
          await transaction.client.query<{ id: string; user_id: string; session_id: string }>(
            `SELECT t.id,t.user_id,t.session_id FROM app.session_tokens t
           JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
             ON t.digest_key_id=d.key_id AND t.token_digest=d.digest`,
            [fingerprints.map((f) => f.keyId), fingerprints.map((f) => f.digest)],
          )
        ).rows;
        if (hint.length !== 1 || !hint[0]) return { status: 'required' } as const;
        const token = hint[0];
        const account = (
          await transaction.client.query<{
            status: string;
            revision: string;
            security_epoch: string;
            control_revision: string;
            verified: boolean;
          }>(
            `SELECT status,revision::text,security_epoch::text,control_revision::text,
             email_verified_at IS NOT NULL AS verified FROM app.users WHERE id=$1 FOR SHARE`,
            [token.user_id],
          )
        ).rows[0];
        const family = (
          await transaction.client.query<{
            state: string;
            security_epoch: string;
            transport: Transport;
            revision: string;
            rotation_version: string;
            csrf_revision: string;
            absolute_expires_at: Date;
            idle_expires_at: Date;
            live: boolean;
          }>(
            `SELECT state,security_epoch::text,transport,revision::text,rotation_version::text,
             csrf_revision::text,absolute_expires_at,idle_expires_at,
             absolute_expires_at>clock_timestamp() AND idle_expires_at>clock_timestamp()
             AND (transport='native' OR EXISTS(SELECT 1 FROM app.browser_auth_contexts c
               WHERE c.id=sessions.browser_context_id AND c.proof_erased_at IS NULL AND c.expires_at>clock_timestamp()
               AND c.current_session_id=sessions.id AND c.current_user_id=sessions.user_id)) AS live
           FROM app.sessions WHERE id=$1 AND user_id=$2 FOR UPDATE`,
            [token.session_id, token.user_id],
          )
        ).rows[0];
        const current = (
          await transaction.client.query<{ issued_at: Date; expires_at: Date }>(
            `SELECT issued_at,expires_at FROM app.session_tokens WHERE id=$1 AND user_id=$2 AND session_id=$3
             AND kind='access' AND transport=$4 AND state='current' AND rotation_version=$5
             AND issued_at<=clock_timestamp() AND expires_at>clock_timestamp() FOR SHARE`,
            [
              token.id,
              token.user_id,
              token.session_id,
              presented.transport,
              family?.rotation_version ?? '1',
            ],
          )
        ).rows[0];
        if (
          !account ||
          account.status !== 'active' ||
          !account.verified ||
          !family ||
          !current ||
          family.state !== 'active' ||
          !family.live ||
          family.transport !== presented.transport ||
          family.security_epoch !== account.security_epoch
        )
          return { status: 'required' } as const;
        if (
          !sessionUnexpired(await now(transaction), {
            issuedAt: current.issued_at,
            accessExpiresAt: current.expires_at,
            idleExpiresAt: family.idle_expires_at,
            absoluteExpiresAt: family.absolute_expires_at,
          })
        )
          return { status: 'required' } as const;
        if (scope.expectedAccountId !== null && scope.expectedAccountId !== token.user_id)
          return { status: 'context_changed' } as const;
        if (input.activity === 'foreground') {
          const updated = (
            await transaction.client.query<{ idle_expires_at: Date; revision: string }>(
              `UPDATE app.sessions SET last_used_at=date_trunc('milliseconds',clock_timestamp()),
               idle_expires_at=least(absolute_expires_at,date_trunc('milliseconds',clock_timestamp())+interval '7 days'),
               revision=revision+1,updated_at=clock_timestamp()
             WHERE id=$1 AND last_used_at<=clock_timestamp()-interval '60 seconds'
               AND absolute_expires_at>clock_timestamp() AND idle_expires_at>clock_timestamp()
             RETURNING idle_expires_at,revision::text`,
              [token.session_id],
            )
          ).rows[0];
          if (updated) {
            family.idle_expires_at = updated.idle_expires_at;
            family.revision = updated.revision;
          }
        }
        const stillLive = await transaction.client.query(
          `SELECT t.id FROM app.session_tokens t JOIN app.sessions s ON s.id=t.session_id
           WHERE t.id=$1 AND t.expires_at>clock_timestamp()
             AND s.absolute_expires_at>clock_timestamp() AND s.idle_expires_at>clock_timestamp()
             AND (s.transport='native' OR EXISTS(SELECT 1 FROM app.browser_auth_contexts c
               WHERE c.id=s.browser_context_id AND c.proof_erased_at IS NULL AND c.expires_at>clock_timestamp()
               AND c.current_session_id=s.id AND c.current_user_id=s.user_id))`,
          [token.id],
        );
        if (!stillLive.rowCount) return { status: 'required' } as const;
        return {
          status: 'authorized',
          principal: Object.freeze({
            accountId: token.user_id,
            sessionId: token.session_id,
            transport: presented.transport,
            securityEpoch: account.security_epoch,
            accountRevision: account.revision,
            controlRevision: account.control_revision,
            sessionRevision: family.revision,
            rotationVersion: family.rotation_version,
            csrfRevision: family.csrf_revision,
            accessExpiresAt: new Date(
              Math.min(
                current.expires_at.getTime(),
                family.idle_expires_at.getTime(),
                family.absolute_expires_at.getTime(),
              ),
            ).toISOString(),
            idleExpiresAt: family.idle_expires_at.toISOString(),
            absoluteExpiresAt: family.absolute_expires_at.toISOString(),
          }),
        } as const;
      });
    } catch {
      return { status: 'unavailable' };
    }
  }
  toJSON(): never {
    throw new Error('Session service is not serializable');
  }
}
