import { test, expect } from 'vitest';
import { ClientNetwork, TrustedProxyPolicy } from '../src/modules/auth/client-network.js';
import { decideBudget, budgets } from '../src/modules/auth/abuse-policy.js';

test('client scope canonicalizes mapped IPv4 and IPv6 /64 without trusting formatting or interfaces', () => {
  for (const value of ['192.0.2.1', '::ffff:192.0.2.1', '0:0:0:0:0:ffff:c000:201'])
    expect(ClientNetwork.fromSocketAddress(value).fingerprintInput()).toBe('v4:192.0.2.1/32');
  for (const value of ['2001:db8:0:1::1', '2001:0DB8:0000:0001:abcd:1234:ffff:0000'])
    expect(ClientNetwork.fromSocketAddress(value).fingerprintInput()).toBe(
      'v6:20010db800000001/64',
    );
  expect(ClientNetwork.fromSocketAddress('2001:db8:0:2::1').fingerprintInput()).toBe(
    'v6:20010db800000002/64',
  );
  for (const value of [
    '127.1',
    '0127.0.0.1',
    'example.invalid',
    '::1%12',
    '[::1]',
    '192.0.2.1:80',
    '2001:::1',
  ])
    expect(() => ClientNetwork.fromSocketAddress(value)).toThrow('unavailable');
  expect(() => JSON.stringify(ClientNetwork.fromSocketAddress('192.0.2.1'))).toThrow('unavailable');
});
test('only a declared exact socket peer can supply one forwarding hop', () => {
  const policy = new TrustedProxyPolicy(['127.0.0.1', '2001:db8::1']);
  expect(policy.resolve('::ffff:127.0.0.1', '198.51.100.8').fingerprintInput()).toBe(
    'v4:198.51.100.8/32',
  );
  expect(policy.resolve('2001:0db8:0:0:0:0:0:1', '2001:db8:42:9::5').fingerprintInput()).toBe(
    'v6:20010db800420009/64',
  );
  // Spoofed chains from an untrusted peer do not replace the actual socket.
  expect(policy.resolve('198.51.100.9', '192.0.2.8, 127.0.0.1').fingerprintInput()).toBe(
    'v4:198.51.100.9/32',
  );
  for (const header of [
    undefined,
    ['192.0.2.1'],
    '192.0.2.1, 127.0.0.1',
    '192.0.2.1\r\nspoof',
    'unknown',
    '[::1]:80',
  ])
    expect(() => policy.resolve('127.0.0.1', header)).toThrow('unavailable');
  expect(() => new TrustedProxyPolicy(['127.0.0.1', '::ffff:127.0.0.1'])).toThrow('unavailable');
  expect(() => new TrustedProxyPolicy(['0.0.0.0/0'])).toThrow('unavailable');
});
test('rolling admission uses elapsed expiry with equality expired, not a calendar-minute reset', () => {
  const at = (milliseconds: number) => new Date(Date.UTC(2026, 9, 25) + milliseconds);
  const events = Array.from({ length: 10 }, () => ({
    admittedAt: at(0),
    expiresAt: at(900000),
    units: 1,
  }));
  expect(decideBudget(budgets.loginIdentity, at(899999), events, null)).toEqual({
    allowed: false,
    retryAfterSeconds: 1,
  });
  expect(decideBudget(budgets.loginIdentity, at(900000), events, null)).toEqual({ allowed: true });
  expect(decideBudget(budgets.loginIdentity, at(1000), events, null)).toEqual({
    allowed: false,
    retryAfterSeconds: 899,
  });
  expect(decideBudget(budgets.loginIdentity, at(2000), events, null)).toEqual({
    allowed: false,
    retryAfterSeconds: 898,
  });
  expect(decideBudget(budgets.loginIdentity, at(1000), events.slice(0, 9), null)).toEqual({
    allowed: true,
  });
});
test('unsafe counter state fails closed instead of reducing costs or resetting an unavailable budget', () => {
  const now = new Date('2026-10-25T00:00:00.000Z');
  for (const events of [
    [{ admittedAt: now, expiresAt: new Date(now.getTime() + 900000), units: 0 }],
    [
      {
        admittedAt: new Date(now.getTime() + 1),
        expiresAt: new Date(now.getTime() + 900001),
        units: 1,
      },
    ],
    [{ admittedAt: now, expiresAt: new Date(now.getTime() + 899999), units: 1 }],
  ])
    expect(() => decideBudget(budgets.loginIdentity, now, events, null)).toThrow('unavailable');
  expect(() => decideBudget({ ...budgets.loginIdentity, limit: 1.5 }, now, [], null)).toThrow(
    'unavailable',
  );
  expect(() =>
    decideBudget(budgets.loginIdentity, now, [], new Date(now.getTime() + 900001)),
  ).toThrow('unavailable');
  expect(Object.isFrozen(budgets) && Object.isFrozen(budgets.loginIdentity)).toBe(true);
});
