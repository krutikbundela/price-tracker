import { z } from 'zod';
import { Id, Revision } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
const Stage = z.enum([
  'requested',
  'contexts',
  'mail',
  'proofs',
  'families',
  'verify',
  'completed',
  'blocked',
  'stale',
]);
const Claim = z.strictObject({ request_id: Id, generation: Revision, stage: Stage });
export interface AuthCleanupClaim {
  readonly requestId: string;
  readonly owner: string;
  readonly generation: string;
  readonly stage: z.infer<typeof Stage>;
}
export const authCleanupVersion = 'auth_cleanup_v1';
/** Future modules must supply guarded persistence work and a forward migration
 * extending the actual SQL inventory/final verifier. No absent handler passes. */
export interface AccountCleanupModuleContract {
  readonly name: 'catalog' | 'destinations' | 'shared_demand';
  readonly version: string;
  readonly ownedTables: readonly string[];
  readonly responsibilities: readonly (
    'private_erasure' | 'shared_reference_release' | 'routing_fence'
  )[];
}
export const futureAccountCleanupRequirements = Object.freeze([
  Object.freeze({
    name: 'catalog',
    obligations: Object.freeze(['private_erasure', 'shared_reference_release']),
  }),
  Object.freeze({
    name: 'destinations',
    obligations: Object.freeze(['private_erasure', 'routing_fence']),
  }),
  Object.freeze({
    name: 'shared_demand',
    obligations: Object.freeze(['shared_reference_release']),
  }),
]);
function role(db: Database) {
  assertOutsideTransaction();
  if (db.config.role !== 'worker') throw Error('Auth maintenance worker required');
}
export async function authCleanupSchemaSupported(db: Database): Promise<boolean> {
  role(db);
  return db.connection(async (client) =>
    z
      .boolean()
      .parse(
        (
          await client.query<{ supported: boolean }>(
            'SELECT app.auth_cleanup_schema_supported() AS supported',
          )
        ).rows[0]?.supported,
      ),
  );
}
export async function expirePendingAccounts(db: Database, limit = 20): Promise<number> {
  role(db);
  z.int().min(1).max(20).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .max(limit)
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_expire_pending_accounts($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
export async function claimAccountCleanup(
  db: Database,
  owner: string,
  limit = 1,
): Promise<readonly AuthCleanupClaim[]> {
  role(db);
  Id.parse(owner);
  z.int().min(1).max(20).parse(limit);
  const rows = await db.connection(
    async (client) =>
      (
        await client.query(
          'SELECT request_id,generation::text,stage FROM app.auth_claim_deletions($1,$2)',
          [owner, limit],
        )
      ).rows,
  );
  return z
    .array(Claim)
    .max(limit)
    .parse(rows)
    .map((row) =>
      Object.freeze({
        requestId: row.request_id,
        owner,
        generation: row.generation,
        stage: row.stage,
      }),
    );
}
export async function stepAccountCleanup(
  db: Database,
  claim: AuthCleanupClaim,
  limit = 100,
): Promise<z.infer<typeof Stage>> {
  role(db);
  Id.parse(claim.requestId);
  Id.parse(claim.owner);
  Revision.parse(claim.generation);
  Stage.parse(claim.stage);
  z.int().min(1).max(100).parse(limit);
  return db.connection(async (client) =>
    Stage.parse(
      (
        await client.query<{ stage: string }>(
          'SELECT app.auth_cleanup_step($1,$2,$3,$4) AS stage',
          [claim.requestId, claim.owner, claim.generation, limit],
        )
      ).rows[0]?.stage,
    ),
  );
}
/** Primary record units; associated aliases are erased atomically, not counted
 * as a public total. Separate statements release expiry locks before root work. */
export async function maintainAuthMetadata(db: Database, limit = 100): Promise<number> {
  role(db);
  z.int().min(1).max(100).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_prune_expired_metadata($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
export async function pruneDeletionTombstones(db: Database, limit = 20): Promise<number> {
  role(db);
  z.int().min(1).max(20).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .max(limit)
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_prune_deletion_tombstones($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
export async function pruneExpiredAuthProofs(db: Database, limit = 20): Promise<number> {
  role(db);
  z.int().min(1).max(20).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .max(limit)
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_prune_expired_proofs($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
export async function pruneExpiredAuthFamilies(db: Database, limit = 20): Promise<number> {
  role(db);
  z.int().min(1).max(20).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .max(limit)
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_prune_expired_families($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
export async function pruneExpiredBrowserContexts(db: Database, limit = 20): Promise<number> {
  role(db);
  z.int().min(1).max(20).parse(limit);
  return db.connection(async (client) =>
    z
      .int()
      .nonnegative()
      .max(limit)
      .parse(
        (
          await client.query<{ count: number }>(
            'SELECT app.auth_prune_browser_contexts($1) AS count',
            [limit],
          )
        ).rows[0]?.count,
      ),
  );
}
