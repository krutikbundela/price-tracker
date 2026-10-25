import { beforeAll, afterAll, test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile, rm } from 'node:fs/promises';
import type { ChildProcess } from 'node:child_process';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import { ProbeRecord, probeWorker, maintainAccountMail } from '@price-tracker/server';
import { runConfiguration, allowOwnedPort } from '@price-tracker/test-support/node';
import { mailFixture } from '../../../tests/support/mail-fixture.js';
import { ageMailRecovery, ageMailRetry } from '../../../tests/support/mail-clock.js';
import { launch, exit, processEnvironment, withEgress } from '../../../tests/support/process.js';
let fixture: Awaited<ReturnType<typeof mailFixture>>;
beforeAll(async () => {
  fixture = await mailFixture(['crash', 'drain']);
  const cfg = await runConfiguration(fixture.run, 'queue_migrator'),
    base = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('PT_')),
    );
  const result = await promisify(execFile)(
    process.execPath,
    ['node_modules/tsx/dist/cli.mjs', 'scripts/database/commands.ts', 'queue-account-mail'],
    { env: withEgress({ ...base, ...cfg.flags }, [55432]), timeout: 20000, windowsHide: true },
  );
  expect(result.stdout).toContain('no sender enabled');
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});
function transmission(child: ChildProcess): Promise<string> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      child.off('message', message);
      child.off('exit', failed);
    };
    const failed = () => {
      cleanup();
      reject(new Error('Owned mail worker exited before transmission'));
    };
    const message = (value: unknown) => {
      const parsed = z
        .strictObject({
          type: z.literal('transmission'),
          fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .safeParse(value);
      if (parsed.success) {
        cleanup();
        resolve(parsed.data.fingerprint);
      }
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Owned mail transmission deadline'));
    }, 15000);
    child.on('message', message);
    child.once('exit', failed);
  });
}
async function start(mode: 'hold' | 'accept') {
  return launch(
    'tests/support/mail-worker-child.ts',
    {
      ...processEnvironment(fixture.run, 'worker'),
      ...fixture.environment('worker'),
      NODE_OPTIONS: '--import ' + pathToFileURL(resolve('node_modules/tsx/dist/loader.mjs')).href,
    },
    [mode],
  );
}
async function probe(file: string, instance: string) {
  const record = ProbeRecord.parse(JSON.parse(await readFile(file, 'utf8')));
  allowOwnedPort(record.port);
  const response = await fetch('http://127.0.0.1:' + record.port + '/probe', {
    headers: { 'X-PT-Probe': record.nonce },
    signal: AbortSignal.timeout(3000),
  });
  expect(await response.json()).toEqual({ instance, pid: record.pid, ready: false });
}
async function removeStale(file: string) {
  const name = relative(resolve(fixture.directory), resolve(file));
  if (!/^worker-[a-f0-9-]{36}\.json$/.test(name)) throw new Error('Unowned stale probe path');
  await rm(file, { force: true });
}

test('actual worker crash and restart preserve one challenge, uncertain attempt and identical retry through outbox/broker', async () => {
  const data = await fixture.create('crash'),
    expected = createHash('sha256').update(JSON.stringify(data.body)).digest('hex');
  let child: Awaited<ReturnType<typeof start>> | undefined, stale: string | undefined;
  try {
    child = await start('hold');
    const file = child.started.record,
      instance = child.started.instance;
    if (!file || !instance) throw new Error('Missing current-instance record');
    await probe(file, instance);
    stale = file;
    const first = transmission(child.child);
    child.child.send('go');
    expect(await first).toBe(expected);
    child.child.kill('SIGKILL');
    await exit(child.child, false);
    child = undefined;
    expect(await probeWorker(file, instance, process.cwd())).toBe(false);
    expect(
      (
        await fixture.owner.query(
          'SELECT outcome,started_at IS NOT NULL AS started FROM app.account_message_attempts WHERE delivery_id=$1',
          [data.delivery.id],
        )
      ).rows[0],
    ).toEqual({ outcome: 'authorized', started: true });
    // Before saved deadlines/lease expire there can be no replacement submission.
    await maintainAccountMail(fixture.workerDb, 20, () => 0);
    expect(
      (
        await fixture.owner.query(
          'SELECT state,attempt_count FROM app.account_message_deliveries WHERE id=$1',
          [data.delivery.id],
        )
      ).rows[0],
    ).toEqual({ state: 'in_progress', attempt_count: 1 });
    await ageMailRecovery(fixture.owner, data.delivery.id, 46);
    await maintainAccountMail(fixture.workerDb, 20, () => 0);
    expect(
      (
        await fixture.owner.query(
          'SELECT outcome,retry_not_before IS NOT NULL AS retry FROM app.account_message_attempts WHERE delivery_id=$1',
          [data.delivery.id],
        )
      ).rows[0],
    ).toEqual({ outcome: 'uncertain', retry: true });
    await ageMailRetry(fixture.owner, data.delivery.id, 31);
    await fixture.owner.query(
      "UPDATE app.outbox_events SET not_before=not_before-interval '31 seconds' WHERE kind='account_mail' AND aggregate_id=$1 AND state='pending'",
      [data.delivery.id],
    );
    child = await start('accept');
    expect(child.started.instance).not.toBe(instance);
    const second = transmission(child.child);
    child.child.send('go');
    expect(await second).toBe(expected);
    await expect
      .poll(
        async () =>
          (
            await fixture.owner.query(
              'SELECT state FROM app.account_message_deliveries WHERE id=$1',
              [data.delivery.id],
            )
          ).rows[0]?.state,
        { timeout: 10000, interval: 100 },
      )
      .toBe('provider_accepted');
    expect(
      (
        await fixture.owner.query(
          'SELECT outcome FROM app.account_message_attempts WHERE delivery_id=$1 ORDER BY attempt_number',
          [data.delivery.id],
        )
      ).rows.map((a) => a.outcome),
    ).toEqual(['uncertain', 'provider_accepted']);
    expect(
      (
        await fixture.owner.query(
          'SELECT count(*)::int AS n FROM app.auth_challenges WHERE user_id=$1',
          [data.delivery.user_id],
        )
      ).rows[0]?.n,
    ).toBe(1);
    const job = (
      await fixture.owner.query(
        "SELECT queue_job_reference FROM app.outbox_events WHERE kind='account_mail' AND aggregate_id=$1 AND state='dispatched' ORDER BY updated_at DESC,id DESC LIMIT 1",
        [data.delivery.id],
      )
    ).rows[0]?.queue_job_reference;
    expect(job).toBeTruthy();
    await expect
      .poll(
        async () =>
          fixture.workerDb.connection(
            async (client) =>
              (await client.query('SELECT state FROM pgboss.job WHERE id=$1', [job])).rows[0]
                ?.state,
          ),
        { timeout: 10000, interval: 100 },
      )
      .toBe('completed');
    expect(await exit(child.child)).toBe(0);
    child = undefined;
  } finally {
    if (child) await exit(child.child);
    if (stale) await removeStale(stale);
  }
});

test('actual worker drain aborts stalled synthetic transmission and retains an uncertain attempt without secret output', async () => {
  const data = await fixture.create('drain');
  let child: Awaited<ReturnType<typeof start>> | undefined;
  try {
    child = await start('hold');
    const packet = transmission(child.child);
    child.child.send('go');
    expect(await packet).toBe(createHash('sha256').update(JSON.stringify(data.body)).digest('hex'));
    const started = performance.now();
    expect(await exit(child.child)).toBe(0);
    expect(performance.now() - started).toBeLessThan(5000);
    child = undefined;
    expect(
      (
        await fixture.owner.query(
          'SELECT outcome FROM app.account_message_attempts WHERE delivery_id=$1',
          [data.delivery.id],
        )
      ).rows[0]?.outcome,
    ).toBe('uncertain');
    expect(
      (
        await fixture.owner.query(
          'SELECT state,payload_ciphertext IS NOT NULL AS retained,attempt_count FROM app.account_message_deliveries WHERE id=$1',
          [data.delivery.id],
        )
      ).rows[0],
    ).toEqual({ state: 'uncertain', retained: true, attempt_count: 1 });
  } finally {
    if (child) await exit(child.child);
  }
});
