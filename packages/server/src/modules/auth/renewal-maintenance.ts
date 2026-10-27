import type { Database } from '../../database/connection.js';
export async function maintainRenewalReplays(db: Database, limit = 20): Promise<number> {
  if (db.config.role !== 'worker' || !Number.isInteger(limit) || limit < 1 || limit > 20)
    throw new Error('Renewal maintenance unavailable');
  return db.connection(async (client) => {
    const result = await client.query<{ erased: number }>(
      'SELECT app.auth_expire_renewal_replays($1) AS erased',
      [limit],
    );
    const count = result.rows[0]?.erased;
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 0 || count > limit)
      throw new Error('Renewal maintenance unavailable');
    return count;
  });
}
