import type { Database } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { CryptoPurpose } from './keyring.js';
import type { SessionService } from './sessions.js';
import type { BrowserAuthService } from './browser-auth.js';
import { accessPresentation, type AuthHeaders } from './session-transport.js';
import { nativePresentation } from './native-auth.js';
import { WebPolicy, WebBoundaryError } from './web-policy.js';
import { withAuthScope, type AuthScope } from './persistence.js';
import { lockGrantAuthority, grantTime, type GrantAuthority } from './grant-authority.js';
import { AuthServiceError } from './auth-error.js';
import { IdentityInputError } from './identity.js';
export function accountError(error: unknown): never {
  if (error instanceof AuthServiceError) throw error;
  if (error instanceof WebBoundaryError) throw new AuthServiceError(error.status, error.code);
  if (error instanceof IdentityInputError) throw new AuthServiceError(400, 'INVALID_REQUEST');
  throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
}
export async function privateAuthority(
  input: { db: Database; sessions: SessionService; browser: BrowserAuthService },
  headers: AuthHeaders,
  unsafe: boolean,
): Promise<GrantAuthority> {
  try {
    const proof = accessPresentation(headers);
    if (proof.status !== 'present')
      throw new AuthServiceError(
        proof.status === 'missing' ? 401 : 400,
        proof.status === 'missing'
          ? 'AUTH_REQUIRED'
          : proof.status === 'ambiguous'
            ? 'AMBIGUOUS_AUTH'
            : 'INVALID_REQUEST',
      );
    if (proof.transport === 'native') nativePresentation(headers, 'access');
    else if (!unsafe) new WebPolicy(input.db.config.api.origin).validate(headers, 'private_read');
    const authorized =
      proof.transport === 'web' && unsafe
        ? {
            status: 'authorized' as const,
            principal: await input.browser.authorizeUnsafePrivate(headers),
          }
        : await input.sessions.authorize(headers, { scope: 'private', activity: 'none' });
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
    const p = authorized.principal;
    const row = await input.db.connection(
      async (client) =>
        (
          await client.query<{
            browser_context_id: string | null;
            context_expires_at: Date | null;
          }>(
            `SELECT s.browser_context_id,c.expires_at AS context_expires_at FROM app.sessions s LEFT JOIN app.browser_auth_contexts c ON c.id=s.browser_context_id AND c.proof_erased_at IS NULL WHERE s.id=$1 AND s.user_id=$2`,
            [p.sessionId, p.accountId],
          )
        ).rows[0],
    );
    if (
      !row ||
      (proof.transport === 'web'
        ? !row.browser_context_id || !row.context_expires_at
        : row.browser_context_id !== null)
    )
      throw new AuthServiceError(401, 'AUTH_REQUIRED');
    return Object.freeze({
      principal: Object.freeze({ ...p }),
      secret: proof.secret,
      browserContextId: row.browser_context_id,
      expiresAt: new Date(
        Math.min(Date.parse(p.accessExpiresAt), row.context_expires_at?.getTime() ?? Infinity),
      ).toISOString(),
      toJSON(): never {
        throw Error('Private authority is not serializable');
      },
    });
  } catch (error) {
    return accountError(error);
  }
}
export function withPrivateAuthority<T>(
  db: Database,
  crypto: AuthCrypto,
  authority: GrantAuthority,
  receipt: boolean,
  operation: (scope: AuthScope) => Promise<T>,
  purposes: readonly CryptoPurpose[] = [],
): Promise<T> {
  return withAuthScope(
    db,
    {
      browserContextId: authority.browserContextId,
      accountIds: [authority.principal.accountId],
      lockCrypto: (tx) =>
        crypto.lockSelection(tx, [
          'session_access',
          ...(authority.principal.transport === 'web'
            ? (['csrf', 'browser_context'] as const)
            : []),
          ...(receipt ? (['idempotency_key', 'idempotency_fingerprint'] as const) : []),
          ...purposes,
        ]),
    },
    async (scope) => {
      const at = await lockGrantAuthority(scope, crypto, authority, null),
        result = await operation(scope),
        ended = await grantTime(scope);
      if (ended < at) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
      if (ended.getTime() >= Date.parse(authority.expiresAt))
        throw new AuthServiceError(401, 'AUTH_REQUIRED');
      return result;
    },
  );
}
