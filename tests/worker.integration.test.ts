import { test, expect } from 'vitest';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { rm, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  provisionRun,
  cleanupRun,
  connectRun,
  runConfiguration,
  allowOwnedPort,
} from '@price-tracker/test-support/node';
import {
  migrate,
  Queue,
  probeWorker as currentProbe,
  ProbeRecord,
  Database,
  claimOutbox,
  insertOutbox,
  queuePublisher,
  publishClaim,
} from '@price-tracker/server';
import { launch, exit, processEnvironment, withEgress } from './support/process.js';
async function probeWorker(file: string, instance: string, repositoryRoot: string) {
  try {
    const record = ProbeRecord.parse(JSON.parse(await readFile(file, 'utf8')));
    allowOwnedPort(record.port);
  } catch {
    /* absent stale record cannot grant an origin */
  }
  return currentProbe(file, instance, repositoryRoot);
}

test('separate tracked worker process, inert harness work, crash/restart and stale probes', async () => {
  const run = await provisionRun(),
    name = 'harness_' + run.runId.replaceAll('-', '');
  let child: Awaited<ReturnType<typeof launch>> | undefined,
    queue: Queue | undefined,
    db: Database | undefined;
  let staleFile: string | undefined;
  try {
    const app = await runConfiguration(run, 'application_migrator');
    await migrate(app.config, app.credentials, resolve('packages/server/migrations'));
    const qm = await runConfiguration(run, 'queue_migrator'),
      owner = new Queue(qm.config, qm.credentials, [name, 'delete_account']);
    try {
      await owner.start();
      await owner.provision();
    } finally {
      await owner.close();
    }
    const worker = await runConfiguration(run, 'worker');
    queue = new Queue(worker.config, worker.credentials, [name]);
    await queue.start();
    db = new Database(worker.config, worker.credentials);
    const provisioner = await connectRun(run, 'provisioner');
    try {
      await provisioner.query(
        'CREATE SCHEMA harness;CREATE TABLE harness.receipts(id uuid PRIMARY KEY)',
      );
      await provisioner.query(
        `GRANT USAGE ON SCHEMA harness TO "${worker.credentials.user}";GRANT SELECT,INSERT ON harness.receipts TO "${worker.credentials.user}"`,
      );
    } finally {
      await provisioner.end();
    }
    child = await launch('apps/worker/dist/index.js', processEnvironment(run, 'worker'));
    if (!child.started.record || !child.started.instance)
      throw new Error('No current-instance record');
    expect(await probeWorker(child.started.record, child.started.instance, process.cwd())).toBe(
      false,
    );
    await exit(child.child);
    const environment = {
      ...processEnvironment(run, 'worker'),
      NODE_OPTIONS: '--import ' + pathToFileURL(resolve('node_modules/tsx/dist/loader.mjs')).href,
    };
    child = await launch('tests/support/worker-child.ts', environment);
    const record = child.started.record,
      instance = child.started.instance;
    if (!record || !instance) throw new Error('No harness instance');
    staleFile = record;
    expect(await probeWorker(record, instance, process.cwd())).toBe(true);
    expect(await probeWorker(record, randomUUID(), process.cwd())).toBe(false);
    const port = ProbeRecord.parse(JSON.parse(await readFile(record, 'utf8'))).port;
    await promisify(execFile)(
      process.execPath,
      ['apps/worker/dist/index.js', 'probe', record, instance],
      { timeout: 10000, windowsHide: true, env: withEgress(process.env, [port]) },
    );
    child.child.kill('SIGKILL');
    await exit(child.child, false);
    expect(await probeWorker(record, instance, process.cwd())).toBe(false);
    expect(await readFile(record, 'utf8')).toBeTruthy();
    const id = randomUUID();
    await db.transaction((tx) =>
      insertOutbox(tx, {
        kind: 'resolve',
        aggregateId: id,
        deduplicationKey: 'wake:' + id,
        payload: {
          schemaVersion: 1,
          workKind: 'resolve',
          recordId: id,
          revision: '1',
          generation: null,
          continuationReference: null,
        },
        notBefore: '2026-10-08T00:00:00.000Z',
        expiresAt: null,
      }),
    );
    const claim = (await claimOutbox(db, randomUUID()))[0];
    if (!claim) throw new Error('No intent');
    expect(await publishClaim(db, claim, queuePublisher(queue, name))).toBe('dispatched');
    child = await launch('tests/support/worker-child.ts', environment);
    if (!child.started.record || !child.started.instance) throw new Error('No successor');
    expect(child.started.instance).not.toBe(instance);
    expect(await probeWorker(record, instance, process.cwd())).toBe(false);
    await expect
      .poll(
        async () =>
          db?.connection(
            async (c) =>
              (
                await c.query('SELECT count(*)::int AS n FROM harness.receipts WHERE id=$1', [
                  claim.id,
                ])
              ).rows[0]?.n,
          ),
        { timeout: 15000, interval: 200 },
      )
      .toBe(1);
    expect((await queue.find(name, claim.id))?.state).toBe('completed');
    expect(await probeWorker(child.started.record, child.started.instance, process.cwd())).toBe(
      true,
    );
    const incompatible = await connectRun(run, 'queue_migrator');
    try {
      await incompatible.query('UPDATE pgboss.version SET version=44');
      expect(await probeWorker(child.started.record, child.started.instance, process.cwd())).toBe(
        false,
      );
      await incompatible.query('UPDATE pgboss.version SET version=45');
    } finally {
      await incompatible.end();
    }
    expect(await exit(child.child)).toBe(0);
    expect(await probeWorker(child.started.record, child.started.instance, process.cwd())).toBe(
      false,
    );
  } finally {
    if (child) await exit(child.child);
    await queue?.close();
    await db?.close();
    if (staleFile) await rm(staleFile, { force: true });
    await cleanupRun(run);
  }
}, 180000);
