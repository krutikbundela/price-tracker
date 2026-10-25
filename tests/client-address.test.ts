import { test, expect } from 'vitest';
import { TrustedProxyPolicy } from '@price-tracker/server';
import { buildApp } from '../apps/api/src/build-app.js';
import { requestClientNetwork } from '../apps/api/src/plugins/client-address.js';

test('Fastify injection derives identity from the actual socket and enforces the configured single proxy hop', async () => {
  const { app } = buildApp({ clock: () => new Date(), ready: async () => false });
  const policy = new TrustedProxyPolicy(['127.0.0.1']);
  // This diagnostic route exists only in this test, never in production composition.
  app.get('/api/v1/harness-address', async (request) => ({
    network: requestClientNetwork(request, policy).fingerprintInput(),
  }));
  try {
    const direct = await app.inject({
      url: '/api/v1/harness-address',
      remoteAddress: '198.51.100.8',
      headers: { 'x-forwarded-for': '192.0.2.1, 127.0.0.1' },
    });
    expect(direct.statusCode).toBe(200);
    expect(direct.json()).toEqual({ network: 'v4:198.51.100.8/32' });
    const proxied = await app.inject({
      url: '/api/v1/harness-address',
      remoteAddress: '::ffff:127.0.0.1',
      headers: { 'x-forwarded-for': '2001:db8:3:4::8' },
    });
    expect(proxied.json()).toEqual({ network: 'v6:20010db800030004/64' });
    const unsafe = await app.inject({
      url: '/api/v1/harness-address',
      remoteAddress: '127.0.0.1',
      headers: { 'x-forwarded-for': '192.0.2.1, 127.0.0.1' },
    });
    expect(unsafe.statusCode).toBe(500);
    expect(unsafe.body).not.toContain('192.0.2.1');
    expect(unsafe.headers['cache-control']).toBe('no-store');
  } finally {
    await app.close();
  }
});
