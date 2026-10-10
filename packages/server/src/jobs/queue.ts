import { Pool } from 'pg';
import { PgBoss } from 'pg-boss';
import { z } from 'zod';
import type { DeploymentConfig, Credentials } from '../configuration.js';
import { DeploymentConfig as Config, Credentials as Secret } from '../configuration.js';
import { verifyTarget, validateTarget } from '../database/target.js';

export const queueSchemaVersion = 45;
const validName = (name: string) => /^[a-z][a-z0-9_]{0,62}$/.test(name);
export interface QueueJob {
  id: string;
  data: unknown;
  retryCount: number;
  state: string;
}
const affected = (value: unknown) =>
  z.object({ affected: z.int().nonnegative() }).parse(value).affected;
export class Queue {
  private readonly pool: Pool;
  private readonly boss: PgBoss;
  private closed = false;
  private fault = false;
  constructor(
    private readonly config: DeploymentConfig,
    private readonly credentials: Credentials,
    private readonly names: readonly string[],
  ) {
    Config.parse(config);
    Secret.parse(credentials);
    validateTarget(config, credentials);
    if (
      !['worker', 'queue_migrator'].includes(config.role) ||
      config.environment !== 'test' ||
      names.some((n) => !validName(n)) ||
      new Set(names).size !== names.length
    )
      throw new Error('Invalid queue role or names');
    this.pool = new Pool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: credentials.user,
      password: credentials.password,
      max: 2,
      connectionTimeoutMillis: config.resources.acquireMs,
      statement_timeout: config.resources.queryMs,
      query_timeout: config.resources.queryMs,
      idleTimeoutMillis: 1000,
      application_name: 'pt-queue-' + config.role,
    });
    this.pool.on('error', () => {
      this.fault = true;
    });
    this.boss = new PgBoss({
      schema: 'pgboss',
      db: {
        executeSql: async (text, values) => {
          const c = await this.pool.connect();
          let discard = false;
          try {
            await verifyTarget(c, config, credentials);
            return await c.query(text, values);
          } catch (error) {
            discard = true;
            throw error;
          } finally {
            c.release(discard);
          }
        },
      },
      migrate: config.role === 'queue_migrator',
      createSchema: config.role === 'queue_migrator',
      supervise: false,
      schedule: false,
      useListenNotify: false,
      registerInstance: false,
    });
    this.boss.on('error', () => {
      this.fault = true;
    });
  }
  private name(name: string): void {
    if (this.closed || this.fault || !this.names.includes(name))
      throw new Error('Unavailable queue capability');
  }
  async start(): Promise<void> {
    try {
      await this.boss.start({ attempts: 1 });
      if ((await this.boss.schemaVersion()) !== queueSchemaVersion)
        throw new Error('Queue schema version mismatch');
      if (this.config.role === 'worker')
        for (const name of this.names)
          if (!(await this.boss.getQueue(name))) throw new Error('Required queue missing');
    } catch {
      await this.close();
      throw new Error('Queue compatibility or target validation failed');
    }
  }
  async verify(): Promise<void> {
    if (this.closed || this.fault || (await this.boss.schemaVersion()) !== queueSchemaVersion)
      throw new Error('Queue not ready');
    for (const name of this.names)
      if (!(await this.boss.getQueue(name))) throw new Error('Required queue missing');
  }
  async provision(): Promise<void> {
    if (this.config.role !== 'queue_migrator') throw new Error('Queue migrator required');
    for (const name of this.names)
      await this.boss.createQueue(name, {
        retryLimit: 2,
        retryDelay: 0,
        retryBackoff: false,
        expireInSeconds: 90,
        retentionSeconds: 86400,
        deleteAfterSeconds: 86400,
      });
    const worker = 'pt_' + this.config.database.runId.slice(0, 8) + '_worker';
    const c = await this.pool.connect();
    try {
      await verifyTarget(c, this.config, this.credentials);
      await c.query(
        `REVOKE ALL ON SCHEMA pgboss FROM PUBLIC; REVOKE ALL ON ALL TABLES IN SCHEMA pgboss FROM PUBLIC; REVOKE ALL ON ALL FUNCTIONS IN SCHEMA pgboss FROM PUBLIC; GRANT USAGE ON SCHEMA pgboss TO "${worker}"; GRANT SELECT ON ALL TABLES IN SCHEMA pgboss TO "${worker}"; GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA pgboss TO "${worker}"; GRANT EXECUTE ON FUNCTION pgboss.job_now() TO "${worker}"`,
      );
      const tables = await c.query<{ tablename: string }>(
        "SELECT tablename FROM pg_tables WHERE schemaname='pgboss' AND tablename ~ '^job(_[a-z0-9_]+)?$'",
      );
      for (const table of tables.rows) {
        if (!/^job(_[a-z0-9_]+)?$/.test(table.tablename)) throw new Error('Invalid job table');
        await c.query(`GRANT INSERT,UPDATE,DELETE ON pgboss."${table.tablename}" TO "${worker}"`);
      }
    } finally {
      c.release();
    }
  }
  async send(name: string, data: object, id?: string): Promise<string | null> {
    this.name(name);
    return this.boss.send(name, data, {
      ...(id ? { id } : {}),
      retryLimit: 2,
      retryDelay: 0,
      retryBackoff: false,
    });
  }
  async fetch(name: string): Promise<QueueJob[]> {
    this.name(name);
    return (await this.boss.fetch(name, { batchSize: 1, includeMetadata: true })).map((job) => ({
      id: job.id,
      data: job.data,
      retryCount: job.retryCount,
      state: job.state,
    }));
  }
  async complete(name: string, id: string, retryCount: number): Promise<number> {
    this.name(name);
    return affected(await this.boss.complete(name, { id, retryCount }));
  }
  async fail(name: string, id: string, retryCount: number): Promise<number> {
    this.name(name);
    return affected(await this.boss.fail(name, { id, retryCount }, { reason: 'handler_failed' }));
  }
  async find(name: string, id: string): Promise<QueueJob | null> {
    this.name(name);
    const job = await this.boss.getJobById(name, id);
    return job
      ? { id: job.id, data: job.data, retryCount: job.retryCount, state: job.state }
      : null;
  }
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    await this.boss
      .stop({ graceful: false, timeout: this.config.resources.shutdownMs })
      .catch(() => undefined);
    await this.pool.end();
  }
}
