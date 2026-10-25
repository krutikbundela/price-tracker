import { test, expect } from 'vitest';
import { SignupInput, Flow } from '@price-tracker/contracts';
import { RegistrationPolicy } from '../src/modules/auth/registration-policy.js';
const binding = { environment: 'test', deploymentId: 'synthetic-test', configRevision: 1 };

test('registration controls are restricted, canonical, bounded and never serializable', () => {
  const policy = new RegistrationPolicy({
    ...binding,
    schemaVersion: 1,
    registrationEnabled: true,
    registrationAllowlist: ['Person@EXAMPLE.invalid'],
  });
  expect(policy.allows('person@example.invalid')).toBe(true);
  expect(policy.allows('someone-else@example.invalid')).toBe(false);
  expect(() => JSON.stringify(policy)).toThrow('not serializable');
  expect(Object.isFrozen(policy)).toBe(true);
  expect(
    policy.matches({ environment: 'test', deploymentId: 'synthetic-test', configRevision: 1 }),
  ).toBe(true);
  expect(
    policy.matches({ environment: 'test', deploymentId: 'synthetic-test', configRevision: 2 }),
  ).toBe(false);
  const disabled = new RegistrationPolicy({
    ...binding,
    schemaVersion: 1,
    registrationEnabled: false,
    registrationAllowlist: ['person@example.invalid'],
  });
  expect(disabled.allows('person@example.invalid')).toBe(false);
  for (const input of [
    { schemaVersion: 1, registrationEnabled: true, registrationAllowlist: [] },
    {
      schemaVersion: 1,
      registrationEnabled: true,
      registrationAllowlist: ['person@example.invalid', 'PERSON@example.invalid'],
    },
    { schemaVersion: 1, registrationEnabled: true, registrationAllowlist: ['invalid'] },
    {
      schemaVersion: 1,
      registrationEnabled: false,
      registrationAllowlist: [],
      publicRegistration: true,
    },
    {
      schemaVersion: 1,
      registrationEnabled: false,
      registrationAllowlist: Array.from(
        { length: 257 },
        (_, index) => `person-${index}@example.invalid`,
      ),
    },
  ])
    expect(() => new RegistrationPolicy({ ...binding, ...input })).toThrow(
      'Registration controls unavailable',
    );
});

test('bounded auth DTOs reject unknown fields and invalid secret/time shapes without inventing an endpoint', () => {
  const input = {
    email: 'person@example.invalid',
    password: 'A sufficiently long synthetic phrase',
  };
  expect(SignupInput.parse(input)).toEqual(input);
  for (const bad of [
    { ...input, ownerId: 'attacker' },
    { ...input, password: 'a'.repeat(2049) },
    { ...input, email: null },
  ])
    expect(SignupInput.safeParse(bad).success).toBe(false);
  const flow = {
    flowHandle: 'A'.repeat(43),
    purpose: 'registration',
    expiresAt: '2026-10-25T00:10:00.000Z',
    resendAvailableAt: '2026-10-25T00:01:00.000Z',
    acknowledgement: 'request_accepted',
  };
  expect(Flow.safeParse(flow).success).toBe(true);
  for (const bad of [
    { ...flow, email: input.email },
    { ...flow, flowHandle: null },
    { ...flow, resendAvailableAt: flow.expiresAt },
    { ...flow, purpose: 'login' },
    { ...flow, expiresAt: 'invalid' },
  ])
    expect(Flow.safeParse(bad).success).toBe(false);
});
