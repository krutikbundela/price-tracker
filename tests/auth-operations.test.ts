import { test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  createAuthFlowClient,
  createNativeAuthClient,
  type FetchTransport,
} from '@price-tracker/api-client';
import { openapi } from '../packages/contracts/src/openapi.js';
import { buildApp } from '../apps/api/src/build-app.js';
const secret = 'A'.repeat(43),
  csrf = 'B'.repeat(42) + 'A';
const flow = {
  flowHandle: secret,
  purpose: 'registration',
  acknowledgement: 'request_accepted',
  expiresAt: '2026-10-29T12:10:00.000Z',
  resendAvailableAt: '2026-10-29T12:01:00.000Z',
};
function response(data: unknown, status: number) {
  return {
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    async arrayBuffer() {
      return new TextEncoder().encode(
        JSON.stringify({
          data,
          meta: {
            requestId: randomUUID(),
            serverTime: '2026-10-29T12:00:00.000Z',
            apiVersion: 'v1',
            replayed: false,
          },
        }),
      ).buffer;
    },
  };
}

test.each(['web', 'native'] as const)(
  'portable %s public helpers use only the exact transport/CSRF/receipt channels and expected statuses',
  async (transport) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch: FetchTransport = vi.fn(async (url, init) => {
      calls.push({ url, init });
      if (url.endsWith('/verify-email')) return response({ acknowledged: true }, 200);
      if (url.endsWith('/proof-status'))
        return response(
          {
            operation: 'proof',
            resourceId: null,
            resourceRevision: null,
            state: 'unavailable',
            originalStatus: null,
            expiresAt: null,
          },
          200,
        );
      return response(flow, 202);
    });
    const client = createAuthFlowClient({
      fetch,
      transport,
      base: transport === 'web' ? '/api/v1' : 'https://api.price-tracker.invalid/api/v1',
    });
    expect(fetch).not.toHaveBeenCalled();
    const context = transport === 'web' ? { csrfToken: csrf } : {};
    expect(
      (
        await client.signup(
          { email: 'synthetic@example.invalid', password: 'Synthetic-password' },
          context,
        )
      ).kind,
    ).toBe('success');
    expect((await client.resend({ flowHandle: secret }, context)).kind).toBe('success');
    expect(
      (
        await client.verifyEmail(
          { flowHandle: secret, code: '01234567' },
          { ...context, receiptKey: secret },
        )
      ).kind,
    ).toBe('success');
    expect(
      (await client.proofStatus({ flowHandle: secret, receiptKey: secret }, context)).kind,
    ).toBe('success');
    expect(calls).toHaveLength(4);
    for (const call of calls) {
      expect(call.url).toContain(`/auth/${transport}/`);
      expect(call.init).toMatchObject({
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        credentials: transport === 'web' ? 'same-origin' : 'omit',
      });
      const headers = new Headers(call.init.headers);
      expect(headers.has('authorization')).toBe(false);
      expect(headers.has('cookie')).toBe(false);
      expect(headers.has('x-pt-account-id')).toBe(false);
      expect(headers.get('x-csrf-token')).toBe(transport === 'web' ? csrf : null);
      expect(headers.get('x-pt-client')).toBe(transport === 'native' ? 'native' : null);
      expect(headers.get('idempotency-key')).toBe(
        call.url.endsWith('/verify-email') ? secret : null,
      );
    }
  },
);

test('missing/wrong context and malformed body refuse before dispatch; no public header fallback', async () => {
  const fetch = vi.fn<FetchTransport>(async () => response(flow, 202));
  const web = createAuthFlowClient({ fetch, base: '/api/v1', transport: 'web' }),
    native = createAuthFlowClient({
      fetch,
      base: 'https://api.price-tracker.invalid/api/v1',
      transport: 'native',
    });
  expect((await web.resend({ flowHandle: secret })).kind).toBe('protocol');
  expect((await native.resend({ flowHandle: secret }, { csrfToken: csrf })).kind).toBe('protocol');
  expect((await native.verifyEmail({ flowHandle: secret, code: '01234567' })).kind).toBe(
    'protocol',
  );
  expect(
    (
      await web.signup(
        { email: 'synthetic@example.invalid', password: 'test', unexpected: true } as never,
        { csrfToken: csrf },
      )
    ).kind,
  ).toBe('protocol');
  expect(fetch).not.toHaveBeenCalled();
  expect(() => createAuthFlowClient({ fetch, base: '/api/v1', transport: 'native' })).toThrow();
  expect(() =>
    createAuthFlowClient({
      fetch,
      base: 'https://api.price-tracker.invalid/api/v1',
      transport: 'other' as never,
    }),
  ).toThrow();
});

test('N/S uncertainty never automatically repeats password, proof, or issuance calls', async () => {
  const fetch = vi.fn<FetchTransport>(async () => {
    throw Error('Synthetic acknowledgement loss');
  });
  const native = createNativeAuthClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  expect((await native.login({ email: 'synthetic@example.invalid', password: 'test' })).kind).toBe(
    'uncertain',
  );
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(
    (
      await native.flows.verifyEmail(
        { flowHandle: secret, code: '01234567' },
        { receiptKey: secret },
      )
    ).kind,
  ).toBe('uncertain');
  expect(fetch).toHaveBeenCalledTimes(2);
  expect((await native.flows.resend({ flowHandle: secret })).kind).toBe('uncertain');
  expect(fetch).toHaveBeenCalledTimes(3);
});

test('incorrect success status or extra secret/owner response fields is protocol uncertainty, never a usable flow', async () => {
  const fetch = vi.fn<FetchTransport>(async () => response(flow, 200));
  const native = createAuthFlowClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
    transport: 'native',
  });
  expect(await native.resend({ flowHandle: secret })).toMatchObject({
    kind: 'protocol',
    uncertain: true,
  });
  fetch.mockResolvedValueOnce(response({ ...flow, ownerId: randomUUID() }, 202));
  expect(await native.resend({ flowHandle: secret })).toMatchObject({
    kind: 'protocol',
    uncertain: true,
  });
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('thirty-two concrete implemented OpenAPI operations have distinct IDs and no future endpoint claims', async () => {
  const entries = Object.entries(openapi.paths),
    ids: string[] = [];
  expect(entries).toHaveLength(31);
  for (const [path, definition] of entries) {
    if (path.includes('{')) expect(path).toBe('/me/sessions/{sessionId}/revoke');
    for (const operation of Object.values(definition) as { operationId: string }[])
      ids.push(operation.operationId);
  }
  expect(new Set(ids).size).toBe(32);
  expect(ids).toContain('readProofOutcomeWeb');
  expect(ids).toContain('renewSessionNative');
  for (const definition of Object.values(openapi.paths))
    for (const operation of Object.values(definition) as {
      security?: Record<string, unknown>[];
    }[]) {
      for (const alternative of operation.security ?? [])
        for (const name of Object.keys(alternative))
          expect(Object.hasOwn(openapi.components.securitySchemes, name)).toBe(true);
    }
  for (const id of ['getMe', 'updateMe', 'changePassword', 'getOperationStatus'])
    expect(ids).toContain(id);
  for (const path of [
    '/auth/web/recover',
    '/auth/native/recover',
    '/auth/web/reset-password',
    '/auth/native/reset-password',
  ])
    expect(entries.some(([entry]) => entry === path)).toBe(true);
  expect(openapi.components.schemas['SignupInput']).toMatchObject({
    properties: { password: { writeOnly: true } },
  });
  const built = buildApp({ clock: () => new Date(), ready: async () => false });
  try {
    for (const [path, definition] of entries) {
      const method = 'get' in definition ? 'GET' : 'POST';
      const rejected = await built.app.inject({ method, url: '/api/v1' + path });
      expect(rejected.statusCode).toBe(404);
      expect(rejected.headers['cache-control']).toBe('no-store');
    }
  } finally {
    await built.app.close();
  }
});

test('native logout client sends only the captured access with exact empty204 and no automatic retry', async () => {
  const fetch = vi.fn<FetchTransport>(async () => ({
    status: 204,
    headers: new Headers(),
    arrayBuffer: async () => new ArrayBuffer(0),
  }));
  const client = createNativeAuthClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  expect(fetch).not.toHaveBeenCalled();
  expect((await client.logout(secret)).kind).toBe('empty');
  const call = fetch.mock.calls[0];
  if (!call) throw Error('Expected native logout dispatch');
  const [url, init] = call;
  expect(url).toBe('https://api.price-tracker.invalid/api/v1/auth/native/logout');
  expect(init.body).toBe('{}');
  expect(init.credentials).toBe('omit');
  const h = new Headers(init.headers);
  expect(h.get('Authorization')).toBe('Bearer ' + secret);
  expect(h.get('X-PT-Client')).toBe('native');
  expect(h.get('Idempotency-Key')).toBeNull();
  expect(h.get('X-PT-Account-ID')).toBeNull();
  fetch.mockRejectedValueOnce(Error('Owned lost acknowledgement'));
  expect((await client.logout(secret)).kind).toBe('uncertain');
  expect(fetch).toHaveBeenCalledTimes(2);
});
