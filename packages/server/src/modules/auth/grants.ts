import { randomUUID } from 'node:crypto';
import { ActionGrant, GrantTarget, ReauthInput, Secret } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { withAuthScope, type AuthScope } from './persistence.js';
import { SessionService, type SessionPrincipal } from './sessions.js';
import { BrowserAuthService } from './browser-auth.js';
import { nativePresentation } from './native-auth.js';
import { accessPresentation, type AuthHeaders, type Transport } from './session-transport.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import type { PasswordService } from './passwords.js';
import { IdentityInputError } from './identity.js';
import { AuthServiceError } from './auth-error.js';
import { newOpaqueSecret } from './random.js';
import { grantTime, lockGrantAuthority, type GrantAuthority } from './grant-authority.js';
import { constantDigestEqual } from './keyring.js';
import { WebBoundaryError } from './web-policy.js';
import { lockAccountFamilies, lockAccountProofs } from './account-revocation.js';

const unavailable = () => new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
const invalid = () => new AuthServiceError(403, 'ACTION_PROOF_INVALID');
function admit(result: AdmissionOutcome) {
  if (result.status === 'admitted') return;
  throw result.status === 'limited'
    ? new AuthServiceError(429, 'RATE_LIMITED', result.retryAfterSeconds)
    : unavailable();
}
function claim(owner: string, target: GrantTarget) {
  switch (target.action) {
    case 'password_change':
    case 'account_delete':
    case 'logout_all':
      return { record: owner, revision: target.accountRevision };
    case 'session_revoke':
      return { record: target.sessionId, revision: target.sessionRevision };
    default:
      throw new AuthServiceError(503, 'CAPABILITY_UNAVAILABLE');
  }
}
function binding(authority: GrantAuthority, target: GrantTarget) {
  const value = claim(authority.principal.accountId, target);
  return {
    ownerId: authority.principal.accountId,
    recordId: authority.principal.sessionId,
    securityEpoch: authority.principal.securityEpoch,
    revision: value.revision,
    transport: authority.principal.transport,
    context: `reauth_grant_v1:${target.action}:${value.record}`,
  };
}
interface CredentialSnapshot {
  password_phc: string;
  credential_revision: string;
  account_revision: string;
  security_epoch: string;
  status: string;
  verified: boolean;
  at: Date;
}
export interface GrantUsePermit {
  readonly grantUsePermit: true;
  toJSON(): never;
}
export interface IssuedActionGrant {
  readonly data: ActionGrant;
  toJSON(): never;
}
export interface GrantProofReference {
  readonly id: string;
  readonly expiresAt: string;
}
type GrantedOperation<T> = (
  scope: AuthScope,
  target: GrantTarget,
  proof: GrantProofReference,
) => Promise<T>;
interface Use {
  authority: GrantAuthority;
  target: GrantTarget;
  secret: string;
  ticket: RequestAdmission;
  receipt: boolean;
  inspected: boolean;
}
export class GrantService {
  #uses = new WeakMap<GrantUsePermit, Use>();
  constructor(
    private readonly input: {
      db: Database;
      crypto: AuthCrypto;
      sessions: SessionService;
      browser: BrowserAuthService;
      admission: AbuseAdmission;
      passwords: Pick<PasswordService, 'verifyCurrent'>;
    },
  ) {
    if (input.db.config.role !== 'api') throw Error('Grant API role required');
  }
  async #authority(headers: AuthHeaders, transport: Transport): Promise<GrantAuthority> {
    let principal: SessionPrincipal;
    if (transport === 'web') principal = await this.input.browser.authorizeUnsafePrivate(headers);
    else if (transport === 'native') {
      nativePresentation(headers, 'access');
      const authorized = await this.input.sessions.authorize(headers, {
        scope: 'private',
        activity: 'none',
      });
      if (authorized.status !== 'authorized')
        throw new AuthServiceError(
          authorized.status === 'unavailable'
            ? 503
            : authorized.status === 'invalid' || authorized.status === 'ambiguous'
              ? 400
              : 401,
          authorized.status === 'unavailable'
            ? 'SERVICE_UNAVAILABLE'
            : authorized.status === 'invalid'
              ? 'INVALID_REQUEST'
              : authorized.status === 'ambiguous'
                ? 'AMBIGUOUS_AUTH'
                : authorized.status === 'context_changed'
                  ? 'AUTH_CONTEXT_CHANGED'
                  : 'AUTH_REQUIRED',
        );
      principal = authorized.principal;
    } else throw new AuthServiceError(400, 'INVALID_REQUEST');
    const presented = accessPresentation(headers);
    if (presented.status !== 'present' || presented.transport !== transport) throw invalid();
    const row = await this.input.db.connection(
      async (client) =>
        (
          await client.query<{
            browser_context_id: string | null;
            context_expires_at: Date | null;
          }>(
            `SELECT s.browser_context_id,c.expires_at AS context_expires_at FROM app.sessions s
             LEFT JOIN app.browser_auth_contexts c ON c.id=s.browser_context_id AND c.proof_erased_at IS NULL WHERE s.id=$1 AND s.user_id=$2`,
            [principal.sessionId, principal.accountId],
          )
        ).rows[0],
    );
    if (
      !row ||
      (transport === 'web'
        ? row.browser_context_id === null || row.context_expires_at === null
        : row.browser_context_id !== null)
    )
      throw new AuthServiceError(401, 'AUTH_REQUIRED');
    return Object.freeze({
      principal: Object.freeze({ ...principal }),
      secret: presented.secret,
      browserContextId: row.browser_context_id,
      expiresAt: new Date(
        Math.min(
          Date.parse(principal.accessExpiresAt),
          row.context_expires_at?.getTime() ?? Infinity,
        ),
      ).toISOString(),
    });
  }
  async #target(
    client: Transaction['client'],
    authority: GrantAuthority,
    target: GrantTarget,
    accountRevision: string,
    at: Date,
    mode: 'issue' | 'consume',
  ) {
    const value = claim(authority.principal.accountId, target);
    const fail = (
      status: number,
      code: 'NOT_FOUND' | 'REVISION_CONFLICT' | 'RESOURCE_STATE_CONFLICT',
    ): never => {
      throw mode === 'consume' ? invalid() : new AuthServiceError(status, code);
    };
    if (target.action === 'session_revoke') {
      const row = (
        await client.query<{
          revision: string;
          state: string;
          idle_expires_at: Date;
          absolute_expires_at: Date;
          transport: string;
          context_expires_at: Date | null;
        }>(
          `SELECT revision::text,state,idle_expires_at,absolute_expires_at,transport,
            (SELECT c.expires_at FROM app.browser_auth_contexts c WHERE c.id=sessions.browser_context_id
              AND c.proof_erased_at IS NULL AND c.current_session_id=sessions.id AND c.current_user_id=sessions.user_id) AS context_expires_at
            FROM app.sessions WHERE id=$1 AND user_id=$2`,
          [value.record, authority.principal.accountId],
        )
      ).rows[0];
      if (!row) return fail(404, 'NOT_FOUND');
      if (row.revision !== value.revision) fail(409, 'REVISION_CONFLICT');
      if (
        target.sessionId === authority.principal.sessionId ||
        row.state !== 'active' ||
        row.idle_expires_at <= at ||
        row.absolute_expires_at <= at ||
        (row.transport === 'web' && (!row.context_expires_at || row.context_expires_at <= at))
      )
        fail(409, 'RESOURCE_STATE_CONFLICT');
    } else if (value.revision !== accountRevision) fail(409, 'REVISION_CONFLICT');
    return value;
  }
  #scope<T>(
    authority: GrantAuthority,
    operation: (scope: AuthScope) => Promise<T>,
    receipt = false,
  ) {
    return withAuthScope(
      this.input.db,
      {
        browserContextId: authority.browserContextId,
        accountIds: [authority.principal.accountId],
        lockCrypto: (tx) =>
          this.input.crypto.lockSelection(tx, [
            'session_access',
            'reauth_grant',
            ...(receipt ? (['idempotency_key', 'idempotency_fingerprint'] as const) : []),
            ...(authority.principal.transport === 'web'
              ? (['csrf', 'browser_context'] as const)
              : []),
          ]),
      },
      operation,
    );
  }
  async issue(
    ticket: RequestAdmission,
    transport: Transport,
    headers: AuthHeaders,
    raw: unknown,
  ): Promise<IssuedActionGrant> {
    assertOutsideTransaction();
    try {
      const parsed = ReauthInput.safeParse(raw);
      if (!parsed.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
      const value = parsed.data,
        authority = await this.#authority(headers, transport),
        p = authority.principal;
      admit(
        await this.input.admission.classify(ticket, {
          accountId: p.accountId,
          sessionId: p.sessionId,
        }),
      );
      admit(await this.input.admission.operation(ticket, { kind: 'reauth' }));
      claim(p.accountId, value.target); // Unimplemented target module is unavailable, never a fake grant.
      const snapshot = await this.input.db.connection(async (client) => {
        const row = (
          await client.query<CredentialSnapshot>(
            `SELECT c.password_phc,c.revision::text AS credential_revision,u.revision::text AS account_revision,
            u.security_epoch::text,u.status,u.email_verified_at IS NOT NULL AS verified,
            date_trunc('milliseconds',clock_timestamp()) AS at FROM app.users u
            JOIN app.password_credentials c ON c.user_id=u.id WHERE u.id=$1`,
            [p.accountId],
          )
        ).rows[0];
        if (!row) throw unavailable();
        if (!row.verified || row.status !== 'active' || row.security_epoch !== p.securityEpoch)
          throw new AuthServiceError(401, 'AUTH_REQUIRED');
        await this.#target(client, authority, value.target, row.account_revision, row.at, 'issue');
        return row;
      });
      const verified = await this.input.passwords.verifyCurrent(
        value.password,
        snapshot.password_phc,
      );
      if (!this.input.admission.isLive(ticket)) throw unavailable();
      if (!verified.valid) throw invalid();
      const secret = newOpaqueSecret(),
        id = randomUUID();
      const data = await this.#scope(authority, async (scope) => {
        const credential = (
          await scope.transaction.client.query<{ password_phc: string; revision: string }>(
            'SELECT password_phc,revision::text FROM app.password_credentials WHERE user_id=$1 FOR UPDATE',
            [p.accountId],
          )
        ).rows[0];
        const at = await lockGrantAuthority(
          scope,
          this.input.crypto,
          authority,
          value.target.action === 'session_revoke' ? value.target.sessionId : null,
        );
        if (at < snapshot.at || !this.input.admission.isLive(ticket)) throw unavailable();
        if (
          !credential ||
          credential.revision !== snapshot.credential_revision ||
          credential.password_phc !== snapshot.password_phc
        )
          throw invalid();
        const owner = scope.accounts.find((row) => row.id === p.accountId);
        if (!owner) throw invalid();
        const target = await this.#target(
          scope.transaction.client,
          authority,
          value.target,
          owner.revision,
          at,
          'issue',
        );
        const print = this.input.crypto.fingerprints(
          'reauth_grant',
          binding(authority, value.target),
          secret,
        )[0];
        if (!print) throw unavailable();
        const expires = new Date(at.getTime() + 300000);
        await scope.transaction.client.query(
          `INSERT INTO app.reauth_grants
          (id,user_id,digest_key_id,grant_digest,session_id,security_epoch,action,bound_record_id,bound_revision,issued_at,expires_at,created_at)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$10)`,
          [
            id,
            p.accountId,
            print.keyId,
            print.digest,
            p.sessionId,
            p.securityEpoch,
            value.target.action,
            target.record,
            target.revision,
            at,
            expires,
          ],
        );
        const completedAt = await grantTime(scope);
        if (completedAt < at) throw unavailable();
        if (completedAt.getTime() >= Date.parse(authority.expiresAt))
          throw new AuthServiceError(401, 'AUTH_REQUIRED');
        if (!this.input.admission.isLive(ticket)) throw unavailable();
        return ActionGrant.parse({
          grant: secret,
          expiresAt: expires.toISOString(),
          target: value.target,
        });
      });
      if (!this.input.admission.isLive(ticket)) throw unavailable();
      return Object.freeze({
        data,
        toJSON(): never {
          throw Error('Grant response requires explicit serialization');
        },
      });
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      if (error instanceof WebBoundaryError) throw new AuthServiceError(error.status, error.code);
      if (error instanceof IdentityInputError) throw new AuthServiceError(400, 'INVALID_REQUEST');
      throw unavailable();
    }
  }
  async prepareUse(
    ticket: RequestAdmission,
    transport: Transport,
    headers: AuthHeaders,
    secret: unknown,
    rawTarget: unknown,
    options: { receipt?: boolean } = {},
  ): Promise<GrantUsePermit> {
    assertOutsideTransaction();
    try {
      const authority = await this.#authority(headers, transport);
      const target = GrantTarget.safeParse(rawTarget),
        proof = Secret.safeParse(secret);
      if (!target.success || !proof.success) throw invalid();
      const p = authority.principal;
      admit(
        await this.input.admission.admitPrivate(ticket, {
          accountId: p.accountId,
          sessionId: p.sessionId,
        }),
      );
      claim(p.accountId, target.data);
      const permit = Object.freeze({
        grantUsePermit: true as const,
        toJSON(): never {
          throw Error('Grant permit is not serializable');
        },
      });
      this.#uses.set(permit, {
        authority,
        target: Object.freeze(target.data),
        secret: proof.data,
        ticket,
        receipt: options.receipt === true,
        inspected: false,
      });
      return permit;
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      if (error instanceof WebBoundaryError) throw new AuthServiceError(error.status, error.code);
      throw unavailable();
    }
  }
  /** The callback must perform only short SQL effects in this same transaction.
   * No hash/provider work, nested transaction or automatic mutation retry. */
  async withGrant<T>(permit: GrantUsePermit, effect: GrantedOperation<T>): Promise<T> {
    assertOutsideTransaction();
    const use = this.#uses.get(permit);
    if (!use) throw invalid();
    this.#uses.delete(permit);
    return this.#runUse(use, effect, true);
  }
  /** One nonconsuming precheck/reservation before expensive work. The trusted
   * callback may record only its bounded intent and capture current SQL facts;
   * the sensitive effect still requires withGrant's complete final recheck. */
  async inspectGrant<T>(permit: GrantUsePermit, inspect: GrantedOperation<T>): Promise<T> {
    assertOutsideTransaction();
    const use = this.#uses.get(permit);
    if (!use || use.inspected) throw invalid();
    use.inspected = true;
    return this.#runUse(use, inspect, false);
  }
  async #runUse<T>(use: Use, effect: GrantedOperation<T>, consume: boolean): Promise<T> {
    try {
      const result = await this.#scope(
        use.authority,
        async (scope) => {
          if (use.receipt) {
            await scope.transaction.client.query(
              'SELECT user_id FROM app.password_credentials WHERE user_id=$1 FOR UPDATE',
              [use.authority.principal.accountId],
            );
            await lockAccountFamilies(scope.transaction, use.authority.principal.accountId);
            await lockAccountProofs(scope.transaction, use.authority.principal.accountId);
          }
          const at = await lockGrantAuthority(
            scope,
            this.input.crypto,
            use.authority,
            use.target.action === 'session_revoke' ? use.target.sessionId : null,
          );
          const p = use.authority.principal,
            expected = claim(p.accountId, use.target);
          const prints = this.input.crypto.fingerprints(
            'reauth_grant',
            binding(use.authority, use.target),
            use.secret,
          );
          const row = (
            await scope.transaction.client.query<{
              id: string;
              user_id: string;
              session_id: string;
              security_epoch: string;
              action: string;
              digest_key_id: string;
              grant_digest: Buffer;
              bound_record_id: string | null;
              bound_revision: string | null;
              issued_at: Date;
              expires_at: Date;
              consumed_at: Date | null;
              invalidated_at: Date | null;
            }>(
              `SELECT g.*,g.security_epoch::text,g.bound_revision::text FROM app.reauth_grants g
          JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest) ON g.digest_key_id=d.key_id AND g.grant_digest=d.digest
          WHERE g.user_id=$3 AND g.session_id=$4 FOR UPDATE OF g`,
              [prints.map((x) => x.keyId), prints.map((x) => x.digest), p.accountId, p.sessionId],
            )
          ).rows[0];
          const current = await grantTime(scope);
          if (!this.input.admission.isLive(use.ticket)) throw unavailable();
          if (
            !row ||
            row.user_id !== p.accountId ||
            row.session_id !== p.sessionId ||
            row.security_epoch !== p.securityEpoch ||
            row.action !== use.target.action ||
            row.bound_record_id !== expected.record ||
            row.bound_revision !== expected.revision ||
            row.issued_at > current ||
            row.expires_at <= current ||
            row.expires_at.getTime() - row.issued_at.getTime() !== 300000 ||
            row.consumed_at !== null ||
            row.invalidated_at !== null ||
            !prints.some(
              (x) =>
                x.keyId === row.digest_key_id && constantDigestEqual(x.digest, row.grant_digest),
            )
          )
            throw invalid();
          const owner = scope.accounts.find((value) => value.id === p.accountId);
          if (!owner) throw invalid();
          await this.#target(
            scope.transaction.client,
            use.authority,
            use.target,
            owner.revision,
            current,
            'consume',
          );
          const finalTime = await lockGrantAuthority(
            scope,
            this.input.crypto,
            use.authority,
            use.target.action === 'session_revoke' ? use.target.sessionId : null,
          );
          if (finalTime < at || row.issued_at > finalTime || row.expires_at <= finalTime)
            throw invalid();
          if (consume) {
            const updated = await scope.transaction.client.query(
              'UPDATE app.reauth_grants SET consumed_at=$2 WHERE id=$1 AND consumed_at IS NULL AND invalidated_at IS NULL RETURNING id',
              [row.id, finalTime],
            );
            if (updated.rowCount !== 1) throw invalid();
          }
          const value = await effect(
            scope,
            use.target,
            Object.freeze({ id: row.id, expiresAt: row.expires_at.toISOString() }),
          );
          const completedAt = await grantTime(scope);
          if (completedAt < finalTime) throw unavailable();
          if (row.expires_at <= completedAt) throw invalid();
          // The effect may intentionally revoke this very family. Its held
          // authority rows cannot change concurrently; only time is rechecked.
          if (completedAt.getTime() >= Date.parse(use.authority.expiresAt))
            throw new AuthServiceError(401, 'AUTH_REQUIRED');
          if (!this.input.admission.isLive(use.ticket)) throw unavailable();
          return value;
        },
        use.receipt,
      );
      if (!this.input.admission.isLive(use.ticket)) throw unavailable();
      return result;
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  toJSON(): never {
    throw Error('Grant service is not serializable');
  }
}
