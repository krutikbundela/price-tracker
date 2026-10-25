import { test, expect } from 'vitest';
import {
  WebPolicy,
  readWebCookies,
  webCookie,
  clearWebCookie,
  webCookieNames,
} from '../src/modules/auth/web-policy.js';
import { newOpaqueSecret } from '@price-tracker/server';
const origin = 'https://preview.example.invalid',
  secret = newOpaqueSecret(),
  policy = new WebPolicy(origin);
const bootstrap = { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' };
const unsafe = { origin, 'content-type': 'application/json', 'x-csrf-token': secret };
test('bootstrap accepts actual same-origin metadata without GET Origin, or exact Origin/Referer fallback', () => {
  expect(policy.validate(bootstrap, 'bootstrap')).toEqual({});
  expect(policy.validate({ 'x-pt-web-request': '1', origin }, 'bootstrap')).toEqual({});
  expect(
    policy.validate({ 'x-pt-web-request': '1', referer: origin + '/safe-entry' }, 'bootstrap'),
  ).toEqual({});
});
test.each([
  {},
  { 'x-pt-web-request': '1' },
  { 'sec-fetch-site': 'same-origin' },
  { ...bootstrap, 'sec-fetch-site': 'same-site' },
  { ...bootstrap, 'sec-fetch-site': 'none' },
  { ...bootstrap, 'sec-fetch-site': 'cross-site' },
  { ...bootstrap, origin: 'https://foreign.invalid' },
  { ...bootstrap, referer: 'https://foreign.invalid/page' },
  { ...bootstrap, origin: 'null' },
])('refuses absent or foreign bootstrap origin proof %#', (headers) => {
  expect(() => policy.validate(headers, 'bootstrap')).toThrow('ORIGIN_REJECTED');
});
test('unsafe requests require origin evidence, JSON and syntactically valid CSRF', () => {
  expect(policy.validate(unsafe, 'unsafe')).toEqual({});
  expect(
    policy.validate(
      {
        'content-type': 'application/json; charset=utf-8',
        'x-csrf-token': secret,
        referer: origin + '/entry',
      },
      'unsafe',
    ),
  ).toEqual({});
  expect(() =>
    policy.validate({ 'content-type': 'application/json', 'x-csrf-token': secret }, 'unsafe'),
  ).toThrow('ORIGIN_REJECTED');
  expect(() => policy.validate({ ...unsafe, 'sec-fetch-site': 'cross-site' }, 'unsafe')).toThrow(
    'ORIGIN_REJECTED',
  );
  expect(() =>
    policy.validate({ ...unsafe, referer: 'https://foreign.invalid' }, 'unsafe'),
  ).toThrow('ORIGIN_REJECTED');
  expect(() => policy.validate({ ...unsafe, 'content-type': 'text/plain' }, 'unsafe')).toThrow(
    'UNSUPPORTED_MEDIA_TYPE',
  );
  expect(() => policy.validate({ ...unsafe, 'x-csrf-token': 'wrong' }, 'unsafe')).toThrow(
    'CSRF_FAILED',
  );
});
test.each([{ authorization: 'Bearer ' + secret }, { 'x-pt-client': 'native' }])(
  'browser operation rejects native/ambiguous transport before resources %#',
  (headers) => {
    expect(() => policy.validate({ ...unsafe, ...headers }, 'unsafe')).toThrow('AMBIGUOUS_AUTH');
  },
);
test('cookie reader refuses duplicates, arrays and malformed secrets rather than choosing a value', () => {
  expect(readWebCookies({ cookie: 'other=ok; __Host-pt-preauth=' + secret })).toEqual({
    preauth: secret,
  });
  expect(() =>
    readWebCookies({ cookie: '__Host-pt-preauth=' + secret + '; __Host-pt-preauth=' + secret }),
  ).toThrow('INVALID_REQUEST');
  expect(() => readWebCookies({ Cookie: 'other=1', cookie: 'other=2' })).toThrow('INVALID_REQUEST');
  expect(() => readWebCookies({ cookie: ['__Host-pt-access=' + secret] })).toThrow(
    'INVALID_REQUEST',
  );
  expect(() => readWebCookies({ cookie: '__Host-pt-access=wrong' })).toThrow('INVALID_REQUEST');
});
test('all four cookies and removals preserve exact host attributes and capped age', () => {
  const now = new Date('2026-10-25T00:00:00.000Z'),
    deadline = new Date('2026-10-25T00:00:01.999Z');
  for (const key of Object.keys(webCookieNames) as (keyof typeof webCookieNames)[]) {
    const value = webCookie(key, secret, deadline, now);
    expect(value.startsWith(webCookieNames[key] + '=')).toBe(true);
    expect(value).toContain('; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=1;');
    expect(value).not.toMatch(/domain=/i);
    expect(clearWebCookie(key)).toContain(
      '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0;',
    );
  }
  expect(webCookie('access', secret, now, deadline)).toContain('Max-Age=0;');
});
test.each([
  'http://localhost',
  'https://preview.example.invalid/',
  'https://user@preview.example.invalid',
  'https://preview.example.invalid/path',
])('rejects noncanonical configured origin %s', (origin) => {
  expect(() => new WebPolicy(origin)).toThrow();
});
