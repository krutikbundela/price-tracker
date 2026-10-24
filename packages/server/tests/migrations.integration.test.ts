import { test, expect } from 'vitest';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, relative, isAbsolute } from 'node:path';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  privateRoot,
} from '@price-tracker/test-support/node';
import { loadConfiguration } from '../src/configuration.js';
import { migrate } from '../src/database/migrations/migrate.js';
import { readMigrationFiles } from 'drizzle-orm/migrator';

test('reviewed history is serialized, repeatable and immutable on a guarded PG18 target', async () => {
  const run = await provisionRun(),
    dir = join(privateRoot(), 'runs', run.runId),
    copy = await mkdtemp(join(tmpdir(), 'pt-migrations-'));
  try {
    const loaded = await loadConfiguration(
      {
        PT_ENVIRONMENT: 'test',
        PT_DEPLOYMENT_ID: 'p01-test',
        PT_RELEASE_ID: 'foundation-1',
        PT_PROCESS_ROLE: 'application_migrator',
        PT_CONFIG_FILE: join(dir, 'application_migrator-config.json'),
        PT_DATABASE_CREDENTIALS_FILE: join(dir, 'application_migrator-credentials.json'),
      },
      process.cwd(),
    );
    const folder = resolve('packages/server/migrations');
    expect(
      (
        await Promise.all([
          migrate(loaded.config, loaded.credentials, folder),
          migrate(loaded.config, loaded.credentials, folder),
        ])
      ).sort(),
    ).toEqual([0, readMigrationFiles({ migrationsFolder: folder }).length]);
    expect(await migrate(loaded.config, loaded.credentials, folder)).toBe(0);
    await cp(folder, copy, { recursive: true });
    const file = join(copy, '0000_foundation.sql');
    await writeFile(file, (await readFile(file, 'utf8')) + '\n-- changed\n');
    await expect(migrate(loaded.config, loaded.credentials, copy)).rejects.toThrow(
      'artifact changed',
    );
    await expect(
      migrate({ ...loaded.config, environment: 'production' }, loaded.credentials, folder),
    ).rejects.toThrow();
    await expect(
      migrate(loaded.config, { ...loaded.credentials, user: run.roles.worker?.user ?? '' }, folder),
    ).rejects.toThrow();
    const runtime = await connectRun(run, 'api');
    try {
      await expect(runtime.query('CREATE SCHEMA unauthorized')).rejects.toThrow();
      await expect(runtime.query('CREATE TABLE app.unauthorized(id int)')).rejects.toThrow();
    } finally {
      await runtime.end();
    }
    const owner = await connectRun(run, 'application_migrator');
    try {
      expect(
        (
          await owner.query(
            "SELECT tablename FROM pg_tables WHERE schemaname='app' ORDER BY tablename",
          )
        ).rows,
      ).toEqual(
        expect.arrayContaining([
          { tablename: '__drizzle_migrations' },
          { tablename: 'outbox_events' },
        ]),
      );
    } finally {
      await owner.end();
    }
  } finally {
    await cleanupRun(run);
    const path = relative(resolve(tmpdir()), resolve(copy));
    assert.ok(
      !isAbsolute(path) && path.startsWith('pt-migrations-') && !path.includes('..'),
      'Unsafe cleanup target',
    );
    await rm(copy, { recursive: true, force: true });
  }
}, 120000);
