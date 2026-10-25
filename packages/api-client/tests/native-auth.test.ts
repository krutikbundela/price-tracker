import { test, expect } from 'vitest';
import { createNativeAuthClient } from '../src/native-auth.js';
import type { FetchTransport } from '../src/transport.js';
const id = '123e4567-e89b-42d3-a456-426614174000',
  instant = '2026-10-25T00:00:00.000Z';
// Public, nonoperational transport fixtures. No actual account/credential.
const access = 'A'.repeat(43),
  renewal = 'C'.repeat(42) + 'A';
const metadata = { requestId: id, serverTime: instant, apiVersion: 'v1', replayed: false };
const discovery = {
  user: {
    id,
    revision: '1',
    email: 'synthetic@example.invalid',
    emailVerified: true,
    displayName: null,
    status: 'active',
    createdAt: instant,
  },
  session: {
    id,
    revision: '1',
    transport: 'native',
    state: 'active',
    clientLabel: null,
    issuedAt: instant,
    lastUsedAt: instant,
    idleExpiresAt: instant,
    absoluteExpiresAt: instant,
    current: true,
    revokedAt: null,
  },
  accessExpiresAt: instant,
  rotationVersion: '1',
};
const session = { ...discovery, accessSecret: access, renewalSecret: renewal };
const packet = (data: unknown) =>
  new Response(JSON.stringify({ data, meta: metadata }), {
    headers: { 'content-type': 'application/json' },
  });
test('native operations attach only the intended credential, fixed paths and omit ambient cookies', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch: FetchTransport = async (url, init) => {
    calls.push({ url, init });
    return packet(url.endsWith('/login') ? session : discovery);
  };
  const client = createNativeAuthClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  expect(calls).toHaveLength(0);
  expect(
    (await client.login({ email: 'synthetic@example.invalid', password: 'current credential' }))
      .kind,
  ).toBe('success');
  expect((await client.discover(access)).kind).toBe('success');
  expect(calls.map((c) => c.url)).toEqual([
    'https://api.price-tracker.invalid/api/v1/auth/native/login',
    'https://api.price-tracker.invalid/api/v1/auth/native/session',
  ]);
  expect(new Headers(calls[0]?.init.headers).get('authorization')).toBeNull();
  expect(new Headers(calls[1]?.init.headers).get('authorization') === 'Bearer ' + access).toBe(
    true,
  );
  for (const call of calls) {
    const headers = new Headers(call.init.headers);
    expect(headers.get('x-pt-client')).toBe('native');
    expect(headers.has('cookie') || headers.has('origin') || headers.has('x-pt-account-id')).toBe(
      false,
    );
    expect(call.init.credentials).toBe('omit');
    expect(call.init.redirect).toBe('error');
    expect(call.init.cache).toBe('no-store');
  }
});
test('bad inputs/config and secret-bearing discovery fail before unsafe consumption', async () => {
  let calls = 0;
  const fetch: FetchTransport = async () => {
    calls++;
    return packet(session);
  };
  expect(() => createNativeAuthClient({ fetch, base: '/api/v1' })).toThrow();
  const client = createNativeAuthClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  expect(await client.discover('bad')).toEqual({ kind: 'protocol', uncertain: false });
  expect(calls).toBe(0);
  expect(await client.discover(access)).toEqual({ kind: 'protocol', uncertain: false });
  expect(calls).toBe(1);
});
test('uncertain password submission is reported once and never automatically retried', async () => {
  let calls = 0;
  const client = createNativeAuthClient({
    base: 'https://api.price-tracker.invalid/api/v1',
    fetch: async () => {
      calls++;
      throw Error('synthetic network loss');
    },
  });
  expect(
    await client.login({ email: 'synthetic@example.invalid', password: 'candidate phrase' }),
  ).toEqual({ kind: 'uncertain', reason: 'network' });
  expect(calls).toBe(1);
});
test.each([201, 202, 204])(
  'typed native operations refuse undocumented success %i without treating mutations as safe to retry',
  async (status) => {
    const fetch: FetchTransport = async () =>
      status === 204
        ? new Response(null, { status })
        : new Response(JSON.stringify({ data: session, meta: metadata }), {
            status,
            headers: { 'content-type': 'application/json' },
          });
    const client = createNativeAuthClient({
      fetch,
      base: 'https://api.price-tracker.invalid/api/v1',
    });
    expect(
      await client.login({ email: 'synthetic@example.invalid', password: 'current credential' }),
    ).toEqual({ kind: 'protocol', uncertain: true });
    expect(await client.discover(access)).toEqual({ kind: 'protocol', uncertain: false });
  },
);
test('cancellation before native password transmission has no request or credential effect', async () => {
  let calls = 0;
  const client = createNativeAuthClient({
    base: 'https://api.price-tracker.invalid/api/v1',
    fetch: async () => {
      calls++;
      return packet(session);
    },
  });
  const controller = new AbortController();
  controller.abort();
  expect(
    await client.login(
      { email: 'synthetic@example.invalid', password: 'current credential' },
      controller.signal,
    ),
  ).toEqual({ kind: 'cancelled', uncertain: false });
  expect(calls).toBe(0);
});
