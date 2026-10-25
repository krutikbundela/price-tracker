import {
  createHash,
  createHmac,
  createSecretKey,
  timingSafeEqual,
  type KeyObject,
} from 'node:crypto';
import { z } from 'zod';
import { Id, Revision, Secret } from '@price-tracker/contracts';
import { EmailProofCode } from './proof-code.js';

export const algorithms = {
  account_mail: 'aes_256_gcm',
  renewal_replay: 'aes_256_gcm',
  session_access: 'hmac_sha256',
  session_renewal: 'hmac_sha256',
  email_flow: 'hmac_sha256',
  email_code: 'hmac_sha256',
  preauth_context: 'hmac_sha256',
  browser_context: 'hmac_sha256',
  csrf: 'hmac_sha256',
  reauth_grant: 'hmac_sha256',
  renewal_operation: 'hmac_sha256',
  abuse_email: 'hmac_sha256',
  abuse_network: 'hmac_sha256',
  abuse_account: 'hmac_sha256',
  abuse_session: 'hmac_sha256',
  idempotency_key: 'hmac_sha256',
  idempotency_fingerprint: 'hmac_sha256',
  api_cursor: 'hmac_sha256',
} as const;
export type CryptoPurpose = keyof typeof algorithms;
export const CryptoPurpose = z.enum([
  'account_mail',
  'renewal_replay',
  'session_access',
  'session_renewal',
  'email_flow',
  'email_code',
  'preauth_context',
  'browser_context',
  'csrf',
  'reauth_grant',
  'renewal_operation',
  'abuse_email',
  'abuse_network',
  'abuse_account',
  'abuse_session',
  'idempotency_key',
  'idempotency_fingerprint',
  'api_cursor',
]);
export const keyId = z.string().regex(/^[a-z][a-z0-9_.-]{0,79}$/);
const scope = {
  environment: z.enum(['development', 'test', 'staging', 'production', 'recovery']),
  deploymentId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
};
const fileSchema = z.strictObject({
  schemaVersion: z.literal(1),
  ...scope,
  role: z.enum(['api', 'worker']),
  configRevision: z.int().positive(),
  selections: z
    .array(
      z.strictObject({
        purpose: CryptoPurpose,
        currentKeyId: keyId,
        previousKeyId: keyId.nullable(),
      }),
    )
    .min(1)
    .max(18),
  keys: z
    .array(
      z.strictObject({
        keyId,
        purpose: CryptoPurpose,
        algorithm: z.enum(['aes_256_gcm', 'hmac_sha256']),
        state: z.enum(['write', 'read_only']),
        material: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
      }),
    )
    .min(1)
    .max(64),
});
export const DigestBinding = z.strictObject({
  ownerId: Id.nullable(),
  recordId: Id.nullable(),
  securityEpoch: Revision.nullable(),
  revision: Revision.nullable(),
  transport: z.enum(['web', 'native']).nullable(),
  context: z
    .string()
    .max(160)
    .regex(/^[\x20-\x7e]*$/)
    .nullable(),
});
export type DigestBinding = z.infer<typeof DigestBinding>;
export interface KeyMetadata {
  readonly keyId: string;
  readonly purpose: CryptoPurpose;
  readonly algorithm: 'aes_256_gcm' | 'hmac_sha256';
  readonly state: 'write' | 'read_only';
  readonly fingerprint: string;
}
interface HeldKey {
  metadata: KeyMetadata;
  key: KeyObject;
}
interface Selection {
  readonly currentKeyId: string;
  readonly previousKeyId: string | null;
}
export interface KeyringIdentity {
  readonly environment: z.infer<typeof fileSchema>['environment'];
  readonly deploymentId: string;
  readonly role: 'api' | 'worker';
  readonly configRevision: number;
  readonly purposes: readonly CryptoPurpose[];
}
export class CryptoUnavailable extends Error {
  constructor() {
    super('Cryptographic capability unavailable');
  }
}

export class Keyring {
  #keys = new Map<string, HeldKey>();
  #selections = new Map<CryptoPurpose, Selection>();
  private constructor(readonly identity: KeyringIdentity) {}
  static parse(input: unknown, expected: KeyringIdentity): Keyring {
    try {
      const file = fileSchema.parse(input);
      if (
        file.environment !== expected.environment ||
        file.deploymentId !== expected.deploymentId ||
        file.role !== expected.role ||
        file.configRevision !== expected.configRevision ||
        new Set(expected.purposes).size !== expected.purposes.length ||
        !expected.purposes.length
      )
        throw new CryptoUnavailable();
      const ring = new Keyring(
        Object.freeze({ ...expected, purposes: Object.freeze([...expected.purposes]) }),
      );
      for (const selected of file.selections) {
        if (
          ring.#selections.has(selected.purpose) ||
          !expected.purposes.includes(selected.purpose) ||
          (expected.role === 'worker' && selected.purpose !== 'account_mail') ||
          selected.currentKeyId === selected.previousKeyId
        )
          throw new CryptoUnavailable();
        ring.#selections.set(
          selected.purpose,
          Object.freeze({
            currentKeyId: selected.currentKeyId,
            previousKeyId: selected.previousKeyId,
          }),
        );
      }
      if (ring.#selections.size !== expected.purposes.length) throw new CryptoUnavailable();
      const fingerprints = new Set<string>();
      for (const entry of file.keys) {
        if (
          ring.#keys.has(entry.keyId) ||
          !ring.#selections.has(entry.purpose) ||
          entry.algorithm !== algorithms[entry.purpose]
        )
          throw new CryptoUnavailable();
        const material = Buffer.from(entry.material, 'base64url');
        if (
          material.length !== 32 ||
          material.toString('base64url') !== entry.material ||
          material.every((byte) => byte === material[0])
        )
          throw new CryptoUnavailable();
        const fingerprint = createHash('sha256').update(material).digest('hex');
        if (fingerprints.has(fingerprint)) throw new CryptoUnavailable();
        fingerprints.add(fingerprint);
        const key = createSecretKey(material);
        material.fill(0);
        ring.#keys.set(entry.keyId, {
          key,
          metadata: Object.freeze({
            keyId: entry.keyId,
            purpose: entry.purpose,
            algorithm: entry.algorithm,
            state: entry.state,
            fingerprint,
          }),
        });
      }
      for (const [purpose, selection] of ring.#selections) {
        const keys = [...ring.#keys.values()].filter((key) => key.metadata.purpose === purpose);
        const current = ring.#keys.get(selection.currentKeyId),
          previous =
            selection.previousKeyId === null ? null : ring.#keys.get(selection.previousKeyId);
        if (
          !current ||
          current.metadata.purpose !== purpose ||
          current.metadata.state !== 'write' ||
          keys.filter((key) => key.metadata.state === 'write').length !== 1 ||
          (selection.previousKeyId !== null &&
            (!previous ||
              previous.metadata.purpose !== purpose ||
              previous.metadata.state !== 'read_only'))
        )
          throw new CryptoUnavailable();
        if (algorithms[purpose] === 'hmac_sha256' && keys.length !== (previous ? 2 : 1))
          throw new CryptoUnavailable();
        if (algorithms[purpose] === 'aes_256_gcm' && keys.length > 8) throw new CryptoUnavailable();
      }
      return ring;
    } catch {
      throw new CryptoUnavailable();
    }
  }
  selection(purpose: CryptoPurpose): Selection {
    const selection = this.#selections.get(purpose);
    if (!selection) throw new CryptoUnavailable();
    return selection;
  }
  metadata(): readonly KeyMetadata[] {
    return Object.freeze([...this.#keys.values()].map((key) => key.metadata));
  }
  material(
    purpose: CryptoPurpose,
    id: string,
    algorithm: 'aes_256_gcm' | 'hmac_sha256',
  ): KeyObject {
    const key = this.#keys.get(id);
    if (!key || key.metadata.purpose !== purpose || key.metadata.algorithm !== algorithm)
      throw new CryptoUnavailable();
    return key.key;
  }
  digest(
    purpose: CryptoPurpose,
    binding: DigestBinding,
    input: string,
  ): readonly { keyId: string; digest: Buffer }[] {
    try {
      if (
        algorithms[purpose] !== 'hmac_sha256' ||
        typeof input !== 'string' ||
        Buffer.byteLength(input) > 2048
      )
        throw new CryptoUnavailable();
      const value = DigestBinding.parse(binding);
      if (purpose === 'email_code') EmailProofCode.parse(input);
      if (
        [
          'session_access',
          'session_renewal',
          'email_flow',
          'preauth_context',
          'browser_context',
          'reauth_grant',
        ].includes(purpose)
      )
        Secret.parse(input);
      const selection = this.selection(purpose);
      const encoded = Buffer.from(
        JSON.stringify([
          'pt.hmac.v1',
          this.identity.environment,
          this.identity.deploymentId,
          purpose,
          value.ownerId,
          value.recordId,
          value.securityEpoch,
          value.revision,
          value.transport,
          value.context,
          input,
        ]),
        'utf8',
      );
      return [
        selection.currentKeyId,
        ...(selection.previousKeyId ? [selection.previousKeyId] : []),
      ].map((id) => ({
        keyId: id,
        digest: createHmac('sha256', this.material(purpose, id, 'hmac_sha256'))
          .update(encoded)
          .digest(),
      }));
    } catch {
      throw new CryptoUnavailable();
    }
  }
  toJSON(): never {
    throw new CryptoUnavailable();
  }
}
export function constantDigestEqual(expected: Buffer, actual: Buffer): boolean {
  return (
    Buffer.isBuffer(expected) &&
    Buffer.isBuffer(actual) &&
    expected.length === 32 &&
    actual.length === 32 &&
    timingSafeEqual(expected, actual)
  );
}
