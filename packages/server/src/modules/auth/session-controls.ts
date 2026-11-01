import { Id, Secret, SessionControlInput, SessionSummary, page } from '@price-tracker/contracts';
import type { Database } from '../../database/connection.js';
import { assertOutsideTransaction } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { SessionService } from './sessions.js';
import { revokeSessionFamily } from './sessions.js';
import type { BrowserAuthService } from './browser-auth.js';
import type { GrantService } from './grants.js';
import type { AbuseAdmission, RequestAdmission } from './abuse.js';
import type { AuthHeaders } from './session-transport.js';
import type { AuthScope } from './persistence.js';
import { AuthServiceError } from './auth-error.js';
import { privateAuthority, withPrivateAuthority, accountError } from './private-authority.js';
import { grantTime } from './grant-authority.js';
import { sessionPageInput, readSessionCursor, writeSessionCursor } from './session-page.js';
import {
  readAccountReceipt,
  accountPrints,
  receiptLive,
  receiptMatches,
  insertAccountReceipt,
  completeAccountReceipt,
  type AccountOperation,
} from './account-receipt.js';
import { revokeAccountAuthority } from './account-revocation.js';

interface Row {
  id: string;
  revision: string;
  transport: string;
  state: string;
  client_label: string | null;
  issued_at: Date;
  last_used_at: Date;
  idle_expires_at: Date;
  absolute_expires_at: Date;
  revoked_at: Date | null;
  context_expires_at: Date | null;
}
const columns = `id,revision::text,transport,state,client_label,issued_at,last_used_at,idle_expires_at,absolute_expires_at,revoked_at,
  (SELECT c.expires_at FROM app.browser_auth_contexts c WHERE c.id=sessions.browser_context_id
    AND c.proof_erased_at IS NULL AND c.current_session_id=sessions.id AND c.current_user_id=sessions.user_id) AS context_expires_at`;
function summary(row: Row, current: string, at: Date): SessionSummary {
  return SessionSummary.parse({
    id: row.id,
    revision: row.revision,
    transport: row.transport,
    state:
      row.state === 'active' &&
      (row.idle_expires_at <= at ||
        row.absolute_expires_at <= at ||
        (row.transport === 'web' && (!row.context_expires_at || row.context_expires_at <= at)))
        ? 'expired'
        : row.state,
    clientLabel: row.client_label,
    issuedAt: row.issued_at.toISOString(),
    lastUsedAt: row.last_used_at.toISOString(),
    idleExpiresAt: row.idle_expires_at.toISOString(),
    absoluteExpiresAt: row.absolute_expires_at.toISOString(),
    current: row.id === current,
    revokedAt: row.revoked_at?.toISOString() ?? null,
  });
}
/** Safe session inventory and action-bound revocation. No browser-context repair. */
export class SessionControlService {
  constructor(
    private readonly input: {
      db: Database;
      crypto: AuthCrypto;
      sessions: SessionService;
      browser: BrowserAuthService;
      grants: GrantService;
      admission: AbuseAdmission;
    },
  ) {
    if (input.db.config.role !== 'api') throw Error('Session control API role required');
  }
  async #authority(ticket: RequestAdmission, headers: AuthHeaders, unsafe: boolean) {
    const a = await privateAuthority(this.input, headers, unsafe);
    const outcome = await this.input.admission.admitPrivate(ticket, {
      accountId: a.principal.accountId,
      sessionId: a.principal.sessionId,
    });
    if (outcome.status !== 'admitted')
      throw new AuthServiceError(
        outcome.status === 'limited' ? 429 : 503,
        outcome.status === 'limited' ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE',
        outcome.status === 'limited' ? outcome.retryAfterSeconds : null,
      );
    return a;
  }
  #live(ticket: RequestAdmission) {
    if (!this.input.admission.isLive(ticket))
      throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  }
  async list(ticket: RequestAdmission, headers: AuthHeaders, query: unknown) {
    assertOutsideTransaction();
    try {
      const a = await this.#authority(ticket, headers, false),
        input = sessionPageInput(query);
      const result = await withPrivateAuthority(
        this.input.db,
        this.input.crypto,
        a,
        false,
        async (scope) => {
          this.#live(ticket);
          const at = await grantTime(scope),
            owner = a.principal.accountId;
          const cursor = input.cursor
            ? readSessionCursor(this.input.crypto, owner, input.cursor, input.limit, at)
            : null;
          const cutoff = cursor?.cutoff ?? at.toISOString();
          const rows = (
            await scope.transaction.client.query<Row>(
              `SELECT ${columns} FROM app.sessions WHERE user_id=$1 AND issued_at<=$2 AND ($3::timestamptz IS NULL OR (issued_at,id)<($3::timestamptz,$4::uuid)) ORDER BY issued_at DESC,id DESC LIMIT $5`,
              [owner, cutoff, cursor?.issued ?? null, cursor?.id ?? null, input.limit + 1],
            )
          ).rows;
          const items = rows.slice(0, input.limit),
            last = items.at(-1);
          this.#live(ticket);
          return page(SessionSummary).parse({
            items: items.map((row) => summary(row, a.principal.sessionId, at)),
            cutoff,
            nextCursor:
              rows.length > input.limit && last
                ? writeSessionCursor(this.input.crypto, owner, {
                    version: 1,
                    operation: 'listSessions',
                    limit: input.limit,
                    cutoff,
                    expires: cursor?.expires ?? new Date(at.getTime() + 900000).toISOString(),
                    issued: last.issued_at.toISOString(),
                    id: last.id,
                  })
                : null,
          });
        },
        ['api_cursor'],
      );
      this.#live(ticket);
      return result;
    } catch (error) {
      return accountError(error);
    }
  }
  async mutate(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    session: string | null,
    raw: unknown,
    key: unknown,
  ): Promise<SessionSummary | null> {
    assertOutsideTransaction();
    try {
      const a = await this.#authority(ticket, headers, true),
        owner = a.principal.accountId;
      const parsed = SessionControlInput.safeParse(raw),
        k = Secret.safeParse(key);
      if (!parsed.success || !k.success || (session !== null && !Id.safeParse(session).success))
        throw new AuthServiceError(400, 'INVALID_REQUEST');
      const value = parsed.data,
        operation: AccountOperation = session === null ? 'logoutAllSessions' : 'revokeOtherSession';
      const fingerprint = { sessionId: session, ...value },
        prints = accountPrints(this.input.crypto, owner, operation, k.data, fingerprint);
      const checkReceipt = async (scope: AuthScope) => {
        this.#live(ticket);
        const saved = await readAccountReceipt(
          scope.transaction,
          this.input.crypto,
          owner,
          operation,
          k.data,
          true,
        );
        if (!saved) return;
        if (!receiptLive(saved, await grantTime(scope)))
          throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
        receiptMatches(saved, prints);
        throw new AuthServiceError(
          409,
          saved.state === 'completed' ? 'OPERATION_ALREADY_COMMITTED' : 'OPERATION_IN_PROGRESS',
        );
      };
      // Ownership/revision errors are safe before proof parsing; no guessed target can spend a grant.
      await withPrivateAuthority(this.input.db, this.input.crypto, a, true, async (scope) => {
        await checkReceipt(scope);
        if (session !== null) {
          const row = (
            await scope.transaction.client.query<Row>(
              `SELECT ${columns} FROM app.sessions WHERE id=$1 AND user_id=$2`,
              [session, owner],
            )
          ).rows[0];
          if (!row) throw new AuthServiceError(404, 'NOT_FOUND');
          if (row.revision !== value.expectedRevision)
            throw new AuthServiceError(409, 'REVISION_CONFLICT');
          if (
            session === a.principal.sessionId ||
            summary(row, a.principal.sessionId, await grantTime(scope)).state !== 'active'
          )
            throw new AuthServiceError(409, 'RESOURCE_STATE_CONFLICT');
        } else if (scope.accounts[0]?.revision !== value.expectedRevision)
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
      });
      const target =
        session === null
          ? { action: 'logout_all' as const, accountRevision: value.expectedRevision }
          : {
              action: 'session_revoke' as const,
              sessionId: session,
              sessionRevision: value.expectedRevision,
            };
      const permit = await this.input.grants.prepareUse(
        ticket,
        a.principal.transport,
        headers,
        value.grant,
        target,
        { receipt: true },
      );
      const result = await this.input.grants.withGrant(permit, async (scope) => {
        await checkReceipt(scope);
        const tx = scope.transaction,
          at = await grantTime(scope),
          receipt = await insertAccountReceipt(tx, owner, operation, prints, at, null);
        let result: SessionSummary | null = null,
          revision: string;
        if (session !== null) {
          await revokeSessionFamily(tx, session, 'owner_revoked', at);
          const row = (
            await tx.client.query<Row>(
              `SELECT ${columns} FROM app.sessions WHERE id=$1 AND user_id=$2`,
              [session, owner],
            )
          ).rows[0];
          if (!row) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
          result = summary(row, a.principal.sessionId, at);
          revision = result.revision;
        } else {
          const changed = await tx.client.query<{ revision: string }>(
            'UPDATE app.users SET security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=$3 WHERE id=$1 AND revision=$2 RETURNING revision::text',
            [owner, value.expectedRevision, at],
          );
          const next = changed.rows[0]?.revision;
          if (!next) throw new AuthServiceError(409, 'REVISION_CONFLICT');
          revision = next;
          await revokeAccountAuthority(tx, owner, at, 'logout_all');
        }
        await completeAccountReceipt(
          tx,
          receipt,
          owner,
          operation,
          revision,
          await grantTime(scope),
          null,
        );
        this.#live(ticket);
        return result;
      });
      this.#live(ticket);
      return result;
    } catch (error) {
      return accountError(error);
    }
  }
  toJSON(): never {
    throw Error('Session controls are not serializable');
  }
}
