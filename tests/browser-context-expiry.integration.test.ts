import { beforeAll, afterAll, test, expect } from 'vitest';
import {
  NativeSession,
  WebSession,
  WebBootstrap,
  SessionSummary,
  page,
} from '@price-tracker/contracts';
import {
  Database,
  Queue,
  newOpaqueSecret,
  pruneExpiredBrowserContexts,
  pruneExpiredAuthFamilies,
} from '@price-tracker/server';
import { runConfiguration } from '@price-tracker/test-support/node';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
import { launch, exit, processEnvironment } from './support/process.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>, worker: Database;
beforeAll(async () => {
  f = await browserAuthFixture({
    flows: true,
    renewal: true,
    grants: true,
    account: true,
    controls: true,
  });
  const cfg = await runConfiguration(f.run, 'worker');
  worker = new Database(cfg.config, cfg.credentials);
}, 120000);
afterAll(async () => {
  await worker?.close();
  await f?.dispose();
}, 120000);
async function actor() {
  const a = await f.account();
  const bootstrap = await f.wire('/api/v1/auth/web/bootstrap', {
    'x-pt-web-request': '1',
    'sec-fetch-site': 'same-origin',
  });
  const pre = WebBootstrap.parse(JSON.parse(bootstrap.body).data);
  const jar = cookieJar(bootstrap.headers['set-cookie']);
  const login = await f.wire(
    '/api/v1/auth/web/login',
    {
      cookie: jar,
      origin: f.origin,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
    },
    JSON.stringify({
      email: a.email,
      password: f.phrase,
      expectedContextRevision: pre.contextRevision,
    }),
  );
  expect(login.status).toBe(200);
  const s = WebSession.parse(JSON.parse(login.body).data);
  const row = (
    await f.owner.query('SELECT browser_context_id FROM app.sessions WHERE id=$1', [s.session.id])
  ).rows[0];
  if (!row?.browser_context_id) throw Error('Owned browser binding missing');
  return {
    a,
    s,
    context: row.browser_context_id as string,
    headers: {
      cookie: cookieJar(login.headers['set-cookie'], jar),
      origin: f.origin,
      'content-type': 'application/json',
      'x-pt-account-id': a.id,
      'x-pt-web-request': '1',
      'sec-fetch-site': 'same-origin',
      'x-csrf-token': s.csrfToken,
    },
  };
}
async function expire(a: Awaited<ReturnType<typeof actor>>) {
  // A family issued near the end of a context's original lifetime. Shift all
  // synthetic family/token clocks together; retain its exact30-day lifetime.
  await f.owner.query(
    "UPDATE app.browser_auth_contexts SET created_at=created_at-interval '2592001 seconds',expires_at=expires_at-interval '2592001 seconds',last_operation_at=last_operation_at-interval '10 seconds' WHERE id=$1",
    [a.context],
  );
  await f.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '10 seconds',absolute_expires_at=absolute_expires_at-interval '10 seconds',idle_expires_at=idle_expires_at-interval '10 seconds',last_used_at=last_used_at-interval '10 seconds' WHERE id=$1",
    [a.s.session.id],
  );
  await f.owner.query(
    "UPDATE app.session_tokens SET issued_at=issued_at-interval '10 seconds',expires_at=expires_at-interval '10 seconds' WHERE session_id=$1",
    [a.s.session.id],
  );
}
test('expired context proof is physically erased while original family evidence survives; old cookies cannot authorize, renew or reactivate', async () => {
  const a = await actor();
  expect(await pruneExpiredBrowserContexts(worker)).toBe(0);
  await expire(a);
  expect((await f.wire('/api/v1/me', a.headers)).status).toBe(401);
  expect(await pruneExpiredBrowserContexts(worker)).toBe(1);
  const row = (
    await f.owner.query(
      'SELECT digest_key_id,context_digest,proof_erased_at,current_user_id,current_session_id,last_operation,operation_revision::text,expires_at-created_at AS lifetime FROM app.browser_auth_contexts WHERE id=$1',
      [a.context],
    )
  ).rows[0];
  expect(row).toMatchObject({
    digest_key_id: null,
    context_digest: null,
    proof_erased_at: expect.any(Date),
    current_user_id: null,
    current_session_id: null,
    last_operation: 'logout',
  });
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.session_tokens WHERE session_id=$1', [
        a.s.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(2);
  expect(await pruneExpiredAuthFamilies(worker)).toBe(0);
  const renewed = await f.wire(
    '/api/v1/auth/web/renew',
    a.headers,
    JSON.stringify({ operationId: newOpaqueSecret() }),
  );
  expect([401, 403]).toContain(renewed.status);
  expect((await f.sessions.admitBrowserLogin(a.context, a.s.contextRevision)).status).toBe(
    'coordination_conflict',
  );
  // Native authority is independent and inventory must describe the inert web
  // family as expired without destroying its original reuse evidence.
  const login = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email: a.a.email, password: f.phrase },
  });
  expect(login.statusCode).toBe(200);
  const native = NativeSession.parse(login.json().data);
  const listed = await f.inject({
    method: 'GET',
    url: '/api/v1/me/sessions',
    headers: {
      'x-pt-client': 'native',
      'x-pt-account-id': a.a.id,
      authorization: 'Bearer ' + native.accessSecret,
    },
  });
  expect(listed.statusCode).toBe(200);
  expect(
    page(SessionSummary)
      .parse(listed.json().data)
      .items.find((x) => x.id === a.s.session.id)?.state,
  ).toBe('expired');
  const deniedGrant = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: {
      'x-pt-client': 'native',
      'x-pt-account-id': a.a.id,
      authorization: 'Bearer ' + native.accessSecret,
    },
    payload: {
      password: f.phrase,
      target: {
        action: 'session_revoke',
        sessionId: a.s.session.id,
        sessionRevision: a.s.session.revision,
      },
    },
  });
  expect(deniedGrant.statusCode).toBe(409);
  // As in the existing core cap fixture, seed additional valid native family
  // records. The expired web record must neither occupy a valid slot nor be
  // selected in place of the deterministic oldest still-valid family.
  await f.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '10 seconds',absolute_expires_at=absolute_expires_at-interval '10 seconds',idle_expires_at=idle_expires_at-interval '10 seconds',last_used_at=last_used_at-interval '10 seconds' WHERE id=$1",
    [native.session.id],
  );
  await f.owner.query(
    "WITH stamp AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) INSERT INTO app.sessions(id,user_id,transport,security_epoch,issued_at,absolute_expires_at,idle_expires_at,last_used_at,created_at,updated_at) SELECT gen_random_uuid(),u.id,'native',u.security_epoch,stamp.at,stamp.at+interval '2592000 seconds',stamp.at+interval '604800 seconds',stamp.at,stamp.at,stamp.at FROM app.users u CROSS JOIN stamp CROSS JOIN generate_series(1,9) WHERE u.id=$1",
    [a.a.id],
  );
  const capped = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email: a.a.email, password: f.phrase },
  });
  expect(capped.statusCode).toBe(200);
  expect(
    (
      await f.owner.query('SELECT state,revocation_reason FROM app.sessions WHERE id=$1', [
        native.session.id,
      ])
    ).rows[0],
  ).toEqual({ state: 'revoked', revocation_reason: 'session_limit' });
  expect(
    (
      await f.owner.query('SELECT state,revocation_reason FROM app.sessions WHERE id=$1', [
        a.s.session.id,
      ])
    ).rows[0],
  ).toEqual({ state: 'active', revocation_reason: null });
  expect(await pruneExpiredBrowserContexts(worker)).toBe(0);
  await f.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '2592001 seconds',absolute_expires_at=absolute_expires_at-interval '2592001 seconds',idle_expires_at=idle_expires_at-interval '2592001 seconds',last_used_at=last_used_at-interval '2592001 seconds' WHERE id=$1",
    [a.s.session.id],
  );
  expect(await pruneExpiredAuthFamilies(worker)).toBe(1);
  expect(await pruneExpiredBrowserContexts(worker)).toBe(1);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.browser_auth_contexts WHERE id=$1', [
        a.context,
      ])
    ).rows[0]?.n,
  ).toBe(0);
}, 180000);
test('partial/fake tombstones, API invocation and invalid bounds refuse; restored early erasure needs the full witness invariant', async () => {
  const a = await actor();
  await expect(
    f.owner.query('UPDATE app.browser_auth_contexts SET context_digest=NULL WHERE id=$1', [
      a.context,
    ]),
  ).rejects.toMatchObject({ code: '23514' });
  await expect(
    f.owner.query(
      'UPDATE app.browser_auth_contexts SET proof_erased_at=clock_timestamp() WHERE id=$1',
      [a.context],
    ),
  ).rejects.toMatchObject({ code: '23514' });
  await expect(
    f.db.connection((c) => c.query('SELECT app.auth_prune_browser_contexts(1)')),
  ).rejects.toMatchObject({ code: '42501' });
  await expect(pruneExpiredBrowserContexts(worker, 21)).rejects.toThrow();
  await expect(
    worker.connection((c) => c.query('SELECT app.auth_prune_browser_contexts(0)')),
  ).rejects.toThrow();
  expect((await f.wire('/api/v1/me', a.headers)).status).toBe(200);
});
test('contended expiry is nonblocking; the actual default worker erases the referenced proof and drains cleanly', async () => {
  const a = await actor();
  await expire(a);
  await f.owner.query('BEGIN');
  try {
    await f.owner.query('SELECT id FROM app.browser_auth_contexts WHERE id=$1 FOR UPDATE', [
      a.context,
    ]);
    expect(await pruneExpiredBrowserContexts(worker)).toBe(0);
  } finally {
    await f.owner.query('ROLLBACK');
  }
  const config = await runConfiguration(f.run, 'queue_migrator'),
    queue = new Queue(config.config, config.credentials, ['delete_account']);
  try {
    await queue.start();
    await queue.provision();
  } finally {
    await queue.close();
  }
  let child: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    child = await launch('apps/worker/src/index.ts', processEnvironment(f.run, 'worker'));
    await expect
      .poll(
        async () =>
          (
            await f.owner.query(
              'SELECT context_digest IS NULL AS erased FROM app.browser_auth_contexts WHERE id=$1',
              [a.context],
            )
          ).rows[0]?.erased,
        { timeout: 15000, interval: 200 },
      )
      .toBe(true);
    expect(
      (
        await f.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE id=$1', [
          a.s.session.id,
        ])
      ).rows[0]?.n,
    ).toBe(1);
    expect(await exit(child.child)).toBe(0);
  } finally {
    if (child) await exit(child.child);
  }
}, 180000);
