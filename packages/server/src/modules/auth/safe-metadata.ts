import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
const code = z.string().regex(/^[a-z][a-z0-9_]{0,79}$/);
// Structural/size validation only. Each caller must additionally allowlist its
// operation's reviewed semantic codes; provider/request strings are never copied.
export const SafeMetadataV1 = z.strictObject({
  schemaVersion: z.literal(1),
  reasonCode: code.nullable(),
  status: code.nullable(),
  version: code.nullable(),
  reference: Id.nullable(),
  correlationId: Id.nullable(),
  outcome: code.nullable(),
  diagnosticCodes: z.array(code).max(16),
  httpStatus: z.int().min(100).max(599).nullable(),
});
export type SafeMetadataV1 = z.infer<typeof SafeMetadataV1>;
