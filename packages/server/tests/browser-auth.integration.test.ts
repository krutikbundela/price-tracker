import { beforeAll, afterAll, test, expect } from 'vitest';
import { browserAuthFixture, cookieJar } from '../../../tests/support/browser-auth-fixture.js';
import { WebBootstrap, WebSession, success } from '@price-tracker/contracts';
import { chromium } from '@playwright/test';
let fixture: Awaited<ReturnType<typeof browserAuthFixture>>;
beforeAll(async () => {
  fixture = await browserAuthFixture();
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});
const bootstrapHeaders = { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' };
async function bootstrap(cookie = '') {
  const res = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { ...bootstrapHeaders, cookie },
  });
  expect(res.statusCode).toBe(200);
  return {
    data: success(WebBootstrap).parse(res.json()).data,
    jar: cookieJar(res.headers['set-cookie'], cookie),
    res,
  };
}
async function login(user: { email: string }, state: Awaited<ReturnType<typeof bootstrap>>) {
  return fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: fixture.origin,
      'content-type': 'application/json',
      cookie: state.jar,
      'x-csrf-token': state.data.csrfToken,
    },
    payload: {
      email: user.email,
      password: fixture.phrase,
      expectedContextRevision: state.data.contextRevision,
    },
  });
}
test('anonymous bootstrap issues separate exact host cookies and reuses original contexts without extending deadlines', async () => {
  const state = await bootstrap();
  expect(state.data.mode).toBe('anonymous');
  expect(state.data.accountId).toBeNull();
  expect(state.res.headers['cache-control']).toBe('no-store');
  expect(state.res.headers['set-cookie']).toHaveLength(2);
  const repeated = await bootstrap(state.jar);
  expect(repeated.data).toEqual(state.data);
  expect(repeated.res.headers['set-cookie']).toBeUndefined();
  const row = (await fixture.owner.query('SELECT count(*)::int AS n FROM app.preauth_contexts'))
    .rows[0];
  expect(row?.n).toBe(1);
});
test('web login consumes anonymous CSRF atomically and exposes only validated web metadata', async () => {
  const user = await fixture.account(),
    state = await bootstrap(),
    res = await login(user, state);
  expect(res.statusCode).toBe(200);
  const data = success(WebSession).parse(res.json()).data;
  expect(data.user.id).toBe(user.id);
  expect(data.contextRevision).toBe('2');
  expect(Object.hasOwn(data, 'accessSecret')).toBe(false);
  expect(Object.hasOwn(data, 'renewalSecret')).toBe(false);
  for (const cookie of res.headers['set-cookie'] as string[]) {
    expect(cookie).toContain('Path=/; Secure; HttpOnly; SameSite=Strict;');
    expect(cookie).not.toMatch(/Domain=/i);
  }
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.preauth_contexts WHERE consumed_at IS NOT NULL',
      )
    ).rows[0]?.n,
  ).toBeGreaterThan(0);
  const jar = cookieJar(res.headers['set-cookie'], state.jar),
    signed = await bootstrap(jar);
  expect(signed.data).toMatchObject({
    mode: 'signed_in',
    accountId: user.id,
    sessionId: data.session.id,
    contextRevision: '2',
  });
  expect(signed.data.csrfToken).toBe(data.csrfToken);
});
test('foreign/missing origin, native marker and wrong CSRF are refused before credential effects', async () => {
  const state = await bootstrap(),
    user = await fixture.account();
  for (const change of [
    { origin: 'https://foreign.invalid' },
    { origin: undefined },
    { 'x-pt-client': 'native' },
    { 'x-csrf-token': 'A'.repeat(43) },
  ]) {
    const res = await fixture.inject({
      method: 'POST',
      url: '/api/v1/auth/web/login',
      headers: {
        origin: fixture.origin,
        'content-type': 'application/json',
        cookie: state.jar,
        'x-csrf-token': state.data.csrfToken,
        ...change,
      },
      payload: { email: user.email, password: fixture.phrase, expectedContextRevision: '1' },
    });
    expect([400, 403]).toContain(res.statusCode);
  }
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
test('logout without access fences an already hashing login and leaves no issued family', async () => {
  const user = await fixture.account(),
    state = await bootstrap();
  fixture.hookAfterVerification(async () => {
    const pending = await bootstrap(state.jar);
    expect(pending.data.contextRevision).toBe('2');
    const out = await fixture.inject({
      method: 'POST',
      url: '/api/v1/auth/web/logout',
      headers: {
        origin: fixture.origin,
        'content-type': 'application/json',
        cookie: pending.jar,
        'x-csrf-token': pending.data.csrfToken,
      },
      payload: { expectedContextRevision: '2' },
    });
    expect(out.statusCode).toBe(204);
    expect(out.body).toBe('');
  });
  const result = await login(user, state);
  expect(result.statusCode).toBe(409);
  expect(result.json().error.code).toBe('AUTH_COORDINATION_CONFLICT');
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
test('new account replacement revokes old cookies; delayed older Set-Cookie never restores authority', async () => {
  const a = await fixture.account(),
    b = await fixture.account(),
    initial = await bootstrap(),
    old = await login(a, initial);
  expect(old.statusCode).toBe(200);
  const oldData = success(WebSession).parse(old.json()).data;
  const jar = cookieJar(old.headers['set-cookie'], initial.jar),
    state = await bootstrap(jar),
    next = await login(b, state);
  expect(next.statusCode).toBe(200);
  const newer = success(WebSession).parse(next.json()).data;
  expect(newer.user.id).toBe(b.id);
  const late = await bootstrap(cookieJar(old.headers['set-cookie'], initial.jar));
  expect(late.data.mode).toBe('anonymous');
  expect(
    await fixture.sessions.authorize(
      { cookie: jar, 'x-pt-account-id': a.id },
      { scope: 'private', activity: 'none' },
    ),
  ).toEqual({ status: 'required' });
  expect(
    (
      await fixture.owner.query('SELECT state,revocation_reason FROM app.sessions WHERE id=$1', [
        oldData.session.id,
      ])
    ).rows[0],
  ).toEqual({ state: 'revoked', revocation_reason: 'browser_replaced' });
});
test('stale logout fails conflict, valid logout clears only applicable cookies and revokes actual family', async () => {
  const user = await fixture.account(),
    initial = await bootstrap(),
    res = await login(user, initial);
  expect(res.statusCode).toBe(200);
  const data = success(WebSession).parse(res.json()).data,
    jar = cookieJar(res.headers['set-cookie'], initial.jar);
  const headers = {
    origin: fixture.origin,
    'content-type': 'application/json',
    cookie: jar,
    'x-csrf-token': data.csrfToken,
  };
  const stale = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/logout',
    headers,
    payload: { expectedContextRevision: '1' },
  });
  expect(stale.statusCode).toBe(409);
  const out = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/logout',
    headers,
    payload: { expectedContextRevision: '2' },
  });
  expect(out.statusCode).toBe(204);
  expect(out.body).toBe('');
  expect(out.headers['set-cookie']).toHaveLength(3);
  const state = await bootstrap(cookieJar(out.headers['set-cookie'], jar));
  expect(state.data.mode).toBe('anonymous');
  expect(state.data.contextRevision).toBe('3');
  expect(
    await fixture.sessions.authorize(
      { cookie: jar, 'x-pt-account-id': user.id },
      { scope: 'private', activity: 'none' },
    ),
  ).toEqual({ status: 'required' });
});
test('malformed JSON still consumes network admission before parsing and returns safe no-store failure', async () => {
  const before = fixture.telemetry.length;
  const res = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: { origin: fixture.origin, 'content-type': 'application/json' },
    payload: '{"duplicate":1,"duplicate":2}',
  });
  expect(res.statusCode).toBe(400);
  expect(res.headers['cache-control']).toBe('no-store');
  expect(fixture.telemetry.slice(before).map((e) => e.operation)).toEqual(['request', 'classify']);
});
test('actual loopback TLS wire preserves host-cookie flags and rejects missing/foreign Origin metadata', async () => {
  const state = await fixture.wire('/api/v1/auth/web/bootstrap', bootstrapHeaders);
  expect(state.status).toBe(200);
  const data = success(WebBootstrap).parse(JSON.parse(state.body)).data;
  expect(state.headers['set-cookie']).toHaveLength(2);
  for (const cookie of state.headers['set-cookie'] ?? [])
    expect(cookie).toContain('; Secure; HttpOnly; SameSite=Strict;');
  const refused = await fixture.wire('/api/v1/auth/web/bootstrap', {
    'x-pt-web-request': '1',
    origin: 'https://foreign.invalid',
  });
  expect(refused.status).toBe(403);
  expect(data.mode).toBe('anonymous');
});
test('managed Chromium sends real Strict host cookies on same-origin bootstrap/login/reload/logout and exposes none to JavaScript', async () => {
  const user = await fixture.account(),
    browser = await chromium.launch({ headless: true, timeout: 20000 });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    await context.route('**/*', async (route) => {
      if (new URL(route.request().url()).origin === fixture.origin) await route.continue();
      else await route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    await page.goto(fixture.origin + '/__owned_auth_harness');
    const state = await page.evaluate(async () => {
      const res = await fetch('/api/v1/auth/web/bootstrap', {
        headers: { 'X-PT-Web-Request': '1' },
        credentials: 'same-origin',
      });
      return { status: res.status, body: await res.json() };
    });
    expect(state.status).toBe(200);
    const pre = success(WebBootstrap).parse(state.body).data;
    const logged = await page.evaluate(
      async (value) => {
        const res = await fetch('/api/v1/auth/web/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': value.csrf },
          body: JSON.stringify({
            email: value.email,
            password: value.password,
            expectedContextRevision: value.revision,
          }),
        });
        return { status: res.status, body: await res.json() };
      },
      {
        email: user.email,
        password: fixture.phrase,
        csrf: pre.csrfToken,
        revision: pre.contextRevision,
      },
    );
    expect(logged.status).toBe(200);
    const data = success(WebSession).parse(logged.body).data;
    const cookies = await context.cookies();
    expect(cookies).toHaveLength(3);
    for (const cookie of cookies) {
      expect(cookie.httpOnly && cookie.secure && cookie.sameSite === 'Strict').toBe(true);
      expect(JSON.stringify(logged.body).includes(cookie.value)).toBe(false);
    }
    expect(await page.evaluate(() => document.cookie)).toBe('');
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    await page.reload();
    const restored = await page.evaluate(async () => {
      const res = await fetch('/api/v1/auth/web/bootstrap', {
        headers: { 'X-PT-Web-Request': '1' },
        credentials: 'same-origin',
      });
      return { status: res.status, body: await res.json() };
    });
    expect(restored.status).toBe(200);
    expect(success(WebBootstrap).parse(restored.body).data).toMatchObject({
      mode: 'signed_in',
      accountId: user.id,
    });
    const out = await page.evaluate(
      async (value) => {
        const res = await fetch('/api/v1/auth/web/logout', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': value.csrf },
          body: JSON.stringify({ expectedContextRevision: value.revision }),
        });
        return { status: res.status, body: await res.text() };
      },
      { csrf: data.csrfToken, revision: data.contextRevision },
    );
    expect(out).toEqual({ status: 204, body: '' });
    expect((await context.cookies()).map((c) => c.name)).toEqual(['__Host-pt-auth-context']);
    expect(/^\d+\./.test(browser.version())).toBe(true);
    console.info('Owned protocol browser engine:', browser.version());
    await context.close();
  } finally {
    await browser.close();
  }
});
test('expired anonymous proof refuses login and logout, and bootstrap replaces it without extending the old context', async () => {
  const state = await bootstrap(),
    user = await fixture.account();
  const cookie = state.jar
    .split('; ')
    .find((s) => s.startsWith('__Host-pt-preauth='))
    ?.split('=')[1];
  if (!cookie) throw Error('Synthetic anonymous cookie unavailable');
  const prints = fixture.crypto.fingerprints(
    'preauth_context',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: 'web',
      context: 'preauth_context_lookup_v1',
    },
    cookie,
  );
  await fixture.owner.query(
    `UPDATE app.preauth_contexts SET created_at=created_at-interval '31 minutes',expires_at=expires_at-interval '31 minutes'
    WHERE digest_key_id=$1 AND context_digest=$2`,
    [prints[0]?.keyId, prints[0]?.digest],
  );
  expect((await login(user, state)).statusCode).toBe(403);
  const out = await fixture.inject({
    method: 'POST',
    url: '/api/v1/auth/web/logout',
    headers: {
      origin: fixture.origin,
      'content-type': 'application/json',
      cookie: state.jar,
      'x-csrf-token': state.data.csrfToken,
    },
    payload: { expectedContextRevision: '1' },
  });
  expect(out.statusCode).toBe(403);
  const next = await bootstrap(state.jar);
  expect(next.data.contextRevision).toBe('1');
  expect(next.data.csrfToken === state.data.csrfToken).toBe(false);
});
test('anonymous expiry while hashing fences issuance before any family or credential installation', async () => {
  const state = await bootstrap(),
    user = await fixture.account();
  const cookie = state.jar
    .split('; ')
    .find((s) => s.startsWith('__Host-pt-preauth='))
    ?.split('=')[1];
  if (!cookie) throw Error('Synthetic anonymous cookie unavailable');
  const fp = fixture.crypto.fingerprints(
    'preauth_context',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: 'web',
      context: 'preauth_context_lookup_v1',
    },
    cookie,
  )[0];
  fixture.hookAfterVerification(async () => {
    await fixture.owner.query(
      `UPDATE app.preauth_contexts SET created_at=created_at-interval '31 minutes',expires_at=expires_at-interval '31 minutes'
      WHERE digest_key_id=$1 AND context_digest=$2`,
      [fp?.keyId, fp?.digest],
    );
  });
  const result = await login(user, state);
  expect(result.statusCode).toBe(409);
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        user.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
test('access expiry bootstraps anonymously while preserving the bound renewal cookie for its dedicated future operation', async () => {
  const user = await fixture.account(),
    initial = await bootstrap(),
    signed = await login(user, initial);
  expect(signed.statusCode).toBe(200);
  const data = success(WebSession).parse(signed.json()).data,
    jar = cookieJar(signed.headers['set-cookie'], initial.jar);
  await fixture.owner.query(
    "UPDATE app.session_tokens SET expires_at=clock_timestamp() WHERE session_id=$1 AND kind='access'",
    [data.session.id],
  );
  const state = await bootstrap(jar);
  expect(state.data.mode).toBe('anonymous');
  expect(state.jar.includes('__Host-pt-renewal=')).toBe(true);
  expect(state.jar.includes('__Host-pt-preauth=')).toBe(true);
});
test('ordinary private unsafe authorization accepts only current family CSRF and the actual account scope', async () => {
  const user = await fixture.account(),
    initial = await bootstrap(),
    res = await login(user, initial);
  expect(res.statusCode).toBe(200);
  const data = success(WebSession).parse(res.json()).data,
    jar = cookieJar(res.headers['set-cookie'], initial.jar),
    anonymous = await bootstrap();
  const headers = {
    origin: fixture.origin,
    'content-type': 'application/json',
    cookie: jar,
    'x-pt-account-id': user.id,
    'x-csrf-token': anonymous.data.csrfToken,
  };
  const before = (
    await fixture.owner.query('SELECT last_used_at FROM app.sessions WHERE id=$1', [
      data.session.id,
    ])
  ).rows[0];
  await expect(fixture.browser.authorizeUnsafePrivate(headers)).rejects.toMatchObject({
    status: 403,
    code: 'CSRF_FAILED',
  });
  expect(
    (
      await fixture.owner.query('SELECT last_used_at FROM app.sessions WHERE id=$1', [
        data.session.id,
      ])
    ).rows[0],
  ).toEqual(before);
  expect(
    await fixture.browser.authorizeUnsafePrivate({ ...headers, 'x-csrf-token': data.csrfToken }),
  ).toMatchObject({ accountId: user.id, sessionId: data.session.id });
});
test('reported anonymous and session CSRF deadlines are capped by the original coordination lifetime', async () => {
  const state = await bootstrap(),
    user = await fixture.account();
  const secret = state.jar
    .split('; ')
    .find((s) => s.startsWith('__Host-pt-auth-context='))
    ?.split('=')[1];
  if (!secret) throw Error('Synthetic coordination cookie unavailable');
  const fp = fixture.crypto.fingerprints(
    'browser_context',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: 'web',
      context: 'browser_context_lookup_v1',
    },
    secret,
  )[0];
  const row = (
    await fixture.owner.query(
      `WITH stamp AS MATERIALIZED (SELECT date_trunc('milliseconds',clock_timestamp()) AS at)
    UPDATE app.browser_auth_contexts SET created_at=at-interval '30 days'+interval '1 minute',expires_at=at+interval '1 minute'
    FROM stamp WHERE digest_key_id=$1 AND context_digest=$2 RETURNING expires_at`,
      [fp?.keyId, fp?.digest],
    )
  ).rows[0];
  const next = await bootstrap(state.jar);
  expect(next.data.csrfExpiresAt).toBe(row?.expires_at.toISOString());
  const result = await login(user, next);
  expect(result.statusCode).toBe(200);
  expect(success(WebSession).parse(result.json()).data.csrfExpiresAt).toBe(
    row?.expires_at.toISOString(),
  );
});
