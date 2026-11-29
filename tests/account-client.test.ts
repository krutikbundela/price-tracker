import { test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  createAccountClient,
  createAuthFlowClient,
  createMutationController,
  type FetchTransport,
  type Result,
} from '@price-tracker/api-client';
import { createGenerationController } from '../apps/web/src/scope/generation.js';
import type { MutationReceipt } from '@price-tracker/contracts';
const owner = randomUUID(),
  other = randomUUID(),
  key = 'A'.repeat(43),
  csrf = 'C'.repeat(42) + 'A',
  at = '2026-11-01T00:00:00.000Z';
const user = {
  id: owner,
  revision: '1',
  email: 'synthetic@example.invalid',
  emailVerified: true,
  displayName: null,
  status: 'active',
  createdAt: at,
};
const meta = { requestId: randomUUID(), serverTime: at, apiVersion: 'v1', replayed: false };
const packet = (data: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify({ data, meta }), {
    status,
    headers: status === 204 ? {} : { 'content-type': 'application/json' },
  });
const receipt = (
  operation = 'changePassword',
  state: 'completed' | 'unavailable' = 'completed',
): MutationReceipt => ({
  operation,
  resourceId: null,
  resourceRevision: null,
  state,
  originalStatus: state === 'completed' ? 200 : null,
  expiresAt: state === 'completed' ? '2026-11-02T00:00:00.000Z' : null,
});
test.each(['web', 'native'] as const)(
  'private %s client is inert, uses explicit owner/transport and enforces method-specific keys',
  async (transport) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch: FetchTransport = async (url, init) => {
      calls.push({ url, init });
      return url.endsWith('logout-all') ? packet(null, 204) : packet(user);
    };
    const c = createAccountClient({
      fetch,
      transport,
      base: transport === 'web' ? '/api/v1' : 'https://api.price-tracker.invalid/api/v1',
    });
    expect(calls).toHaveLength(0);
    const ctx = {
      accountId: owner,
      ...(transport === 'web' ? { csrfToken: csrf } : { accessSecret: key }),
    };
    expect((await c.getMe(ctx)).kind).toBe('success');
    expect((await c.getMe({ ...ctx, idempotencyKey: key })).kind).toBe('protocol');
    expect((await c.updateMe({ expectedRevision: '1', displayName: null }, ctx)).kind).toBe(
      'protocol',
    );
    expect(
      (
        await c.updateMe(
          { expectedRevision: '1', displayName: null },
          { ...ctx, idempotencyKey: key },
        )
      ).kind,
    ).toBe('success');
    expect(
      (await c.logoutAll({ expectedRevision: '1', grant: key }, { ...ctx, idempotencyKey: key }))
        .kind,
    ).toBe('empty');
    expect(calls).toHaveLength(3);
    for (const call of calls) {
      const headers = new Headers(call.init.headers);
      expect(headers.get('x-pt-account-id')).toBe(owner);
      expect(call.init.credentials).toBe(transport === 'web' ? 'same-origin' : 'omit');
      expect(call.init.redirect).toBe('error');
      expect(call.init.cache).toBe('no-store');
      expect(headers.has('authorization')).toBe(transport === 'native');
    }
  },
);
test('foreign DTOs, receipt bindings, unimplemented status operations, pagination bounds and unsafe paths fail closed', async () => {
  let data: unknown = { ...user, id: other };
  const fetch = vi.fn<FetchTransport>(async () => packet(data));
  const c = createAccountClient({
      fetch,
      transport: 'native',
      base: 'https://api.price-tracker.invalid/api/v1',
    }),
    ctx = { accountId: owner, accessSecret: key };
  expect((await c.getMe(ctx)).kind).toBe('protocol');
  data = { ...receipt(), resourceId: other };
  expect(
    await c.operationStatus({ operation: 'changePassword', idempotencyKey: key }, ctx),
  ).toMatchObject({ kind: 'protocol', uncertain: false });
  expect(
    await c.operationStatus(
      { operation: 'deleteEverything' as 'updateMe', idempotencyKey: key },
      ctx,
    ),
  ).toMatchObject({ kind: 'protocol', uncertain: false });
  expect((await c.listSessions({ limit: 101 }, ctx)).kind).toBe('protocol');
  expect(
    (
      await c.revokeSession(
        '../me',
        { expectedRevision: '1', grant: key },
        { ...ctx, idempotencyKey: key },
      )
    ).kind,
  ).toBe('protocol');
  expect(fetch).toHaveBeenCalledTimes(2);
});
test('receipt POST failures are read failures; password/reset writes remain uncertain and never retry', async () => {
  const fetch = vi.fn<FetchTransport>(async () => {
    throw Error('Owned lost response');
  });
  const c = createAccountClient({
      fetch,
      transport: 'native',
      base: 'https://api.price-tracker.invalid/api/v1',
    }),
    ctx = { accountId: owner, accessSecret: key };
  expect(
    await c.changePassword(
      {
        expectedRevision: '1',
        grant: key,
        newPassword: 'Synthetic sufficiently long new password',
      },
      { ...ctx, idempotencyKey: key },
    ),
  ).toMatchObject({ kind: 'uncertain' });
  expect(
    await c.operationStatus({ operation: 'changePassword', idempotencyKey: key }, ctx),
  ).toMatchObject({ kind: 'network', uncertain: false });
  const flows = createAuthFlowClient({
    fetch,
    transport: 'native',
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  expect(
    await flows.resetPassword(
      {
        flowHandle: key,
        code: '12345678',
        newPassword: 'Synthetic sufficiently long new password',
      },
      { receiptKey: key },
    ),
  ).toMatchObject({ kind: 'uncertain' });
  expect(await flows.deletionStatus({ operationId: randomUUID(), receiptKey: key })).toMatchObject({
    kind: 'network',
    uncertain: false,
  });
  expect(fetch).toHaveBeenCalledTimes(4);
});
test('generation replacement clears intent synchronously and rejects A-to-B or same-owner-new-generation late successes', async () => {
  for (const nextOwner of [other, owner]) {
    const scope = createGenerationController({ ownerId: owner, generation: randomUUID() });
    const c = createMutationController({ scope, randomSecret: () => key });
    let finish: ((result: Result<unknown>) => void) | undefined;
    const call = c.run(
      'changePassword',
      async () =>
        new Promise<Result<unknown>>((resolve) => {
          finish = resolve;
        }),
    );
    expect(c.getSnapshot().phase).toBe('submitting');
    expect(
      await c.run('changePassword', async () => {
        throw Error('Duplicate dispatched');
      }),
    ).toMatchObject({ kind: 'gated' });
    scope.replace({ ownerId: nextOwner, generation: randomUUID() });
    expect(c.getSnapshot()).toEqual({ phase: 'idle', operation: null });
    if (!finish) throw Error('Owned release missing');
    finish({ kind: 'success', data: { private: 'old' }, meta: { ...meta, apiVersion: 'v1' } });
    expect(await call).toEqual({ kind: 'gated', uncertain: true });
    expect(c.getSnapshot().phase).toBe('idle');
    c.dispose();
  }
});
test('one unknown intent keeps only a receipt; unavailable stays unknown and a safe outcome read confirms without resubmitting proof', async () => {
  const scope = createGenerationController({ ownerId: owner, generation: randomUUID() }),
    c = createMutationController({ scope, randomSecret: () => key });
  const send = vi.fn(async (): Promise<Result<never>> => ({
    kind: 'uncertain',
    reason: 'network',
  }));
  await c.run('changePassword', send);
  expect(c.getSnapshot()).toEqual({ phase: 'unknown', operation: 'changePassword' });
  expect(JSON.stringify(c.getSnapshot())).not.toContain(key);
  expect(() => JSON.stringify(c)).toThrow('not serializable');
  const read = vi.fn(
    async (operation: string, receiptKey: string): Promise<Result<MutationReceipt>> => {
      expect(operation).toBe('changePassword');
      expect(receiptKey).toBe(key);
      return {
        kind: 'success',
        data: receipt(operation, 'unavailable'),
        meta: { ...meta, apiVersion: 'v1' },
      };
    },
  );
  expect((await c.reconcile(read)).phase).toBe('unknown');
  expect(
    (
      await c.reconcile(async () => ({
        kind: 'success',
        data: receipt(),
        meta: { ...meta, apiVersion: 'v1' },
      }))
    ).phase,
  ).toBe('confirmed');
  expect(send).toHaveBeenCalledTimes(1);
  c.dispose();
});

test('unknown receipt expires conservatively at24 hours, clears its capability and never replays on reconnect', async () => {
  vi.useFakeTimers();
  const scope = createGenerationController({ ownerId: owner, generation: randomUUID() }),
    c = createMutationController({ scope, randomSecret: () => key });
  try {
    const send = vi.fn(async (): Promise<Result<never>> => ({
      kind: 'uncertain',
      reason: 'network',
    }));
    await c.run('changePassword', send);
    vi.advanceTimersByTime(86400000);
    expect(c.getSnapshot()).toEqual({ phase: 'expired', operation: 'changePassword' });
    const read = vi.fn(async (): Promise<Result<MutationReceipt>> => ({
      kind: 'success',
      data: receipt(),
      meta: { ...meta, apiVersion: 'v1' },
    }));
    await c.reconcile(read);
    expect(read).not.toHaveBeenCalled();
    expect(await c.run('changePassword', send)).toMatchObject({ kind: 'gated' });
    expect(send).toHaveBeenCalledTimes(1);
    c.discard();
    expect(c.getSnapshot().phase).toBe('idle');
  } finally {
    c.dispose();
    vi.useRealTimers();
  }
});
test('wrong, expired or private S receipt payload cannot establish completion', async () => {
  const scope = createGenerationController({ ownerId: owner, generation: randomUUID() }),
    c = createMutationController({ scope, randomSecret: () => key });
  try {
    await c.run('changePassword', async () => ({ kind: 'uncertain', reason: 'network' }));
    for (const data of [
      { ...receipt(), operation: 'logoutAllSessions' },
      { ...receipt(), expiresAt: at },
      { ...receipt(), resourceId: other },
      { ...receipt(), originalStatus: 204 },
    ]) {
      expect(
        (
          await c.reconcile(async () => ({
            kind: 'success',
            data,
            meta: { ...meta, apiVersion: 'v1' },
          }))
        ).phase,
      ).toBe('unknown');
    }
  } finally {
    c.dispose();
  }
});
test('reentrant scope replacement at submission notification prevents even the first dispatch', async () => {
  const scope = createGenerationController({ ownerId: owner, generation: randomUUID() }),
    c = createMutationController({ scope, randomSecret: () => key });
  const unsubscribe = c.subscribe(() => {
    if (c.getSnapshot().phase === 'submitting')
      scope.replace({ ownerId: other, generation: randomUUID() });
  });
  const send = vi.fn(async (): Promise<Result<never>> => ({ kind: 'empty' }));
  expect(await c.run('logoutAllSessions', send)).toEqual({ kind: 'gated', uncertain: false });
  expect(send).not.toHaveBeenCalled();
  unsubscribe();
  c.dispose();
});
