import { test, expect } from 'vitest';
import { createSecretKey, randomBytes } from 'node:crypto';
import {
  Keyring,
  constantDigestEqual,
  algorithms,
  CryptoPurpose,
  type KeyringIdentity,
} from '../src/modules/auth/keyring.js';
import { newOpaqueSecret, newEmailCode } from '../src/modules/auth/random.js';
import { sealAuthenticated, openAuthenticated } from '../src/modules/auth/aes.js';
import { validateCryptoBody } from '../src/modules/auth/crypto-body.js';

const identity: KeyringIdentity = {
  environment: 'test',
  deploymentId: 'p01-test',
  role: 'api',
  configRevision: 1,
  purposes: ['email_code'],
};
// Public golden-vector key, not a runtime default or operational secret.
const vectorKey = Buffer.concat([Buffer.alloc(20, 11), Buffer.alloc(12)]);
const source = () => ({
  schemaVersion: 1,
  environment: 'test',
  deploymentId: 'p01-test',
  role: 'api',
  configRevision: 1,
  selections: [
    { purpose: 'email_code', currentKeyId: 'proof-v1', previousKeyId: null as string | null },
  ],
  keys: [
    {
      keyId: 'proof-v1',
      purpose: 'email_code',
      algorithm: 'hmac_sha256',
      state: 'write',
      material: vectorKey.toString('base64url'),
    },
  ],
});
const binding = {
  ownerId: '11111111-1111-4111-8111-111111111111',
  recordId: '22222222-2222-4222-8222-222222222222',
  securityEpoch: '1',
  revision: '1',
  transport: 'web' as const,
  context: null,
};
test('keyring rejects malformed, duplicate, cross-role/purpose/environment and placeholder material without echoing it', () => {
  expect([...CryptoPurpose.options].sort()).toEqual(Object.keys(algorithms).sort());
  const valid = source();
  const mutations = [
    undefined,
    { ...valid, extra: true },
    { ...valid, environment: 'production' },
    { ...valid, role: 'worker' },
    { ...valid, configRevision: 2 },
    { ...valid, selections: [] },
    { ...valid, keys: [...valid.keys, ...valid.keys] },
    { ...valid, keys: [{ ...valid.keys[0], material: Buffer.alloc(32).toString('base64url') }] },
    { ...valid, keys: [{ ...valid.keys[0], algorithm: 'aes_256_gcm' }] },
    { ...valid, keys: [{ ...valid.keys[0], material: 'not-a-key' }] },
    { ...valid, selections: [{ ...valid.selections[0], previousKeyId: 'absent' }] },
  ];
  for (const bad of mutations)
    expect(() => Keyring.parse(bad, identity)).toThrow(/^Cryptographic capability unavailable$/);
  const ring = Keyring.parse(valid, identity);
  expect(() => JSON.stringify(ring)).toThrow('unavailable');
  expect(() => ring.material('account_mail', 'proof-v1', 'aes_256_gcm')).toThrow('unavailable');
});
test('purpose-bound HMAC framing matches an independently computed Python 3.12 standard-library vector', () => {
  const ring = Keyring.parse(source(), identity);
  const results = ring.digest('email_code', binding, '00001234');
  expect(results.length).toBe(1);
  expect(results[0]?.digest.toString('hex')).toBe(
    '6ad18f5cad9300a6e0ae6064ec826f804a4a0ca7b7b585fd9c6d0e287113a0a1',
  );
  const actual = results[0]?.digest;
  if (!actual) throw new Error('Missing vector result');
  expect(constantDigestEqual(actual, Buffer.from(actual))).toBe(true);
  expect(constantDigestEqual(actual, Buffer.alloc(31))).toBe(false);
  expect(
    constantDigestEqual(
      actual,
      ring.digest('email_code', { ...binding, revision: '2' }, '00001234')[0]?.digest ??
        Buffer.alloc(0),
    ),
  ).toBe(false);
  expect(
    constantDigestEqual(
      actual,
      ring.digest('email_code', { ...binding, ownerId: binding.recordId }, '00001234')[0]?.digest ??
        Buffer.alloc(0),
    ),
  ).toBe(false);
  expect(() => ring.digest('email_code', binding, '1234')).toThrow('unavailable');
  expect(() => ring.digest('account_mail', binding, '00001234')).toThrow('unavailable');
});
test('HMAC lookup contains only current and one previous compatible key with globally distinct material', () => {
  const file = source();
  file.selections[0] = {
    purpose: 'email_code',
    currentKeyId: 'proof-v1',
    previousKeyId: 'proof-v0',
  };
  file.keys.push({
    keyId: 'proof-v0',
    purpose: 'email_code',
    algorithm: 'hmac_sha256',
    state: 'read_only',
    material: randomBytes(32).toString('base64url'),
  });
  const ring = Keyring.parse(file, identity);
  expect(ring.digest('email_code', binding, '00001234').map((value) => value.keyId)).toEqual([
    'proof-v1',
    'proof-v0',
  ]);
  file.keys.push({
    keyId: 'proof-ancient',
    purpose: 'email_code',
    algorithm: 'hmac_sha256',
    state: 'read_only',
    material: randomBytes(32).toString('base64url'),
  });
  expect(() => Keyring.parse(file, identity)).toThrow('unavailable');
  const duplicate = source();
  duplicate.selections.push({
    purpose: 'email_flow',
    currentKeyId: 'flow-v1',
    previousKeyId: null,
  });
  duplicate.keys.push({
    ...duplicate.keys[0],
    keyId: 'flow-v1',
    purpose: 'email_flow',
    algorithm: 'hmac_sha256',
    state: 'write',
    material: vectorKey.toString('base64url'),
  });
  expect(() =>
    Keyring.parse(duplicate, { ...identity, purposes: ['email_code', 'email_flow'] }),
  ).toThrow('unavailable');
});
test('opaque secrets and decimal codes use exact unbiased random-source bounds and preserve leading zeros', () => {
  const first = newOpaqueSecret(),
    second = newOpaqueSecret();
  expect(first.length).toBe(43);
  expect(first !== second).toBe(true);
  expect(Buffer.from(first, 'base64url').length).toBe(32);
  expect(
    newEmailCode((maximum) => {
      expect(maximum).toBe(100000000);
      return 1234;
    }),
  ).toBe('00001234');
  expect(newEmailCode(() => 0)).toBe('00000000');
  for (const invalid of [-1, 100000000, 1.5, NaN])
    expect(() => newEmailCode(() => invalid)).toThrow('unavailable');
  expect(() => newOpaqueSecret(() => Buffer.alloc(31))).toThrow('unavailable');
  expect(() =>
    newOpaqueSecret(() => {
      throw new Error('random source refused');
    }),
  ).toThrow(/^Cryptographic capability unavailable$/);
});
test('AES-256-GCM matches a fixed zero-key reference and never returns unauthenticated plaintext', () => {
  // Public cryptographic test vector; this placeholder is rejected by Keyring.
  const key = createSecretKey(Buffer.alloc(32)),
    nonce = Buffer.alloc(12),
    plain = Buffer.alloc(16),
    aad = Buffer.alloc(0);
  const sealed = sealAuthenticated(key, nonce, plain, aad);
  expect(sealed.ciphertext.toString('hex')).toBe('cea7403d4d606b6e074ec5d3baf39d18');
  expect(sealed.tag.toString('hex')).toBe('d0d1c8a799996bf0265b98b5d48ab919');
  expect(openAuthenticated(key, nonce, sealed.ciphertext, sealed.tag, aad).equals(plain)).toBe(
    true,
  );
  const wrongTag = Buffer.from(sealed.tag);
  wrongTag[0] = (wrongTag[0] ?? 0) ^ 1;
  expect(() => openAuthenticated(key, nonce, sealed.ciphertext, wrongTag, aad)).toThrow(
    'unavailable',
  );
  expect(() =>
    openAuthenticated(key, nonce, sealed.ciphertext, sealed.tag, Buffer.from('other-scope')),
  ).toThrow('unavailable');
  expect(() => sealAuthenticated(key, Buffer.alloc(11), plain, aad)).toThrow('unavailable');
  expect(() => sealAuthenticated(createSecretKey(Buffer.alloc(16)), nonce, plain, aad)).toThrow(
    'unavailable',
  );
  expect(() => sealAuthenticated(key, nonce, Buffer.alloc(8193), aad)).toThrow('unavailable');
});
test('transient bodies validate exact purpose-specific fields and never coerce proof digits or destinations', () => {
  const scope = {
    purpose: 'account_mail' as const,
    ownerId: binding.ownerId,
    recordId: binding.recordId,
    envelopeRevision: '1',
  };
  const body = {
    schemaVersion: 1,
    email: 'synthetic@example.invalid',
    code: '00001234',
    purpose: 'registration',
    expiresAt: '2026-10-24T00:10:00.000Z',
    messageIdentity: binding.recordId,
  };
  expect(validateCryptoBody(scope, body)).toEqual(body);
  for (const invalid of [
    { ...body, extra: 'private dump' },
    { ...body, code: 1234 },
    { ...body, email: ' synthetic@example.invalid ' },
    { ...body, purpose: 'other' },
  ])
    expect(() => validateCryptoBody(scope, invalid)).toThrow();
});
