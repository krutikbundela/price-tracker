import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  NativeSession,
  ActionGrant,
  SessionSummary,
  MutationReceipt,
  page,
  WebBootstrap,
  WebSession,
} from '@price-tracker/contracts';
import { newOpaqueSecret } from '@price-tracker/server';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
function required<T>(value: T | null | undefined): T {
  if (value == null) throw Error('Expected owned test value');
  return value;
}
let f: Awaited<ReturnType<typeof browserAuthFixture>>;
beforeAll(async () => {
  f = await browserAuthFixture({ flows: true, grants: true, account: true, controls: true });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function login(email: string) {
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email, password: f.phrase },
  });
  expect(r.statusCode).toBe(200);
  return NativeSession.parse(r.json().data);
}
function headers(s: NativeSession) {
  return {
    'x-pt-client': 'native',
    'x-pt-account-id': s.user.id,
    authorization: 'Bearer ' + s.accessSecret,
    'content-type': 'application/json',
  };
}
async function actor() {
  const owner = await f.account(),
    s = await login(owner.email);
  return { owner, s, headers: headers(s) };
}
type Actor = Awaited<ReturnType<typeof actor>>;
async function grant(a: Actor, target: ActionGrant['target']) {
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target },
  });
  expect(r.statusCode).toBe(200);
  return ActionGrant.parse(r.json().data).grant;
}
async function list(a: Actor, suffix = '') {
  return f.inject({ method: 'GET', url: '/api/v1/me/sessions' + suffix, headers: a.headers });
}
async function mutate(
  a: Actor,
  id: string | null,
  body: { expectedRevision: string; grant: string },
  key = newOpaqueSecret(),
) {
  return f.inject({
    method: 'POST',
    url: id === null ? '/api/v1/me/logout-all' : '/api/v1/me/sessions/' + id + '/revoke',
    headers: { ...a.headers, 'idempotency-key': key },
    payload: body,
  });
}
async function status(a: Actor, operation: string, key: string) {
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/me/operation-status',
    headers: a.headers,
    payload: { operation, idempotencyKey: key },
  });
  expect(r.statusCode).toBe(200);
  return MutationReceipt.parse(r.json().data);
}
test('session inventory is bounded, safe, owner-only, deterministic and uses fixed owner/limit-bound cursor expiry', async () => {
  const a = await actor(),
    b = await actor(),
    second = await login(a.owner.email),
    third = await login(a.owner.email);
  const first = await list(a, '?limit=1');
  expect(first.statusCode).toBe(200);
  const p = page(SessionSummary).parse(first.json().data);
  expect(p.items.map((v) => v.id)).toEqual([third.session.id]);
  expect(p.nextCursor).not.toBeNull();
  const next = page(SessionSummary).parse(
    (await list(a, '?limit=1&cursor=' + p.nextCursor)).json().data,
  );
  expect(next.items.map((v) => v.id)).toEqual([second.session.id]);
  expect(next.cutoff).toBe(p.cutoff);
  const final = page(SessionSummary).parse(
    (await list(a, '?limit=1&cursor=' + next.nextCursor)).json().data,
  );
  expect(final.items).toHaveLength(1);
  expect(final.items[0]).toMatchObject({ id: a.s.session.id, current: true });
  expect(final.nextCursor).toBeNull();
  expect(JSON.stringify(first.json())).not.toMatch(
    /token_digest|security_epoch|renewalSecret|accessSecret|password|browser_context_id|csrfToken/,
  );
  for (const suffix of ['?limit=0', '?limit=101', '?limit=1&limit=2', '?offset=0'])
    expect((await list(a, suffix)).statusCode).toBe(400);
  for (const [who, suffix] of [
    [a, '?limit=2&cursor=' + p.nextCursor],
    [b, '?limit=1&cursor=' + p.nextCursor],
    [a, '?limit=1&cursor=' + required(p.nextCursor).slice(0, -4) + 'AAAA'],
  ] as const) {
    const r = await list(who, suffix);
    expect(r.statusCode).toBe(400);
    expect(r.json().error.code).toBe('CURSOR_INVALID');
  }
  expect(first.headers['cache-control']).toBe('no-store');
});
test('cursor continuation excludes later issuance and an actually authenticated expired cursor is refused', async () => {
  const a = await actor();
  await login(a.owner.email);
  const p = page(SessionSummary).parse((await list(a, '?limit=1')).json().data);
  const later = await login(a.owner.email);
  const next = page(SessionSummary).parse(
    (await list(a, '?limit=1&cursor=' + p.nextCursor)).json().data,
  );
  expect(next.items.map((v) => v.id)).toEqual([a.s.session.id]);
  expect(next.items.some((v) => v.id === later.session.id)).toBe(false);
  const envelope = JSON.parse(Buffer.from(required(p.nextCursor), 'base64url').toString()) as {
    payload: { cutoff: string; expires: string; issued: string };
    key: string;
    mac: string;
  };
  envelope.payload.cutoff = new Date(Date.now() - 1000000).toISOString();
  envelope.payload.expires = new Date(Date.parse(envelope.payload.cutoff) + 900000).toISOString();
  envelope.payload.issued = envelope.payload.cutoff;
  const signed = required(
    f.crypto.fingerprints(
      'api_cursor',
      {
        ownerId: a.owner.id,
        recordId: null,
        securityEpoch: null,
        revision: null,
        transport: null,
        context: 'listSessions:issued_desc:v1',
      },
      JSON.stringify(envelope.payload),
    )[0],
  );
  envelope.key = signed.keyId;
  envelope.mac = signed.digest.toString('base64url');
  const r = await list(
    a,
    '?limit=1&cursor=' + Buffer.from(JSON.stringify(envelope)).toString('base64url'),
  );
  expect(r.statusCode).toBe(400);
  expect(r.json().error.code).toBe('CURSOR_INVALID');
});
test('elapsed family deadlines are projected expired without extending idle time or accepting an empty cursor', async () => {
  const a = await actor(),
    old = await login(a.owner.email);
  await f.owner.query(
    "UPDATE app.sessions SET idle_expires_at=issued_at+interval '1 millisecond' WHERE id=$1",
    [old.session.id],
  );
  const p = page(SessionSummary).parse((await list(a)).json().data);
  expect(p.items.find((v) => v.id === old.session.id)).toMatchObject({
    state: 'expired',
    revokedAt: null,
    current: false,
  });
  expect(
    (await f.owner.query('SELECT state FROM app.sessions WHERE id=$1', [old.session.id])).rows[0]
      ?.state,
  ).toBe('active');
  const bad = await list(a, '?cursor=');
  expect(bad.statusCode).toBe(400);
  expect(bad.json().error.code).toBe('CURSOR_INVALID');
});
test('foreign/missing/current and stale target refusals do not consume a valid other-family grant', async () => {
  const a = await actor(),
    b = await actor(),
    target = await login(a.owner.email);
  const secret = await grant(a, {
    action: 'session_revoke',
    sessionId: target.session.id,
    sessionRevision: target.session.revision,
  });
  const body = { expectedRevision: target.session.revision, grant: secret };
  for (const id of [b.s.session.id, randomUUID()]) {
    const r = await mutate(a, id, body);
    expect(r.statusCode).toBe(404);
    expect(r.json().error.code).toBe('NOT_FOUND');
  }
  const current = await mutate(a, a.s.session.id, body);
  expect(current.statusCode).toBe(409);
  expect(current.json().error.code).toBe('RESOURCE_STATE_CONFLICT');
  const stale = await mutate(a, target.session.id, { ...body, expectedRevision: '99' });
  expect(stale.json().error.code).toBe('REVISION_CONFLICT');
  const wrong = await mutate(a, target.session.id, { ...body, grant: newOpaqueSecret() });
  expect(wrong.statusCode).toBe(403);
  const r = await mutate(a, target.session.id, body);
  expect(r.statusCode).toBe(200);
  expect(SessionSummary.parse(r.json().data)).toMatchObject({
    id: target.session.id,
    state: 'revoked',
    current: false,
  });
  expect((await list(a)).statusCode).toBe(200);
  expect((await list({ ...a, s: target, headers: headers(target) })).statusCode).toBe(401);
});
test('other-family sensitive receipt acknowledges once, conflicts on path/body reuse and reveals no DTO in status', async () => {
  const a = await actor(),
    other = await login(a.owner.email),
    b = await actor(),
    key = newOpaqueSecret();
  const secret = await grant(a, {
    action: 'session_revoke',
    sessionId: other.session.id,
    sessionRevision: '1',
  });
  const body = { expectedRevision: '1', grant: secret };
  expect((await mutate(a, other.session.id, body, key)).statusCode).toBe(200);
  const repeated = await mutate(a, other.session.id, body, key);
  expect(repeated.json().error.code).toBe('OPERATION_ALREADY_COMMITTED');
  const altered = await mutate(a, b.s.session.id, body, key);
  expect(altered.json().error.code).toBe('IDEMPOTENCY_CONFLICT');
  expect(await status(a, 'revokeOtherSession', key)).toMatchObject({
    state: 'completed',
    originalStatus: 200,
    resourceId: null,
    resourceRevision: null,
  });
  expect(await status(b, 'revokeOtherSession', key)).toMatchObject({
    state: 'unavailable',
    expiresAt: null,
  });
  const receipts = await f.owner.query(
    "SELECT resource_id,safe_result,expires_at=created_at+interval '24 hours' AS exact_ttl FROM app.api_idempotency_records WHERE user_id=$1 AND operation=$2",
    [a.owner.id, 'revokeOtherSession'],
  );
  expect(JSON.stringify(receipts.rows)).not.toContain(secret);
  expect(JSON.stringify(receipts.rows)).not.toContain(key);
  expect(receipts.rows[0]?.exact_ttl).toBe(true);
  await f.owner.query(
    "UPDATE app.api_idempotency_records SET created_at=created_at-interval '25 hours',expires_at=expires_at-interval '25 hours' WHERE user_id=$1 AND operation='revokeOtherSession'",
    [a.owner.id],
  );
  expect(await status(a, 'revokeOtherSession', key)).toMatchObject({
    state: 'unavailable',
    expiresAt: null,
  });
  expect((await mutate(a, other.session.id, body, key)).json().error.code).toBe(
    'REPLAY_RESULT_UNAVAILABLE',
  );
});
test('logout-all atomically revokes every family/current grants, advances epoch and preserves credentials/preferences', async () => {
  const a = await actor(),
    second = await login(a.owner.email),
    b = await actor(),
    key = newOpaqueSecret();
  const before = (
    await f.owner.query(
      'SELECT security_epoch::text,external_effects_enabled FROM app.users WHERE id=$1',
      [a.owner.id],
    )
  ).rows[0];
  const phc = (
    await f.owner.query('SELECT password_phc FROM app.password_credentials WHERE user_id=$1', [
      a.owner.id,
    ])
  ).rows[0]?.password_phc;
  const secret = await grant(a, { action: 'logout_all', accountRevision: '1' }),
    body = { expectedRevision: '1', grant: secret };
  const r = await mutate(a, null, body, key);
  expect(r.statusCode).toBe(204);
  expect(r.body).toBe('');
  expect((await list(a)).statusCode).toBe(401);
  expect((await list({ ...a, headers: headers(second) })).statusCode).toBe(401);
  expect((await list(b)).statusCode).toBe(200);
  const after = (
    await f.owner.query(
      'SELECT security_epoch::text,external_effects_enabled FROM app.users WHERE id=$1',
      [a.owner.id],
    )
  ).rows[0];
  expect(BigInt(after.security_epoch)).toBe(BigInt(before.security_epoch) + 1n);
  expect(after.external_effects_enabled).toBe(before.external_effects_enabled);
  expect(
    (
      await f.owner.query('SELECT password_phc FROM app.password_credentials WHERE user_id=$1', [
        a.owner.id,
      ])
    ).rows[0]?.password_phc,
  ).toBe(phc);
  const fresh = await login(a.owner.email),
    renewed = { ...a, s: fresh, headers: headers(fresh) };
  expect(await status(renewed, 'logoutAllSessions', key)).toMatchObject({
    state: 'completed',
    originalStatus: 204,
    resourceId: null,
    resourceRevision: null,
  });
  expect((await mutate(renewed, null, body, key)).json().error.code).toBe(
    'OPERATION_ALREADY_COMMITTED',
  );
});
test('same-intent races revoke once and a post-commit lost logout-all response remains safely discoverable', async () => {
  const a = await actor(),
    second = await login(a.owner.email),
    key = newOpaqueSecret();
  const secret = await grant(a, {
    action: 'session_revoke',
    sessionId: second.session.id,
    sessionRevision: '1',
  });
  const results = await Promise.all([
    mutate(a, second.session.id, { expectedRevision: '1', grant: secret }, key),
    mutate(a, second.session.id, { expectedRevision: '1', grant: secret }, key),
  ]);
  expect(results.filter((r) => r.statusCode === 200)).toHaveLength(1);
  expect(results.every((r) => [200, 403, 409].includes(r.statusCode))).toBe(true);
  expect(
    (
      await f.owner.query('SELECT revision::text FROM app.sessions WHERE id=$1', [
        second.session.id,
      ])
    ).rows[0]?.revision,
  ).toBe('2');
  const allKey = newOpaqueSecret(),
    allGrant = await grant(a, { action: 'logout_all', accountRevision: '1' });
  const original = f.db.transaction.bind(f.db);
  let injected = false;
  const hook = vi.spyOn(f.db, 'transaction').mockImplementation(async (operation) => {
    const value = await original(operation);
    if (
      !injected &&
      (
        await f.owner.query(
          "SELECT id FROM app.api_idempotency_records WHERE user_id=$1 AND operation='logoutAllSessions' AND state='completed'",
          [a.owner.id],
        )
      ).rowCount === 1
    ) {
      injected = true;
      throw Error('Owned lost committed acknowledgement');
    }
    return value;
  });
  try {
    expect(
      (await mutate(a, null, { expectedRevision: '1', grant: allGrant }, allKey)).statusCode,
    ).toBe(503);
    expect(injected).toBe(true);
  } finally {
    hook.mockRestore();
  }
  const s = await login(a.owner.email);
  expect(await status({ ...a, s, headers: headers(s) }, 'logoutAllSessions', allKey)).toMatchObject(
    { state: 'completed', originalStatus: 204 },
  );
});
test('pre-commit logout-all failure rolls back epoch, receipt, revocation and grant consumption together', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    secret = await grant(a, { action: 'logout_all', accountRevision: '1' });
  const original = f.db.transaction.bind(f.db);
  let injected = false;
  const hook = vi.spyOn(f.db, 'transaction').mockImplementation(async (operation) =>
    original(async (tx) => {
      const value = await operation(tx);
      const row = (
        await tx.client.query(
          "SELECT id FROM app.api_idempotency_records WHERE user_id=$1 AND operation='logoutAllSessions' AND state='completed'",
          [a.owner.id],
        )
      ).rows[0];
      if (!injected && row) {
        injected = true;
        throw Error('Owned pre-commit logout fault');
      }
      return value;
    }),
  );
  const body = { expectedRevision: '1', grant: secret };
  try {
    expect((await mutate(a, null, body, key)).statusCode).toBe(503);
    expect(injected).toBe(true);
  } finally {
    hook.mockRestore();
  }
  expect((await list(a)).statusCode).toBe(200);
  expect(await status(a, 'logoutAllSessions', key)).toMatchObject({ state: 'unavailable' });
  expect((await mutate(a, null, body, key)).statusCode).toBe(204);
});
test('native logout acknowledges only its captured family, including expired/revoked/unknown secret, without ordinary access', async () => {
  const a = await actor(),
    sibling = await login(a.owner.email);
  async function logout(secret: string, payload: Record<string, unknown> = {}) {
    return f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/logout',
      headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + secret },
      payload,
    });
  }
  expect((await logout(a.s.accessSecret, { ownerId: a.owner.id })).statusCode).toBe(400);
  expect((await logout(a.s.accessSecret)).statusCode).toBe(204);
  expect((await logout(a.s.accessSecret)).statusCode).toBe(204);
  expect((await list(a)).statusCode).toBe(401);
  expect((await list({ ...a, headers: headers(sibling) })).statusCode).toBe(200);
  await f.owner.query(
    "UPDATE app.session_tokens SET expires_at=issued_at+interval '1 millisecond' WHERE session_id=$1 AND kind='access'",
    [sibling.session.id],
  );
  expect((await logout(sibling.accessSecret)).statusCode).toBe(204);
  const unknown = newOpaqueSecret();
  expect((await logout(unknown)).statusCode).toBe(204);
  expect(
    (
      await f.inject({
        method: 'GET',
        url: '/api/v1/auth/native/session',
        headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + unknown },
      })
    ).statusCode,
  ).toBe(401);
  const mixed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/logout',
    headers: {
      'x-pt-client': 'native',
      authorization: 'Bearer ' + newOpaqueSecret(),
      origin: f.origin,
    },
    payload: {},
  });
  expect(mixed.statusCode).toBe(400);
});
test('auth and private session-control routes enforce the8KiB byte boundary before domain mutation', async () => {
  const a = await actor();
  const readKey = await f.inject({
    method: 'GET',
    url: '/api/v1/me/sessions',
    headers: { ...a.headers, 'idempotency-key': newOpaqueSecret() },
  });
  expect(readKey.statusCode).toBe(400);
  const missing = await f.inject({
    method: 'POST',
    url: '/api/v1/me/sessions/' + randomUUID() + '/revoke',
    headers: a.headers,
    payload: { expectedRevision: '1', grant: newOpaqueSecret() },
  });
  expect(missing.statusCode).toBe(400);
  const logoutKey = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/logout',
    headers: { ...a.headers, 'idempotency-key': newOpaqueSecret() },
    payload: {},
  });
  expect(logoutKey.statusCode).toBe(400);
  const cases = [
    {
      url: '/api/v1/me/logout-all',
      headers: { ...a.headers, 'idempotency-key': newOpaqueSecret() },
      payload: { expectedRevision: '1', grant: newOpaqueSecret(), extra: 'x'.repeat(9000) },
    },
    { url: '/api/v1/auth/native/logout', headers: a.headers, payload: { extra: 'x'.repeat(9000) } },
    {
      url: '/api/v1/auth/native/login',
      headers: { 'x-pt-client': 'native' },
      payload: { email: a.owner.email, password: 'x'.repeat(9000) },
    },
  ];
  for (const input of cases) {
    const r = await f.inject({ method: 'POST', ...input });
    expect(r.statusCode).toBe(413);
    expect(r.json().error.code).toBe('PAYLOAD_TOO_LARGE');
  }
  expect((await list(a)).statusCode).toBe(200);
  expect(
    (
      await f.owner.query('SELECT id FROM app.api_idempotency_records WHERE user_id=$1', [
        a.owner.id,
      ])
    ).rowCount,
  ).toBe(0);
});
test('owned TLS session controls preserve current family CSRF and logout-all clears only credential cookies', async () => {
  const owner = await f.account();
  const boot = await f.wire('/api/v1/auth/web/bootstrap', {
    'x-pt-web-request': '1',
    'sec-fetch-site': 'same-origin',
  });
  const b = WebBootstrap.parse(JSON.parse(boot.body).data),
    initial = cookieJar(boot.headers['set-cookie']);
  const signed = await f.wire(
    '/api/v1/auth/web/login',
    {
      cookie: initial,
      origin: f.origin,
      'content-type': 'application/json',
      'x-csrf-token': b.csrfToken,
    },
    JSON.stringify({
      email: owner.email,
      password: f.phrase,
      expectedContextRevision: b.contextRevision,
    }),
  );
  expect(signed.status).toBe(200);
  const s = WebSession.parse(JSON.parse(signed.body).data),
    h = {
      cookie: cookieJar(signed.headers['set-cookie'], initial),
      origin: f.origin,
      'content-type': 'application/json',
      'x-pt-account-id': owner.id,
      'x-csrf-token': s.csrfToken,
    };
  const issued = await f.wire(
    '/api/v1/auth/web/reauth',
    h,
    JSON.stringify({ password: f.phrase, target: { action: 'logout_all', accountRevision: '1' } }),
  );
  expect(issued.status).toBe(200);
  const key = newOpaqueSecret(),
    body = JSON.stringify({ expectedRevision: '1', grant: JSON.parse(issued.body).data.grant });
  const bad = await f.wire(
    '/api/v1/me/logout-all',
    { ...h, 'x-csrf-token': b.csrfToken, 'idempotency-key': key },
    body,
  );
  expect(bad.status).toBe(403);
  const result = await f.wire('/api/v1/me/logout-all', { ...h, 'idempotency-key': key }, body);
  expect(result.status).toBe(204);
  const clears = result.headers['set-cookie'];
  expect(clears).toHaveLength(3);
  expect(clears?.every((v) => /Max-Age=0/.test(v))).toBe(true);
  expect(clears?.join()).not.toContain('__Host-pt-auth-context=');
});
