import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { CryptoPurpose, Keyring, CryptoUnavailable } from './keyring.js';
import { AuthCrypto } from './crypto.js';
import { PasswordBlocklist, PasswordService } from './passwords.js';

// Explicit API composition input; no fallback keys/list, private enablement or
// provider transport. Later route/controller readiness has additional gates.
export async function loadAuthPrimitives(
  db: Database,
  ring: Keyring | null,
  blocklistFile: URL | string,
): Promise<{
  crypto: AuthCrypto;
  passwords: PasswordService;
  keys: Keyring;
}> {
  assertOutsideTransaction();
  try {
    if (
      !ring ||
      db.config.role !== 'api' ||
      [...ring.identity.purposes].sort().join(',') !== [...CryptoPurpose.options].sort().join(',')
    )
      throw new CryptoUnavailable();
    const blocklist = await PasswordBlocklist.load(blocklistFile);
    const crypto = await AuthCrypto.create(db, ring);
    return Object.freeze({ crypto, passwords: new PasswordService(blocklist), keys: ring });
  } catch {
    throw new CryptoUnavailable();
  }
}
