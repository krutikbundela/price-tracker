import { test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  AccountDeleteInput,
  DeletionAccepted,
  DeletionStatusInput,
  DeletionStatus,
} from '@price-tracker/contracts';
import { openapi } from '../packages/contracts/src/openapi.js';
import { buildApp } from '../apps/api/src/build-app.js';
const secret = 'A'.repeat(43);
test('deletion contracts preserve explicit confirmation, separate generated request/intent IDs and strict narrow receipt fields', () => {
  const input = {
    operationId: randomUUID(),
    expectedRevision: '1',
    grant: secret,
    confirm: 'delete_my_account',
  };
  expect(AccountDeleteInput.parse(input)).toEqual(input);
  expect(JSON.stringify(openapi.components.schemas['AccountDeleteInput'])).toContain(
    '-4[0-9a-f]{3}-[89ab]',
  );
  for (const value of [
    { ...input, confirm: 'delete' },
    { ...input, userId: randomUUID() },
    { ...input, operationId: '123e4567-e89b-12d3-a456-426614174000' },
    { ...input, expectedRevision: 1 },
  ])
    expect(AccountDeleteInput.safeParse(value).success).toBe(false);
  expect(DeletionStatusInput.parse({ operationId: input.operationId, receiptKey: secret })).toEqual(
    { operationId: input.operationId, receiptKey: secret },
  );
  expect(
    DeletionStatusInput.safeParse({
      operationId: input.operationId,
      receiptKey: secret,
      email: 'synthetic@example.invalid',
    }).success,
  ).toBe(false);
  const at = '2026-11-01T00:00:00.000Z',
    expires = '2026-11-02T00:00:00.000Z';
  expect(
    DeletionAccepted.parse({
      requestId: randomUUID(),
      operationId: input.operationId,
      state: 'requested',
      requestedAt: at,
      effectsClosedAt: at,
      receiptExpiresAt: expires,
    }).state,
  ).toBe('requested');
  expect(
    DeletionStatus.safeParse({
      state: 'unavailable',
      requestedAt: at,
      effectsClosedAt: null,
      completedAt: null,
      receiptExpiresAt: null,
    }).success,
  ).toBe(false);
  expect(
    DeletionStatus.safeParse({
      state: 'requested',
      requestedAt: at,
      effectsClosedAt: at,
      completedAt: null,
      receiptExpiresAt: expires,
      reason: 'internal',
    }).success,
  ).toBe(false);
});
test('deletion paths are explicit optional composition and default processes expose none', async () => {
  expect(openapi.paths['/me/deletion-requests'].post.operationId).toBe('requestAccountDeletion');
  const app = buildApp({ clock: () => new Date(), ready: async () => false });
  try {
    for (const path of [
      '/me/deletion-requests',
      '/auth/web/deletion-status',
      '/auth/native/deletion-status',
    ])
      expect(
        (await app.app.inject({ method: 'POST', url: '/api/v1' + path, payload: {} })).statusCode,
      ).toBe(404);
  } finally {
    await app.app.close();
  }
});
