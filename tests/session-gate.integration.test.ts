import { beforeAll, afterAll, test, expect } from 'vitest';
import { chromium } from '@playwright/test';
import { allowOwnedPort } from '@price-tracker/test-support/node';
import { WebBootstrap, WebSession } from '@price-tracker/contracts';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
import { launch, exit } from './support/process.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>;
beforeAll(async () => {
  f = await browserAuthFixture({ gate: true });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((ok) => {
    resolve = ok;
  });
  return { promise, resolve };
}

test('actual late Set-Cookie installation after account replacement cannot restore revoked authority', async () => {
  const a = await f.account(),
    b = await f.account();
  const browser = await chromium.launch({ headless: true }),
    context = await browser.newContext({ ignoreHTTPSErrors: true });
  const held = deferred(),
    release = deferred();
  let oldAccess = '',
    oldSession = '';
  let late: Promise<{ status: number; body: unknown }> | undefined;
  try {
    await context.route('**/*', async (route) => {
      if (new URL(route.request().url()).origin === f.origin) await route.continue();
      else await route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    await page.goto(f.origin + '/__owned_auth_harness');
    const initial = await page.evaluate(async () => {
      const response = await fetch('/api/v1/auth/web/bootstrap', {
        headers: { 'X-PT-Web-Request': '1' },
        credentials: 'same-origin',
      });
      return { status: response.status, body: await response.json() };
    });
    expect(initial.status).toBe(200);
    const pre = WebBootstrap.parse(initial.body.data);
    f.holdNextLoginResponse(async (body, cookies) => {
      const data = WebSession.parse(JSON.parse(body).data);
      expect(data.user.id).toBe(a.id);
      oldSession = data.session.id;
      const cookie = cookies.find((value) => value.startsWith('__Host-pt-access='));
      oldAccess = cookie?.split(';')[0]?.slice('__Host-pt-access='.length) ?? '';
      if (!oldAccess) throw Error('Owned late cookie missing');
      held.resolve();
      await release.promise;
    });
    late = page.evaluate(
      async (input) => {
        const response = await fetch('/api/v1/auth/web/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': input.csrf },
          body: JSON.stringify({
            email: input.email,
            password: input.password,
            expectedContextRevision: input.revision,
          }),
        });
        return { status: response.status, body: await response.json() };
      },
      { email: a.email, password: f.phrase, csrf: pre.csrfToken, revision: pre.contextRevision },
    );
    void late.catch(() => undefined);
    await Promise.race([
      held.promise,
      late.then(() => {
        throw Error('Owned login response escaped its barrier');
      }),
    ]);
    // The server committed A; headers have deliberately not reached Chromium.
    const next = await page.evaluate(async () => {
      const response = await fetch('/api/v1/auth/web/bootstrap', {
        headers: { 'X-PT-Web-Request': '1' },
        credentials: 'same-origin',
      });
      return { status: response.status, body: await response.json() };
    });
    expect(next.status).toBe(200);
    const nextPre = WebBootstrap.parse(next.body.data);
    const signedB = await page.evaluate(
      async (input) => {
        const response = await fetch('/api/v1/auth/web/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': input.csrf },
          body: JSON.stringify({
            email: input.email,
            password: input.password,
            expectedContextRevision: input.revision,
          }),
        });
        return { status: response.status, body: await response.json() };
      },
      {
        email: b.email,
        password: f.phrase,
        csrf: nextPre.csrfToken,
        revision: nextPre.contextRevision,
      },
    );
    expect(signedB.status).toBe(200);
    expect(WebSession.parse(signedB.body.data).user.id).toBe(b.id);
    const ownedB = await page.evaluate(async (owner) => {
      const response = await fetch('/__owned_private_principal', {
        headers: { 'X-PT-Account-ID': owner },
      });
      return { status: response.status, body: await response.json() };
    }, b.id);
    expect(ownedB).toEqual({ status: 200, body: { ownerId: b.id } });
    const mismatched = await page.evaluate(async (owner) => {
      const response = await fetch('/__owned_private_principal', {
        headers: { 'X-PT-Account-ID': owner },
      });
      return { status: response.status, body: await response.json() };
    }, a.id);
    expect(mismatched.status).toBe(401);
    expect(mismatched.body.error.code).toBe('AUTH_CONTEXT_CHANGED');
    expect(
      (await f.owner.query('SELECT state FROM app.sessions WHERE id=$1', [oldSession])).rows[0]
        ?.state,
    ).toBe('revoked');
    release.resolve();
    expect((await late).status).toBe(200);
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === '__Host-pt-access' && cookie.value === oldAccess,
      ),
    ).toBe(true);
    for (const owner of [a.id, b.id]) {
      const refused = await page.evaluate(async (expected) => {
        const response = await fetch('/__owned_private_principal', {
          headers: { 'X-PT-Account-ID': expected },
        });
        return { status: response.status, body: await response.json() };
      }, owner);
      expect(refused.status).toBe(401);
      expect(refused.body.ownerId).toBeUndefined();
    }
    const checked = await page.evaluate(async () => {
      const response = await fetch('/api/v1/auth/web/bootstrap', {
        headers: { 'X-PT-Web-Request': '1' },
        credentials: 'same-origin',
      });
      return { status: response.status, body: await response.json() };
    });
    expect(checked.status).toBe(200);
    expect(WebBootstrap.parse(checked.body.data)).toMatchObject({
      mode: 'anonymous',
      accountId: null,
      sessionId: null,
    });
    expect(await page.evaluate(() => document.cookie)).toBe('');
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    console.info('Owned late-cookie browser engine:', browser.version());
  } finally {
    release.resolve();
    await late?.catch(() => undefined);
    await context.close();
    await browser.close();
  }
});

test('actual revocation is visible in two separate API processes and survives crash/restart', async () => {
  const user = await f.account();
  const bootstrap = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { origin: f.origin, 'x-pt-web-request': '1' },
  });
  expect(bootstrap.statusCode).toBe(200);
  const pre = WebBootstrap.parse(bootstrap.json().data),
    original = cookieJar(bootstrap.headers['set-cookie']);
  const logged = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: f.origin,
      cookie: original,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
    },
    payload: {
      email: user.email,
      password: f.phrase,
      expectedContextRevision: pre.contextRevision,
    },
  });
  expect(logged.statusCode).toBe(200);
  const data = WebSession.parse(logged.json().data),
    jar = cookieJar(logged.headers['set-cookie'], original);
  const environment = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('PT_'))),
    ...f.env(),
  };
  const children: Awaited<ReturnType<typeof launch>>[] = [];
  async function start() {
    const instance = await launch('tests/support/auth-replica-child.ts', environment);
    children.push(instance);
    if (!instance.started.port || !instance.started.instance)
      throw Error('Owned auth replica identity missing');
    return instance;
  }
  async function probe(instance: Awaited<ReturnType<typeof launch>>, owner: string | null) {
    const port = instance.started.port;
    if (!port) throw Error('Owned replica port missing');
    allowOwnedPort(port);
    const response = await fetch(`http://127.0.0.1:${port}/__owned_private_principal`, {
      headers: { cookie: jar, ...(owner === null ? {} : { 'X-PT-Account-ID': owner }) },
      signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, body: await response.json() };
  }
  try {
    const a = await start(),
      b = await start();
    expect(await probe(a, user.id)).toEqual({ status: 200, body: { ownerId: user.id } });
    expect(await probe(b, user.id)).toEqual({ status: 200, body: { ownerId: user.id } });
    expect((await probe(a, null)).status).toBe(400);
    expect((await probe(b, 'invalid')).status).toBe(400);
    const out = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/web/logout',
      headers: {
        origin: f.origin,
        cookie: jar,
        'content-type': 'application/json',
        'x-csrf-token': data.csrfToken,
      },
      payload: { expectedContextRevision: data.contextRevision },
    });
    expect(out.statusCode).toBe(204);
    expect((await probe(a, user.id)).status).toBe(401);
    expect((await probe(b, user.id)).status).toBe(401);
    a.child.kill('SIGKILL');
    await exit(a.child, false);
    const restarted = await start();
    expect(restarted.started.instance).not.toBe(a.started.instance);
    expect((await probe(restarted, user.id)).status).toBe(401);
    expect((await probe(b, user.id)).status).toBe(401);
    expect(
      (await f.owner.query('SELECT state FROM app.sessions WHERE id=$1', [data.session.id])).rows[0]
        ?.state,
    ).toBe('revoked');
  } finally {
    for (const instance of children.reverse()) await exit(instance.child);
  }
});
