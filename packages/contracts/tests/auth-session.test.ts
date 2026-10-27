import { test, expect } from 'vitest';
import {
  LoginInput,
  WebLoginInput,
  WebBootstrap,
  WebSession,
  NativeSession,
  NativeSessionDiscovery,
  RenewInput,
  NativeRenewInput,
} from '../src/auth.js';
// Public, nonoperational zero-key scalar fixture; never a credential or account.
const secret = 'A'.repeat(43),
  id = '123e4567-e89b-42d3-a456-426614174000',
  instant = '2026-10-25T00:00:00.000Z';
test('renewal requires the canonical 256-bit operation identifier and only its transport fields', () => {
  expect(RenewInput.safeParse({ operationId: secret }).success).toBe(true);
  expect(NativeRenewInput.safeParse({ operationId: secret, renewalSecret: secret }).success).toBe(
    true,
  );
  for (const operationId of ['', 'A'.repeat(22), secret + '=', 'A'.repeat(42) + 'B'])
    expect(RenewInput.safeParse({ operationId }).success).toBe(false);
  expect(RenewInput.safeParse({ operationId: secret, renewalSecret: secret }).success).toBe(false);
  expect(NativeRenewInput.safeParse({ operationId: secret }).success).toBe(false);
  expect(
    NativeRenewInput.safeParse({ operationId: secret, renewalSecret: secret, accountId: id })
      .success,
  ).toBe(false);
});
const anonymous = {
  mode: 'anonymous',
  csrfToken: secret,
  csrfExpiresAt: instant,
  contextRevision: '1',
  accountId: null,
  sessionId: null,
  accessExpiresAt: null,
};
const session = {
  user: {
    id,
    revision: '1',
    email: 'synthetic@example.invalid',
    emailVerified: true,
    displayName: null,
    status: 'active',
    createdAt: instant,
  },
  session: {
    id,
    revision: '1',
    transport: 'web',
    state: 'active',
    clientLabel: null,
    issuedAt: instant,
    lastUsedAt: instant,
    absoluteExpiresAt: instant,
    idleExpiresAt: instant,
    current: true,
    revokedAt: null,
  },
  accessExpiresAt: instant,
  rotationVersion: '1',
  csrfToken: secret,
  csrfExpiresAt: instant,
  contextRevision: '2',
};
test('bootstrap keeps anonymous nulls required and signed-in identity complete', () => {
  expect(WebBootstrap.safeParse(anonymous).success).toBe(true);
  expect(WebBootstrap.safeParse({ ...anonymous, mode: 'signed_in' }).success).toBe(false);
  expect(WebBootstrap.safeParse({ ...anonymous, accountId: undefined }).success).toBe(false);
  expect(WebBootstrap.safeParse({ ...anonymous, accountId: id }).success).toBe(false);
  expect(
    WebBootstrap.safeParse({
      ...anonymous,
      mode: 'signed_in',
      accountId: id,
      sessionId: id,
      accessExpiresAt: instant,
    }).success,
  ).toBe(true);
});
test('web session DTO forbids raw credentials and another transport', () => {
  expect(WebSession.safeParse(session).success).toBe(true);
  expect(WebSession.safeParse({ ...session, accessSecret: secret }).success).toBe(false);
  expect(WebSession.safeParse({ ...session, renewalSecret: secret }).success).toBe(false);
  expect(
    WebSession.safeParse({ ...session, session: { ...session.session, transport: 'native' } })
      .success,
  ).toBe(false);
  expect(
    WebSession.safeParse({ ...session, user: { ...session.user, displayName: undefined } }).success,
  ).toBe(false);
});
test('login carries no owner and web login requires the exact context revision', () => {
  const input = { email: 'synthetic@example.invalid', password: 'old' };
  expect(LoginInput.safeParse(input).success).toBe(true);
  expect(LoginInput.safeParse({ ...input, userId: id }).success).toBe(false);
  expect(WebLoginInput.safeParse(input).success).toBe(false);
  expect(WebLoginInput.safeParse({ ...input, expectedContextRevision: '1' }).success).toBe(true);
  expect(WebLoginInput.safeParse({ ...input, expectedContextRevision: '01' }).success).toBe(false);
  expect(
    WebLoginInput.safeParse({
      ...input,
      expectedContextRevision: '1',
      clientLabel: '😀'.repeat(80),
    }).success,
  ).toBe(true);
  expect(
    WebLoginInput.safeParse({
      ...input,
      expectedContextRevision: '1',
      clientLabel: '😀'.repeat(81),
    }).success,
  ).toBe(false);
});
test('native session and discovery are separate closed DTOs and cannot accept web transport', () => {
  const native = {
      user: session.user,
      session: { ...session.session, transport: 'native' },
      accessExpiresAt: instant,
      rotationVersion: '1',
    },
    credentials = { ...native, accessSecret: secret, renewalSecret: 'C'.repeat(42) + 'A' };
  expect(NativeSessionDiscovery.safeParse(native).success).toBe(true);
  expect(NativeSession.safeParse(credentials).success).toBe(true);
  expect(NativeSessionDiscovery.safeParse(credentials).success).toBe(false);
  expect(NativeSession.safeParse({ ...credentials, renewalSecret: secret }).success).toBe(false);
  expect(NativeSession.safeParse({ ...credentials, session: session.session }).success).toBe(false);
  expect(NativeSession.safeParse({ ...credentials, csrfToken: secret }).success).toBe(false);
});
