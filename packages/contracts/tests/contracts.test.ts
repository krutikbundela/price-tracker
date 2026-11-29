import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  Id,
  UInt,
  Revision,
  Minor,
  Quantity,
  Instant,
  Secret,
  Currency,
  Cursor,
  SafeUrl,
} from '../src/scalars.js';
import { Meta, Failure, success, page } from '../src/protocol.js';
import { parseJson } from '../src/json.js';
import { openapi } from '../src/openapi.js';

describe('D25/D26 portable foundation', () => {
  it('rejects malformed and oversized numeric strings without throwing during refinements', () => {
    for (const value of ['1.00', '1e3', '+1', '-1', '', '01', '1\n', '0\r\n', '9'.repeat(10000)]) {
      for (const scalar of [Minor, Revision]) {
        expect(() => scalar.safeParse(value)).not.toThrow();
        expect(scalar.safeParse(value).success).toBe(false);
      }
    }
    expect(UInt.safeParse('1\n').success).toBe(false);
    expect(UInt.safeParse('0\r\n').success).toBe(false);
  });
  it.each(['01', '-1', '1e3', '1.0', '+1', ''])('rejects noncanonical integer %s', (value) =>
    expect(UInt.safeParse(value).success).toBe(false),
  );
  it('retains exact signed-bigint and minor boundaries', () => {
    expect(Revision.parse('9223372036854775807')).toBe('9223372036854775807');
    for (const v of ['0', '9223372036854775808']) expect(Revision.safeParse(v).success).toBe(false);
    expect(Minor.parse('1000000000000')).toBe('1000000000000');
    expect(Minor.safeParse('1000000000001').success).toBe(false);
    expect(Quantity.parse('0.000001')).toBe('0.000001');
    for (const v of ['0.000000', '1000000000000000000', '1.0000001'])
      expect(Quantity.safeParse(v).success).toBe(false);
  });
  it('rejects invalid calendars, UUID case, currencies and noncanonical secrets', () => {
    expect(Instant.parse('2024-02-29T12:00:00.000Z')).toBe('2024-02-29T12:00:00.000Z');
    for (const v of ['2025-02-29T12:00:00.000Z', '2024-02-29T12:00:00Z'])
      expect(Instant.safeParse(v).success).toBe(false);
    expect(Id.safeParse('AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA').success).toBe(false);
    expect(Currency.safeParse('USD').success).toBe(false);
    expect(Secret.safeParse('A'.repeat(42) + 'B').success).toBe(false);
    expect(Secret.parse('A'.repeat(43))).toHaveLength(43);
    expect(Cursor.safeParse('😀'.repeat(513)).success).toBe(false);
    expect(SafeUrl.safeParse('https://127.0.0.1/private').success).toBe(false);
  });
  it('distinguishes unknown/missing/null from actual zero and error envelopes', () => {
    const meta = Meta.parse({
      requestId: '00000000-0000-4000-8000-000000000001',
      serverTime: '2026-10-08T00:00:00.000Z',
      apiVersion: 'v1',
      replayed: false,
    });
    expect(success(Minor.nullable()).parse({ data: null, meta }).data).toBeNull();
    expect(success(Minor).parse({ data: '0', meta }).data).toBe('0');
    expect(success(Minor.nullable()).safeParse({ meta }).success).toBe(false);
    expect(success(Minor).safeParse({ data: '0', meta, extra: true }).success).toBe(false);
    expect(
      Failure.safeParse({
        error: { code: 'INVALID_REQUEST', message: 'Invalid request', details: [] },
        meta,
      }).success,
    ).toBe(false);
    expect(page(z.string()).safeParse({ items: [], cutoff: meta.serverTime }).success).toBe(false);
    expect(openapi.openapi).toBe('3.1.1');
    expect(Object.keys(openapi.paths).sort()).toEqual(
      [
        '/auth/native/signup',
        '/auth/native/resend',
        '/auth/native/recover',
        '/auth/native/reset-password',
        '/auth/native/verify-email',
        '/auth/native/proof-status',
        '/auth/native/renew',
        '/auth/native/reauth',
        '/auth/web/signup',
        '/auth/web/resend',
        '/auth/web/recover',
        '/auth/web/reset-password',
        '/auth/web/verify-email',
        '/auth/web/proof-status',
        '/auth/web/renew',
        '/auth/web/reauth',
        '/auth/native/login',
        '/auth/native/session',
        '/auth/web/bootstrap',
        '/auth/web/login',
        '/auth/web/logout',
        '/me',
        '/me/password-change',
        '/me/operation-status',
        '/me/sessions',
        '/me/sessions/{sessionId}/revoke',
        '/me/logout-all',
        '/me/deletion-requests',
        '/auth/web/deletion-status',
        '/auth/native/deletion-status',
        '/auth/native/logout',
      ].sort(),
    );
    expect(openapi.components.schemas['Minor']).toMatchObject({ type: 'string' });
    expect(openapi.components.schemas['SignupInput']).toMatchObject({
      type: 'object',
      additionalProperties: false,
    });
    expect(openapi.components.schemas['Flow']).toMatchObject({
      type: 'object',
      additionalProperties: false,
    });
  });
  it('rejects duplicate escaped keys, bad UTF8, trailing tokens, depth and bytes', () => {
    for (const v of [
      '{"x":1,"\\u0078":2}',
      '{"a":{"a":1,"a":2}}',
      '[1,]',
      '0 0',
      '1e999',
      '[ '.repeat(66) + ']'.repeat(66),
    ])
      expect(() => parseJson(v)).toThrow();
    expect(() => parseJson(new Uint8Array([0xff]))).toThrow();
    expect(() => parseJson('"aaaa"', 3)).toThrow();
    expect(parseJson('{"text":"{inert}","items":[null,true,0]}')).toEqual({
      text: '{inert}',
      items: [null, true, 0],
    });
  });
});
