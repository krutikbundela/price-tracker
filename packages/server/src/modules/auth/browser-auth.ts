import { randomUUID } from 'node:crypto';
import {
  WebBootstrap,
  WebSession,
  WebLoginInput,
  WebLogoutInput,
  User,
  SessionSummary,
} from '@price-tracker/contracts';
import { Database, type Transaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { constantDigestEqual } from './keyring.js';
import { webLookupBinding, webCsrfBinding } from './web-proof.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { SessionService, revokeSessionFamily, type SessionPrincipal } from './sessions.js';
import { sessionFingerprints } from './session-tokens.js';
import { newOpaqueSecret } from './random.js';
import { WebPolicy, webHeaders, webCookie, clearWebCookie, type WebCookies } from './web-policy.js';
import type { AuthHeaders } from './session-transport.js';
import type { RenewalCredentials } from './renewal.js';

import { AuthServiceError as BrowserAuthError } from './auth-error.js';
export { AuthServiceError as BrowserAuthError } from './auth-error.js';
interface Context {
  id: string;
  operation_revision: string;
  current_user_id: string | null;
  current_session_id: string | null;
  expires_at: Date;
}
interface Preauth {
  id: string;
  csrf_revision: string;
  expires_at: Date;
}
interface Projection {
  user: User;
  session: SessionSummary;
  accessExpiresAt: string;
  epoch: string;
  csrfRevision: string;
  rotationVersion: string;
}
interface State {
  transaction: Transaction;
  context: Context | null;
  preauth: Preauth | null;
  cookies: WebCookies;
  now: Date;
}
export interface WebAuthResponse<T> {
  readonly data: T;
  readonly cookies: readonly string[];
  toJSON(): never;
}
const clock = async (tx: Transaction) =>
  (
    await tx.client.query<{ now: Date }>(
      "SELECT date_trunc('milliseconds',clock_timestamp()) AS now",
    )
  ).rows[0]?.now ?? new Date(NaN);
const fault = () => new BrowserAuthError(503, 'SERVICE_UNAVAILABLE');
const lookupBinding = webLookupBinding;
function admitted(outcome: AdmissionOutcome): void {
  if (outcome.status === 'admitted') return;
  throw outcome.status === 'limited'
    ? new BrowserAuthError(429, 'RATE_LIMITED', outcome.retryAfterSeconds)
    : fault();
}
function response<T>(data: T, cookies: readonly string[]): WebAuthResponse<T> {
  return Object.freeze({
    data,
    cookies: Object.freeze([...cookies]),
    toJSON(): never {
      throw new Error('Web response requires explicit data serialization');
    },
  });
}

export class BrowserAuthService {
  readonly policy: WebPolicy;
  constructor(
    private readonly db: Database,
    private readonly crypto: AuthCrypto,
    private readonly admission: AbuseAdmission,
    private readonly sessions: SessionService,
  ) {
    if (db.config.role !== 'api') throw new Error('Browser API role required');
    this.policy = new WebPolicy(db.config.api.origin);
  }
  async #lookup(kind: 'context' | 'preauth', secret: string | undefined): Promise<string | null> {
    if (!secret) return null;
    const prints = this.crypto.fingerprints(
      kind === 'context' ? 'browser_context' : 'preauth_context',
      lookupBinding(kind),
      secret,
    );
    const table = kind === 'context' ? 'browser_auth_contexts' : 'preauth_contexts';
    const rows = (
      await this.db.connection((client) =>
        client.query<{ id: string }>(
          `SELECT c.id FROM app.${table} c JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
         ON c.digest_key_id=d.key_id AND c.context_digest=d.digest
       WHERE c.expires_at>clock_timestamp() ${kind === 'preauth' ? 'AND c.consumed_at IS NULL' : 'AND c.proof_erased_at IS NULL'}`,
          [prints.map((p) => p.keyId), prints.map((p) => p.digest)],
        ),
      )
    ).rows;
    if (rows.length > 1) throw fault();
    return rows[0]?.id ?? null;
  }
  async #state<T>(cookies: WebCookies, operation: (state: State) => Promise<T>): Promise<T> {
    const contextId = await this.#lookup('context', cookies.context),
      preauthId = await this.#lookup('preauth', cookies.preauth);
    return this.db.transaction(async (transaction) => {
      const context = contextId
        ? ((
            await transaction.client.query<Context>(
              `SELECT id,operation_revision::text,current_user_id,current_session_id,expires_at
         FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL AND expires_at>clock_timestamp() FOR UPDATE`,
              [contextId],
            )
          ).rows[0] ?? null)
        : null;
      const preauth = preauthId
        ? ((
            await transaction.client.query<Preauth>(
              `SELECT id,csrf_revision::text,expires_at FROM app.preauth_contexts
         WHERE id=$1 AND consumed_at IS NULL AND expires_at>clock_timestamp() FOR UPDATE`,
              [preauthId],
            )
          ).rows[0] ?? null)
        : null;
      await this.crypto.lockSelection(transaction, [
        'browser_context',
        'preauth_context',
        'csrf',
        'session_access',
      ]);
      return operation({ transaction, context, preauth, cookies, now: await clock(transaction) });
    });
  }
  #csrf(preauth: Preauth | null, current: Projection | null) {
    const binding = current
      ? webCsrfBinding({
          kind: 'session',
          id: current.session.id,
          ownerId: current.user.id,
          epoch: current.epoch,
          revision: current.csrfRevision,
        })
      : preauth
        ? webCsrfBinding({ kind: 'preauth', id: preauth.id, revision: preauth.csrf_revision })
        : (() => {
            throw new BrowserAuthError(403, 'CSRF_FAILED');
          })();
    return this.crypto.fingerprints('csrf', binding, 'synchronizer_v1');
  }
  async #current(state: State, writeAccount = false): Promise<Projection | null> {
    const { context, cookies, transaction } = state;
    if (!context?.current_user_id || !context.current_session_id || !cookies.access) return null;
    const account = (
      await transaction.client.query<{
        id: string;
        revision: string;
        email_address: string;
        display_name: string | null;
        status: string;
        created_at: Date;
        security_epoch: string;
        verified: boolean;
      }>(
        `SELECT id,revision::text,email_address,display_name,status,created_at,security_epoch::text,
         email_verified_at IS NOT NULL AS verified FROM app.users WHERE id=$1 ${writeAccount ? 'FOR UPDATE' : 'FOR SHARE'}`,
        [context.current_user_id],
      )
    ).rows[0];
    const family = (
      await transaction.client.query<{
        id: string;
        revision: string;
        transport: string;
        state: string;
        client_label: string | null;
        issued_at: Date;
        last_used_at: Date;
        absolute_expires_at: Date;
        idle_expires_at: Date;
        revoked_at: Date | null;
        security_epoch: string;
        rotation_version: string;
        csrf_revision: string;
        browser_context_id: string | null;
      }>(
        `SELECT id,revision::text,transport,state,client_label,issued_at,last_used_at,
         absolute_expires_at,idle_expires_at,revoked_at,security_epoch::text,rotation_version::text,
         csrf_revision::text,browser_context_id FROM app.sessions WHERE id=$1 AND user_id=$2 FOR SHARE`,
        [context.current_session_id, context.current_user_id],
      )
    ).rows[0];
    const prints = sessionFingerprints(this.crypto, 'access', 'web', cookies.access);
    const token = (
      await transaction.client.query<{ expires_at: Date }>(
        `SELECT t.expires_at FROM app.session_tokens t JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
         ON t.digest_key_id=d.key_id AND t.token_digest=d.digest
       WHERE t.session_id=$3 AND t.user_id=$4 AND t.kind='access' AND t.transport='web'
         AND t.state='current' AND t.rotation_version=$5 AND t.issued_at<=clock_timestamp()
         AND t.expires_at>clock_timestamp() FOR SHARE OF t`,
        [
          prints.map((p) => p.keyId),
          prints.map((p) => p.digest),
          context.current_session_id,
          context.current_user_id,
          family?.rotation_version ?? '1',
        ],
      )
    ).rows[0];
    const now = await clock(transaction);
    if (
      !account ||
      !account.verified ||
      account.status !== 'active' ||
      !family ||
      !token ||
      family.state !== 'active' ||
      family.transport !== 'web' ||
      family.security_epoch !== account.security_epoch ||
      family.browser_context_id !== context.id ||
      family.absolute_expires_at <= now ||
      family.idle_expires_at <= now ||
      token.expires_at <= now
    )
      return null;
    return {
      user: User.parse({
        id: account.id,
        revision: account.revision,
        email: account.email_address,
        displayName: account.display_name,
        emailVerified: true,
        status: 'active',
        createdAt: account.created_at.toISOString(),
      }),
      session: SessionSummary.parse({
        id: family.id,
        revision: family.revision,
        transport: 'web',
        state: 'active',
        clientLabel: family.client_label,
        issuedAt: family.issued_at.toISOString(),
        lastUsedAt: family.last_used_at.toISOString(),
        absoluteExpiresAt: family.absolute_expires_at.toISOString(),
        idleExpiresAt: family.idle_expires_at.toISOString(),
        current: true,
        revokedAt: null,
      }),
      accessExpiresAt: new Date(
        Math.min(
          token.expires_at.getTime(),
          family.idle_expires_at.getTime(),
          family.absolute_expires_at.getTime(),
        ),
      ).toISOString(),
      epoch: family.security_epoch,
      csrfRevision: family.csrf_revision,
      rotationVersion: family.rotation_version,
    };
  }
  async #checkCsrf(
    headers: AuthHeaders,
    state: State,
    current: Projection | null,
  ): Promise<string | null> {
    const at = await clock(state.transaction);
    if (!state.context || state.context.expires_at <= at)
      throw new BrowserAuthError(403, 'CSRF_FAILED');
    const value = webHeaders(headers).get('x-csrf-token');
    if (!value) throw new BrowserAuthError(403, 'CSRF_FAILED');
    const presented = Buffer.from(value, 'base64url');
    if (
      current &&
      Date.parse(current.accessExpiresAt) > at.getTime() &&
      this.#csrf(null, current).some((p) => constantDigestEqual(p.digest, presented))
    )
      return null;
    if (
      state.preauth &&
      state.preauth.expires_at > at &&
      this.#csrf(state.preauth, null).some((p) => constantDigestEqual(p.digest, presented))
    )
      return state.preauth.id;
    throw new BrowserAuthError(403, 'CSRF_FAILED');
  }
  async bootstrap(
    ticket: RequestAdmission,
    headers: AuthHeaders,
  ): Promise<WebAuthResponse<WebBootstrap>> {
    const cookies = this.policy.validate(headers, 'bootstrap');
    try {
      const contextId = await this.#lookup('context', cookies.context),
        preauthId = await this.#lookup('preauth', cookies.preauth);
      const principal = cookies.access
        ? await this.sessions.authorize(headers, { scope: 'web_bootstrap', activity: 'none' })
        : null;
      if (principal?.status === 'unavailable') throw fault();
      const bound =
        principal?.status === 'authorized' &&
        contextId &&
        (
          await this.db.connection((client) =>
            client.query(
              'SELECT id FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL AND current_session_id=$2 AND current_user_id=$3',
              [contextId, principal.principal.sessionId, principal.principal.accountId],
            ),
          )
        ).rowCount === 1;
      const canIssue = !contextId || (!preauthId && !bound);
      admitted(
        canIssue
          ? await this.admission.operation(ticket, { kind: 'preauth' })
          : this.admission.consumeRead(ticket),
      );
      return await this.#state(cookies, async (state) => {
        const set: string[] = [];
        if (!state.context) {
          if (!canIssue) throw fault();
          const secret = newOpaqueSecret(),
            id = randomUUID(),
            at = await clock(state.transaction),
            expires = new Date(at.getTime() + 30 * 86400000);
          const fp = this.crypto.fingerprints(
            'browser_context',
            lookupBinding('context'),
            secret,
          )[0];
          if (!fp) throw fault();
          await state.transaction.client.query(
            `INSERT INTO app.browser_auth_contexts(id,digest_key_id,context_digest,created_at,updated_at,expires_at)
            VALUES($1,$2,$3,$4,$4,$5)`,
            [id, fp.keyId, fp.digest, at, expires],
          );
          state.context = {
            id,
            operation_revision: '1',
            current_user_id: null,
            current_session_id: null,
            expires_at: expires,
          };
          set.push(webCookie('context', secret, expires, at));
        }
        const current = await this.#current(state);
        if (!current && !state.preauth) {
          if (!canIssue) throw fault();
          const secret = newOpaqueSecret(),
            id = randomUUID(),
            at = await clock(state.transaction),
            expires = new Date(at.getTime() + 1800000);
          const fp = this.crypto.fingerprints(
            'preauth_context',
            lookupBinding('preauth'),
            secret,
          )[0];
          if (!fp) throw fault();
          await state.transaction.client.query(
            `INSERT INTO app.preauth_contexts(id,digest_key_id,context_digest,created_at,expires_at)
            VALUES($1,$2,$3,$4,$5)`,
            [id, fp.keyId, fp.digest, at, expires],
          );
          state.preauth = { id, csrf_revision: '1', expires_at: expires };
          set.push(webCookie('preauth', secret, expires, at));
        }
        const csrf = this.#csrf(state.preauth, current)[0];
        if (!csrf) throw fault();
        const expires = current
          ? new Date(
              Math.min(
                Date.parse(current.session.idleExpiresAt),
                Date.parse(current.session.absoluteExpiresAt),
              ),
            )
          : state.preauth?.expires_at;
        if (!expires) throw fault();
        const csrfExpiry = new Date(
          Math.min(expires.getTime(), state.context.expires_at.getTime()),
        );
        return response(
          WebBootstrap.parse({
            mode: current ? 'signed_in' : 'anonymous',
            csrfToken: csrf.digest.toString('base64url'),
            csrfExpiresAt: csrfExpiry.toISOString(),
            contextRevision: state.context.operation_revision,
            accountId: current?.user.id ?? null,
            sessionId: current?.session.id ?? null,
            accessExpiresAt: current?.accessExpiresAt ?? null,
          }),
          set,
        );
      });
    } catch (error) {
      if (error instanceof BrowserAuthError) throw error;
      throw fault();
    }
  }
  /** Public flow boundary only; grants no account/catalog authority. */
  async authorizePublic(headers: AuthHeaders): Promise<void> {
    const cookies = this.policy.validate(headers, 'unsafe');
    try {
      await this.#state(cookies, async (state) => {
        await this.#checkCsrf(headers, state, await this.#current(state));
      });
    } catch (error) {
      if (error instanceof BrowserAuthError) throw error;
      throw fault();
    }
  }
  async completeRenewal(
    headers: AuthHeaders,
    credentials: RenewalCredentials,
  ): Promise<WebAuthResponse<WebSession>> {
    const cookies = this.policy.validate(headers, 'unsafe');
    if (credentials.transport !== 'web') throw fault();
    try {
      return await this.#state({ ...cookies, access: credentials.accessSecret }, async (state) => {
        const current = await this.#current(state);
        if (
          !current ||
          !state.context ||
          current.user.id !== credentials.accountId ||
          current.session.id !== credentials.sessionId ||
          current.rotationVersion !== credentials.rotationVersion ||
          current.accessExpiresAt !== credentials.accessExpiresAt ||
          current.session.absoluteExpiresAt !== credentials.absoluteExpiresAt
        )
          throw new BrowserAuthError(401, 'AUTH_REQUIRED');
        const csrf = this.#csrf(null, current)[0];
        if (!csrf) throw fault();
        const at = await clock(state.transaction);
        return response(
          WebSession.parse({
            user: current.user,
            session: current.session,
            accessExpiresAt: credentials.accessExpiresAt,
            rotationVersion: credentials.rotationVersion,
            csrfToken: csrf.digest.toString('base64url'),
            csrfExpiresAt: new Date(
              Math.min(
                Date.parse(current.session.idleExpiresAt),
                Date.parse(current.session.absoluteExpiresAt),
                state.context.expires_at.getTime(),
              ),
            ).toISOString(),
            contextRevision: state.context.operation_revision,
          }),
          [
            webCookie(
              'access',
              credentials.accessSecret,
              new Date(credentials.accessExpiresAt),
              at,
            ),
            webCookie(
              'renewal',
              credentials.renewalSecret,
              new Date(credentials.renewalExpiresAt),
              at,
            ),
          ],
        );
      });
    } catch (error) {
      if (error instanceof BrowserAuthError) throw error;
      throw fault();
    }
  }
  async login(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    input: unknown,
  ): Promise<WebAuthResponse<WebSession>> {
    const cookies = this.policy.validate(headers, 'unsafe'),
      parsed = WebLoginInput.safeParse(input);
    if (!parsed.success) throw new BrowserAuthError(400, 'INVALID_REQUEST');
    try {
      const guard = await this.#state(cookies, async (state) => {
        const current = await this.#current(state),
          preauth = await this.#checkCsrf(headers, state, current);
        if (!state.context) throw new BrowserAuthError(403, 'CSRF_FAILED');
        return { contextId: state.context.id, preauth };
      });
      const admittedContext = await this.sessions.admitBrowserLogin(
        guard.contextId,
        parsed.data.expectedContextRevision,
        guard.preauth,
      );
      if (admittedContext.status !== 'admitted')
        throw admittedContext.status === 'coordination_conflict'
          ? new BrowserAuthError(409, 'AUTH_COORDINATION_CONFLICT')
          : fault();
      const { expectedContextRevision: _revision, ...credentials } = parsed.data;
      void _revision;
      const result = await this.sessions.login(ticket, credentials, 'web', admittedContext.permit);
      if (result.status !== 'issued') {
        if (result.status === 'limited')
          throw new BrowserAuthError(429, 'RATE_LIMITED', result.retryAfterSeconds);
        if (result.status === 'rejected') throw new BrowserAuthError(401, 'INVALID_CREDENTIALS');
        if (result.status === 'coordination_conflict')
          throw new BrowserAuthError(409, 'AUTH_COORDINATION_CONFLICT');
        if (result.status === 'invalid') throw new BrowserAuthError(400, 'INVALID_REQUEST');
        throw fault();
      }
      return await this.#state(
        { ...cookies, access: result.credentials.accessSecret },
        async (state) => {
          if (state.context?.current_session_id !== result.credentials.sessionId)
            throw new BrowserAuthError(409, 'AUTH_COORDINATION_CONFLICT');
          const current = await this.#current(state);
          if (!current) throw new BrowserAuthError(401, 'AUTH_REQUIRED');
          const csrf = this.#csrf(null, current)[0];
          if (!csrf) throw fault();
          const at = await clock(state.transaction),
            data = WebSession.parse({
              user: current.user,
              session: current.session,
              accessExpiresAt: current.accessExpiresAt,
              rotationVersion: result.credentials.rotationVersion,
              csrfToken: csrf.digest.toString('base64url'),
              csrfExpiresAt: new Date(
                Math.min(
                  Date.parse(current.session.idleExpiresAt),
                  Date.parse(current.session.absoluteExpiresAt),
                  state.context.expires_at.getTime(),
                ),
              ).toISOString(),
              contextRevision: state.context.operation_revision,
            });
          return response(data, [
            webCookie(
              'access',
              result.credentials.accessSecret,
              new Date(result.credentials.accessExpiresAt),
              at,
            ),
            webCookie(
              'renewal',
              result.credentials.renewalSecret,
              new Date(result.credentials.renewalExpiresAt),
              at,
            ),
            clearWebCookie('preauth'),
          ]);
        },
      );
    } catch (error) {
      if (error instanceof BrowserAuthError) throw error;
      throw fault();
    }
  }
  async logout(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    input: unknown,
  ): Promise<WebAuthResponse<null>> {
    const cookies = this.policy.validate(headers, 'unsafe'),
      parsed = WebLogoutInput.safeParse(input);
    if (!parsed.success) throw new BrowserAuthError(400, 'INVALID_REQUEST');
    admitted(this.admission.consumeRead(ticket));
    try {
      return await this.#state(cookies, async (state) => {
        const current = await this.#current(state, true);
        await this.#checkCsrf(headers, state, current);
        const { context, transaction } = state;
        if (!context || context.operation_revision !== parsed.data.expectedContextRevision)
          throw new BrowserAuthError(409, 'AUTH_COORDINATION_CONFLICT');
        if (context.current_user_id)
          await transaction.client.query('SELECT id FROM app.users WHERE id=$1 FOR UPDATE', [
            context.current_user_id,
          ]);
        const at = await clock(transaction);
        if (context.current_session_id)
          await revokeSessionFamily(transaction, context.current_session_id, 'logout', at);
        await transaction.client.query(
          `UPDATE app.browser_auth_contexts SET operation_revision=operation_revision+1,
        current_user_id=NULL,current_session_id=NULL,last_operation='logout',last_operation_at=$2,
        updated_at=$2,revision=revision+1 WHERE id=$1`,
          [context.id, at],
        );
        if (state.preauth)
          await transaction.client.query(
            'UPDATE app.preauth_contexts SET consumed_at=$2 WHERE id=$1',
            [state.preauth.id, at],
          );
        return response(null, [
          clearWebCookie('access'),
          clearWebCookie('renewal'),
          clearWebCookie('preauth'),
        ]);
      });
    } catch (error) {
      if (error instanceof BrowserAuthError) throw error;
      throw fault();
    }
  }
  /** For later private unsafe adapters: anonymous CSRF is never sufficient. */
  async authorizeUnsafePrivate(headers: AuthHeaders): Promise<SessionPrincipal> {
    const cookies = this.policy.validate(headers, 'unsafe');
    const prior = await this.sessions.authorize(headers, { scope: 'private', activity: 'none' });
    const requirePrincipal = (result: Awaited<ReturnType<SessionService['authorize']>>) => {
      if (result.status === 'authorized') return result.principal;
      throw result.status === 'unavailable'
        ? fault()
        : new BrowserAuthError(
            result.status === 'invalid' || result.status === 'ambiguous' ? 400 : 401,
            result.status === 'context_changed'
              ? 'AUTH_CONTEXT_CHANGED'
              : result.status === 'invalid'
                ? 'INVALID_REQUEST'
                : result.status === 'ambiguous'
                  ? 'AMBIGUOUS_AUTH'
                  : 'AUTH_REQUIRED',
          );
    };
    const principal = requirePrincipal(prior);
    await this.#state(cookies, async (state) => {
      const current = await this.#current(state),
        at = await clock(state.transaction);
      if (
        !current ||
        !state.context ||
        state.context.expires_at <= at ||
        current.user.id !== principal.accountId ||
        current.session.id !== principal.sessionId
      )
        throw new BrowserAuthError(401, 'AUTH_CONTEXT_CHANGED');
      const csrf = webHeaders(headers).get('x-csrf-token');
      if (
        !csrf ||
        !this.#csrf(null, current).some((p) =>
          constantDigestEqual(p.digest, Buffer.from(csrf, 'base64url')),
        )
      )
        throw new BrowserAuthError(403, 'CSRF_FAILED');
    });
    // Only a fully accepted foreground request may extend activity. Effect-owning
    // services must still recheck lifecycle/revision at their commit boundary.
    return requirePrincipal(
      await this.sessions.authorize(headers, { scope: 'private', activity: 'foreground' }),
    );
  }
  toJSON(): never {
    throw new Error('Browser auth service is not serializable');
  }
}
