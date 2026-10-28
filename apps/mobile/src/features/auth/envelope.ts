import { z } from 'zod';
import { Id, Instant, Revision, Secret } from '@price-tracker/contracts';

const ascii = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[\x21-\x7e]+$/);
export const NativeRecovery = z.strictObject({
  phase: z.enum(['pending', 'committed']),
  operationId: Secret,
  wall: z.number().finite().nonnegative(),
  mono: z.number().finite().nonnegative(),
  epoch: ascii,
});
// Local protected-storage format, not an endpoint DTO. Access never belongs here.
export const RenewalEnvelope = z.strictObject({
  version: z.literal(1),
  namespace: ascii,
  origin: ascii,
  installation: Id,
  intent: Id,
  owner: Id,
  family: Id,
  rotation: Revision,
  renewal: Secret,
  absolute: Instant,
  recovery: NativeRecovery.nullable(),
});
export type RenewalEnvelope = z.infer<typeof RenewalEnvelope>;
export const InstallationMarker = z.strictObject({
  version: z.literal(1),
  installation: Id,
  intent: z.strictObject({ id: Id, kind: z.enum(['replace', 'logout']) }).nullable(),
});
export type InstallationMarker = z.infer<typeof InstallationMarker>;
export function encodeEnvelope(value: RenewalEnvelope): string {
  const encoded = JSON.stringify(RenewalEnvelope.parse(value));
  // All accepted fields are ASCII: this is also the exact UTF-8 byte count.
  if (!/^[\x20-\x7e]+$/.test(encoded) || encoded.length > 1024)
    throw Error('Protected record exceeds its budget');
  return encoded;
}
export function decodeEnvelope(value: string): RenewalEnvelope {
  if (value.length > 1024) throw Error('Protected record exceeds its budget');
  const parsed = RenewalEnvelope.parse(JSON.parse(value));
  encodeEnvelope(parsed);
  return parsed;
}
