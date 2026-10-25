import { beforeAll, afterAll, test, expect } from 'vitest';
import {
  NativeSession,
  NativeSessionDiscovery,
  WebBootstrap,
  success,
} from '@price-tracker/contracts';
import { createNativeAuthClient } from '@price-tracker/api-client';
import { browserAuthFixture, cookieJar } from '../../../tests/support/browser-auth-fixture.js';
let fixture: Awaited<ReturnType<typeof browserAuthFixture>>;
beforeAll(async () => {
  fixture = await browserAuthFixture({ native: true });
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});
async function login(
  user: { email: string },
  headers: Record<string, string> = { 'x-pt-client': 'native' },
) {
  return fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'content-type': 'application/json', ...headers },
    payload: { email: user.email, password: fixture.phrase },
  });
}
async function session(user: { email: string }) {
  const res = await login(user);
  expect(res.statusCode).toBe(200);
  return success(NativeSession).parse(res.json()).data;
}
test('native login issues its own family and secrets with no browser cookie or CSRF response', async () => {
  const user = await fixture.account(),
    res = await login(user);
  expect(res.statusCode).toBe(200);
  const data = success(NativeSession).parse(res.json()).data;
  expect(data.user.id).toBe(user.id);
  expect(data.session.transport).toBe('native');
  expect(res.headers['set-cookie']).toBeUndefined();
  expect(res.headers['cache-control']).toBe('no-store');
  expect(Object.hasOwn(data, 'csrfToken')).toBe(false);
  expect(data.accessSecret === data.renewalSecret).toBe(false);
  expect(
    (
      await fixture.owner.query('SELECT browser_context_id FROM app.sessions WHERE id=$1', [
        data.session.id,
      ])
    ).rows[0]?.browser_context_id,
  ).toBeNull();
});
test('marker alone grants no identity; discovery establishes only the actual access-token owner', async () => {
  const user = await fixture.account(),
    data = await session(user);
  const missing = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: { 'x-pt-client': 'native' },
  });
  expect(missing.statusCode).toBe(401);
  const found = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: {
      'x-pt-client': 'native',
      authorization: 'Bearer ' + data.accessSecret,
      'x-pt-account-id': '123e4567-e89b-42d3-a456-426614174000',
    },
  });
  expect(found.statusCode).toBe(200);
  const result = success(NativeSessionDiscovery).parse(found.json()).data;
  expect(result.user.id).toBe(user.id);
  expect(Object.hasOwn(result, 'accessSecret') || Object.hasOwn(result, 'renewalSecret')).toBe(
    false,
  );
  expect(
    await fixture.sessions.authorize(
      {
        'x-pt-client': 'native',
        authorization: 'Bearer ' + data.accessSecret,
        'x-pt-account-id': '123e4567-e89b-42d3-a456-426614174000',
      },
      { scope: 'private', activity: 'none' },
    ),
  ).toEqual({ status: 'context_changed' });
});
test('native public actions reject all browser credential and metadata channels before family effects', async () => {
  const user = await fixture.account();
  for (const extra of [
    { origin: fixture.origin },
    { referer: fixture.origin + '/entry' },
    { 'sec-fetch-site': 'same-origin' },
    { cookie: '__Host-pt-access=bad' },
    { cookie: '__Host-pt-renewal=bad' },
    { cookie: '__Host-pt-preauth=bad' },
    { cookie: '__Host-pt-auth-context=bad' },
    { authorization: 'Bearer ' + 'A'.repeat(43) },
  ]) {
    const res = await login(user, { 'x-pt-client': 'native', ...extra });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('AMBIGUOUS_AUTH');
  }
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
test('renewal and web access secrets cannot discover native sessions; native access cannot bootstrap a browser owner', async () => {
  const user = await fixture.account(),
    native = await session(user);
  const wrong = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + native.renewalSecret },
  });
  expect(wrong.statusCode).toBe(401);
  const initial = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' },
  });
  const pre = success(WebBootstrap).parse(initial.json()).data,
    jar = cookieJar(initial.headers['set-cookie']);
  const web = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: fixture.origin,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
      cookie: jar,
    },
    payload: {
      email: user.email,
      password: fixture.phrase,
      expectedContextRevision: pre.contextRevision,
    },
  });
  expect(web.statusCode).toBe(200);
  const webJar = cookieJar(web.headers['set-cookie'], jar),
    webSecret = webJar
      .split('; ')
      .find((v) => v.startsWith('__Host-pt-access='))
      ?.split('=')[1];
  if (!webSecret) throw Error('Synthetic browser credential unavailable');
  const swapped = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + webSecret },
  });
  expect(swapped.statusCode).toBe(401);
  const replacedJar = webJar
    .split('; ')
    .map((v) => (v.startsWith('__Host-pt-access=') ? '__Host-pt-access=' + native.accessSecret : v))
    .join('; ');
  const noWeb = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin', cookie: replacedJar },
  });
  expect(noWeb.statusCode).toBe(200);
  expect(success(WebBootstrap).parse(noWeb.json()).data.mode).toBe('anonymous');
});
test('unknown owner/query fields and unimplemented methods cannot select a native private principal', async () => {
  const user = await fixture.account();
  const bad = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native', 'content-type': 'application/json' },
    payload: { email: user.email, password: fixture.phrase, userId: user.id },
  });
  expect(bad.statusCode).toBe(400);
  const data = await session(user),
    headers = { 'x-pt-client': 'native', authorization: 'Bearer ' + data.accessSecret };
  const query = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session?owner=' + user.id,
    headers,
  });
  expect(query.statusCode).toBe(400);
  const webQuery = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap?owner=' + user.id,
    headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' },
  });
  expect(webQuery.statusCode).toBe(400);
  const unsupported = await fixture.app.inject({
    method: 'HEAD',
    url: '/api/v1/auth/native/session',
    headers,
    remoteAddress: '203.0.113.87',
  });
  expect(unsupported.statusCode).toBe(404);
});
test('deactivated native authority cannot be recovered by a marker, cached DTO or the old credential', async () => {
  const user = await fixture.account(),
    data = await session(user);
  await fixture.owner.query(
    "UPDATE app.users SET status='suspended',revision=revision+1 WHERE id=$1",
    [user.id],
  );
  const res = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + data.accessSecret },
  });
  expect(res.statusCode).toBe(401);
  const again = await login(user);
  expect(again.statusCode).toBe(401);
  expect(again.headers['set-cookie']).toBeUndefined();
});
test('actual TLS native wire rejects browser metadata and mixed cookie/bearer without returning credentials', async () => {
  const user = await fixture.account();
  const issued = await fixture.wire(
    '/api/v1/auth/native/login',
    { 'x-pt-client': 'native', 'content-type': 'application/json' },
    JSON.stringify({ email: user.email, password: fixture.phrase }),
  );
  expect(issued.status).toBe(200);
  expect(issued.headers['set-cookie']).toBeUndefined();
  const data = success(NativeSession).parse(JSON.parse(issued.body)).data;
  const valid = await fixture.wire('/api/v1/auth/native/session', {
    'x-pt-client': 'native',
    authorization: 'Bearer ' + data.accessSecret,
  });
  expect(valid.status).toBe(200);
  expect(success(NativeSessionDiscovery).parse(JSON.parse(valid.body)).data.user.id).toBe(user.id);
  expect(valid.headers['set-cookie']).toBeUndefined();
  const mixed = await fixture.wire('/api/v1/auth/native/session', {
    'x-pt-client': 'native',
    authorization: 'Bearer ' + data.accessSecret,
    cookie: '__Host-pt-renewal=' + data.renewalSecret,
  });
  expect(mixed.status).toBe(400);
  const browser = await fixture.wire(
    '/api/v1/auth/native/login',
    { 'x-pt-client': 'native', origin: fixture.origin, 'content-type': 'application/json' },
    JSON.stringify({ email: user.email, password: fixture.phrase }),
  );
  expect(browser.status).toBe(400);
});
test('injected portable native client consumes actual API DTOs and preserves a lost password outcome without retry', async () => {
  const user = await fixture.account();
  let calls = 0,
    lose = false;
  const client = createNativeAuthClient({
    base: 'https://api.price-tracker.invalid/api/v1',
    fetch: async (url, init) => {
      calls++;
      const path = new URL(url);
      if (path.origin !== 'https://api.price-tracker.invalid')
        throw Error('Unexpected test origin');
      const response = await fixture.inject({
        method: init.method === 'GET' ? 'GET' : 'POST',
        url: path.pathname,
        headers: Object.fromEntries(new Headers(init.headers)),
        ...(typeof init.body === 'string' ? { payload: init.body } : {}),
      });
      if (lose) throw Error('Synthetic post-commit response loss');
      return new Response(response.body, {
        status: response.statusCode,
        headers: { 'content-type': String(response.headers['content-type']) },
      });
    },
  });
  const result = await client.login({ email: user.email, password: fixture.phrase });
  expect(result.kind).toBe('success');
  if (result.kind !== 'success') throw Error('Native client did not decode actual API');
  const discovered = await client.discover(result.data.accessSecret);
  expect(discovered.kind).toBe('success');
  expect(calls).toBe(2);
  lose = true;
  const lost = await client.login({ email: user.email, password: fixture.phrase });
  expect(lost).toEqual({ kind: 'uncertain', reason: 'network' });
  expect(calls).toBe(3);
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(2);
});
test('non-JSON native submission is refused after durable ingress and before password effects', async () => {
  const user = await fixture.account(),
    before = fixture.telemetry.length;
  const res = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native', 'content-type': 'text/plain' },
    payload: JSON.stringify({ email: user.email, password: fixture.phrase }),
  });
  expect(res.statusCode).toBe(415);
  expect(res.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  expect(fixture.telemetry.slice(before).map((e) => e.operation)).toEqual(['request', 'classify']);
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
