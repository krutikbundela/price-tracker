import type { SessionPrincipal } from './sessions.js';
import type { AuthCrypto } from './crypto.js';
import type { AuthScope } from './persistence.js';
import { sessionFingerprints } from './session-tokens.js';
import { AuthServiceError } from './auth-error.js';
export interface GrantAuthority {
  readonly principal: SessionPrincipal;
  readonly secret: string;
  readonly browserContextId: string | null;
  /** Original access/family/context bound, also checked after a revoking effect. */
  readonly expiresAt: string;
}
export async function grantTime(scope: AuthScope): Promise<Date> {
  const at = (
    await scope.transaction.client.query<{ at: Date }>(
      "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
    )
  ).rows[0]?.at;
  if (!at || !Number.isFinite(at.getTime())) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return at;
}
/** Current authority under the already held context -> key -> account order.
 * Lock owned related families in stable order; this never trusts a header ID. */
export async function lockGrantAuthority(
  scope: AuthScope,
  crypto: AuthCrypto,
  authority: GrantAuthority,
  relatedSession: string | null,
): Promise<Date> {
  const p = authority.principal,
    client = scope.transaction.client;
  const owner = scope.accounts.find((row) => row.id === p.accountId);
  if (!owner || owner.status !== 'active' || owner.securityEpoch !== p.securityEpoch)
    throw new AuthServiceError(401, 'AUTH_REQUIRED');
  if (
    p.transport === 'web' &&
    (!scope.browser ||
      scope.browser.id !== authority.browserContextId ||
      scope.browser.currentSessionId !== p.sessionId ||
      scope.browser.currentUserId !== p.accountId)
  )
    throw new AuthServiceError(401, 'AUTH_CONTEXT_CHANGED');
  const ids = [...new Set([p.sessionId, ...(relatedSession ? [relatedSession] : [])])].sort();
  await client.query(
    'SELECT id FROM app.sessions WHERE user_id=$1 AND id=ANY($2::uuid[]) ORDER BY id FOR UPDATE',
    [p.accountId, ids],
  );
  const family = (
    await client.query<{
      state: string;
      transport: string;
      security_epoch: string;
      rotation_version: string;
      issued_at: Date;
      idle_expires_at: Date;
      absolute_expires_at: Date;
      browser_context_id: string | null;
    }>(
      `SELECT state,transport,security_epoch::text,rotation_version::text,issued_at,idle_expires_at,
      absolute_expires_at,browser_context_id FROM app.sessions WHERE id=$1 AND user_id=$2`,
      [p.sessionId, p.accountId],
    )
  ).rows[0];
  const prints = sessionFingerprints(crypto, 'access', p.transport, authority.secret);
  const token = (
    await client.query<{ issued_at: Date; expires_at: Date }>(
      `SELECT t.issued_at,t.expires_at FROM app.session_tokens t JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
      ON t.digest_key_id=d.key_id AND t.token_digest=d.digest
      WHERE t.user_id=$3 AND t.session_id=$4 AND t.kind='access' AND t.transport=$5
        AND t.state='current' AND t.rotation_version=$6 FOR UPDATE OF t`,
      [
        prints.map((x) => x.keyId),
        prints.map((x) => x.digest),
        p.accountId,
        p.sessionId,
        p.transport,
        family?.rotation_version ?? '1',
      ],
    )
  ).rows[0];
  const account = (
    await client.query<{ verified: boolean }>(
      'SELECT email_verified_at IS NOT NULL AS verified FROM app.users WHERE id=$1',
      [p.accountId],
    )
  ).rows[0];
  const context = authority.browserContextId
    ? (
        await client.query<{ expires_at: Date }>(
          'SELECT expires_at FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL',
          [authority.browserContextId],
        )
      ).rows[0]
    : null;
  const at = await grantTime(scope);
  if (
    !account?.verified ||
    !family ||
    !token ||
    family.state !== 'active' ||
    family.transport !== p.transport ||
    family.security_epoch !== owner.securityEpoch ||
    family.browser_context_id !== authority.browserContextId ||
    family.issued_at > at ||
    family.idle_expires_at <= at ||
    family.absolute_expires_at <= at ||
    token.issued_at > at ||
    token.expires_at <= at ||
    (p.transport === 'web' && (!context || context.expires_at <= at))
  )
    throw new AuthServiceError(401, 'AUTH_REQUIRED');
  return at;
}
