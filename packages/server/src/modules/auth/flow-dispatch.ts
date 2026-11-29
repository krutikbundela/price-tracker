import { ResendInput } from '@price-tracker/contracts';
import { assertOutsideTransaction, type Database } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { RequestAdmission } from './abuse.js';
import type { RegistrationService, ResendResult } from './registration.js';
import type { RecoveryService, RecoveryResult } from './recovery.js';
import { findFlow } from './challenge-lookup.js';
/** Lookup supplies only a routing hint. The selected service revalidates the
 * original purpose/current state and admits exactly one durable resend budget. */
export async function resendAuthFlow(
  input: {
    db: Database;
    crypto: AuthCrypto;
    registration: Pick<RegistrationService, 'resend'>;
    recovery: Pick<RecoveryService, 'resend'>;
  },
  ticket: RequestAdmission,
  raw: unknown,
): Promise<ResendResult | RecoveryResult> {
  assertOutsideTransaction();
  const body = ResendInput.parse(raw);
  try {
    const found = await findFlow(input.db, input.crypto, body.flowHandle);
    return found.row?.purpose === 'password_recovery'
      ? await input.recovery.resend(ticket, body)
      : await input.registration.resend(ticket, body);
  } catch {
    return { status: 'unavailable' };
  }
}
