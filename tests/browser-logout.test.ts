import { test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  createBrowserLogoutController,
  logoutStorageKey,
  logoutAcknowledgementKey,
  type LogoutStorage,
} from '../apps/web/src/features/auth/logout.js';
import type { WebLogoutPort } from '../apps/web/src/features/auth/transport.js';
import { createWebAuthTransport } from '../apps/web/src/features/auth/transport.js';
import type { Result } from '@price-tracker/api-client';
import type { WebBootstrap } from '@price-tracker/contracts';
function required<T>(value: T | null | undefined): T {
  if (value == null) throw Error('Expected owned test value');
  return value;
}
function storage(): LogoutStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}
function fixture() {
  const local = storage(),
    session = storage();
  let epoch = 0;
  const port: WebLogoutPort = {
    bootstrap: vi.fn(async (): Promise<Result<WebBootstrap>> => ({
      kind: 'success',
      data: {
        mode: 'anonymous',
        csrfToken: 'A'.repeat(43),
        csrfExpiresAt: '2026-11-01T00:10:00.000Z',
        contextRevision: '3',
        accountId: null,
        sessionId: null,
        accessExpiresAt: null,
      },
      meta: {
        requestId: randomUUID(),
        apiVersion: 'v1',
        replayed: false,
        serverTime: '2026-11-01T00:00:00.000Z',
      },
    })),
    logout: vi.fn(async (): Promise<Result<never>> => ({ kind: 'empty' })),
  };
  const coordinator = { beginLogout: vi.fn(() => ++epoch), completeLogout: vi.fn() };
  const options = {
    local: () => local,
    session: () => session,
    randomId: randomUUID,
    port,
    coordinator,
  };
  return {
    local,
    session,
    port,
    coordinator,
    options,
    create: () => createBrowserLogoutController(options),
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((ok) => {
    resolve = ok;
  });
  return { promise, resolve };
}
test('logout masks first, persists nonsecret intent before network, and removes only confirmed matching markers', async () => {
  const f = fixture(),
    controller = f.create();
  expect(controller.pending()).toBe(false);
  vi.mocked(f.port.bootstrap).mockImplementationOnce(async () => {
    expect(f.coordinator.beginLogout).toHaveBeenCalledTimes(1);
    const raw = required(f.local.getItem(logoutStorageKey));
    expect(Object.keys(JSON.parse(raw))).toEqual(['version', 'pending', 'intentId']);
    expect(controller.pending()).toBe(true);
    return { kind: 'network', reason: 'network', uncertain: false };
  });
  expect(await controller.logout()).toMatchObject({ confirmed: false, durability: 'origin' });
  expect(f.port.logout).not.toHaveBeenCalled();
  expect(f.create().pending()).toBe(true); // New controller models cold reload.
  expect(await controller.retry()).toMatchObject({ confirmed: true, restorationGated: false });
  expect(f.coordinator.completeLogout).toHaveBeenCalledWith(2, true);
  expect(f.create().pending()).toBe(false);
});
test('session fallback and inaccessible/invalid storage remain conservatively gated across reconstruction', async () => {
  const f = fixture();
  f.options.local = () => {
    throw Error('blocked');
  };
  vi.mocked(f.port.logout).mockResolvedValue({ kind: 'uncertain', reason: 'network' });
  expect(await f.create().logout()).toMatchObject({ confirmed: false, durability: 'tab' });
  expect(f.session.getItem(logoutStorageKey)).not.toBeNull();
  expect(f.create().pending()).toBe(true);
  f.options.session = () => {
    throw Error('blocked too');
  };
  expect(await f.create().logout()).toMatchObject({ confirmed: false, durability: 'memory' });
  expect(f.create().pending()).toBe(true);
  const g = fixture();
  g.local.setItem(logoutStorageKey, '{"pending":false}');
  expect(g.create().pending()).toBe(true);
});
test('confirmed fallback releases this document only; unreadable storage on reconstruction still requires confirmation', async () => {
  const f = fixture();
  f.options.local = () => {
    throw Error('Blocked origin storage');
  };
  const c = f.create();
  expect(c.pending()).toBe(true);
  expect(await c.logout()).toMatchObject({
    confirmed: true,
    durability: 'tab',
    restorationGated: false,
  });
  expect(c.pending()).toBe(false);
  expect(f.create().pending()).toBe(true);
});
test('late acknowledgement cannot clear a newer intent, even a second logout by the same owner', async () => {
  const f = fixture(),
    c = f.create(),
    held = deferred<Result<never>>();
  vi.mocked(f.port.logout).mockReturnValueOnce(held.promise);
  const old = c.logout();
  await vi.waitFor(() => expect(f.port.logout).toHaveBeenCalledTimes(1));
  vi.mocked(f.port.logout).mockResolvedValueOnce({ kind: 'uncertain', reason: 'network' });
  await c.logout();
  const marker = f.local.getItem(logoutStorageKey);
  held.resolve({ kind: 'empty' });
  await old;
  expect(f.local.getItem(logoutStorageKey)).toBe(marker);
  expect(c.pending()).toBe(true);
  expect(f.coordinator.completeLogout).not.toHaveBeenCalled();
});
test('another tab newer marker survives completion; both stores require matching confirmed cleanup', async () => {
  const f = fixture(),
    c = f.create();
  f.session.setItem(
    logoutStorageKey,
    JSON.stringify({ version: 1, pending: true, intentId: randomUUID() }),
  );
  vi.mocked(f.port.logout).mockImplementationOnce(async () => {
    f.local.setItem(
      logoutStorageKey,
      JSON.stringify({ version: 1, pending: true, intentId: randomUUID() }),
    );
    return { kind: 'empty' };
  });
  expect(await c.logout()).toMatchObject({ confirmed: true, restorationGated: true });
  expect(f.session.getItem(logoutAcknowledgementKey)).not.toBeNull();
  expect(c.pending()).toBe(true);
  expect(f.coordinator.completeLogout).toHaveBeenCalledWith(1, false);
});
test('cross-tab write between acknowledgement operations cannot be erased by an older completion', async () => {
  const f = fixture(),
    c = f.create(),
    set = f.local.setItem.bind(f.local),
    newer = randomUUID();
  vi.spyOn(f.local, 'setItem').mockImplementation((key, value) => {
    if (key === logoutAcknowledgementKey)
      set(logoutStorageKey, JSON.stringify({ version: 1, pending: true, intentId: newer }));
    set(key, value);
  });
  expect(await c.logout()).toMatchObject({ confirmed: true, restorationGated: true });
  expect(JSON.parse(required(f.local.getItem(logoutStorageKey))).intentId).toBe(newer);
  expect(f.create().pending()).toBe(true);
});
test('bounded coordination conflict reacquires only context while private gate stays closed', async () => {
  const f = fixture(),
    c = f.create();
  vi.mocked(f.port.logout).mockResolvedValue({
    kind: 'api',
    status: 409,
    uncertain: false,
    failure: {
      error: {
        code: 'AUTH_COORDINATION_CONFLICT',
        message: 'Conflict',
        details: [],
        retryAfterSeconds: null,
      },
      meta: {
        requestId: randomUUID(),
        serverTime: '2026-11-01T00:00:00.000Z',
        apiVersion: 'v1',
        replayed: false,
      },
    },
  });
  expect(await c.logout()).toMatchObject({ confirmed: false });
  expect(f.port.logout).toHaveBeenCalledTimes(2);
  expect(f.port.bootstrap).toHaveBeenCalledTimes(2);
  expect(c.pending()).toBe(true);
});
test('web logout transport is explicit JSON, no key/owner, same-origin cookies and exact empty204', async () => {
  const fetch = vi.fn(async () => ({
    status: 204,
    headers: new Headers(),
    arrayBuffer: async () => new ArrayBuffer(0),
  }));
  const client = createWebAuthTransport(fetch);
  expect((await client.logout('3', 'A'.repeat(43), new AbortController().signal)).kind).toBe(
    'empty',
  );
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(call[0]).toBe('/api/v1/auth/web/logout');
  expect(call[1].credentials).toBe('same-origin');
  expect(call[1].body).toBe('{"expectedContextRevision":"3"}');
  expect(JSON.stringify(call[1].headers).toLowerCase()).not.toMatch(
    /idempotency|account-id|authorization/,
  );
});
