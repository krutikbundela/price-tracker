import { test, expect } from 'vitest';
import { Currency } from '@price-tracker/contracts';
import { createClient, type FetchTransport } from '../src/transport.js';
const meta = {
  requestId: '22222222-2222-4222-8222-222222222222',
  serverTime: '2026-10-09T00:00:00.000Z',
  apiVersion: 'v1',
  replayed: false,
};
function client(fetch: FetchTransport, timeoutMs = 100) {
  return createClient({
    fetch,
    base: '/api/v1',
    credentials: 'same-origin',
    headers: async () => ({}),
    timeoutMs,
  });
}
test('success, exact envelopes, API failure and empty 204', async () => {
  const good = client(async (_url, init) => {
    expect(init.credentials).toBe('same-origin');
    expect(init.redirect).toBe('error');
    return new Response(JSON.stringify({ data: 'INR', meta }), {
      headers: { 'content-type': 'application/json' },
    });
  });
  expect(await good.request({ method: 'GET', path: '/harness', decoder: Currency })).toEqual({
    kind: 'success',
    data: 'INR',
    meta,
  });
  const empty = client(async () => new Response(null, { status: 204 }));
  expect(await empty.request({ method: 'DELETE', path: '/harness', decoder: Currency })).toEqual({
    kind: 'empty',
  });
  const failure = {
    error: {
      code: 'AUTH_REQUIRED',
      message: 'Session required',
      details: [],
      retryAfterSeconds: null,
    },
    meta,
  };
  expect(
    await client(
      async () =>
        new Response(JSON.stringify(failure), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
    ).request({ method: 'GET', path: '/harness', decoder: Currency }),
  ).toEqual({ kind: 'api', status: 401, failure, uncertain: false });
});
test('malformed, duplicate, missing, extra and non-JSON responses are protocol failures', async () => {
  for (const raw of [
    '<html>failed</html>',
    JSON.stringify({ data: 'USD', meta }),
    JSON.stringify({ data: 'INR' }),
    JSON.stringify({ data: 'INR', meta, extra: 1 }),
    '{"data":"INR","data":"USD","meta":{}}',
  ])
    expect(
      await client(
        async () => new Response(raw, { headers: { 'content-type': 'application/json' } }),
      ).request({ method: 'POST', path: '/harness', decoder: Currency }),
    ).toEqual({ kind: 'protocol', uncertain: true });
  expect(
    await client(async () => new Response('oops')).request({
      method: 'GET',
      path: '/harness',
      decoder: Currency,
    }),
  ).toEqual({ kind: 'protocol', uncertain: false });
  expect(
    await client(
      async () =>
        new Response(new Uint8Array([255]), { headers: { 'content-type': 'application/json' } }),
    ).request({ method: 'GET', path: '/harness', decoder: Currency }),
  ).toEqual({ kind: 'protocol', uncertain: false });
});
test('response loss, cancellation and finite deadlines never reissue a mutation', async () => {
  let count = 0;
  const lost = client(async () => {
    count++;
    throw new Error('Bearer SECRET sentinel');
  });
  expect(await lost.request({ method: 'POST', path: '/harness', decoder: Currency })).toEqual({
    kind: 'uncertain',
    reason: 'network',
  });
  expect(count).toBe(1);
  expect(await lost.request({ method: 'GET', path: '/harness', decoder: Currency })).toEqual({
    kind: 'network',
    reason: 'network',
    uncertain: false,
  });
  const abort = new AbortController();
  const hanging = client(async () => new Promise(() => undefined), 50);
  const pending = hanging.request({
    method: 'POST',
    path: '/harness',
    decoder: Currency,
    signal: abort.signal,
  });
  await Promise.resolve();
  await Promise.resolve();
  abort.abort();
  expect(await pending).toEqual({ kind: 'uncertain', reason: 'cancelled' });
  expect(await hanging.request({ method: 'POST', path: '/harness', decoder: Currency })).toEqual({
    kind: 'uncertain',
    reason: 'timeout',
  });
  expect(
    await hanging.request({
      method: 'POST',
      path: '/harness',
      decoder: Currency,
      signal: abort.signal,
    }),
  ).toEqual({ kind: 'cancelled', uncertain: false });
});
test('fixed origin/path and credential hooks cannot redirect or leak diagnostics', async () => {
  let called = false;
  const transport = createClient({
    fetch: async () => {
      called = true;
      throw new Error('unused');
    },
    base: 'https://api.price-tracker.invalid/api/v1',
    credentials: 'omit',
    headers: async () => ({ Cookie: 'secret' }),
  });
  expect(await transport.request({ method: 'GET', path: '/harness', decoder: Currency })).toEqual({
    kind: 'network',
    reason: 'network',
    uncertain: false,
  });
  expect(called).toBe(false);
  expect(
    await transport.request({ method: 'GET', path: '//evil.example', decoder: Currency }),
  ).toEqual({ kind: 'protocol', uncertain: false });
  expect(() =>
    createClient({
      fetch: async () => new Response(),
      base: 'https://evil.example/other',
      credentials: 'omit',
      headers: async () => ({}),
    }),
  ).toThrow('base');
});
