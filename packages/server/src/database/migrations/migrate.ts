import { Client } from 'pg';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import type { DeploymentConfig, Credentials } from '../../configuration.js';
import { verifyTarget, validateTarget } from '../target.js';
import { grantAuthRuntime } from './auth-grants.js';

export async function migrate(
  config: DeploymentConfig,
  credentials: Credentials,
  folder: string,
): Promise<number> {
  if (config.role !== 'application_migrator') throw new Error('Application migrator required');
  validateTarget(config, credentials);
  const migrations = readMigrationFiles({ migrationsFolder: folder });
  if (!migrations.length) throw new Error('Empty migration history');
  if (
    migrations.some(
      (item, index) =>
        index > 0 && item.folderMillis <= (migrations[index - 1]?.folderMillis ?? Infinity),
    )
  )
    throw new Error('Unordered migration history');
  const c = new Client({
    host: config.database.host,
    port: config.database.port,
    database: config.database.name,
    user: credentials.user,
    password: credentials.password,
    connectionTimeoutMillis: config.resources.acquireMs,
    statement_timeout: config.resources.queryMs,
    query_timeout: config.resources.queryMs,
    application_name: 'pt-application-migrator',
  });
  let locked = false;
  try {
    await c.connect();
    await verifyTarget(c, config, credentials);
    await c.query('SELECT pg_advisory_lock(71001)');
    locked = true;
    await c.query('CREATE SCHEMA IF NOT EXISTS app');
    const schema = await c.query<{ owned: boolean }>(
      "SELECT pg_get_userbyid(nspowner)=current_user AS owned FROM pg_namespace WHERE nspname='app'",
    );
    if (schema.rows[0]?.owned !== true) throw new Error('Wrong application schema owner');
    await c.query(
      'CREATE TABLE IF NOT EXISTS app.__drizzle_migrations (id serial PRIMARY KEY, hash text NOT NULL, created_at bigint NOT NULL UNIQUE)',
    );
    const applied = await c.query<{ hash: string; created_at: string }>(
      'SELECT hash,created_at::text FROM app.__drizzle_migrations ORDER BY created_at',
    );
    if (applied.rows.length > migrations.length)
      throw new Error('Applied migration history unavailable');
    for (const [index, row] of applied.rows.entries()) {
      const artifact = migrations[index];
      if (
        !artifact ||
        artifact.hash !== row.hash ||
        String(artifact.folderMillis) !== row.created_at
      )
        throw new Error('Applied migration artifact changed');
    }
    let count = 0;
    for (const artifact of migrations.slice(applied.rows.length)) {
      await verifyTarget(c, config, credentials);
      await c.query('BEGIN');
      try {
        for (const sql of artifact.sql) await c.query(sql);
        await c.query('INSERT INTO app.__drizzle_migrations(hash,created_at) VALUES ($1,$2)', [
          artifact.hash,
          String(artifact.folderMillis),
        ]);
        await c.query('COMMIT');
        count++;
      } catch (error) {
        await c.query('ROLLBACK');
        throw error;
      }
    }
    const prefix = 'pt_' + config.database.runId.slice(0, 8) + '_';
    for (const role of ['api', 'worker']) {
      await c.query(
        `GRANT USAGE ON SCHEMA app TO "${prefix + role}"; GRANT SELECT ON app.__drizzle_migrations TO "${prefix + role}"`,
      );
      const exists = await c.query<{ exists: boolean }>(
        "SELECT to_regclass('app.outbox_events') IS NOT NULL AS exists",
      );
      if (exists.rows[0]?.exists)
        await c.query(
          `GRANT SELECT,INSERT${role === 'worker' ? ',UPDATE' : ''} ON app.outbox_events TO "${prefix + role}"`,
        );
    }
    await grantAuthRuntime(c, prefix);
    return count;
  } finally {
    if (locked) await c.query('SELECT pg_advisory_unlock(71001)').catch(() => undefined);
    await c.end();
  }
}
