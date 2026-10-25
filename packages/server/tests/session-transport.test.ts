import { test, expect } from 'vitest';
import { accessPresentation, accountScope, newOpaqueSecret } from '@price-tracker/server';
const secret = newOpaqueSecret(),
  other = '123e4567-e89b-42d3-a456-426614174000';
test('selects one explicit native bearer or host access cookie without deriving identity', () => {
  expect(
    accessPresentation({ 'x-pt-client': 'native', authorization: 'Bearer ' + secret }),
  ).toEqual({ status: 'present', transport: 'native', secret });
  expect(accessPresentation({ cookie: 'unrelated=1; __Host-pt-access=' + secret })).toEqual({
    status: 'present',
    transport: 'web',
    secret,
  });
  expect(accessPresentation({ cookie: '__Host-pt-renewal=' + secret })).toEqual({
    status: 'missing',
  });
});
test.each([
  { authorization: 'Bearer ' + secret, cookie: '__Host-pt-access=' + secret },
  { 'x-pt-client': 'native', cookie: '__Host-pt-renewal=' + secret },
  { 'x-pt-client': 'native', cookie: '__Host-pt-preauth=' + secret },
  { 'x-pt-client': 'native', cookie: '__Host-pt-auth-context=' + secret },
  { 'x-pt-client': 'native', origin: 'https://example.invalid', authorization: 'Bearer ' + secret },
  {
    'x-pt-client': 'native',
    referer: 'https://example.invalid',
    authorization: 'Bearer ' + secret,
  },
  { 'x-pt-client': 'native', 'sec-fetch-site': 'none', authorization: 'Bearer ' + secret },
  { 'x-pt-client': 'native', 'sec-fetch-mode': 'cors', authorization: 'Bearer ' + secret },
  { authorization: 'Bearer ' + secret },
  { 'x-pt-client': 'web', cookie: '__Host-pt-access=' + secret },
])('rejects ambiguous/browser-like native credential presentation %#', (headers) => {
  expect(accessPresentation(headers)).toEqual({ status: 'ambiguous' });
});
test.each([
  { cookie: '__Host-pt-access=' + secret + '; __Host-pt-access=' + secret },
  { cookie: '__Host-pt-access=broken' },
  { 'x-pt-client': 'native', authorization: 'Bearer ' + secret + ' ' },
  { 'x-pt-client': 'native', authorization: ['Bearer ' + secret] },
  { Cookie: '__Host-pt-access=' + secret, cookie: '__Host-pt-access=' + secret },
])('refuses duplicate or malformed credential headers %#', (headers) => {
  expect(accessPresentation(headers)).toEqual({ status: 'invalid' });
});
test('private context header is a required mismatch guard; only matching discovery exceptions omit it', () => {
  expect(accountScope({}, 'web', 'private')).toEqual({ status: 'invalid' });
  expect(accountScope({ 'x-pt-account-id': 'invalid' }, 'web', 'private')).toEqual({
    status: 'invalid',
  });
  expect(accountScope({ 'x-pt-account-id': other }, 'web', 'private')).toEqual({
    status: 'ok',
    expectedAccountId: other,
  });
  expect(accountScope({ 'x-pt-account-id': [other] }, 'web', 'private')).toEqual({
    status: 'invalid',
  });
  expect(accountScope({}, 'web', 'web_bootstrap')).toEqual({
    status: 'ok',
    expectedAccountId: null,
  });
  expect(accountScope({}, 'native', 'native_discovery')).toEqual({
    status: 'ok',
    expectedAccountId: null,
  });
  expect(accountScope({}, 'web', 'native_discovery')).toEqual({ status: 'invalid' });
  expect(accountScope({}, 'native', 'web_bootstrap')).toEqual({ status: 'invalid' });
});
