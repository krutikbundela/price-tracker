import { Id, Revision } from '@price-tracker/contracts';
import type { Database, Transaction } from '../../database/connection.js';

export interface AccountControl {
  readonly id: string;
  readonly revision: string;
  readonly securityEpoch: string;
  readonly controlRevision: string;
  readonly status: string;
}
export interface BrowserBinding {
  readonly id: string;
  readonly operationRevision: string;
  readonly currentSessionId: string | null;
  readonly currentUserId: string | null;
}
export interface AuthScope {
  /** Trusted services may compose credentials/proofs/outbox in this same transaction. */
  readonly transaction: Transaction;
  readonly browser: BrowserBinding | null;
  readonly accounts: readonly AccountControl[];
  /** Fence external effects after the caller has validated its domain transition. */
  advanceControl(
    id: string,
    revision: string,
    securityEpoch: string,
  ): Promise<AccountControl | null>;
}

// Locking infrastructure, not authentication. Callers still validate lifecycle, proof and
// transport authority. No hash/network work belongs in this short transaction.
export async function withAuthScope<T>(
  db: Database,
  requested: {
    browserContextId: string | null;
    accountIds: readonly string[];
    /** Trusted crypto publication guard: after context, before account locks. */
    lockCrypto?: (transaction: Transaction) => Promise<void>;
  },
  operation: (scope: AuthScope) => Promise<T>,
): Promise<T> {
  if (requested.accountIds.length > 2) throw new Error('Unbounded auth lock scope');
  const ids = new Set(requested.accountIds.map((id) => Id.parse(id)));
  const context = requested.browserContextId === null ? null : Id.parse(requested.browserContextId);
  return db.transaction(async (transaction) => {
    const { client } = transaction;
    let browser: BrowserBinding | null = null;
    if (context !== null) {
      const result = await client.query<BrowserBinding>(
        `SELECT id,operation_revision::text AS "operationRevision",
          current_session_id AS "currentSessionId",current_user_id AS "currentUserId"
         FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL FOR UPDATE`,
        [context],
      );
      browser = result.rows[0] ?? null;
      if (!browser) throw new Error('Auth scope unavailable');
      Object.freeze(browser);
      if (browser.currentUserId !== null) ids.add(browser.currentUserId);
    }
    if (ids.size > 2) throw new Error('Unbounded auth lock scope');
    if (requested.lockCrypto) await requested.lockCrypto(transaction);
    const accounts: AccountControl[] = [];
    for (const id of [...ids].sort()) {
      const result = await client.query<AccountControl>(
        `SELECT id,revision::text,security_epoch::text AS "securityEpoch",
          control_revision::text AS "controlRevision",status FROM app.users WHERE id=$1 FOR UPDATE`,
        [id],
      );
      if (!result.rows[0]) throw new Error('Auth scope unavailable');
      accounts.push(Object.freeze(result.rows[0]));
    }
    let active = true;
    const scope: AuthScope = Object.freeze({
      transaction,
      browser,
      accounts: Object.freeze(accounts),
      async advanceControl(id: string, revision: string, securityEpoch: string) {
        if (!active) throw new Error('Auth scope closed');
        Id.parse(id);
        Revision.parse(revision);
        Revision.parse(securityEpoch);
        if (!ids.has(id)) throw new Error('Account outside locked scope');
        const result = await client.query<AccountControl>(
          `UPDATE app.users SET control_revision=control_revision+1,revision=revision+1,
            updated_at=clock_timestamp() WHERE id=$1 AND revision=$2 AND security_epoch=$3
           RETURNING id,revision::text,security_epoch::text AS "securityEpoch",
            control_revision::text AS "controlRevision",status`,
          [id, revision, securityEpoch],
        );
        return result.rows[0] ? Object.freeze(result.rows[0]) : null;
      },
    });
    try {
      return await operation(scope);
    } finally {
      active = false;
    }
  });
}
