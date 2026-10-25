import type { Database } from './database/connection.js';
export async function coreReadiness(db: Database): Promise<boolean> {
  try {
    return await db.connection(async (c) => {
      const rows = await c.query<{
        history: boolean;
        outbox: boolean;
        users: boolean;
        keys: boolean;
        controls: boolean;
      }>(
        "SELECT to_regclass('app.__drizzle_migrations') IS NOT NULL AS history,to_regclass('app.outbox_events') IS NOT NULL AS outbox,to_regclass('app.users') IS NOT NULL AS users,to_regclass('app.crypto_key_versions') IS NOT NULL AS keys,to_regclass('app.key_rotation_controls') IS NOT NULL AS controls",
      );
      const required = rows.rows[0];
      // Complete account/session/domain-control validators and handlers are still missing.
      // Standalone crypto validation and table presence never authorize admission.
      if (!required || !Object.values(required).every(Boolean)) return false;
      return false;
    });
  } catch {
    return false;
  }
}
