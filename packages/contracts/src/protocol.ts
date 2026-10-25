import { z } from 'zod';
import { Id, Instant, Code, Cursor, Revision, text } from './scalars.js';

export const ErrorCode = z.enum([
  'INVALID_REQUEST',
  'NOT_ACCEPTABLE',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'AMBIGUOUS_AUTH',
  'AUTH_REQUIRED',
  'AUTH_CONTEXT_CHANGED',
  'INVALID_CREDENTIALS',
  'VERIFICATION_REQUIRED',
  'ORIGIN_REJECTED',
  'CSRF_FAILED',
  'ACTION_PROOF_INVALID',
  'PROOF_INVALID',
  'NOT_FOUND',
  'FORBIDDEN',
  'REVISION_CONFLICT',
  'AUTH_COORDINATION_CONFLICT',
  'ROTATION_CONFLICT',
  'ROTATION_SETTLING',
  'IDEMPOTENCY_CONFLICT',
  'OPERATION_IN_PROGRESS',
  'OPERATION_ALREADY_COMMITTED',
  'REPLAY_RESULT_UNAVAILABLE',
  'CURSOR_INVALID',
  'HISTORY_CONTEXT_CHANGED',
  'CATEGORY_NAME_CONFLICT',
  'LISTING_ALREADY_ATTACHED',
  'CATALOG_LIMIT_EXCEEDED',
  'PROFILE_UNSUPPORTED',
  'PROFILE_VERSION_CHANGED',
  'UNSAFE_URL',
  'MATCH_NOT_CONFIRMABLE',
  'MATCH_EVIDENCE_CHANGED',
  'TRACKING_NOT_ELIGIBLE',
  'RESOURCE_STATE_CONFLICT',
  'SCOPE_LIMIT_EXCEEDED',
  'RULE_SCOPE_INVALID',
  'RULE_CONDITION_IMMUTABLE',
  'ENABLED_RULE_CONFLICT',
  'DESTINATION_NOT_VERIFIED',
  'DESTINATION_CONFLICT',
  'LINK_CHALLENGE_INVALID',
  'HISTORY_RANGE_INVALID',
  'HISTORY_BIN_LIMIT',
  'CALCULATION_LIMIT_EXCEEDED',
  'PREFERENCES_INVALID',
  'RATE_LIMITED',
  'COLLECTION_RATE_LIMITED',
  'CAPABILITY_UNAVAILABLE',
  'CAPACITY_UNAVAILABLE',
  'SUMMARY_UNAVAILABLE',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
]);
export const Meta = z.strictObject({
  requestId: Id,
  serverTime: Instant,
  apiVersion: z.literal('v1'),
  replayed: z.boolean(),
});
export const Failure = z.strictObject({
  error: z.strictObject({
    code: ErrorCode,
    message: text(256),
    details: z
      .array(
        z.strictObject({
          path: text(160).refine((value) => value === '' || /^(\/(?:[^~/]|~[01])*)+$/.test(value)),
          code: Code,
        }),
      )
      .max(16),
    retryAfterSeconds: z.int().nonnegative().max(2147483647).nullable(),
  }),
  meta: Meta,
});
export const success = <T extends z.ZodType>(data: T) => z.strictObject({ data, meta: Meta });
export const page = <T extends z.ZodType>(item: T) =>
  z.strictObject({ items: z.array(item), nextCursor: Cursor.nullable(), cutoff: Instant });
export type Failure = z.infer<typeof Failure>;
export type Meta = z.infer<typeof Meta>;
export const Acknowledgement = z.strictObject({ acknowledged: z.literal(true) });
export const MutationReceipt = z
  .strictObject({
    operation: z
      .string()
      .min(1)
      .max(80)
      .regex(/^[\x21-\x7e]+$/),
    resourceId: Id.nullable(),
    resourceRevision: Revision.nullable(),
    state: z.enum(['in_progress', 'completed', 'unavailable']),
    originalStatus: z.int().min(100).max(599).nullable(),
    expiresAt: Instant.nullable(),
  })
  .refine(
    (value) =>
      value.state !== 'unavailable' ||
      (value.resourceId === null &&
        value.resourceRevision === null &&
        value.originalStatus === null &&
        value.expiresAt === null),
  );
export type Acknowledgement = z.infer<typeof Acknowledgement>;
export type MutationReceipt = z.infer<typeof MutationReceipt>;
