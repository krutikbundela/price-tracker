import { afterEach, beforeEach, test, expect, vi } from 'vitest';
import { randomUUID, randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  WebBootstrap,
  WebSession,
  Secret,
  type Meta,
  type Failure,
} from '@price-tracker/contracts';
import type { Result, Request } from '@price-tracker/api-client';
import {
  BrowserAuthCoordinator,
  type AuthLock,
} from '../apps/web/src/features/auth/coordinator.js';
import type { WebAuthPort } from '../apps/web/src/features/auth/transport.js';
import { credentialDeadline, deadlineRemaining } from '../apps/web/src/features/auth/clock.js';
import { createWebAuthTransport } from '../apps/web/src/features/auth/transport.js';

const a = '123e4567-e89b-42d3-a456-426614174001',
  b = '123e4567-e89b-42d3-a456-426614174002',
  sid = '123e4567-e89b-42d3-a456-426614174003',
  csrf = 'A'.repeat(43),
  anchor = Date.parse('2026-10-27T12:00:00.000Z');
const owned: BrowserAuthCoordinator[] = [];
test('browser transport sends only its documented cookie/CSRF/scope channel with an exact response and no automatic retry', async () => {
  const calls: { url: string; init: RequestInit }[] = [],
    fetch = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return {
        status: 200,
        headers: { get: () => 'application/json' },
        async arrayBuffer() {
          return new TextEncoder().encode(JSON.stringify({ data: bootstrap(), meta: meta() }))
            .buffer;
        },
      };
    }),
    port = createWebAuthTransport(fetch);
  expect((await port.bootstrap(new AbortController().signal)).kind).toBe('success');
  expect(calls[0]?.url).toBe('/api/v1/auth/web/bootstrap');
  expect(calls[0]?.init).toMatchObject({
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-PT-Web-Request': '1' },
  });
  expect((await port.renew('malformed', csrf, new AbortController().signal)).kind).toBe('protocol');
  expect(fetch).toHaveBeenCalledTimes(1);
});
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(anchor);
});
afterEach(async () => {
  for (const coordinator of owned.splice(0)) coordinator.close();
  await Promise.resolve();
  vi.useRealTimers();
});
const meta = (): Meta => ({
  requestId: randomUUID(),
  serverTime: new Date(Date.now()).toISOString(),
  apiVersion: 'v1',
  replayed: false,
});
const ok = <T>(data: T): Result<T> => ({ kind: 'success', data, meta: meta() });
const failure = (status: number, code: Failure['error']['code']): Result<never> => ({
  kind: 'api',
  status,
  uncertain: false,
  failure: {
    error: {
      code,
      message: 'Synthetic refusal',
      details: [],
      retryAfterSeconds: code === 'ROTATION_SETTLING' ? 1 : null,
    },
    meta: meta(),
  },
});
function bootstrap(owner: string | null = a, session = sid, expiry = anchor + 900000) {
  return WebBootstrap.parse({
    mode: owner ? 'signed_in' : 'anonymous',
    csrfToken: csrf,
    csrfExpiresAt: new Date(anchor + 1800000).toISOString(),
    contextRevision: '1',
    accountId: owner,
    sessionId: owner ? session : null,
    accessExpiresAt: owner ? new Date(expiry).toISOString() : null,
  });
}
function session(owner = a, family = sid) {
  return WebSession.parse({
    user: {
      id: owner,
      revision: '1',
      email: 'synthetic@example.invalid',
      emailVerified: true,
      displayName: null,
      status: 'active',
      createdAt: new Date(anchor).toISOString(),
    },
    session: {
      id: family,
      revision: '2',
      transport: 'web',
      state: 'active',
      clientLabel: null,
      issuedAt: new Date(anchor).toISOString(),
      lastUsedAt: new Date(Date.now()).toISOString(),
      absoluteExpiresAt: new Date(anchor + 30 * 86400000).toISOString(),
      idleExpiresAt: new Date(anchor + 7 * 86400000).toISOString(),
      current: true,
      revokedAt: null,
    },
    accessExpiresAt: new Date(Date.now() + 900000).toISOString(),
    rotationVersion: '2',
    csrfToken: csrf,
    csrfExpiresAt: new Date(anchor + 1800000).toISOString(),
    contextRevision: '1',
  });
}
function deferred<T>() {
  let settle: ((value: T) => void) | undefined;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  if (!settle) throw Error('Missing deferred resolver');
  return { promise, resolve: settle };
}
const decoder = z.strictObject({ value: z.string() }),
  get: Request<z.infer<typeof decoder>> = { method: 'GET', path: '/me', decoder };
function fixture(lock?: AuthLock) {
  let current = bootstrap(),
    pending = false,
    hook: ((input: Request<unknown>) => Promise<Result<unknown>>) | null = null;
  const boot = vi.fn(async () => ok(current)),
    renew = vi.fn(async (operation: string) => {
      Secret.parse(operation);
      return ok(session());
    }),
    login = vi.fn(async () => ok(session()));
  const calls: { owner: string; csrf: string; method: string; signal: AbortSignal | undefined }[] =
      [],
    signals: unknown[] = [];
  const port: WebAuthPort = {
    bootstrap: () => boot(),
    renew: (operation) => renew(operation),
    login: () => login(),
    async privateRequest<T>(input: Request<T>, owner: string, proof: string): Promise<Result<T>> {
      calls.push({ owner, csrf: proof, method: input.method, signal: input.signal });
      const result = hook ? await hook(input) : ok({ value: 'synthetic' });
      return result.kind === 'success'
        ? { ...result, data: input.decoder.parse(result.data) }
        : result;
    },
  };
  const mask = vi.fn(),
    coordinator = new BrowserAuthCoordinator({
      environment: 'synthetic-web',
      port,
      clock: { monotonic: () => Date.now() - anchor, wall: () => Date.now() },
      timers: {
        set: (callback, ms) => setTimeout(callback, ms),
        clear: (timer) => clearTimeout(timer),
      },
      randomId: randomUUID,
      randomOperation: () => randomBytes(32).toString('base64url'),
      pendingLogout: () => pending,
      maskPrivate: mask,
      bus: { connect: () => () => {}, publish: (type) => signals.push({ type }) },
      ...(lock ? { lock } : {}),
    });
  owned.push(coordinator);
  return {
    coordinator,
    boot,
    renew,
    login,
    calls,
    signals,
    mask,
    setCurrent(value: WebBootstrap) {
      current = value;
    },
    setPending(value: boolean) {
      pending = value;
    },
    setHook(value: typeof hook) {
      hook = value;
    },
  };
}
test('construction is inert; bootstrap establishes an isolated verified cache with no credential in public state', async () => {
  const f = fixture();
  expect(f.boot).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  expect(await f.coordinator.start()).toBe(true);
  const scope = f.coordinator.privateScope;
  if (!scope) throw Error('Missing private scope');
  expect(scope.prefix.slice(0, 3)).toEqual(['private', 'synthetic-web', a]);
  expect(JSON.stringify(f.coordinator.getSnapshot())).not.toContain(csrf);
  expect(() => JSON.stringify(f.coordinator)).toThrow('explicit safe snapshot');
  expect(scope.client.getDefaultOptions().queries).toMatchObject({
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    networkMode: 'always',
  });
  expect(scope.client.getDefaultOptions().mutations).toMatchObject({
    retry: false,
    networkMode: 'always',
  });
});
test('late owner A response is rejected after A→B and neither caches nor generation transfer', async () => {
  const f = fixture();
  await f.coordinator.start();
  const old = f.coordinator.privateScope;
  if (!old) throw Error('Missing scope');
  old.client.setQueryData([...old.prefix, 'test'], { value: 'owner A' });
  const late = deferred<Result<unknown>>();
  f.setHook(() => late.promise);
  const read = f.coordinator.request(get);
  await vi.advanceTimersByTimeAsync(0);
  f.coordinator.receive({ version: 1, type: 'invalidate', eventId: randomUUID() });
  f.setCurrent(bootstrap(b));
  await f.coordinator.retry();
  expect(f.coordinator.getSnapshot().mode).toBe('review_required');
  late.resolve(ok({ value: 'late A' }));
  expect(await read).toEqual({ kind: 'gated', uncertain: false });
  expect(old.lease.isCurrent()).toBe(false);
  expect(old.client.getQueryCache().getAll()).toHaveLength(0);
  expect(await f.coordinator.continueAfterAccountChange()).toBe(true);
  expect(f.coordinator.privateScope?.prefix[2]).toBe(b);
  expect(f.coordinator.privateScope?.client.getQueryCache().getAll()).toHaveLength(0);
  expect(f.calls[0]?.signal?.aborted).toBe(true);
});
test('same owner new generation rejects delayed previous callbacks and gets a new QueryClient', async () => {
  const f = fixture();
  await f.coordinator.start();
  const old = f.coordinator.privateScope;
  if (!old) throw Error('Missing scope');
  const callback = vi.fn(),
    guard = old.lease.guard(callback);
  f.coordinator.receive({ version: 1, type: 'invalidate', eventId: randomUUID() });
  await f.coordinator.retry();
  expect(f.coordinator.privateScope?.client).not.toBe(old.client);
  expect(guard()).toBe(false);
  expect(callback).not.toHaveBeenCalled();
});
test('invisible and BFCache return remain masked until current verification; pagehide clears private cache synchronously', async () => {
  const f = fixture();
  await f.coordinator.start();
  const old = f.coordinator.privateScope;
  if (!old) throw Error('Missing scope');
  old.client.setQueryData([...old.prefix, 'private'], { value: 'synthetic' });
  f.coordinator.setVisible(false);
  const calls = f.boot.mock.calls.length;
  await vi.advanceTimersByTimeAsync(3600000);
  expect(f.boot).toHaveBeenCalledTimes(calls);
  expect(f.renew).not.toHaveBeenCalled();
  expect(f.coordinator.privateScope).toBeNull();
  f.coordinator.pageHide();
  expect(old.lease.isCurrent()).toBe(false);
  expect(old.client.getQueryCache().getAll()).toHaveLength(0);
  f.boot.mockImplementation(async () => ({ kind: 'network', reason: 'network', uncertain: false }));
  f.coordinator.pageShow();
  expect(f.coordinator.privateScope).toBeNull();
  await vi.advanceTimersByTimeAsync(1000);
  expect(f.coordinator.privateScope).toBeNull();
  expect(f.coordinator.getSnapshot().mode).toBe('unavailable');
  expect(f.mask).toHaveBeenCalled();
});
test('a continuously visible outage retains only the original access deadline and never timer-renews', async () => {
  const f = fixture();
  await f.coordinator.start();
  const original = f.coordinator.getSnapshot().accessExpiresAt;
  f.boot.mockImplementation(async () => ({ kind: 'network', reason: 'network', uncertain: false }));
  await vi.advanceTimersByTimeAsync(60000);
  expect(f.coordinator.getSnapshot()).toMatchObject({
    mode: 'active',
    refreshUnavailable: true,
    accessExpiresAt: original,
  });
  await vi.advanceTimersByTimeAsync(840000);
  expect(f.coordinator.privateScope).toBeNull();
  expect(f.coordinator.getSnapshot().mode).toBe('unavailable');
  expect(f.renew).not.toHaveBeenCalled();
});
test('per-tab concurrent demand is single-flight and a successful renewal enables only one pair of scoped reads', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(null));
  await f.coordinator.start();
  const held = deferred<Result<WebSession>>();
  f.renew.mockImplementation(() => held.promise);
  const first = f.coordinator.demand(),
    second = f.coordinator.demand();
  await vi.advanceTimersByTimeAsync(0);
  expect(f.renew).toHaveBeenCalledTimes(1);
  held.resolve(ok(session()));
  expect(await first).toBe(true);
  expect(await second).toBe(true);
  expect(f.coordinator.getSnapshot().ownerId).toBe(a);
});
test('uncertain renewal retries only the same saved operation; late recovery requires deliberate sign-in', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(null));
  await f.coordinator.start();
  f.renew.mockImplementation(async () => ({ kind: 'uncertain', reason: 'network' }));
  expect(await f.coordinator.demand()).toBe(false);
  expect(await f.coordinator.demand()).toBe(false);
  expect(f.renew.mock.calls[0]?.[0]).toBe(f.renew.mock.calls[1]?.[0]);
  await vi.advanceTimersByTimeAsync(60000);
  expect(await f.coordinator.demand()).toBe(false);
  expect(f.renew).toHaveBeenCalledTimes(2);
  expect(f.coordinator.getSnapshot().mode).toBe('workflow_required');
  const result = await f.coordinator.login({
    email: 'synthetic@example.invalid',
    password: 'Synthetic explicit password',
  });
  expect(result.kind).toBe('success');
  expect(f.login).toHaveBeenCalledTimes(1);
});
test.each(['ROTATION_CONFLICT', 'ROTATION_SETTLING'] as const)(
  'benign %s rechecks cookie state once without another rotation or logout',
  async (code) => {
    const f = fixture();
    await f.coordinator.start();
    let privateCalls = 0;
    f.setHook(async () =>
      ++privateCalls === 1 ? failure(401, 'AUTH_REQUIRED') : ok({ value: 'same owner' }),
    );
    f.setCurrent(bootstrap(null));
    f.renew.mockImplementation(async () => {
      f.setCurrent(bootstrap());
      return failure(409, code);
    });
    expect((await f.coordinator.request(get)).kind).toBe('success');
    expect(f.renew).toHaveBeenCalledTimes(1);
    expect(f.calls).toHaveLength(2);
    expect(f.coordinator.getSnapshot().mode).toBe('active');
  },
);
test('a mutation is never automatically renewed/replayed after transmission, and late outcome stays uncertain after logout', async () => {
  const f = fixture();
  await f.coordinator.start();
  f.setHook(async () => failure(401, 'AUTH_REQUIRED'));
  expect(
    (await f.coordinator.request({ ...get, method: 'POST', body: { deliberate: true } })).kind,
  ).toBe('api');
  expect(f.renew).not.toHaveBeenCalled();
  expect(f.calls).toHaveLength(1);
  f.setCurrent(bootstrap());
  await f.coordinator.retry();
  const held = deferred<Result<unknown>>();
  f.setHook(() => held.promise);
  const request = f.coordinator.request({ ...get, method: 'POST', body: { deliberate: true } });
  await vi.advanceTimersByTimeAsync(0);
  f.coordinator.beginLogout();
  held.resolve(ok({ value: 'acknowledged previous scope' }));
  expect(await request).toEqual({ kind: 'gated', uncertain: true });
});
test('owner mismatch even on the one safe-read replay gates immediately without installing its response', async () => {
  const f = fixture();
  await f.coordinator.start();
  let count = 0;
  f.setHook(async () =>
    ++count === 1 ? failure(401, 'AUTH_REQUIRED') : failure(401, 'AUTH_CONTEXT_CHANGED'),
  );
  expect((await f.coordinator.request(get)).kind).toBe('gated');
  expect(f.calls).toHaveLength(2);
  expect(f.coordinator.getSnapshot().mode).toBe('review_required');
});
test('late login cannot survive logout and a stale acknowledgement cannot clear a newer logout generation', async () => {
  const f = fixture(),
    held = deferred<Result<WebSession>>();
  f.setCurrent(bootstrap(null));
  f.login.mockImplementation(() => held.promise);
  const login = f.coordinator.login({
    email: 'synthetic@example.invalid',
    password: 'Synthetic explicit password',
  });
  await vi.advanceTimersByTimeAsync(0);
  const old = f.coordinator.beginLogout(),
    current = f.coordinator.beginLogout();
  held.resolve(ok(session()));
  expect(await login).toEqual({ kind: 'gated', uncertain: true });
  f.coordinator.completeLogout(old, true);
  expect(f.coordinator.getSnapshot().mode).toBe('ending_session');
  f.coordinator.completeLogout(current, false);
  expect(f.coordinator.privateScope).toBeNull();
});
test('pending/unknown durable logout gate blocks restoration and deliberate login before any transport effect', async () => {
  const f = fixture();
  f.setPending(true);
  expect(await f.coordinator.start()).toBe(false);
  expect(await f.coordinator.demand()).toBe(false);
  expect(
    (await f.coordinator.login({ email: 'synthetic@example.invalid', password: 'synthetic' })).kind,
  ).toBe('gated');
  expect(f.boot).not.toHaveBeenCalled();
  expect(f.login).not.toHaveBeenCalled();
  expect(f.coordinator.getSnapshot().mode).toBe('ending_session');
});
test('untrusted or duplicate coordination messages cannot inject an identity or credentials', async () => {
  const f = fixture();
  await f.coordinator.start();
  const generation = f.coordinator.getSnapshot().generation;
  for (const message of [
    { version: 1, type: 'invalidate', eventId: randomUUID(), csrfToken: csrf },
    { version: 1, type: 'active', eventId: randomUUID() },
    { version: 1, type: 'rotation', eventId: 'not-an-id' },
  ])
    f.coordinator.receive(message);
  expect(f.coordinator.getSnapshot().generation).toBe(generation);
  const event = { version: 1, type: 'invalidate', eventId: randomUUID() };
  f.coordinator.receive(event);
  f.coordinator.receive(event);
  await vi.advanceTimersByTimeAsync(1000);
  expect(f.boot).toHaveBeenCalledTimes(2);
  expect(f.signals).toHaveLength(0);
});
test('clock accounting subtracts the whole round trip, refuses exact expiry/rollback, and sleep only narrows access', () => {
  let mono = 200,
    wall = anchor + 200;
  const clock = { monotonic: () => mono, wall: () => wall },
    deadline = credentialDeadline(
      clock,
      { mono: 0, wall: anchor },
      { ...meta(), serverTime: new Date(anchor).toISOString() },
      [new Date(anchor + 1000).toISOString()],
      900000,
    );
  expect(deadline?.remaining).toBe(800);
  if (!deadline) throw Error('Missing valid deadline');
  mono = 300;
  wall = anchor + 900;
  expect(deadlineRemaining(clock, deadline)).toBe(100);
  wall = anchor + 1000;
  expect(deadlineRemaining(clock, deadline)).toBe(0);
  mono = 100;
  expect(deadlineRemaining(clock, deadline)).toBe(0);
  expect(
    credentialDeadline(
      clock,
      { mono: 200, wall: anchor + 200 },
      meta(),
      [new Date(anchor + 1000).toISOString()],
      900000,
    ),
  ).toBeNull();
});

test('a signal or BFCache lifecycle cannot erase an uncertain saved operation or reset its conservative cutoff', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(null));
  await f.coordinator.start();
  f.renew.mockImplementation(async () => ({ kind: 'uncertain', reason: 'network' }));
  await f.coordinator.demand();
  const operation = f.renew.mock.calls[0]?.[0];
  f.coordinator.receive({ version: 1, type: 'rotation', eventId: randomUUID() });
  await f.coordinator.demand();
  expect(f.renew.mock.calls[1]?.[0]).toBe(operation);
  f.coordinator.pageHide();
  f.coordinator.pageShow();
  await vi.advanceTimersByTimeAsync(60000);
  await f.coordinator.demand();
  expect(f.renew).toHaveBeenCalledTimes(2);
  expect(f.coordinator.getSnapshot().mode).toBe('workflow_required');
});
test('settling guidance defers further POST attempts while still permitting current-cookie recovery', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(null));
  await f.coordinator.start();
  f.renew.mockImplementation(async () => failure(409, 'ROTATION_SETTLING'));
  await f.coordinator.demand();
  await f.coordinator.demand();
  expect(f.renew).toHaveBeenCalledTimes(1);
  f.setCurrent(bootstrap());
  expect(await f.coordinator.demand()).toBe(true);
  expect(f.renew).toHaveBeenCalledTimes(1);
});
test('malformed auth responses gate instead of extending a previously verified owner', async () => {
  const f = fixture();
  await f.coordinator.start();
  f.boot.mockImplementation(async () => ({ kind: 'protocol', uncertain: false }));
  expect(await f.coordinator.retry()).toBe(false);
  expect(f.coordinator.privateScope).toBeNull();
  expect(f.coordinator.getSnapshot().mode).toBe('unavailable');
});
test('advisory signal storms cannot exceed the bounded automatic auth-read budget', async () => {
  const f = fixture();
  await f.coordinator.start();
  for (let index = 0; index < 35; index++) {
    f.coordinator.receive({ version: 1, type: 'rotation', eventId: randomUUID() });
    await vi.advanceTimersByTimeAsync(1000);
  }
  expect(f.boot.mock.calls.length).toBeLessThanOrEqual(30);
  expect(f.renew).not.toHaveBeenCalled();
  expect(f.coordinator.privateScope).toBeNull();
});
test('the uncertain-operation timer erases recovery authority without network traffic and a hint cannot reopen it', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(null));
  await f.coordinator.start();
  f.renew.mockImplementation(async () => ({ kind: 'uncertain', reason: 'network' }));
  await f.coordinator.demand();
  const reads = f.boot.mock.calls.length;
  await vi.advanceTimersByTimeAsync(60000);
  expect(f.boot).toHaveBeenCalledTimes(reads);
  expect(f.coordinator.getSnapshot().mode).toBe('workflow_required');
  f.coordinator.receive({ version: 1, type: 'rotation', eventId: randomUUID() });
  await f.coordinator.demand();
  expect(f.coordinator.getSnapshot().mode).toBe('workflow_required');
  expect(f.renew).toHaveBeenCalledTimes(1);
});
test('owner review survives hints and visibility/BFCache transitions even if cookies switch back to the prior owner', async () => {
  const f = fixture();
  await f.coordinator.start();
  f.setCurrent(bootstrap(b));
  await f.coordinator.retry();
  expect(f.coordinator.getSnapshot().mode).toBe('review_required');
  const reads = f.boot.mock.calls.length;
  f.setCurrent(bootstrap(a));
  f.coordinator.receive({ version: 1, type: 'rotation', eventId: randomUUID() });
  f.coordinator.setVisible(false);
  f.coordinator.setVisible(true);
  f.coordinator.pageHide();
  f.coordinator.pageShow();
  await vi.advanceTimersByTimeAsync(1000);
  expect(f.coordinator.getSnapshot().mode).toBe('review_required');
  expect(f.coordinator.privateScope).toBeNull();
  expect(f.boot).toHaveBeenCalledTimes(reads);
  expect(await f.coordinator.continueAfterAccountChange()).toBe(true);
  expect(f.coordinator.getSnapshot().ownerId).toBe(a);
});
test('verification-required workflow cannot be bypassed by a valid preexisting cookie or a coordination hint', async () => {
  const f = fixture();
  f.setCurrent(bootstrap(b));
  f.login.mockImplementation(async () => failure(403, 'VERIFICATION_REQUIRED'));
  await f.coordinator.login({
    email: 'pending@example.invalid',
    password: 'Synthetic explicit password',
  });
  expect(f.coordinator.getSnapshot().mode).toBe('workflow_required');
  const reads = f.boot.mock.calls.length;
  f.coordinator.receive({ version: 1, type: 'invalidate', eventId: randomUUID() });
  await f.coordinator.retry();
  f.coordinator.pageHide();
  f.coordinator.pageShow();
  await vi.advanceTimersByTimeAsync(1000);
  expect(f.coordinator.privateScope).toBeNull();
  expect(f.boot).toHaveBeenCalledTimes(reads);
  f.login.mockImplementation(async () => ok(session(b)));
  expect(
    (
      await f.coordinator.login({
        email: 'verified@example.invalid',
        password: 'Synthetic explicit password',
      })
    ).kind,
  ).toBe('success');
  expect(f.coordinator.getSnapshot().ownerId).toBe(b);
});
