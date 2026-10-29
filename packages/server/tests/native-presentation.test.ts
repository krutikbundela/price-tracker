import { test, expect } from 'vitest';
import { nativePresentation, newOpaqueSecret } from '@price-tracker/server';
const secret = newOpaqueSecret();
test('native marker is transport only, public actions carry no old bearer and discovery requires access', () => {
  expect(nativePresentation({ 'X-PT-Client': 'native' }, 'public')).toBeNull();
  expect(() => nativePresentation({ 'X-PT-Client': 'native' }, 'access')).toThrow('AUTH_REQUIRED');
  expect(
    nativePresentation({ 'X-PT-Client': 'native', authorization: 'Bearer ' + secret }, 'access'),
  ).toBe(secret);
  expect(() => nativePresentation({}, 'public')).toThrow('INVALID_REQUEST');
  expect(() =>
    nativePresentation({ 'x-pt-client': 'native', authorization: 'Bearer ' + secret }, 'public'),
  ).toThrow('AMBIGUOUS_AUTH');
});
test.each([
  { origin: 'https://example.invalid' },
  { origin: 'null' },
  { referer: 'https://example.invalid' },
  { 'sec-fetch-site': 'same-origin' },
  { 'sec-fetch-mode': 'cors' },
  { 'x-csrf-token': secret },
  { 'x-pt-web-request': '1' },
  { cookie: '__Host-pt-access=bad' },
  { cookie: '__Host-pt-renewal=bad' },
  { cookie: '__Host-pt-preauth=bad' },
  { cookie: '__Host-pt-auth-context=bad' },
])('native operations reject browser presentation %#', (headers) => {
  expect(() => nativePresentation({ 'x-pt-client': 'native', ...headers }, 'public')).toThrow(
    'AMBIGUOUS_AUTH',
  );
  expect(() =>
    nativePresentation(
      { 'x-pt-client': 'native', authorization: 'Bearer ' + secret, ...headers },
      'access',
    ),
  ).toThrow('AMBIGUOUS_AUTH');
});
test('duplicate, malformed or newline bearer cannot become native access', () => {
  expect(() =>
    nativePresentation({ 'x-pt-client': 'native', 'X-PT-Client': 'native' }, 'access'),
  ).toThrow('INVALID_REQUEST');
  expect(() =>
    nativePresentation({ 'x-pt-client': 'native', authorization: ['Bearer ' + secret] }, 'access'),
  ).toThrow('INVALID_REQUEST');
  expect(() =>
    nativePresentation(
      { 'x-pt-client': 'native', authorization: 'Bearer ' + secret + '\n' },
      'access',
    ),
  ).toThrow('INVALID_REQUEST');
});
