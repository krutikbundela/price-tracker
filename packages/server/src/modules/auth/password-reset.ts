import type { Database } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { AbuseAdmission } from './abuse.js';
import type { PasswordService } from './passwords.js';
import { EmailProofService } from './proof.js';
/** Same single-use receipt/reservation protocol with recovery-only eligibility.
 * Normal login remains the only session issuer after successful reset. */
export class PasswordResetService extends EmailProofService {
  constructor(input: {
    db: Database;
    crypto: AuthCrypto;
    admission: AbuseAdmission;
    passwords: Pick<PasswordService, 'hashNew' | 'validateNew'>;
  }) {
    super({
      db: input.db,
      crypto: input.crypto,
      admission: input.admission,
      passwords: input.passwords,
      purpose: 'password_recovery',
    });
  }
}
