import { test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createReauthClient, type FetchTransport } from '@price-tracker/api-client';
import { GrantTarget, ReauthInput, ActionGrant } from '@price-tracker/contracts';

const secret = 'A'.repeat(43),
  csrf = 'B'.repeat(42) + 'A';
const target = { action: 'password_change' as const, accountRevision: '1' };
const input = { password: 'Synthetic current password', target };
const grant = { grant: secret, expiresAt: '2026-10-31T12:05:00.000Z', target };
function reply(data: unknown, status = 200) {
  return {
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    async arrayBuffer() {
      return new TextEncoder().encode(
        JSON.stringify({
          data,
          meta: {
            requestId: randomUUID(),
            serverTime: '2026-10-31T12:00:00.000Z',
            apiVersion: 'v1',
            replayed: false,
          },
        }),
      ).buffer;
    },
  };
}
test('grant targets are strict action-specific claims, without missing, null or extraneous scope', () => {
  const id = randomUUID();
  for (const action of ['password_change', 'account_delete', 'logout_all'])
    expect(GrantTarget.safeParse({ action, accountRevision: '9223372036854775807' }).success).toBe(
      true,
    );
  for (const value of [
    { action: 'session_revoke', sessionId: id, sessionRevision: '1' },
    { action: 'telegram_confirm', challengeId: id, challengeRevision: '1' },
    { action: 'telegram_replace', destinationId: id, destinationRevision: '1' },
    { action: 'destination_release', destinationId: id, destinationRevision: '1' },
  ])
    expect(GrantTarget.safeParse(value).success).toBe(true);
  for (const value of [
    { ...target, accountRevision: null },
    { action: target.action },
    { ...target, accountRevision: '01' },
    { ...target, sessionId: id },
    { ...target, ownerId: id },
    { action: 'session_revoke', sessionId: id },
    { action: 'unknown', accountRevision: '1' },
  ])
    expect(GrantTarget.safeParse(value).success).toBe(false);
  expect(ReauthInput.safeParse({ ...input, grant: secret }).success).toBe(false);
  expect(ReauthInput.safeParse({ ...input, password: '' }).success).toBe(false);
  expect(ActionGrant.safeParse({ ...grant, expiresAt: null }).success).toBe(false);
  expect(ActionGrant.safeParse({ ...grant, grant: 'bad' }).success).toBe(false);
});
test.each(['web', 'native'] as const)(
  '%s reauth uses only its current-owner transport and no generic replay key',
  async (transport) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch: FetchTransport = vi.fn(async (url, init) => {
      calls.push({ url, init });
      return reply(grant);
    });
    const client = createReauthClient({
      fetch,
      transport,
      base: transport === 'web' ? '/api/v1' : 'https://api.price-tracker.invalid/api/v1',
    });
    expect(fetch).not.toHaveBeenCalled();
    const owner = randomUUID();
    expect(
      (
        await client.issue(input, {
          accountId: owner,
          ...(transport === 'web' ? { csrfToken: csrf } : { accessSecret: secret }),
        })
      ).kind,
    ).toBe('success');
    expect(calls).toHaveLength(1);
    const call = calls[0];
    if (!call) throw Error('Expected one dispatched request');
    expect(call.url.endsWith('/auth/' + transport + '/reauth')).toBe(true);
    expect(call.init).toMatchObject({
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      credentials: transport === 'web' ? 'same-origin' : 'omit',
    });
    expect(JSON.parse(String(call.init.body))).toEqual(input);
    const headers = new Headers(call.init.headers);
    expect(headers.get('x-pt-account-id')).toBe(owner);
    expect(headers.get('x-csrf-token')).toBe(transport === 'web' ? csrf : null);
    expect(headers.get('authorization')).toBe(transport === 'native' ? 'Bearer ' + secret : null);
    expect(headers.get('x-pt-client')).toBe(transport === 'native' ? 'native' : null);
    expect(headers.has('idempotency-key')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  },
);
test('missing or mixed credentials are refused without dispatch; a changed response target is a protocol failure', async () => {
  const fetch = vi.fn<FetchTransport>(async () =>
    reply({ ...grant, target: { action: 'logout_all', accountRevision: '1' } }),
  );
  const client = createReauthClient({
    fetch,
    transport: 'native',
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  const owner = randomUUID();
  expect((await client.issue(input, { accountId: owner })).kind).toBe('protocol');
  expect(
    (await client.issue(input, { accountId: owner, accessSecret: secret, csrfToken: csrf })).kind,
  ).toBe('protocol');
  expect(fetch).not.toHaveBeenCalled();
  expect((await client.issue(input, { accountId: owner, accessSecret: secret })).kind).toBe(
    'protocol',
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});
test('lost response and undocumented status never resend the current password or cache a grant', async () => {
  const fetch = vi.fn<FetchTransport>(async () => {
    throw Error('Synthetic acknowledgement loss');
  });
  const client = createReauthClient({
    fetch,
    transport: 'native',
    base: 'https://api.price-tracker.invalid/api/v1',
  });
  const context = { accountId: randomUUID(), accessSecret: secret };
  expect((await client.issue(input, context)).kind).toBe('uncertain');
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch.mockImplementation(async () => reply(grant, 201));
  expect((await client.issue(input, context)).kind).toBe('protocol');
  expect(fetch).toHaveBeenCalledTimes(2);
});
