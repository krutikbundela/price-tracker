import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { parseJson, Revision } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import {
  Keyring,
  CryptoPurpose,
  CryptoUnavailable,
  algorithms,
  keyId,
  type KeyMetadata,
} from './keyring.js';
import { EncryptionBinding, validateCryptoBody, type CryptoBody } from './crypto-body.js';
import { sealAuthenticated, openAuthenticated } from './aes.js';

const Envelope = z.strictObject({
  cryptoVersion: z.literal(1),
  keyId,
  nonce: z.instanceof(Buffer).refine((value) => value.length === 12),
  ciphertext: z.instanceof(Buffer).refine((value) => value.length > 0 && value.length <= 8192),
  tag: z.instanceof(Buffer).refine((value) => value.length === 16),
  envelopeRevision: Revision,
});
export type EncryptedEnvelope = z.infer<typeof Envelope>;
export interface PreparedEncryption {
  readonly binding: EncryptionBinding;
  /** Call in a trusted transaction before account locks; successful use is single-shot. */
  fieldsForWrite(transaction: Transaction): Promise<EncryptedEnvelope>;
}
interface SelectionRow {
  key_id: string;
  purpose: string;
  algorithm: string;
  material_fingerprint: Buffer;
  key_state: string;
  environment_scope: string;
  current_key_id: string;
  previous_key_id: string | null;
  control_state: string;
}
const copy = (value: EncryptedEnvelope): EncryptedEnvelope => ({
  ...value,
  nonce: Buffer.from(value.nonce),
  ciphertext: Buffer.from(value.ciphertext),
  tag: Buffer.from(value.tag),
});

export class AuthCrypto {
  private constructor(
    private readonly db: Database,
    private readonly ring: Keyring,
    private readonly nonceSource: (size: number) => Buffer,
  ) {}
  static async create(
    db: Database,
    ring: Keyring,
    nonceSource: (size: number) => Buffer = randomBytes,
  ): Promise<AuthCrypto> {
    assertOutsideTransaction();
    try {
      const expected = db.config,
        identity = ring.identity;
      if (
        identity.environment !== expected.environment ||
        identity.deploymentId !== expected.deploymentId ||
        identity.role !== expected.role ||
        identity.configRevision !== expected.configRevision ||
        [...identity.purposes].sort().join(',') !== [...expected.cryptoPurposes].sort().join(',')
      )
        throw new CryptoUnavailable();
      const service = new AuthCrypto(db, ring, nonceSource);
      await db.transaction(async (transaction) => {
        await service.lockSelection(transaction, identity.purposes);
        const metadata = ring.metadata();
        const rows = await transaction.client.query<SelectionRow>(
          `SELECT key_id,purpose,algorithm,material_fingerprint,state AS key_state,environment_scope
           FROM app.crypto_key_versions WHERE key_id=ANY($1::text[]) ORDER BY key_id`,
          [metadata.map((key) => key.keyId)],
        );
        if (rows.rows.length !== metadata.length) throw new CryptoUnavailable();
        for (const row of rows.rows) service.#verifyMetadata(row);
      });
      return service;
    } catch {
      throw new CryptoUnavailable();
    }
  }
  #verifyMetadata(
    row: Pick<
      SelectionRow,
      | 'key_id'
      | 'purpose'
      | 'algorithm'
      | 'material_fingerprint'
      | 'key_state'
      | 'environment_scope'
    >,
  ): KeyMetadata {
    const metadata = this.ring.metadata().find((key) => key.keyId === row.key_id);
    if (
      !metadata ||
      metadata.purpose !== row.purpose ||
      metadata.algorithm !== row.algorithm ||
      metadata.state !== row.key_state ||
      !Buffer.isBuffer(row.material_fingerprint) ||
      row.material_fingerprint.toString('hex') !== metadata.fingerprint ||
      row.environment_scope !== this.ring.identity.environment
    )
      throw new CryptoUnavailable();
    return metadata;
  }
  async lockSelection(transaction: Transaction, purposes: readonly CryptoPurpose[]): Promise<void> {
    this.db.assertTransaction(transaction);
    if (purposes.length > 18 || new Set(purposes).size !== purposes.length)
      throw new CryptoUnavailable();
    for (const purpose of [...purposes].sort()) {
      CryptoPurpose.parse(purpose);
      const selected = this.ring.selection(purpose);
      const result = await transaction.client.query<SelectionRow>(
        'SELECT * FROM app.auth_crypto_selection($1,$2)',
        [purpose, this.ring.identity.environment],
      );
      const ids = [
        selected.currentKeyId,
        ...(selected.previousKeyId ? [selected.previousKeyId] : []),
      ].sort();
      if (result.rows.map((row) => row.key_id).join(',') !== ids.join(','))
        throw new CryptoUnavailable();
      for (const row of result.rows) {
        this.#verifyMetadata(row);
        if (
          row.current_key_id !== selected.currentKeyId ||
          row.previous_key_id !== selected.previousKeyId ||
          row.control_state !== 'active' ||
          row.purpose !== purpose ||
          row.algorithm !== algorithms[purpose] ||
          row.key_state !== (row.key_id === selected.currentKeyId ? 'write' : 'read_only')
        )
          throw new CryptoUnavailable();
      }
    }
  }
  #aad(binding: EncryptionBinding): Buffer {
    return Buffer.from(
      JSON.stringify([
        'pt.aes.v1',
        this.ring.identity.environment,
        this.ring.identity.deploymentId,
        binding.purpose,
        binding.purpose === 'account_mail'
          ? 'account_message_deliveries.payload'
          : 'session_rotation_replays.payload',
        binding.recordId,
        binding.ownerId,
        binding.envelopeRevision,
      ]),
      'utf8',
    );
  }
  #reference(aad: Buffer): string {
    return 'aad-v1:' + createHash('sha256').update(aad).digest('hex');
  }
  fingerprints(
    purpose: CryptoPurpose,
    binding: import('./keyring.js').DigestBinding,
    input: string,
  ): readonly { keyId: string; digest: Buffer }[] {
    return this.ring.digest(purpose, binding, input);
  }
  async prepare(input: EncryptionBinding, body: unknown): Promise<PreparedEncryption> {
    assertOutsideTransaction();
    let plaintext: Buffer | undefined;
    try {
      const binding = Object.freeze(EncryptionBinding.parse(input));
      plaintext = Buffer.from(JSON.stringify(validateCryptoBody(binding, body)), 'utf8');
      if (plaintext.length > 8192) throw new CryptoUnavailable();
      const aad = this.#aad(binding),
        reference = this.#reference(aad);
      const selected = this.ring.selection(binding.purpose);
      let nonce: Buffer | undefined;
      for (let attempt = 0; attempt < 3; attempt++) {
        const proposed = this.nonceSource(12);
        if (!Buffer.isBuffer(proposed) || proposed.length !== 12) throw new CryptoUnavailable();
        const candidate = Buffer.from(proposed);
        try {
          await this.db.transaction(async (transaction) => {
            await this.lockSelection(transaction, [binding.purpose]);
            await transaction.client.query(
              `INSERT INTO app.crypto_nonce_reservations(key_id,nonce,purpose,binding_reference)
              VALUES($1,$2,$3,$4)`,
              [selected.currentKeyId, candidate, binding.purpose, reference],
            );
          });
          // Awaiting the independent COMMIT is mandatory before encryption.
          nonce = candidate;
          break;
        } catch (error) {
          const failure = error as { code?: string; constraint?: string };
          if (failure.code === '23505' && failure.constraint === 'pk_crypto_nonce_reservations')
            continue;
          // Unknown commit outcome never produces ciphertext or refunds a nonce.
          throw new CryptoUnavailable();
        }
      }
      if (!nonce) throw new CryptoUnavailable();
      const sealed = sealAuthenticated(
        this.ring.material(binding.purpose, selected.currentKeyId, 'aes_256_gcm'),
        nonce,
        plaintext,
        aad,
      );
      const envelope: EncryptedEnvelope = {
        cryptoVersion: 1,
        keyId: selected.currentKeyId,
        nonce,
        ciphertext: sealed.ciphertext,
        tag: sealed.tag,
        envelopeRevision: binding.envelopeRevision,
      };
      let used = false;
      return Object.freeze({
        binding,
        fieldsForWrite: async (transaction: Transaction) => {
          if (used) throw new CryptoUnavailable();
          used = true;
          await this.lockSelection(transaction, [binding.purpose]);
          const row = await transaction.client.query<{
            purpose: string;
            binding_reference: string;
          }>(
            'SELECT purpose,binding_reference FROM app.crypto_nonce_reservations WHERE key_id=$1 AND nonce=$2',
            [envelope.keyId, envelope.nonce],
          );
          if (
            row.rows[0]?.purpose !== binding.purpose ||
            row.rows[0].binding_reference !== reference
          )
            throw new CryptoUnavailable();
          return copy(envelope);
        },
      });
    } catch {
      throw new CryptoUnavailable();
    } finally {
      plaintext?.fill(0);
    }
  }
  async open(input: EncryptionBinding, encrypted: EncryptedEnvelope): Promise<CryptoBody> {
    assertOutsideTransaction();
    let plaintext: Buffer | undefined;
    try {
      const binding = EncryptionBinding.parse(input),
        envelope = copy(Envelope.parse(encrypted));
      if (envelope.envelopeRevision !== binding.envelopeRevision) throw new CryptoUnavailable();
      const aad = this.#aad(binding);
      await this.db.connection(async (client) => {
        const key = await client.query<SelectionRow>(
          `SELECT key_id,purpose,algorithm,material_fingerprint,state AS key_state,environment_scope
          FROM app.crypto_key_versions WHERE key_id=$1`,
          [envelope.keyId],
        );
        if (!key.rows[0] || this.#verifyMetadata(key.rows[0]).purpose !== binding.purpose)
          throw new CryptoUnavailable();
        const reservation = await client.query<{ purpose: string; binding_reference: string }>(
          'SELECT purpose,binding_reference FROM app.crypto_nonce_reservations WHERE key_id=$1 AND nonce=$2',
          [envelope.keyId, envelope.nonce],
        );
        if (
          reservation.rows[0]?.purpose !== binding.purpose ||
          reservation.rows[0].binding_reference !== this.#reference(aad)
        )
          throw new CryptoUnavailable();
      });
      plaintext = openAuthenticated(
        this.ring.material(binding.purpose, envelope.keyId, 'aes_256_gcm'),
        envelope.nonce,
        envelope.ciphertext,
        envelope.tag,
        aad,
      );
      if (plaintext.length > 8192) throw new CryptoUnavailable();
      return validateCryptoBody(binding, parseJson(plaintext));
    } catch {
      throw new CryptoUnavailable();
    } finally {
      plaintext?.fill(0);
    }
  }
}
