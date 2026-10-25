import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, relative, isAbsolute } from 'node:path';
import assert from 'node:assert/strict';
import type { Client } from 'pg';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  runConfiguration,
} from '@price-tracker/test-support/node';
import { migrate } from '../src/database/migrations/migrate.js';
import { Database } from '../src/database/connection.js';
import { withAuthScope, type AuthScope } from '../src/modules/auth/persistence.js';
import { readMigrationFiles } from 'drizzle-orm/migrator';

const tables = [
  'users',
  'password_credentials',
  'user_preferences',
  'sessions',
  'session_tokens',
  'session_rotation_replays',
  'browser_auth_contexts',
  'preauth_contexts',
  'auth_challenges',
  'auth_proof_attempts',
  'reauth_grants',
  'auth_attempt_buckets',
  'auth_bucket_aliases',
  'auth_attempt_events',
  'account_message_deliveries',
  'account_message_attempts',
  'api_idempotency_records',
  'audit_events',
  'deletion_requests',
  'crypto_key_versions',
  'key_rotation_controls',
  'crypto_nonce_reservations',
].sort();
type Row = Record<string, string | number | boolean | Date | Buffer | object | null>;
let run: Awaited<ReturnType<typeof provisionRun>>, owner: Client, db: Database, copy: string;
const a = randomUUID(),
  b = randomUUID(),
  family = randomUUID(),
  challenge = randomUUID(),
  delivery = randomUUID();
const created = '2026-10-24T00:00:00.000Z',
  digest = (n: number) => Buffer.alloc(32, n);
const safe = {
  schemaVersion: 1,
  reasonCode: 'synthetic_check',
  status: null,
  version: null,
  reference: null,
  correlationId: null,
  outcome: null,
  diagnosticCodes: [],
  httpStatus: null,
};
function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('Expected synthetic fixture');
  return value;
}
async function insert(table: string, row: Row, client = owner) {
  assert.ok(tables.includes(table) || table === 'outbox_events');
  const keys = Object.keys(row);
  assert.ok(keys.every((k) => /^[a-z_]+$/.test(k)));
  await client.query(
    `INSERT INTO app.${table}(${keys.join(',')}) VALUES (${keys.map((_, i) => '$' + (i + 1))})`,
    Object.values(row),
  );
}
async function rejects(table: string, row: Row, code = '23514', constraint?: string) {
  await expect(insert(table, row)).rejects.toMatchObject({
    code,
    ...(constraint ? { constraint } : {}),
  });
}
const user = (id: string, email: string): Row => ({
  id,
  email_address: email,
  canonical_email: email,
  created_at: created,
});
const session = (id: string, userId = a): Row => ({
  id,
  user_id: userId,
  transport: 'native',
  security_epoch: '1',
  issued_at: created,
  absolute_expires_at: '2026-11-23T00:00:00.000Z',
  idle_expires_at: '2026-10-31T00:00:00.000Z',
  last_used_at: created,
});
const realChallenge = (id: string, userId = a): Row => ({
  id,
  user_id: userId,
  flow_key_id: 'flow',
  flow_digest: digest(3),
  purpose: 'registration',
  state: 'issued',
  security_epoch: '1',
  account_revision: '1',
  code_key_id: 'code',
  code_digest: digest(4),
  candidate_password_phc: 'synthetic-phc-not-credentials',
  password_policy_version: 'synthetic_v1',
  blocklist_version: 'synthetic_v1',
  issued_at: created,
  expires_at: '2026-10-24T00:10:00.000Z',
});
beforeAll(async () => {
  run = await provisionRun();
  copy = await mkdtemp(join(tmpdir(), 'pt-auth-upgrade-'));
  const folder = resolve('packages/server/migrations');
  await cp(folder, copy, { recursive: true });
  const journal = JSON.parse(await readFile(join(copy, 'meta/_journal.json'), 'utf8')) as {
    entries: unknown[];
  };
  const completeEntries = [...journal.entries];
  journal.entries = journal.entries.slice(0, 2);
  await writeFile(join(copy, 'meta/_journal.json'), JSON.stringify(journal));
  const loaded = await runConfiguration(run, 'application_migrator');
  expect(await migrate(loaded.config, loaded.credentials, copy)).toBe(2);
  owner = await connectRun(run, 'application_migrator');
  await insert('outbox_events', {
    id: randomUUID(),
    kind: 'account_mail',
    aggregate_id: a,
    deduplication_key: 'p03-upgrade-synthetic',
    payload: {
      schemaVersion: 1,
      workKind: 'account_mail',
      recordId: a,
      revision: '1',
      generation: null,
      continuationReference: null,
    },
    not_before: created,
  });
  journal.entries = completeEntries;
  await writeFile(join(copy, 'meta/_journal.json'), JSON.stringify(journal));
  const proposed = join(copy, '0002_auth_persistence.sql');
  await writeFile(
    proposed,
    (await readFile(proposed, 'utf8')) +
      '\n--> statement-breakpoint\nSELECT app.deliberate_missing_function();\n',
  );
  await expect(migrate(loaded.config, loaded.credentials, copy)).rejects.toMatchObject({
    code: '42883',
  });
  expect(
    (await owner.query("SELECT to_regclass('app.users') IS NULL AS absent")).rows[0].absent,
  ).toBe(true);
  expect(
    (await owner.query('SELECT count(*)::int AS n FROM app.__drizzle_migrations')).rows[0].n,
  ).toBe(2);
  expect(await migrate(loaded.config, loaded.credentials, folder)).toBe(
    readMigrationFiles({ migrationsFolder: folder }).length - 2,
  );
  expect(await migrate(loaded.config, loaded.credentials, folder)).toBe(0);
  const cfg = await runConfiguration(run, 'api');
  db = new Database(cfg.config, cfg.credentials);
  console.info('Auth persistence isolated target', {
    runId: run.runId,
    database: run.database,
    clusterId: run.clusterId,
    postgres: (await owner.query("SELECT current_setting('server_version') AS version")).rows[0]
      .version,
  });
  await insert('users', user(a, 'alpha@example.invalid'));
  await insert('users', user(b, 'beta@example.invalid'));
  for (const [i, key] of [
    'aes',
    'flow',
    'code',
    'token',
    'operation',
    'context',
    'grant',
  ].entries())
    await insert('crypto_key_versions', {
      key_id: key,
      algorithm: key === 'aes' ? 'aes_256_gcm' : 'hmac_sha256',
      purpose: key,
      material_fingerprint: digest(i + 10),
      state: 'write',
      environment_scope: 'test',
    });
  await insert('sessions', session(family));
  await insert('auth_challenges', realChallenge(challenge));
  await insert('account_message_deliveries', {
    id: delivery,
    user_id: a,
    challenge_id: challenge,
    message_identity: randomUUID(),
    purpose: 'registration',
    not_before: created,
    expires_at: '2026-10-24T00:10:00.000Z',
    account_revision: '1',
    security_epoch: '1',
  });
}, 120000);
afterAll(async () => {
  if (db) await db.close();
  if (owner) await owner.end();
  if (run) await cleanupRun(run);
  if (copy) {
    const path = relative(resolve(tmpdir()), resolve(copy));
    assert.ok(!isAbsolute(path) && path.startsWith('pt-auth-upgrade-') && !path.includes('..'));
    await rm(copy, { recursive: true, force: true });
  }
});

test('upgrade preserves the22 auth/core tables and adds only the three owned SMTP resource guards', async () => {
  const result = await owner.query<{ tablename: string }>(
    "SELECT tablename FROM pg_tables WHERE schemaname='app' ORDER BY tablename",
  );
  expect(result.rows.map((r) => r.tablename)).toEqual(
    [
      '__drizzle_migrations',
      'outbox_events',
      ...tables,
      'resource_admission_state',
      'quota_reservations',
      'resource_permits',
    ].sort(),
  );
  expect(
    (
      await owner.query(
        "SELECT count(*)::int AS n FROM app.outbox_events WHERE deduplication_key='p03-upgrade-synthetic'",
      )
    ).rows[0].n,
  ).toBe(1);
  const references = await owner.query<{ name: string; update: string; delete: string }>(
    `SELECT conname AS name,confupdtype AS update,confdeltype AS delete FROM pg_constraint
     WHERE connamespace='app'::regnamespace AND contype='f'`,
  );
  expect(references.rows.length).toBeGreaterThan(40);
  for (const row of references.rows) {
    expect(row.update).toBe('r');
    expect(row.delete).toBe(row.name.startsWith('fk_audit_events_') ? 'n' : 'r');
  }
  const uncovered = await owner.query(`SELECT conname FROM pg_constraint c
    WHERE connamespace='app'::regnamespace AND contype='f' AND NOT EXISTS(
      SELECT 1 FROM pg_index i WHERE i.indrelid=c.conrelid AND i.indpred IS NULL
      AND (i.indkey::smallint[])[0:array_length(c.conkey,1)-1]=c.conkey)`);
  expect(uncovered.rows).toEqual([]);
});
test('canonical identity serializes concurrent inserts, reserves pending identity and allows minimized tombstones', async () => {
  const other = await connectRun(run, 'application_migrator');
  try {
    const row = user(randomUUID(), 'race@example.invalid');
    const results = await Promise.allSettled([
      insert('users', row),
      insert('users', { ...row, id: randomUUID() }, other),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect(
      (results.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason,
    ).toMatchObject({ code: '23505', constraint: 'uq_users_email' });
  } finally {
    await other.end();
  }
  await rejects('users', {
    ...user(randomUUID(), 'bad@example.invalid'),
    canonical_email: 'BAD@example.invalid',
  });
  await rejects('users', { ...user(randomUUID(), 'active@example.invalid'), status: 'active' });
  await rejects('users', {
    ...user(randomUUID(), 'effect@example.invalid'),
    external_effects_enabled: true,
  });
  await rejects('users', { ...user(randomUUID(), 'deleted@example.invalid'), status: 'deleted' });
  await rejects('users', { ...user(randomUUID(), 'é@example.invalid') });
  await insert('users', { id: randomUUID(), status: 'deleted' });
  await insert('users', { id: randomUUID(), status: 'deleted' });
  await rejects('users', { id: randomUUID(), status: 'unsupported' });
});
test('families, owned token references, consumption and exact elapsed deadlines reject invalid records', async () => {
  // Idle and absolute validity are independent gates. Seven days after a late
  // foreground use may exceed the original absolute deadline, which never moves.
  await insert('sessions', {
    ...session(randomUUID()),
    last_used_at: '2026-11-22T00:00:00.000Z',
    idle_expires_at: '2026-11-29T00:00:00.000Z',
  });
  await rejects('sessions', {
    ...session(randomUUID()),
    absolute_expires_at: '2026-11-22T00:00:00.000Z',
  });
  await rejects('sessions', { ...session(randomUUID()), browser_context_id: randomUUID() });
  const token: Row = {
    id: randomUUID(),
    user_id: a,
    session_id: family,
    kind: 'renewal',
    transport: 'native',
    digest_key_id: 'token',
    token_digest: digest(33),
    rotation_version: '1',
    state: 'current',
    issued_at: created,
    expires_at: '2026-10-31T00:00:00.000Z',
  };
  await rejects('session_tokens', { ...token, user_id: b }, '23503', 'fk_session_tokens_session');
  await rejects('session_tokens', { ...token, token_digest: Buffer.alloc(31) });
  await rejects('session_tokens', { ...token, state: 'consumed' });
  await rejects('session_tokens', { ...token, kind: 'access' });
  await insert('session_tokens', token);
  await rejects(
    'session_tokens',
    { ...token, id: randomUUID(), token_digest: digest(34), rotation_version: '2' },
    '23505',
    'uq_session_tokens_current_kind',
  );
  await owner.query("SET TIME ZONE 'America/New_York'");
  try {
    await insert('sessions', {
      ...session(randomUUID()),
      issued_at: '2026-10-24T00:00:00.000Z',
      last_used_at: created,
    });
  } finally {
    await owner.query("SET TIME ZONE 'UTC'");
  }
  await rejects(
    'browser_auth_contexts',
    {
      id: randomUUID(),
      digest_key_id: 'context',
      context_digest: digest(39),
      created_at: created,
      expires_at: '2026-11-23T00:00:00.000Z',
      current_session_id: family,
      current_user_id: b,
    },
    '23503',
  );
  await rejects('browser_auth_contexts', {
    id: randomUUID(),
    digest_key_id: 'context',
    context_digest: digest(39),
    created_at: created,
    expires_at: '2026-11-23T00:00:00.000Z',
    current_session_id: family,
  });
});
test('proof, preferences, grant, abuse and deletion constraints fail closed', async () => {
  await rejects('user_preferences', { user_id: a, quiet_hours_enabled: true });
  await rejects('user_preferences', {
    user_id: a,
    quiet_hours_enabled: true,
    quiet_start_minute: 60,
    quiet_end_minute: 60,
  });
  await insert('user_preferences', {
    user_id: a,
    quiet_hours_enabled: true,
    quiet_start_minute: 1380,
    quiet_end_minute: 420,
  });
  await rejects('auth_challenges', {
    ...realChallenge(randomUUID()),
    flow_digest: digest(40),
    state: 'decoy',
  });
  await rejects('auth_challenges', {
    ...realChallenge(randomUUID()),
    flow_digest: digest(41),
    candidate_password_phc: null,
  });
  await rejects('auth_challenges', {
    ...realChallenge(randomUUID()),
    flow_digest: digest(42),
    state: 'consumed',
  });
  const proof: Row = {
    id: randomUUID(),
    challenge_id: challenge,
    attempt_number: 5,
    reservation_state: 'admitted',
    account_revision: '1',
    security_epoch: '1',
    admitted_at: created,
    expires_at: '2026-10-24T00:10:00.000Z',
  };
  await insert('auth_proof_attempts', proof);
  await rejects('auth_proof_attempts', { ...proof, id: randomUUID() }, '23505');
  await rejects('auth_proof_attempts', { ...proof, id: randomUUID(), attempt_number: 6 });
  const grant: Row = {
    id: randomUUID(),
    user_id: a,
    session_id: family,
    digest_key_id: 'grant',
    grant_digest: digest(43),
    security_epoch: '1',
    action: 'account_delete',
    issued_at: created,
    expires_at: '2026-10-24T00:05:00.000Z',
  };
  await insert('reauth_grants', grant);
  await rejects('reauth_grants', {
    ...grant,
    id: randomUUID(),
    grant_digest: digest(44),
    bound_record_id: a,
  });
  await rejects('auth_attempt_buckets', {
    id: randomUUID(),
    policy_key: 'login',
    scope_kind: 'email',
    window_seconds: 0,
    limit_count: 1,
    last_activity_at: created,
  });
  await rejects('deletion_requests', {
    id: randomUUID(),
    user_id: a,
    request_operation_id: randomUUID(),
    state: 'completed',
    requested_at: created,
    effects_closed_at: created,
    cleanup_stage: 'not_verified',
  });
});
test('encrypted payload completeness rejects every missing field, wrong sizes and unallocated nonces', async () => {
  const nonce = Buffer.alloc(12, 1);
  await insert('crypto_nonce_reservations', {
    key_id: 'aes',
    nonce,
    purpose: 'aes',
    binding_reference: delivery,
  });
  await rejects(
    'crypto_nonce_reservations',
    { key_id: 'aes', nonce, purpose: 'aes', binding_reference: delivery },
    '23505',
  );
  await rejects(
    'crypto_nonce_reservations',
    { key_id: 'flow', nonce: Buffer.alloc(12, 2), purpose: 'aes', binding_reference: delivery },
    '23503',
  );
  const payload = {
    payload_crypto_version: 1,
    payload_key_id: 'aes',
    payload_nonce: nonce,
    payload_ciphertext: Buffer.from('synthetic-inert-ciphertext'),
    payload_tag: Buffer.alloc(16),
    payload_envelope_revision: '1',
  };
  const keys = Object.keys(payload);
  for (const missing of keys) {
    await expect(
      owner.query(
        `UPDATE app.account_message_deliveries SET ${keys.map((k, i) => k + '=$' + (i + 1))} WHERE id=$7`,
        [...keys.map((k) => (k === missing ? null : payload[k as keyof typeof payload])), delivery],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  }
  await owner.query(
    `UPDATE app.account_message_deliveries SET ${keys.map((k, i) => k + '=$' + (i + 1))} WHERE id=$7`,
    [...Object.values(payload), delivery],
  );
  await expect(
    owner.query('UPDATE app.account_message_deliveries SET payload_nonce=$1 WHERE id=$2', [
      Buffer.alloc(12, 3),
      delivery,
    ]),
  ).rejects.toMatchObject({ code: '23503' });
  await expect(
    owner.query('UPDATE app.account_message_deliveries SET payload_ciphertext=$1 WHERE id=$2', [
      Buffer.alloc(8193),
      delivery,
    ]),
  ).rejects.toMatchObject({ code: '23514' });
  await owner.query(
    `UPDATE app.account_message_deliveries SET ${keys.map((k) => k + '=NULL')} WHERE id=$1`,
    [delivery],
  );
});
test('mail ownership, attempt budgets and claim pairs are constrained independently of provider outcomes', async () => {
  // Update the existing record so the one-mail-per-challenge unique key cannot
  // mask the independent composite ownership constraint under test.
  await expect(
    owner.query('UPDATE app.account_message_deliveries SET user_id=$1 WHERE id=$2', [b, delivery]),
  ).rejects.toMatchObject({ code: '23503', constraint: 'fk_account_message_deliveries_challenge' });
  await expect(
    owner.query('UPDATE app.account_message_deliveries SET claim_owner=$1 WHERE id=$2', [
      randomUUID(),
      delivery,
    ]),
  ).rejects.toMatchObject({ code: '23514' });
  const attempt: Row = {
    id: randomUUID(),
    user_id: a,
    delivery_id: delivery,
    attempt_number: 3,
    claim_generation: '0',
    authorized_at: created,
    start_deadline: '2026-10-24T00:00:02.000Z',
    send_deadline: '2026-10-24T00:00:20.000Z',
    outcome: 'uncertain',
  };
  await insert('account_message_attempts', attempt);
  await rejects('account_message_attempts', { ...attempt, id: randomUUID(), attempt_number: 4 });
  await rejects('account_message_attempts', {
    ...attempt,
    id: randomUUID(),
    attempt_number: 2,
    start_deadline: '2026-10-24T00:00:02.001Z',
  });
  await expect(
    owner.query(
      "UPDATE app.outbox_events SET claim_owner=$1 WHERE deduplication_key='p03-upgrade-synthetic'",
      [randomUUID()],
    ),
  ).rejects.toMatchObject({ code: '23514' });
});

test('replay references bind every token to its exact family and owner with a fixed 60-second window', async () => {
  const old = required(
    (
      await owner.query<{ id: string }>('SELECT id FROM app.session_tokens WHERE session_id=$1', [
        family,
      ])
    ).rows[0],
  ).id;
  await owner.query(
    "UPDATE app.session_tokens SET state='consumed',consumed_at=$1,consumed_operation_digest=$2 WHERE id=$3",
    [created, digest(70), old],
  );
  const access = randomUUID(),
    renewal = randomUUID(),
    otherFamily = randomUUID(),
    otherToken = randomUUID();
  for (const [id, kind, hash] of [
    [access, 'access', 71],
    [renewal, 'renewal', 72],
  ] as const)
    await insert('session_tokens', {
      id,
      user_id: a,
      session_id: family,
      kind,
      transport: 'native',
      digest_key_id: 'token',
      token_digest: digest(hash),
      rotation_version: '2',
      state: 'current',
      issued_at: created,
      expires_at: '2026-10-24T00:15:00.000Z',
    });
  await insert('sessions', session(otherFamily));
  await insert('session_tokens', {
    id: otherToken,
    user_id: a,
    session_id: otherFamily,
    kind: 'renewal',
    transport: 'native',
    digest_key_id: 'token',
    token_digest: digest(73),
    rotation_version: '1',
    state: 'current',
    issued_at: created,
    expires_at: '2026-10-24T00:15:00.000Z',
  });
  const replay: Row = {
    id: randomUUID(),
    user_id: a,
    session_id: family,
    rotation_version: '2',
    operation_digest: digest(74),
    operation_key_id: 'operation',
    old_renewal_token_id: old,
    replacement_access_token_id: access,
    replacement_renewal_token_id: renewal,
    committed_at: created,
    replay_expires_at: '2026-10-24T00:01:00.000Z',
  };
  await rejects(
    'session_rotation_replays',
    { ...replay, old_renewal_token_id: otherToken },
    '23503',
    'fk_session_rotation_replays_old_renewal',
  );
  await rejects('session_rotation_replays', {
    ...replay,
    replay_expires_at: '2026-10-24T00:01:00.001Z',
  });
  await insert('session_rotation_replays', replay);
  await rejects('session_rotation_replays', { ...replay, id: randomUUID() }, '23505');
});

test('competing browser replacements lock contexts before both accounts and sort their shared account set', async () => {
  const contexts = [randomUUID(), randomUUID()],
    families = [randomUUID(), randomUUID()];
  for (const [i, account] of [a, b].entries()) {
    const ctx = required(contexts[i]),
      id = required(families[i]);
    await insert('browser_auth_contexts', {
      id: ctx,
      digest_key_id: 'context',
      context_digest: digest(80 + i),
      created_at: created,
      expires_at: '2026-11-23T00:00:00.000Z',
    });
    await insert('sessions', {
      ...session(id, account),
      transport: 'web',
      browser_context_id: ctx,
    });
    await owner.query(
      'UPDATE app.browser_auth_contexts SET current_user_id=$1,current_session_id=$2 WHERE id=$3',
      [account, id, ctx],
    );
  }
  const blocker = await connectRun(run, 'application_migrator');
  let pending: Promise<unknown> | undefined;
  try {
    // Warm both bounded pool connections before holding the SQL barrier. A cold
    // SCRAM connection on this low-memory host is not evidence about lock order.
    let count = 0;
    let ready!: () => void, release!: () => void;
    const both = new Promise<void>((resolve) => {
      ready = resolve;
    });
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const warming = Promise.all(
      [0, 1].map(() =>
        db.connection(async () => {
          if (++count === 2) ready();
          await gate;
        }),
      ),
    );
    try {
      await Promise.race([both, warming]);
    } finally {
      release();
    }
    await warming;
    await blocker.query('BEGIN');
    await blocker.query('SELECT id FROM app.users WHERE id=$1 FOR UPDATE', [[a, b].sort()[0]]);
    pending = Promise.all(
      contexts.map((ctx, i) =>
        withAuthScope(
          db,
          { browserContextId: ctx, accountIds: [i === 0 ? b : a] },
          async (scope) => {
            expect(scope.accounts.map((account) => account.id)).toEqual([a, b].sort());
            expect(scope.browser?.id).toBe(ctx);
            const account = required(scope.accounts[0]);
            expect(
              await scope.advanceControl(account.id, account.revision, account.securityEpoch),
            ).not.toBeNull();
          },
        ),
      ),
    );
    // Attach an error observer immediately while probing the externally held barrier.
    void pending.catch(() => undefined);
    const locked = new Set<string>();
    const started = performance.now();
    while (performance.now() - started < 1500 && locked.size < 2) {
      for (const ctx of contexts.filter((id) => !locked.has(id))) {
        try {
          await owner.query(
            'SELECT id FROM app.browser_auth_contexts WHERE id=$1 FOR UPDATE NOWAIT',
            [ctx],
          );
        } catch (error) {
          if ((error as { code?: string }).code === '55P03') locked.add(ctx);
          else throw error;
        }
      }
    }
    expect([...locked].sort()).toEqual([...contexts].sort());
    await blocker.query('COMMIT');
    await pending;
  } finally {
    await blocker.query('ROLLBACK');
    if (pending) await Promise.allSettled([pending]);
    await blocker.end();
  }
});
test('safe metadata excludes arbitrary private payloads and runtime authority excludes keys, audit edits and password reads by workers', async () => {
  const audit: Row = {
    id: randomUUID(),
    actor_kind: 'system',
    action: 'synthetic_check',
    target_type: 'account',
    metadata: safe,
    created_at: created,
    retain_until: '2026-11-23T00:00:00.000Z',
  };
  await insert('audit_events', audit);
  for (const metadata of [
    { ...safe, email: 'secret@example.invalid' },
    { ...safe, diagnosticCodes: ['https://private.invalid'] },
    { ...safe, diagnosticCodes: 3 },
    { ...safe, httpStatus: 200.5 },
    { schemaVersion: 1 },
    { ...safe, status: 'unbounded private text' },
  ])
    await rejects('audit_events', { ...audit, id: randomUUID(), metadata });
  await rejects('audit_events', {
    ...audit,
    id: randomUUID(),
    retain_until: '2026-11-23T00:00:00.001Z',
  });
  const api = await connectRun(run, 'api'),
    worker = await connectRun(run, 'worker');
  try {
    await expect(api.query('UPDATE app.crypto_key_versions SET state=state')).rejects.toMatchObject(
      { code: '42501' },
    );
    await expect(api.query('DELETE FROM app.crypto_nonce_reservations')).rejects.toMatchObject({
      code: '42501',
    });
    await expect(api.query('UPDATE app.audit_events SET action=action')).rejects.toMatchObject({
      code: '42501',
    });
    await expect(
      worker.query('SELECT password_phc FROM app.password_credentials'),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      worker.query('SELECT candidate_password_phc FROM app.auth_challenges'),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(worker.query('CREATE TABLE app.no_ddl(id int)')).rejects.toMatchObject({
      code: '42501',
    });
    await insert('audit_events', { ...audit, id: randomUUID() }, api);
  } finally {
    await api.end();
    await worker.end();
  }
});
test('ordered auth scope enforces revision/epoch CAS, rollback and lifecycle boundaries', async () => {
  const accountId = randomUUID();
  await insert('users', user(accountId, 'cas@example.invalid'));
  let saved: AuthScope | undefined;
  await withAuthScope(db, { browserContextId: null, accountIds: [accountId] }, async (scope) => {
    saved = scope;
    expect(scope.browser).toBeNull();
    await expect(scope.advanceControl(accountId, 'not_a_revision', '1')).rejects.toThrow();
    expect(await scope.advanceControl(accountId, '1', '2')).toBeNull();
    expect(await scope.advanceControl(accountId, '1', '1')).toMatchObject({
      revision: '2',
      controlRevision: '2',
    });
    expect(await scope.advanceControl(accountId, '1', '1')).toBeNull();
    await expect(scope.advanceControl(b, '1', '1')).rejects.toThrow('outside locked scope');
  });
  await expect(required(saved).advanceControl(accountId, '2', '1')).rejects.toThrow('closed');
  await expect(
    withAuthScope(db, { browserContextId: null, accountIds: [accountId] }, async (scope) => {
      expect(await scope.advanceControl(accountId, '2', '1')).toMatchObject({ revision: '3' });
      throw new Error('injected rollback');
    }),
  ).rejects.toThrow('injected rollback');
  expect(
    (await owner.query('SELECT revision::text FROM app.users WHERE id=$1', [accountId])).rows[0]
      .revision,
  ).toBe('2');
});
