import { test, expect } from 'vitest';
import { join } from 'node:path';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  privateRoot,
} from '@price-tracker/test-support/node';
import { loadConfiguration } from '../src/configuration.js';
import { Database } from '../src/database/connection.js';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';

test('real commit/rollback, exact driver mappings and bounded pools', async () => {
  const run = await provisionRun(),
    dir = join(privateRoot(), 'runs', run.runId);
  let db: Database | undefined;
  try {
    const { config, credentials } = await loadConfiguration(
      {
        PT_ENVIRONMENT: 'test',
        PT_DEPLOYMENT_ID: 'p01-test',
        PT_RELEASE_ID: 'foundation-1',
        PT_PROCESS_ROLE: 'api',
        PT_CONFIG_FILE: join(dir, 'api-config.json'),
        PT_DATABASE_CREDENTIALS_FILE: join(dir, 'api-credentials.json'),
      },
      process.cwd(),
    );
    const owner = await connectRun(run, 'provisioner');
    try {
      await owner.query('CREATE SCHEMA harness');
      await owner.query(
        'CREATE TABLE harness.facts (id integer PRIMARY KEY,value bigint,bytes bytea,metadata jsonb,at timestamptz(3))',
      );
      await owner.query(
        `GRANT USAGE ON SCHEMA harness TO "${credentials.user}"; GRANT SELECT,INSERT ON harness.facts TO "${credentials.user}"`,
      );
    } finally {
      await owner.end();
    }
    db = new Database(config, credentials);
    const active = db;
    await expect(
      active.transaction(async (tx) => {
        await tx.client.query('INSERT INTO harness.facts(id) VALUES (1)');
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');
    expect(
      await active.connection(
        async (c) => (await c.query('SELECT count(*)::int AS n FROM harness.facts')).rows,
      ),
    ).toEqual([{ n: 0 }]);
    await active.transaction(async (tx) => {
      await tx.client.query('INSERT INTO harness.facts VALUES (2,$1,$2,$3,$4)', [
        '9223372036854775807',
        Buffer.from([0, 255]),
        JSON.stringify({ exact: '9007199254740993' }),
        '2026-10-09T00:00:00.123Z',
      ]);
      expect(
        await active.connection(
          async (c) => (await c.query('SELECT count(*)::int AS n FROM harness.facts')).rows,
        ),
      ).toEqual([{ n: 0 }]);
    });
    const row = await active.connection(
      async (c) =>
        (
          await c.query<{ value: string; bytes: Buffer; metadata: { exact: string }; at: Date }>(
            'SELECT value,bytes,metadata,at FROM harness.facts',
          )
        ).rows[0],
    );
    expect(row?.value).toBe('9223372036854775807');
    expect(row?.bytes).toEqual(Buffer.from([0, 255]));
    expect(row?.metadata).toEqual({ exact: '9007199254740993' });
    expect(row?.at.toISOString()).toBe('2026-10-09T00:00:00.123Z');
    expect(
      await active.connection(
        async (c) =>
          (await drizzle(c).execute(sql`SELECT value::text AS value FROM harness.facts`)).rows,
      ),
    ).toEqual([{ value: '9223372036854775807' }]);
    await active.close();
    db = new Database(
      { ...config, resources: { poolMax: 1, acquireMs: 1000, queryMs: 1000, shutdownMs: 200 } },
      credentials,
    );
    const bounded = db;
    let release: () => void = () => undefined;
    let acquired: () => void = () => undefined;
    const acquiredPromise = new Promise<void>((ok) => {
      acquired = ok;
    });
    const hold = new Promise<void>((ok) => {
      release = ok;
    });
    const first = bounded.connection(async () => {
      acquired();
      await hold;
    });
    await Promise.race([acquiredPromise, first]);
    const before = performance.now();
    await expect(bounded.connection(async () => undefined)).rejects.toThrow();
    expect(performance.now() - before).toBeLessThan(2500);
    release();
    await first;
    await expect(bounded.connection((c) => c.query('SELECT pg_sleep(5)'))).rejects.toThrow();
    expect(bounded.counts.total).toBeLessThanOrEqual(1);
    let held: () => void = () => undefined,
      entered: () => void = () => undefined;
    const enter = new Promise<void>((ok) => {
      entered = ok;
    });
    const blocked = new Promise<void>((ok) => {
      held = ok;
    });
    const outstanding = bounded.connection(async () => {
      entered();
      await blocked;
    });
    await Promise.race([enter, outstanding]);
    const stop = performance.now();
    await bounded.close();
    expect(performance.now() - stop).toBeLessThan(1500);
    held();
    await outstanding;
    await expect(bounded.verify()).rejects.toThrow('draining');
  } finally {
    await db?.close();
    await cleanupRun(run);
  }
}, 120000);
