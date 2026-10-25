import { randomBytes, randomInt } from 'node:crypto';
import { Secret } from '@price-tracker/contracts';
import { EmailProofCode } from './proof-code.js';
import { CryptoUnavailable } from './keyring.js';

export function newOpaqueSecret(source: (length: number) => Buffer = randomBytes): string {
  try {
    const bytes = source(32);
    if (!Buffer.isBuffer(bytes) || bytes.length !== 32) throw new CryptoUnavailable();
    return Secret.parse(bytes.toString('base64url'));
  } catch {
    throw new CryptoUnavailable();
  }
}
export function newEmailCode(source: (maximum: number) => number = randomInt): string {
  try {
    const integer = source(100000000);
    if (!Number.isSafeInteger(integer) || integer < 0 || integer >= 100000000)
      throw new CryptoUnavailable();
    return EmailProofCode.parse(String(integer).padStart(8, '0'));
  } catch {
    throw new CryptoUnavailable();
  }
}
