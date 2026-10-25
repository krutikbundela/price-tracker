import { z } from 'zod';
import { Secret, Instant } from './scalars.js';

// Bounded raw input shape. Server identity/NFC/blocklist policy is additionally
// required; parsing this DTO does not establish credential validity or eligibility.
export const SignupInput = z.strictObject({
  email: z.string().min(1).max(1024),
  password: z.string().min(1).max(2048),
});
export const Flow = z
  .strictObject({
    flowHandle: Secret,
    purpose: z.enum(['registration', 'password_recovery']),
    expiresAt: Instant,
    resendAvailableAt: Instant,
    acknowledgement: z.literal('request_accepted'),
  })
  .refine((value) => value.resendAvailableAt < value.expiresAt);
export type SignupInput = z.infer<typeof SignupInput>;
export type Flow = z.infer<typeof Flow>;
export const ResendInput = z.strictObject({ flowHandle: Secret });
export type ResendInput = z.infer<typeof ResendInput>;
export const VerifyEmailInput = z.strictObject({
  flowHandle: Secret,
  code: z
    .string()
    .length(8)
    .regex(/^[0-9]{8}$/),
});
export const ProofStatusInput = z.strictObject({ flowHandle: Secret, receiptKey: Secret });
export type VerifyEmailInput = z.infer<typeof VerifyEmailInput>;
export type ProofStatusInput = z.infer<typeof ProofStatusInput>;
