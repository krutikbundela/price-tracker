import {
  NativeSession,
  NativeSessionDiscovery,
  LoginInput,
  User,
  SessionSummary,
} from '@price-tracker/contracts';
import type { Database } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import { SessionService, revokeSessionFamily, type SessionPrincipal } from './sessions.js';
import { AuthServiceError } from './auth-error.js';
import { withAuthScope } from './persistence.js';
import { sessionFingerprints } from './session-tokens.js';
import { webHeaders, webCookieNames } from './web-policy.js';
import type { AuthHeaders } from './session-transport.js';
import { accessPresentation } from './session-transport.js';
import { assertOutsideTransaction } from '../../database/connection.js';
import type { RenewalCredentials } from './renewal.js';
import type { RequestAdmission, AbuseAdmission } from './abuse.js';

// Header markers select transport, never owner identity. Public native actions
// carry no old bearer; discovery carries exactly its intended access credential.
export function nativePresentation(
  headers: AuthHeaders,
  operation: 'public' | 'access',
): string | null {
  const values = webHeaders(headers),
    rawCookie = values.get('cookie');
  if (rawCookie && rawCookie.length > 8192) throw new AuthServiceError(400, 'INVALID_REQUEST');
  if (
    [...values.keys()].some(
      (key) =>
        key === 'origin' ||
        key === 'referer' ||
        key.startsWith('sec-fetch-') ||
        key === 'x-csrf-token' ||
        key === 'x-pt-web-request',
    ) ||
    rawCookie
      ?.split(';')
      .some((part) =>
        Object.values(webCookieNames).some((name) => part.trim().startsWith(name + '=')),
      )
  )
    throw new AuthServiceError(400, 'AMBIGUOUS_AUTH');
  if (values.get('x-pt-client') !== 'native') throw new AuthServiceError(400, 'INVALID_REQUEST');
  if (operation === 'public') {
    if (values.has('authorization')) throw new AuthServiceError(400, 'AMBIGUOUS_AUTH');
    return null;
  }
  const presentation = accessPresentation(headers);
  if (presentation.status === 'present' && presentation.transport === 'native')
    return presentation.secret;
  throw new AuthServiceError(
    presentation.status === 'missing' ? 401 : 400,
    presentation.status === 'missing'
      ? 'AUTH_REQUIRED'
      : presentation.status === 'ambiguous'
        ? 'AMBIGUOUS_AUTH'
        : 'INVALID_REQUEST',
  );
}
const unavailable = () => new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
export class NativeAuthService {
  constructor(
    private readonly db: Database,
    private readonly crypto: AuthCrypto,
    private readonly admission: AbuseAdmission,
    private readonly sessions: SessionService,
  ) {
    if (db.config.role !== 'api') throw new Error('Native API role required');
  }
  async #projection(principal: SessionPrincipal, secret: string): Promise<NativeSessionDiscovery> {
    return withAuthScope(
      this.db,
      {
        browserContextId: null,
        accountIds: [principal.accountId],
        lockCrypto: (tx) => this.crypto.lockSelection(tx, ['session_access']),
      },
      async (scope) => {
        const { client } = scope.transaction;
        const user = (
          await client.query<{
            id: string;
            revision: string;
            email_address: string;
            display_name: string | null;
            status: string;
            created_at: Date;
            security_epoch: string;
            email_verified_at: Date | null;
          }>(
            'SELECT id,revision::text,email_address,display_name,status,created_at,security_epoch::text,email_verified_at FROM app.users WHERE id=$1',
            [principal.accountId],
          )
        ).rows[0];
        const family = (
          await client.query<{
            id: string;
            revision: string;
            transport: string;
            state: string;
            security_epoch: string;
            rotation_version: string;
            client_label: string | null;
            issued_at: Date;
            last_used_at: Date;
            idle_expires_at: Date;
            absolute_expires_at: Date;
            browser_context_id: string | null;
          }>(
            `SELECT id,revision::text,transport,state,security_epoch::text,rotation_version::text,client_label,issued_at,last_used_at,
           idle_expires_at,absolute_expires_at,browser_context_id FROM app.sessions WHERE id=$1 AND user_id=$2 FOR SHARE`,
            [principal.sessionId, principal.accountId],
          )
        ).rows[0];
        const prints = sessionFingerprints(this.crypto, 'access', 'native', secret);
        const token = (
          await client.query<{ expires_at: Date }>(
            `SELECT t.expires_at FROM app.session_tokens t JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
         ON t.digest_key_id=d.key_id AND t.token_digest=d.digest WHERE t.session_id=$3 AND t.user_id=$4
           AND t.kind='access' AND t.transport='native' AND t.state='current' AND t.rotation_version=$5
           AND t.issued_at<=clock_timestamp() AND t.expires_at>clock_timestamp() FOR SHARE OF t`,
            [
              prints.map((p) => p.keyId),
              prints.map((p) => p.digest),
              principal.sessionId,
              principal.accountId,
              family?.rotation_version ?? '1',
            ],
          )
        ).rows[0];
        const at = (
          await client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (
          !user ||
          !user.email_verified_at ||
          user.status !== 'active' ||
          !family ||
          !token ||
          !at ||
          family.state !== 'active' ||
          family.transport !== 'native' ||
          family.browser_context_id !== null ||
          family.security_epoch !== user.security_epoch ||
          family.rotation_version !== principal.rotationVersion ||
          family.idle_expires_at <= at ||
          family.absolute_expires_at <= at ||
          token.expires_at <= at
        )
          throw new AuthServiceError(401, 'AUTH_REQUIRED');
        return NativeSessionDiscovery.parse({
          user: User.parse({
            id: user.id,
            revision: user.revision,
            email: user.email_address,
            displayName: user.display_name,
            emailVerified: true,
            status: 'active',
            createdAt: user.created_at.toISOString(),
          }),
          session: SessionSummary.parse({
            id: family.id,
            revision: family.revision,
            transport: 'native',
            state: 'active',
            clientLabel: family.client_label,
            issuedAt: family.issued_at.toISOString(),
            lastUsedAt: family.last_used_at.toISOString(),
            idleExpiresAt: family.idle_expires_at.toISOString(),
            absoluteExpiresAt: family.absolute_expires_at.toISOString(),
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
          rotationVersion: family.rotation_version,
        });
      },
    );
  }
  async login(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    input: unknown,
  ): Promise<NativeSession> {
    nativePresentation(headers, 'public');
    const parsed = LoginInput.safeParse(input);
    if (!parsed.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
    try {
      const result = await this.sessions.login(ticket, parsed.data, 'native');
      if (result.status !== 'issued') {
        if (result.status === 'limited')
          throw new AuthServiceError(429, 'RATE_LIMITED', result.retryAfterSeconds);
        if (result.status === 'rejected') throw new AuthServiceError(401, 'INVALID_CREDENTIALS');
        if (result.status === 'invalid') throw new AuthServiceError(400, 'INVALID_REQUEST');
        throw unavailable();
      }
      const c = result.credentials;
      const auth = await this.sessions.authorize(
        { 'x-pt-client': 'native', authorization: 'Bearer ' + c.accessSecret },
        { scope: 'native_discovery', activity: 'none' },
      );
      if (auth.status !== 'authorized')
        throw auth.status === 'unavailable'
          ? unavailable()
          : new AuthServiceError(401, 'AUTH_REQUIRED');
      return NativeSession.parse({
        ...(await this.#projection(auth.principal, c.accessSecret)),
        accessSecret: c.accessSecret,
        renewalSecret: c.renewalSecret,
      });
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  async completeRenewal(credentials: RenewalCredentials): Promise<NativeSession> {
    if (credentials.transport !== 'native') throw unavailable();
    try {
      const auth = await this.sessions.authorize(
        {
          'x-pt-client': 'native',
          authorization: 'Bearer ' + credentials.accessSecret,
        },
        { scope: 'native_discovery', activity: 'none' },
      );
      if (auth.status !== 'authorized')
        throw auth.status === 'unavailable'
          ? unavailable()
          : new AuthServiceError(401, 'AUTH_REQUIRED');
      const projection = await this.#projection(auth.principal, credentials.accessSecret);
      if (
        projection.user.id !== credentials.accountId ||
        projection.session.id !== credentials.sessionId ||
        projection.rotationVersion !== credentials.rotationVersion ||
        projection.accessExpiresAt !== credentials.accessExpiresAt ||
        projection.session.absoluteExpiresAt !== credentials.absoluteExpiresAt
      )
        throw new AuthServiceError(401, 'AUTH_REQUIRED');
      return NativeSession.parse({
        ...projection,
        accessSecret: credentials.accessSecret,
        renewalSecret: credentials.renewalSecret,
      });
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  async discover(ticket: RequestAdmission, headers: AuthHeaders): Promise<NativeSessionDiscovery> {
    const secret = nativePresentation(headers, 'access');
    if (!secret) throw new AuthServiceError(401, 'AUTH_REQUIRED');
    const admission = this.admission.consumeRead(ticket);
    if (admission.status !== 'admitted') throw unavailable();
    try {
      const auth = await this.sessions.authorize(headers, {
        scope: 'native_discovery',
        activity: 'foreground',
      });
      if (auth.status !== 'authorized')
        throw auth.status === 'unavailable'
          ? unavailable()
          : new AuthServiceError(401, 'AUTH_REQUIRED');
      return await this.#projection(auth.principal, secret);
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  /** L-class: a matching secret can only revoke its own family, never authorize a read. */
  async logout(ticket: RequestAdmission, headers: AuthHeaders, raw: unknown): Promise<void> {
    assertOutsideTransaction();
    const secret = nativePresentation(headers, 'access');
    if (
      !secret ||
      !raw ||
      typeof raw !== 'object' ||
      Array.isArray(raw) ||
      Object.keys(raw).length !== 0
    )
      throw new AuthServiceError(400, 'INVALID_REQUEST');
    if (this.admission.consumeRead(ticket).status !== 'admitted') throw unavailable();
    try {
      const prints = sessionFingerprints(this.crypto, 'access', 'native', secret);
      const ids = prints.map((v) => v.keyId),
        digests = prints.map((v) => v.digest);
      const lookup = `SELECT t.user_id,t.session_id FROM app.session_tokens t JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest) ON t.digest_key_id=d.key_id AND t.token_digest=d.digest WHERE t.kind='access' AND t.transport='native'`;
      const found = await this.db.connection(
        async (client) =>
          (await client.query<{ user_id: string; session_id: string }>(lookup, [ids, digests]))
            .rows,
      );
      if (found.length > 1) throw unavailable();
      const reference = found[0];
      await withAuthScope(
        this.db,
        {
          browserContextId: null,
          accountIds: reference ? [reference.user_id] : [],
          lockCrypto: (tx) => this.crypto.lockSelection(tx, ['session_access']),
        },
        async (scope) => {
          if (!this.admission.isLive(ticket)) throw unavailable();
          if (!reference) return;
          const current = (
            await scope.transaction.client.query<{ user_id: string; session_id: string }>(lookup, [
              ids,
              digests,
            ])
          ).rows;
          if (
            current.length !== 1 ||
            current[0]?.user_id !== reference.user_id ||
            current[0].session_id !== reference.session_id
          )
            throw unavailable();
          const family = (
            await scope.transaction.client.query(
              "SELECT id FROM app.sessions WHERE id=$1 AND user_id=$2 AND transport='native' AND browser_context_id IS NULL FOR UPDATE",
              [reference.session_id, reference.user_id],
            )
          ).rows[0];
          if (!family) throw unavailable();
          const at = (
            await scope.transaction.client.query<{ at: Date }>(
              "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
            )
          ).rows[0]?.at;
          if (!at) throw unavailable();
          await revokeSessionFamily(scope.transaction, reference.session_id, 'logout', at);
          if (!this.admission.isLive(ticket)) throw unavailable();
        },
      );
      if (!this.admission.isLive(ticket)) throw unavailable();
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  toJSON(): never {
    throw new Error('Native auth service is not serializable');
  }
}
