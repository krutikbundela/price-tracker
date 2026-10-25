import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve, join } from 'node:path';
import { writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  runConfiguration,
  type TestRun,
  privateRoot,
} from '@price-tracker/test-support/node';
import {
  migrate,
  AccountMailPolicy,
  provisionMailRoute,
  SmtpMailTransport,
} from '@price-tracker/server';
import type { Client } from 'pg';
import { withEgress } from '../../../tests/support/process.js';
let run: TestRun, owner: Client, worker: Client;
beforeAll(async () => {
  run = await provisionRun();
  const cfg = await runConfiguration(run, 'application_migrator');
  await migrate(cfg.config, cfg.credentials, resolve('packages/server/migrations'));
  owner = await connectRun(run, 'application_migrator');
  worker = await connectRun(run, 'worker');
}, 120000);
afterAll(async () => {
  await worker?.end();
  await owner?.end();
  if (run) await cleanupRun(run);
});
test('explicit SMTP provisioning preserves a stable two-slot guard and refuses implicit policy reset', async () => {
  const cfg = await runConfiguration(run, 'application_migrator'),
    definition = {
      schemaVersion: 1,
      environment: cfg.config.environment,
      deploymentId: cfg.config.deploymentId,
      configRevision: cfg.config.configRevision,
      policyVersion: 'synthetic-mail-v1',
      enabled: true,
      windowSeconds: 3600,
      limitUnits: 3,
    };
  const policy = new AccountMailPolicy(definition);
  await provisionMailRoute(cfg.config, cfg.credentials, policy);
  await provisionMailRoute(cfg.config, cfg.credentials, policy);
  const before = (
    await owner.query(
      "SELECT id,policy_version,limit_units::text FROM app.resource_admission_state WHERE resource_kind='smtp'",
    )
  ).rows;
  expect(before).toHaveLength(1);
  expect(before[0]?.limit_units).toBe('3');
  expect(
    (
      await worker.query(
        'SELECT slot_number,claim_generation::text,operation_id FROM app.resource_permits ORDER BY slot_number',
      )
    ).rows,
  ).toEqual([
    { slot_number: 1, claim_generation: '0', operation_id: null },
    { slot_number: 2, claim_generation: '0', operation_id: null },
  ]);
  await expect(
    provisionMailRoute(
      cfg.config,
      cfg.credentials,
      new AccountMailPolicy({ ...definition, policyVersion: 'synthetic-mail-v2', limitUnits: 30 }),
    ),
  ).rejects.toThrow('unavailable');
  expect(
    (
      await owner.query(
        "SELECT id,policy_version,limit_units::text FROM app.resource_admission_state WHERE resource_kind='smtp'",
      )
    ).rows,
  ).toEqual(before);
});
test('worker can lock narrowly and disable a route but cannot edit account authority, secrets, quotas or slot identities', async () => {
  expect(
    (await worker.query('SELECT * FROM app.auth_mail_context($1)', [randomUUID()])).rows,
  ).toEqual([]);
  for (const sql of [
    "UPDATE app.users SET status='active' WHERE false",
    'SELECT candidate_password_phc FROM app.auth_challenges WHERE false',
    'SELECT password_phc FROM app.password_credentials WHERE false',
    'UPDATE app.account_message_attempts SET attempt_number=1 WHERE false',
    'UPDATE app.resource_admission_state SET limit_units=10000 WHERE false',
    'UPDATE app.resource_permits SET slot_number=3 WHERE false',
  ])
    await expect(worker.query(sql)).rejects.toMatchObject({ code: '42501' });
  const id = (
    await owner.query("SELECT id FROM app.resource_admission_state WHERE resource_kind='smtp'")
  ).rows[0]?.id;
  expect(id).toBeTruthy();
  await worker.query('SELECT app.auth_mail_disable_route($1)', [id]);
  expect(
    (await owner.query('SELECT enabled FROM app.resource_admission_state WHERE id=$1', [id]))
      .rows[0]?.enabled,
  ).toBe(false);
  const api = await connectRun(run, 'api');
  const runtime = await runConfiguration(run, 'worker');
  await expect(SmtpMailTransport.load('not-a-file', process.cwd(), runtime)).rejects.toThrow(
    'SMTP capability unavailable',
  );
  try {
    await expect(
      api.query('UPDATE app.account_message_attempts SET outcome=outcome WHERE false'),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      api.query('INSERT INTO app.account_message_attempts(id) VALUES(gen_random_uuid())'),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      api.query('SELECT * FROM app.auth_mail_context($1)', [randomUUID()]),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      worker.query('INSERT INTO app.account_message_deliveries(id) VALUES(gen_random_uuid())'),
    ).rejects.toMatchObject({ code: '42501' });
  } finally {
    await api.end();
  }
});
test('resource constraints reject null quota bounds, contradictory permits and invalid reservation facts', async () => {
  for (const values of [
    { kind: 'rolling', seconds: null, limit: 1 },
    { kind: 'rolling', seconds: 60, limit: null },
    { kind: 'fixed', seconds: null, limit: null },
  ])
    await expect(
      owner.query(
        "INSERT INTO app.resource_admission_state(id,resource_kind,resource_key,policy_version,window_kind,window_seconds,limit_units) VALUES($1,'smtp',$2,'synthetic',$3,$4,$5)",
        [randomUUID(), randomUUID(), values.kind, values.seconds, values.limit],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  const id = (
    await owner.query("SELECT id FROM app.resource_admission_state WHERE resource_kind='smtp'")
  ).rows[0]?.id;
  await expect(
    owner.query(
      'UPDATE app.resource_permits SET operation_id=$2 WHERE resource_state_id=$1 AND slot_number=1',
      [id, randomUUID()],
    ),
  ).rejects.toMatchObject({ code: '23514' });
  await expect(
    owner.query(
      "INSERT INTO app.quota_reservations(id,resource_state_id,operation_id,attempt_id,request_index,units,reserved_at,counts_until,transmission_deadline) VALUES($1,$2,$3,$4,1,0,clock_timestamp(),clock_timestamp()+interval '1 hour',clock_timestamp()+interval '20 seconds')",
      [randomUUID(), id, randomUUID(), randomUUID()],
    ),
  ).rejects.toMatchObject({ code: '23514' });
});

test('explicit route CLI rechecks protected target/role and cannot implicitly reenable the disabled route', async () => {
  const cfg = await runConfiguration(run, 'application_migrator'),
    api = await runConfiguration(run, 'api'),
    file = join(privateRoot(), 'runs', run.runId, 'mail-cli-policy.json');
  await writeFile(
    file,
    JSON.stringify({
      schemaVersion: 1,
      environment: cfg.config.environment,
      deploymentId: cfg.config.deploymentId,
      configRevision: cfg.config.configRevision,
      policyVersion: 'synthetic-mail-v1',
      enabled: false,
      windowSeconds: 3600,
      limitUnits: 3,
    }),
    { flag: 'wx', mode: 0o600 },
  );
  const base = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('PT_')),
    ),
    args = ['node_modules/tsx/dist/cli.mjs', 'scripts/database/commands.ts', 'mail-route', file];
  try {
    const result = await promisify(execFile)(process.execPath, args, {
      env: withEgress({ ...base, ...cfg.flags }, [55432]),
      timeout: 20000,
      windowsHide: true,
    });
    expect(result.stdout).toContain('no message sent');
    await expect(
      promisify(execFile)(process.execPath, args, {
        env: withEgress({ ...base, ...api.flags }, [55432]),
        timeout: 20000,
        windowsHide: true,
      }),
    ).rejects.toMatchObject({ code: 2 });
    expect(
      (
        await owner.query(
          "SELECT enabled FROM app.resource_admission_state WHERE resource_kind='smtp'",
        )
      ).rows,
    ).toEqual([{ enabled: false }]);
  } finally {
    await rm(file, { force: true });
  }
});
