import { test, expect } from 'vitest';
import {
  VerifyEmailInput,
  ProofStatusInput,
  Acknowledgement,
  MutationReceipt,
  RecoveryInput,
  ResetPasswordInput,
} from '@price-tracker/contracts';
import { usableProof } from '../src/modules/auth/proof.js';
import type { ChallengeRow } from '../src/modules/auth/challenge-lookup.js';

test('proof DTOs preserve leading zeros and reject secrets, owner fields or invalid receipt presentations', () => {
  const handle = 'A'.repeat(43),
    key = 'E'.repeat(42) + 'A';
  expect(VerifyEmailInput.parse({ flowHandle: handle, code: '00001234' }).code).toBe('00001234');
  for (const code of [1234, '1234567', '123456789', '00001234\n', '٠٠٠٠١٢٣٤', null])
    expect(VerifyEmailInput.safeParse({ flowHandle: handle, code }).success).toBe(false);
  expect(
    VerifyEmailInput.safeParse({ flowHandle: handle, code: '00001234', userId: 'attacker' })
      .success,
  ).toBe(false);
  expect(ProofStatusInput.safeParse({ flowHandle: handle, receiptKey: key }).success).toBe(true);
  expect(
    ProofStatusInput.safeParse({ flowHandle: handle, receiptKey: key, code: '00001234' }).success,
  ).toBe(false);
  expect(Acknowledgement.safeParse({ acknowledged: true, session: 'invented' }).success).toBe(
    false,
  );
  expect(
    MutationReceipt.safeParse({
      operation: 'proof',
      resourceId: null,
      resourceRevision: null,
      state: 'unavailable',
      originalStatus: null,
      expiresAt: null,
    }).success,
  ).toBe(true);
  expect(
    MutationReceipt.safeParse({
      operation: 'proof',
      resourceId: null,
      resourceRevision: null,
      state: 'unavailable',
      originalStatus: 200,
      expiresAt: null,
    }).success,
  ).toBe(false);
});

test('recovery/reset DTOs preserve the exact secret channels and reject candidate hashes, owners and implicit sessions', () => {
  const request = {
    flowHandle: 'A'.repeat(43),
    code: '00001234',
    newPassword: 'A synthetic new password 8125!',
  };
  expect(RecoveryInput.parse({ email: 'synthetic@example.invalid' })).toEqual({
    email: 'synthetic@example.invalid',
  });
  expect(ResetPasswordInput.parse(request).code).toBe('00001234');
  for (const value of [
    { ...request, code: 1234 },
    { ...request, newPassword: null },
    { ...request, newPassword: '' },
    { ...request, ownerId: 'user' },
    { ...request, candidatePasswordHash: 'forbidden' },
    { ...request, session: 'forbidden' },
  ])
    expect(ResetPasswordInput.safeParse(value).success).toBe(false);
  expect(
    RecoveryInput.safeParse({ email: 'synthetic@example.invalid', password: 'unassigned' }).success,
  ).toBe(false);
});

test('proof eligibility expires exactly at either deadline and does not independently invalidate a fifth reservation', () => {
  const start = new Date('2026-10-25T00:00:00.000Z'),
    end = new Date(start.getTime() + 600000),
    id = '00000000-0000-4000-8000-000000000001',
    owner = '00000000-0000-4000-8000-000000000002';
  const row: ChallengeRow = {
    id,
    user_id: owner,
    flow_key_id: 'synthetic-flow',
    flow_digest: Buffer.alloc(32),
    purpose: 'registration',
    state: 'issued',
    security_epoch: '1',
    account_revision: '1',
    credential_revision: null,
    code_key_id: 'synthetic-code',
    code_digest: Buffer.alloc(32),
    candidate_password_phc: 'presence-only fixture; not a verifier',
    password_policy_version: 'synthetic',
    blocklist_version: 'synthetic',
    issued_at: start,
    expires_at: end,
    attempt_count: 5,
    superseded_by_id: null,
  };
  const account = {
    id: owner,
    email_address: 'synthetic@example.invalid',
    status: 'pending_verification',
    revision: '1',
    security_epoch: '1',
    pending_expires_at: new Date(start.getTime() + 172800000),
  };
  expect(usableProof(row, account, new Date(end.getTime() - 1))).toBe(true);
  expect(usableProof(row, account, end)).toBe(false);
  expect(usableProof(row, { ...account, pending_expires_at: end }, end)).toBe(false);
  expect(usableProof(row, { ...account, security_epoch: '2' }, start)).toBe(false);
  expect(usableProof({ ...row, state: 'consumed' }, account, start)).toBe(false);
  expect(usableProof({ ...row, purpose: 'password_recovery' }, account, start)).toBe(false);
  expect(usableProof(row, account, new Date(start.getTime() - 1))).toBe(false);
  expect(() => usableProof(row, account, new Date(NaN))).toThrow('clock');
  const recovery: ChallengeRow = {
    ...row,
    purpose: 'password_recovery',
    credential_revision: '3',
    candidate_password_phc: null,
    password_policy_version: null,
    blocklist_version: null,
  };
  const active = {
    ...account,
    status: 'active',
    pending_expires_at: null,
    verified: true,
    effects_enabled: true,
    credential_revision: '3',
  };
  expect(usableProof(recovery, active, new Date(end.getTime() - 1), 'password_recovery')).toBe(
    true,
  );
  expect(usableProof(recovery, active, end, 'password_recovery')).toBe(false);
  expect(usableProof(recovery, active, start)).toBe(false);
  for (const changed of [
    { ...active, verified: false },
    { ...active, effects_enabled: false },
    { ...active, credential_revision: '4' },
    { ...active, security_epoch: '2' },
    { ...active, revision: '2' },
    { ...active, status: 'suspended' },
  ])
    expect(usableProof(recovery, changed, start, 'password_recovery')).toBe(false);
  expect(
    usableProof(
      { ...recovery, candidate_password_phc: 'signup-candidate' },
      active,
      start,
      'password_recovery',
    ),
  ).toBe(false);
});
