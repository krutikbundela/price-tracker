import { createCipheriv, createDecipheriv, KeyObject } from 'node:crypto';
import { assertOutsideTransaction } from '../../database/connection.js';
import { CryptoUnavailable } from './keyring.js';
function validate(key: KeyObject, nonce: Buffer, data: Buffer, aad: Buffer): void {
  if (
    !(key instanceof KeyObject) ||
    key.type !== 'secret' ||
    key.symmetricKeySize !== 32 ||
    !Buffer.isBuffer(nonce) ||
    nonce.length !== 12 ||
    !Buffer.isBuffer(data) ||
    data.length > 8192 ||
    !Buffer.isBuffer(aad) ||
    aad.length > 2048
  )
    throw new CryptoUnavailable();
}
// Low-level authenticated primitives. Domain callers must construct versioned AAD,
// validate bodies and reserve the nonce durably through AuthCrypto before sealing.
export function sealAuthenticated(
  key: KeyObject,
  nonce: Buffer,
  plaintext: Buffer,
  aad: Buffer,
): { ciphertext: Buffer; tag: Buffer } {
  assertOutsideTransaction();
  try {
    validate(key, nonce, plaintext, aad);
    const cipher = createCipheriv('aes-256-gcm', key, nonce, { authTagLength: 16 });
    cipher.setAAD(aad);
    return {
      ciphertext: Buffer.concat([cipher.update(plaintext), cipher.final()]),
      tag: cipher.getAuthTag(),
    };
  } catch {
    throw new CryptoUnavailable();
  }
}
export function openAuthenticated(
  key: KeyObject,
  nonce: Buffer,
  ciphertext: Buffer,
  tag: Buffer,
  aad: Buffer,
): Buffer {
  assertOutsideTransaction();
  let provisional: Buffer | undefined;
  try {
    validate(key, nonce, ciphertext, aad);
    if (!Buffer.isBuffer(tag) || tag.length !== 16) throw new CryptoUnavailable();
    const decipher = createDecipheriv('aes-256-gcm', key, nonce, { authTagLength: 16 });
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    provisional = decipher.update(ciphertext);
    return Buffer.concat([provisional, decipher.final()]);
  } catch {
    throw new CryptoUnavailable();
  } finally {
    provisional?.fill(0);
  }
}
