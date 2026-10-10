import { test, expect } from 'vitest';
import { Failure } from '@price-tracker/contracts';
import { buildApp } from '../apps/api/src/build-app.js';

test('exact private probes, truthful readiness and drain', async () => {
  const instance = buildApp({
    clock: () => new Date('2026-10-09T00:00:00.000Z'),
    ready: async () => true,
  });
  try {
    const live = await instance.app.inject('/internal/live');
    expect(live.statusCode).toBe(200);
    expect(live.json()).toEqual({ status: 'ok' });
    expect(live.headers['cache-control']).toBe('no-store');
    expect((await instance.app.inject('/internal/ready')).json()).toEqual({ status: 'ready' });
    instance.drain();
    const draining = await instance.app.inject('/internal/ready');
    expect(draining.statusCode).toBe(503);
    expect(draining.json()).toEqual({ status: 'not_ready' });
  } finally {
    await instance.app.close();
  }
  const absent = buildApp({ clock: () => new Date(), ready: async () => false });
  try {
    expect((await absent.app.inject('/internal/ready')).statusCode).toBe(503);
  } finally {
    await absent.app.close();
  }
}, 20000);
test('consumer protocol failures are strict, bounded and sanitized', async () => {
  const { app } = buildApp({
    clock: () => new Date('2026-10-09T00:00:00.000Z'),
    ready: async () => false,
  });
  // These routes exist only inside this injection harness.
  app.post('/api/v1/harness', async () => {
    throw new Error('SECRET-SQL-sentinel');
  });
  try {
    for (const [url, payload, headers, status, code] of [
      [
        '/api/v1/harness',
        '{"a":1,"a":2}',
        { 'content-type': 'application/json' },
        400,
        'INVALID_REQUEST',
      ],
      [
        '/api/v1/harness?x=1&%78=2',
        '{}',
        { 'content-type': 'application/json' },
        400,
        'INVALID_REQUEST',
      ],
      [
        '/api/v1/harness?x=%ZZ',
        '{}',
        { 'content-type': 'application/json' },
        400,
        'INVALID_REQUEST',
      ],
      [
        '/api/v1/harness',
        '{}',
        { 'content-type': 'application/json', accept: 'application/json;q=0, */*' },
        406,
        'NOT_ACCEPTABLE',
      ],
      [
        '/api/v1/harness',
        '{}',
        { 'content-type': 'application/json', 'content-encoding': 'gzip' },
        415,
        'UNSUPPORTED_MEDIA_TYPE',
      ],
      [
        '/api/v1/harness',
        'x'.repeat(65537),
        { 'content-type': 'application/json' },
        413,
        'PAYLOAD_TOO_LARGE',
      ],
      [
        '/api/v1/harness',
        '{}',
        { 'content-type': 'application/json', 'x-request-id': 'attacker' },
        500,
        'INTERNAL_ERROR',
      ],
    ] as const) {
      const response = await app.inject({ method: 'POST', url, payload, headers });
      expect(response.statusCode).toBe(status);
      const body = Failure.parse(response.json());
      expect(body.error.code).toBe(code);
      expect(response.body).not.toContain('SECRET-SQL');
      expect(response.headers['cache-control']).toBe('no-store');
      expect(body.meta.requestId).not.toBe('attacker');
    }
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/harness',
      headers: { 'content-type': 'application/json' },
      payload: Buffer.from([123, 34, 97, 34, 58, 34, 255, 34, 125]),
    });
    expect(invalid.statusCode).toBe(400);
    expect((await app.inject('/api/v1/accounts')).statusCode).toBe(404);
  } finally {
    await app.close();
  }
}, 20000);
