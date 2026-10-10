import { test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  runConfiguration,
} from '@price-tracker/test-support/node';
import { Queue } from '../src/jobs/queue.js';

test('restricted queue persists across restart and has two bounded retries', async () => {
  const run = await provisionRun(),
    name = 'harness_' + run.runId.replaceAll('-', '');
  let runtime: Queue | undefined, owner: Queue | undefined;
  try {
    const migration = await runConfiguration(run, 'queue_migrator'),
      worker = await runConfiguration(run, 'worker');
    owner = new Queue(migration.config, migration.credentials, [name]);
    await owner.start();
    await owner.provision();
    await owner.close();
    runtime = new Queue(worker.config, worker.credentials, [name]);
    await runtime.start();
    const id = randomUUID();
    expect(await runtime.send(name, { synthetic: true }, id)).toBe(id);
    await runtime.close();
    runtime = new Queue(worker.config, worker.credentials, [name]);
    await runtime.start();
    const jobs = await runtime.fetch(name);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.id).toBe(id);
    expect(jobs[0]?.data).toEqual({ synthetic: true });
    expect(await runtime.complete(name, id, jobs[0]?.retryCount ?? -1)).toBe(1);
    expect((await runtime.find(name, id))?.state).toBe('completed');
    const retryId = await runtime.send(name, { synthetic: true });
    if (!retryId) throw new Error('Unconfirmed test enqueue');
    for (let attempt = 0; attempt < 3; attempt++) {
      const job = (await runtime.fetch(name))[0];
      expect(job?.id).toBe(retryId);
      expect(job?.retryCount).toBe(attempt);
      if (attempt === 1) {
        expect(await runtime.complete(name, retryId, 0)).toBe(0);
        expect(await runtime.fail(name, retryId, 0)).toBe(0);
      }
      expect(await runtime.fail(name, retryId, attempt)).toBe(1);
    }
    expect((await runtime.find(name, retryId))?.state).toBe('failed');
    expect(await runtime.fetch(name)).toEqual([]);
    const c = await connectRun(run, 'worker');
    try {
      await expect(c.query('CREATE TABLE pgboss.unauthorized(id int)')).rejects.toThrow();
      expect((await c.query("SELECT current_setting('max_connections') AS max")).rows).toEqual([
        { max: '32' },
      ]);
    } finally {
      await c.end();
    }
    await runtime.close();
    const wrongOwner = await connectRun(run, 'queue_migrator');
    try {
      await wrongOwner.query('ALTER SCHEMA pgboss RENAME TO "pgBoss"');
    } finally {
      await wrongOwner.end();
    }
    runtime = new Queue(worker.config, worker.credentials, [name]);
    await expect(runtime.start()).rejects.toThrow('compatibility');
    const restore = await connectRun(run, 'queue_migrator');
    try {
      expect(
        (await restore.query("SELECT nspname FROM pg_namespace WHERE lower(nspname)='pgboss'"))
          .rows,
      ).toEqual([{ nspname: 'pgBoss' }]);
      await restore.query('ALTER SCHEMA "pgBoss" RENAME TO pgboss');
      await restore.query('UPDATE pgboss.version SET version=44');
    } finally {
      await restore.end();
    }
    runtime = new Queue(worker.config, worker.credentials, [name]);
    await expect(runtime.start()).rejects.toThrow('compatibility');
    expect(
      () =>
        new Queue(
          { ...worker.config, database: { ...worker.config.database, queueSchema: 'pgboss' } },
          worker.credentials,
          ['bad name'],
        ),
    ).toThrow();
  } finally {
    await runtime?.close();
    await owner?.close();
    await cleanupRun(run);
  }
}, 120000);
