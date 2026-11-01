import { test, expect } from 'vitest';
import { ProfilePatch, PasswordChangeInput, OperationStatusInput } from '@price-tracker/contracts';
import { buildApp } from '../apps/api/src/build-app.js';
import { openapi } from '../packages/contracts/src/openapi.js';
test('profile patch is nonempty and preserves null versus absent without mass assignment', () => {
  expect(ProfilePatch.parse({ expectedRevision: '1', displayName: null })).toEqual({
    expectedRevision: '1',
    displayName: null,
  });
  expect(ProfilePatch.safeParse({ expectedRevision: '1' }).success).toBe(false);
  expect(ProfilePatch.safeParse({ expectedRevision: '1', displayName: undefined }).success).toBe(
    false,
  );
  expect(
    ProfilePatch.safeParse({ expectedRevision: '1', displayName: '😀'.repeat(80) }).success,
  ).toBe(true);
  for (const patch of [
    { displayName: 'A'.repeat(81) },
    { displayName: 'control\nname' },
    { email: 'other@example.invalid' },
    { userId: 'attacker' },
    { role: 'operator' },
    { emailVerified: true },
    { createdAt: '2026-01-01T00:00:00.000Z' },
  ])
    expect(ProfilePatch.safeParse({ expectedRevision: '1', ...patch }).success).toBe(false);
});
test('password and status schemas have only their exact proof/revision/receipt channels', () => {
  const input = {
    expectedRevision: '1',
    grant: 'A'.repeat(43),
    newPassword: 'Synthetic bounded candidate',
  };
  expect(PasswordChangeInput.safeParse(input).success).toBe(true);
  for (const change of [
    { grant: 'invalid' },
    { expectedRevision: '01' },
    { newPassword: null },
    { newPassword: '' },
    { password: 'unassigned' },
    { accountId: 'unassigned' },
  ])
    expect(PasswordChangeInput.safeParse({ ...input, ...change }).success).toBe(false);
  expect(
    OperationStatusInput.safeParse({ operation: 'updateMe', idempotencyKey: 'A'.repeat(43) })
      .success,
  ).toBe(true);
  expect(
    OperationStatusInput.safeParse({
      operation: 'updateMe',
      idempotencyKey: 'A'.repeat(43),
      userId: 'forbidden',
    }).success,
  ).toBe(false);
});
test('new account routes remain absent without explicit protected composition; shared schema publication activates nothing', async () => {
  expect(openapi.paths['/me'].get.operationId).toBe('getMe');
  expect(openapi.paths['/me'].patch.operationId).toBe('updateMe');
  expect(openapi.paths['/me/password-change'].post.operationId).toBe('changePassword');
  expect(openapi.paths['/me/operation-status'].post.operationId).toBe('getOperationStatus');
  const built = buildApp({ clock: () => new Date(), ready: async () => false });
  try {
    for (const [method, path] of [
      ['GET', '/api/v1/me'],
      ['PATCH', '/api/v1/me'],
      ['POST', '/api/v1/me/password-change'],
      ['POST', '/api/v1/me/operation-status'],
    ] as const) {
      const result = await built.app.inject({ method, url: path });
      expect(result.statusCode).toBe(404);
      expect(result.headers['cache-control']).toBe('no-store');
    }
  } finally {
    await built.app.close();
  }
});
