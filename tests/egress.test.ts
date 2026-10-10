import { test, expect } from 'vitest';
import { connect } from 'node:net';
test('ordinary unit tests deny provider and unrelated loopback egress before connecting', async () => {
  expect(() => connect({ host: 'api.telegram.org', port: 443 })).toThrow('denied');
  expect(() => connect({ host: '127.0.0.1', port: 5432 })).toThrow('denied');
  expect(() => connect({ host: '::1', port: 55432 })).toThrow('denied');
  await expect(fetch('https://www.amazon.in/')).rejects.toThrow();
});
