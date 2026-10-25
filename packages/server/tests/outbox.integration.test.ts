import { test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import {
  provisionRun,
  cleanupRun,
  connectRun,
  runConfiguration,
} from '@price-tracker/test-support/node';
import { migrate } from '../src/database/migrations/migrate.js';
import { Database } from '../src/database/connection.js';
import { Queue } from '../src/jobs/queue.js';
import {
  insertOutbox,
  claimOutbox,
  finishOutbox,
  publishClaim,
  queuePublisher,
} from '../src/jobs/outbox.js';

test('atomic outbox, races, constraints, generation fencing and uncertain publication', async () => {
  const run = await provisionRun(),
    name = 'harness_' + run.runId.replaceAll('-', '');
  let db: Database | undefined, queue: Queue | undefined;
  try {
    const app = await runConfiguration(run, 'application_migrator');
    await migrate(app.config, app.credentials, resolve('packages/server/migrations'));
    const qm = await runConfiguration(run, 'queue_migrator'),
      owner = new Queue(qm.config, qm.credentials, [name]);
    try {
      await owner.start();
      await owner.provision();
    } finally {
      await owner.close();
    }
    const worker = await runConfiguration(run, 'worker');
    db = new Database(worker.config, worker.credentials);
    const active = db;
    queue = new Queue(worker.config, worker.credentials, [name]);
    await queue.start();
    const publisher = queuePublisher(queue, name);
    const provisioner = await connectRun(run, 'provisioner');
    try {
      await provisioner.query(
        'CREATE SCHEMA harness; CREATE TABLE harness.domain(id uuid PRIMARY KEY)',
      );
      await provisioner.query(
        `GRANT USAGE ON SCHEMA harness TO "${worker.credentials.user}"; GRANT SELECT,INSERT ON harness.domain TO "${worker.credentials.user}"`,
      );
    } finally {
      await provisioner.end();
    }
    const recordId = randomUUID(),
      value = {
        kind: 'resolve' as const,
        aggregateId: recordId,
        deduplicationKey: 'wake:' + recordId,
        payload: {
          schemaVersion: 1 as const,
          workKind: 'resolve' as const,
          recordId,
          revision: '1',
          generation: '1',
          continuationReference: null,
        },
        notBefore: '2026-10-08T00:00:00.000Z',
        expiresAt: null,
      };
    await expect(
      active.transaction(async (tx) => {
        await tx.client.query('INSERT INTO harness.domain VALUES ($1)', [recordId]);
        await insertOutbox(tx, value);
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(
      await active.connection(
        async (c) => (await c.query('SELECT count(*)::int AS n FROM app.outbox_events')).rows,
      ),
    ).toEqual([{ n: 0 }]);
    expect(
      await active.connection(
        async (c) => (await c.query('SELECT count(*)::int AS n FROM harness.domain')).rows,
      ),
    ).toEqual([{ n: 0 }]);
    const [a, b] = await Promise.all([
      active.transaction((tx) => insertOutbox(tx, value)),
      active.transaction((tx) => insertOutbox(tx, value)),
    ]);
    expect(a).toBe(b);
    await expect(
      active.transaction((tx) =>
        insertOutbox(tx, { ...value, payload: { ...value.payload, revision: '2' } }),
      ),
    ).rejects.toThrow('conflict');
    const claimed = await Promise.all([
      claimOutbox(active, randomUUID(), 1, 90000),
      claimOutbox(active, randomUUID(), 1, 90000),
    ]);
    expect(claimed.flat()).toHaveLength(1);
    const old = claimed.flat()[0];
    if (!old) throw new Error('No claim');
    await expect(
      active.connection((c) =>
        c.query(
          'UPDATE app.outbox_events SET payload=payload||\'{"secret":"sentinel"}\'::jsonb WHERE id=$1',
          [old.id],
        ),
      ),
    ).rejects.toThrow();
    await active.connection((c) =>
      c.query(
        "UPDATE app.outbox_events SET lease_expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
        [old.id],
      ),
    );
    const fresh = (await claimOutbox(active, randomUUID(), 1))[0];
    if (!fresh) throw new Error('No successor');
    expect(BigInt(fresh.generation)).toBe(BigInt(old.generation) + 1n);
    expect(await finishOutbox(active, old, randomUUID())).toBe(false);
    // Broker commit succeeds, acknowledgement is lost: durable intent stays claimed.
    expect(
      await publishClaim(active, fresh, {
        send: async (claim) => {
          await publisher.send(claim);
          throw new Error('lost acknowledgement');
        },
        retained: publisher.retained,
      }),
    ).toBe('uncertain');
    expect(
      await active.connection(
        async (c) =>
          (await c.query('SELECT state FROM app.outbox_events WHERE id=$1', [fresh.id])).rows,
      ),
    ).toEqual([{ state: 'claimed' }]);
    expect(await publishClaim(active, fresh, publisher)).toBe('dispatched');
    expect((await queue.fetch(name))[0]?.id).toBe(fresh.id);
    const pending = await active.transaction((tx) =>
      insertOutbox(tx, { ...value, deduplicationKey: 'unknown:' + recordId }),
    );
    const uncertain = (await claimOutbox(active, randomUUID(), 1))[0];
    if (!uncertain) throw new Error('Missing uncertain claim');
    expect(
      await publishClaim(active, uncertain, { send: async () => null, retained: async () => null }),
    ).toBe('uncertain');
    await active.connection((c) =>
      c.query(
        "UPDATE app.outbox_events SET dispatch_count=10,lease_expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
        [pending],
      ),
    );
    expect(await claimOutbox(active, randomUUID())).toEqual([]);
    expect(
      await active.connection(
        async (c) =>
          (await c.query('SELECT state FROM app.outbox_events WHERE id=$1', [pending])).rows,
      ),
    ).toEqual([{ state: 'exhausted' }]);
    const committed = randomUUID();
    await active.transaction(async (tx) => {
      await tx.client.query('INSERT INTO harness.domain VALUES ($1)', [committed]);
      await insertOutbox(tx, {
        ...value,
        aggregateId: committed,
        deduplicationKey: 'committed:' + committed,
        payload: { ...value.payload, recordId: committed },
        expiresAt: '2026-10-08T00:00:01.000Z',
      });
    });
    expect(
      await active.connection(
        async (c) =>
          (await c.query('SELECT id FROM harness.domain WHERE id=$1', [committed])).rowCount,
      ),
    ).toBe(1);
    expect(await claimOutbox(active, randomUUID())).toEqual([]);
    expect(
      await active.connection(
        async (c) =>
          (await c.query('SELECT state FROM app.outbox_events WHERE aggregate_id=$1', [committed]))
            .rows,
      ),
    ).toEqual([{ state: 'cancelled' }]);
    for (const invalid of [
      { ...value.payload, revision: 2 },
      { ...value.payload, generation: '0' },
      { ...value.payload, workKind: 'test' },
      { ...value.payload, recordId: 'bad' },
      { schemaVersion: 1, workKind: 'resolve', recordId },
    ])
      await expect(
        active.connection((c) =>
          c.query('UPDATE app.outbox_events SET payload=$1 WHERE id=$2', [
            JSON.stringify(invalid),
            fresh.id,
          ]),
        ),
      ).rejects.toThrow();
    await expect(
      active.connection((c) =>
        c.query('UPDATE app.outbox_events SET dispatch_count=-1 WHERE id=$1', [fresh.id]),
      ),
    ).rejects.toThrow();
    const migrationOwner = await connectRun(run, 'application_migrator');
    try {
      expect(
        (
          await migrationOwner.query(
            "SELECT count(*)::int AS n FROM pg_constraint WHERE conrelid='app.outbox_events'::regclass AND contype='f'",
          )
        ).rows,
      ).toEqual([{ n: 0 }]);
      expect(
        (
          await migrationOwner.query(
            "SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema='app' AND table_name='outbox_events'",
          )
        ).rows,
      ).toEqual([{ n: 19 }]);
    } finally {
      await migrationOwner.end();
    }
    const mailId = randomUUID(),
      foreignId = randomUUID();
    await active.transaction(async (tx) => {
      for (const [kind, recordId] of [
        ['account_mail', mailId],
        ['resolve', foreignId],
      ] as const)
        await insertOutbox(tx, {
          kind,
          aggregateId: recordId,
          deduplicationKey: 'filtered:' + recordId,
          payload: {
            schemaVersion: 1,
            workKind: kind,
            recordId,
            revision: '1',
            generation: null,
            continuationReference: null,
          },
          notBefore: '2026-10-08T00:00:00.000Z',
          expiresAt: kind === 'resolve' ? '2026-10-09T00:00:00.000Z' : null,
        });
    });
    const filtered = await claimOutbox(active, randomUUID(), 50, 90000, ['account_mail']);
    expect(filtered.map((item) => item.payload.recordId)).toEqual([mailId]);
    expect(
      (
        await active.connection((client) =>
          client.query('SELECT state FROM app.outbox_events WHERE aggregate_id=$1', [foreignId]),
        )
      ).rows,
    ).toEqual([{ state: 'pending' }]);
    await expect(claimOutbox(active, randomUUID(), 1, 90000, [])).rejects.toThrow();
  } finally {
    await queue?.close();
    await db?.close();
    await cleanupRun(run);
  }
}, 120000);
