import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  NativeSession,
  ActionGrant,
  DeletionStatus,
  WebBootstrap,
  WebSession,
} from '@price-tracker/contracts';
import {
  Database,
  newOpaqueSecret,
  authCleanupSchemaSupported,
  claimAccountCleanup,
  stepAccountCleanup,
  type AuthCleanupClaim,
  Queue,
  pruneExpiredAuthFamilies,
} from '@price-tracker/server';
import { runConfiguration } from '@price-tracker/test-support/node';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
import { launch, exit, processEnvironment } from './support/process.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>, worker: Database;
beforeAll(async () => {
  f = await browserAuthFixture({
    flows: true,
    grants: true,
    deletion: true,
    account: true,
    renewal: true,
  });
  const cfg = await runConfiguration(f.run, 'worker');
  worker = new Database(cfg.config, cfg.credentials);
}, 120000);
afterAll(async () => {
  await worker?.close();
  await f?.dispose();
}, 120000);
async function deleted(
  beforeDelete?: (a: { id: string; email: string }, s: NativeSession) => Promise<void>,
) {
  const a = await f.account(),
    signed = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/login',
      headers: { 'x-pt-client': 'native' },
      payload: { email: a.email, password: f.phrase },
    });
  expect(signed.statusCode).toBe(200);
  const s = NativeSession.parse(signed.json().data),
    headers = {
      'x-pt-client': 'native',
      'x-pt-account-id': a.id,
      authorization: 'Bearer ' + s.accessSecret,
    };
  if (beforeDelete) await beforeDelete(a, s);
  const g = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers,
    payload: {
      password: f.phrase,
      target: { action: 'account_delete', accountRevision: s.user.revision },
    },
  });
  expect(g.statusCode).toBe(200);
  const operationId = randomUUID(),
    key = newOpaqueSecret();
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/me/deletion-requests',
    headers: { ...headers, 'idempotency-key': key },
    payload: {
      operationId,
      expectedRevision: s.user.revision,
      grant: ActionGrant.parse(g.json().data).grant,
      confirm: 'delete_my_account',
    },
  });
  expect(r.statusCode).toBe(202);
  return { a, s, headers, operationId, key, request: r.json().data.requestId as string };
}
async function finish(claim: AuthCleanupClaim, limit = 1) {
  for (let iteration = 0; iteration < 100; iteration++) {
    const result = await stepAccountCleanup(worker, claim, limit);
    if (['completed', 'blocked', 'stale'].includes(result)) return result;
  }
  throw Error('Bounded fixture cleanup did not converge');
}
test('narrow worker functions erase actual owned auth rows before canonical release and preserve original receipt', async () => {
  expect(await authCleanupSchemaSupported(worker)).toBe(true);
  const a = await deleted(),
    claims = await claimAccountCleanup(worker, randomUUID(), 1),
    claim = claims.find((v) => v.requestId === a.request);
  if (!claim) throw Error('Owned claim missing');
  expect(await stepAccountCleanup(worker, claim, 1)).toBe('mail');
  expect(
    (await f.owner.query('SELECT canonical_email FROM app.users WHERE id=$1', [a.a.id])).rows[0]
      ?.canonical_email,
  ).toBe(a.a.email);
  expect(await finish(claim)).toBe('completed');
  expect(
    (
      await f.owner.query(
        'SELECT status,canonical_email,email_address,email_verified_at,external_effects_enabled FROM app.users WHERE id=$1',
        [a.a.id],
      )
    ).rows[0],
  ).toMatchObject({
    status: 'deleted',
    canonical_email: null,
    email_address: null,
    email_verified_at: null,
    external_effects_enabled: false,
  });
  for (const table of [
    'password_credentials',
    'user_preferences',
    'sessions',
    'session_tokens',
    'session_rotation_replays',
    'reauth_grants',
    'auth_challenges',
    'account_message_deliveries',
  ])
    expect(
      (
        await f.owner.query('SELECT count(*)::int AS n FROM app.' + table + ' WHERE user_id=$1', [
          a.a.id,
        ])
      ).rows[0]?.n,
    ).toBe(0);
  const status = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/deletion-status',
    headers: { 'x-pt-client': 'native' },
    payload: { operationId: a.operationId, receiptKey: a.key },
  });
  expect(status.statusCode).toBe(200);
  expect(DeletionStatus.parse(status.json().data)).toMatchObject({
    state: 'completed',
    completedAt: expect.any(String),
  });
  expect(await stepAccountCleanup(worker, claim)).toBe('stale');
});
test('expired/wrong-owner generations cannot erase or release identity; a new generation resumes durable progress', async () => {
  const a = await deleted(),
    owner = randomUUID(),
    claim = (await claimAccountCleanup(worker, owner, 1))[0];
  if (!claim) throw Error('Claim missing');
  expect(await stepAccountCleanup(worker, { ...claim, owner: randomUUID() })).toBe('stale');
  await f.owner.query(
    "UPDATE app.deletion_requests SET lease_expires_at=clock_timestamp()-interval '1 millisecond' WHERE id=$1",
    [a.request],
  );
  expect(await stepAccountCleanup(worker, claim)).toBe('stale');
  const newer = (await claimAccountCleanup(worker, randomUUID(), 1))[0];
  if (!newer) throw Error('Replacement claim missing');
  expect(BigInt(newer.generation)).toBe(BigInt(claim.generation) + 1n);
  expect(await stepAccountCleanup(worker, claim)).toBe('stale');
  expect(await finish(newer)).toBe('completed');
});
test('maintenance cannot be invoked by API or read verifiers; raw worker audit/deletion edits remain denied', async () => {
  await expect(
    f.db.connection((c) => c.query('SELECT app.auth_expire_pending_accounts(1)')),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(
    worker.connection((c) => c.query('SELECT password_phc FROM app.password_credentials')),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(
    worker.connection((c) => c.query("UPDATE app.audit_events SET action='forged'")),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(
    worker.connection((c) => c.query("UPDATE app.deletion_requests SET state='completed'")),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(
    worker.connection((c) => c.query('SELECT app.auth_prune_expired_metadata(101)')),
  ).rejects.toThrow();
});

test('a crashed cleanup process leaves its durable stage and the real default successor finishes via queue/outbox reconciliation', async () => {
  const a = await deleted();
  const config = await runConfiguration(f.run, 'queue_migrator');
  const queue = new Queue(config.config, config.credentials, ['delete_account']);
  try {
    await queue.start();
    await queue.provision();
  } finally {
    await queue.close();
  }
  let child: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    child = await launch(
      'tests/support/auth-cleanup-child.ts',
      processEnvironment(f.run, 'worker'),
    );
    child.child.kill('SIGKILL');
    await exit(child.child, false);
    expect(
      (
        await f.owner.query('SELECT cleanup_stage FROM app.deletion_requests WHERE id=$1', [
          a.request,
        ])
      ).rows[0]?.cleanup_stage,
    ).toBe('mail');
    expect(
      (await f.owner.query('SELECT canonical_email FROM app.users WHERE id=$1', [a.a.id])).rows[0]
        ?.canonical_email,
    ).toBe(a.a.email);
    // Advance only the interrupted run-owned lease, not the host clock.
    await f.owner.query(
      "UPDATE app.deletion_requests SET lease_expires_at=clock_timestamp()-interval '1 millisecond' WHERE id=$1",
      [a.request],
    );
    child = await launch('apps/worker/src/index.ts', processEnvironment(f.run, 'worker'));
    await expect
      .poll(
        async () =>
          (await f.owner.query('SELECT state FROM app.deletion_requests WHERE id=$1', [a.request]))
            .rows[0]?.state,
        { timeout: 20000, interval: 200 },
      )
      .toBe('completed');
    expect(
      (await f.owner.query('SELECT canonical_email FROM app.users WHERE id=$1', [a.a.id])).rows[0]
        ?.canonical_email,
    ).toBe(null);
    expect(await exit(child.child)).toBe(0);
  } finally {
    if (child) await exit(child.child);
  }
}, 180000);

test('inactive family and token evidence survives until the original absolute deadline, then bounded maintenance erases it', async () => {
  const a = await f.account();
  const login = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email: a.email, password: f.phrase },
  });
  expect(login.statusCode).toBe(200);
  const s = NativeSession.parse(login.json().data);
  await f.owner.query(
    "UPDATE app.sessions SET state='revoked',revoked_at=clock_timestamp(),revocation_reason='synthetic_retention_check' WHERE id=$1",
    [s.session.id],
  );
  expect(await pruneExpiredAuthFamilies(worker)).toBe(0);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.session_tokens WHERE session_id=$1', [
        s.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(2);
  // Shift the complete original lifetime; never shorten it to fake expiry.
  await f.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '2592001 seconds',absolute_expires_at=absolute_expires_at-interval '2592001 seconds',idle_expires_at=idle_expires_at-interval '2592001 seconds',last_used_at=last_used_at-interval '2592001 seconds' WHERE id=$1",
    [s.session.id],
  );
  expect(await pruneExpiredAuthFamilies(worker)).toBe(1);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE id=$1', [s.session.id]))
      .rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.session_tokens WHERE session_id=$1', [
        s.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await f.owner.query('SELECT status FROM app.users WHERE id=$1', [a.id])).rows[0]?.status,
  ).toBe('active');
});

test('cleanup follows current account pointers only and preserves a newer B binding in A’s former browser context', async () => {
  let bId = '',
    sessionId = '',
    contextId = '';
  const a = await deleted(async (owner) => {
    const b = await f.account();
    bId = b.id;
    const boot = await f.wire('/api/v1/auth/web/bootstrap', {
      'x-pt-web-request': '1',
      'sec-fetch-site': 'same-origin',
    });
    const pre = WebBootstrap.parse(JSON.parse(boot.body).data);
    let jar = cookieJar(boot.headers['set-cookie']);
    const first = await f.wire(
      '/api/v1/auth/web/login',
      {
        cookie: jar,
        origin: f.origin,
        'content-type': 'application/json',
        'x-csrf-token': pre.csrfToken,
      },
      JSON.stringify({
        email: owner.email,
        password: f.phrase,
        expectedContextRevision: pre.contextRevision,
      }),
    );
    expect(first.status).toBe(200);
    const one = WebSession.parse(JSON.parse(first.body).data);
    jar = cookieJar(first.headers['set-cookie'], jar);
    const second = await f.wire(
      '/api/v1/auth/web/login',
      {
        cookie: jar,
        origin: f.origin,
        'content-type': 'application/json',
        'x-csrf-token': one.csrfToken,
      },
      JSON.stringify({
        email: b.email,
        password: f.phrase,
        expectedContextRevision: one.contextRevision,
      }),
    );
    expect(second.status).toBe(200);
    const two = WebSession.parse(JSON.parse(second.body).data);
    sessionId = two.session.id;
    contextId = (
      await f.owner.query('SELECT browser_context_id FROM app.sessions WHERE id=$1', [sessionId])
    ).rows[0]?.browser_context_id as string;
  });
  const claim = (await claimAccountCleanup(worker, randomUUID()))[0];
  if (!claim || claim.requestId !== a.request) throw Error('Owned claim missing');
  const before = (
    await f.owner.query(
      'SELECT current_user_id,current_session_id,operation_revision::text FROM app.browser_auth_contexts WHERE id=$1',
      [contextId],
    )
  ).rows[0];
  expect(before).toMatchObject({ current_user_id: bId, current_session_id: sessionId });
  expect(await finish(claim)).toBe('completed');
  expect(
    (
      await f.owner.query(
        'SELECT current_user_id,current_session_id,operation_revision::text FROM app.browser_auth_contexts WHERE id=$1',
        [contextId],
      )
    ).rows[0],
  ).toEqual(before);
  expect(
    (await f.owner.query('SELECT state FROM app.sessions WHERE id=$1', [sessionId])).rows[0]?.state,
  ).toBe('active');
}, 180000);

test('a renewed family’s three token references and replay envelope are physically removed without erasing its nonce namespace', async () => {
  let nonceCount = 0;
  const a = await deleted(async (owner) => {
    const login = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/login',
      headers: { 'x-pt-client': 'native' },
      payload: { email: owner.email, password: f.phrase },
    });
    expect(login.statusCode).toBe(200);
    const s = NativeSession.parse(login.json().data);
    const renewed = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/renew',
      headers: { 'x-pt-client': 'native' },
      payload: { operationId: newOpaqueSecret(), renewalSecret: s.renewalSecret },
    });
    expect(renewed.statusCode).toBe(200);
    // Rotation belongs to a second family; deletion uses the independent
    // original family and must erase both plus all three replay token FKs.
    expect(
      (
        await f.owner.query(
          'SELECT count(*)::int AS n FROM app.session_rotation_replays WHERE session_id=$1',
          [s.session.id],
        )
      ).rows[0]?.n,
    ).toBe(1);
    nonceCount = (
      await f.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')
    ).rows[0]?.n as number;
  });
  const claim = (await claimAccountCleanup(worker, randomUUID()))[0];
  if (!claim || claim.requestId !== a.request) throw Error('Owned claim missing');
  expect(await finish(claim)).toBe('completed');
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.session_rotation_replays WHERE user_id=$1',
        [a.a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')).rows[0]
      ?.n,
  ).toBe(nonceCount);
}, 180000);
