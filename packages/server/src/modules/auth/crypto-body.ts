import { z } from 'zod';
import { Id, Instant, Secret, Revision } from '@price-tracker/contracts';
import { EmailProofCode } from './proof-code.js';
import { canonicalEmail } from './identity.js';
const email = z
  .string()
  .max(254)
  .refine((value) => {
    try {
      return canonicalEmail(value).address === value;
    } catch {
      return false;
    }
  });
export const AccountMailBody = z.strictObject({
  schemaVersion: z.literal(1),
  email,
  code: EmailProofCode,
  purpose: z.enum(['registration', 'password_recovery']),
  expiresAt: Instant,
  messageIdentity: Id,
});
export const RenewalReplayBody = z
  .strictObject({
    schemaVersion: z.literal(1),
    accessSecret: Secret,
    renewalSecret: Secret,
    sessionId: Id,
    rotationVersion: Revision,
    transport: z.enum(['web', 'native']),
    accessExpiresAt: Instant,
    absoluteExpiresAt: Instant,
    idleExpiresAt: Instant,
  })
  .refine((value) => value.accessSecret !== value.renewalSecret);
export const EncryptionBinding = z.strictObject({
  purpose: z.enum(['account_mail', 'renewal_replay']),
  ownerId: Id,
  recordId: Id,
  envelopeRevision: Revision,
});
export type EncryptionBinding = z.infer<typeof EncryptionBinding>;
export type CryptoBody = z.infer<typeof AccountMailBody> | z.infer<typeof RenewalReplayBody>;
export function validateCryptoBody(binding: EncryptionBinding, body: unknown): CryptoBody {
  return binding.purpose === 'account_mail'
    ? AccountMailBody.parse(body)
    : RenewalReplayBody.parse(body);
}
