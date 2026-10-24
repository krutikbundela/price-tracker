import { test, expect } from 'vitest';
import { AuthValues } from '../src/database/auth-values.js';
import { SafeMetadataV1 } from '../src/modules/auth/safe-metadata.js';

const metadata = {
  schemaVersion: 1,
  reasonCode: 'synthetic_check',
  status: null,
  version: null,
  reference: null,
  correlationId: null,
  outcome: null,
  diagnosticCodes: [],
  httpStatus: null,
};
test('persisted enum validators reject unknown and coercible values', () => {
  expect(AuthValues.usersStatus.parse('pending_verification')).toBe('pending_verification');
  expect(AuthValues.sessionsTransport.parse('native')).toBe('native');
  for (const schema of Object.values(AuthValues)) {
    for (const invalid of ['unsupported', '', ' active', null, 1, { state: 'active' }])
      expect(schema.safeParse(invalid).success).toBe(false);
  }
});
test('safe outcomes require exact keys and explicit nulls instead of private payload dumps', () => {
  expect(SafeMetadataV1.parse(metadata)).toEqual(metadata);
  for (const invalid of [
    { schemaVersion: 1 },
    { ...metadata, email: 'synthetic@example.invalid' },
    { ...metadata, reference: 'https://private.invalid' },
    { ...metadata, reasonCode: 'synthetic_check\n' },
    { ...metadata, diagnosticCodes: Array.from({ length: 17 }, () => 'synthetic_check') },
    { ...metadata, diagnosticCodes: ['private free text'] },
    { ...metadata, httpStatus: 200.5 },
  ])
    expect(SafeMetadataV1.safeParse(invalid).success).toBe(false);
});
test('safe metadata preserves valid non-v4 canonical UUID references and status boundaries', () => {
  expect(
    SafeMetadataV1.parse({
      ...metadata,
      reference: '00000000-0000-0000-0000-000000000000',
      httpStatus: 100,
    }).reference,
  ).toBe('00000000-0000-0000-0000-000000000000');
  expect(SafeMetadataV1.parse({ ...metadata, httpStatus: 599 }).httpStatus).toBe(599);
  expect(SafeMetadataV1.safeParse({ ...metadata, httpStatus: 600 }).success).toBe(false);
});
