import { z } from 'zod';
// Persisted internal values, not new endpoint DTOs. No unknown-to-default coercion.
export const AuthValues = {
  usersStatus: z.enum([
    'pending_verification',
    'active',
    'suspended',
    'deletion_requested',
    'deleting',
    'deleted',
  ]),
  sessionsTransport: z.enum(['web', 'native']),
  sessionsState: z.enum(['active', 'revoked', 'expired']),
  sessionTokensKind: z.enum(['access', 'renewal']),
  sessionTokensTransport: z.enum(['web', 'native']),
  sessionTokensState: z.enum(['current', 'consumed', 'revoked', 'expired']),
  browserAuthContextsLastOperation: z.enum(['none', 'login', 'logout']),
  authChallengesPurpose: z.enum(['registration', 'password_recovery']),
  authChallengesState: z.enum([
    'issued',
    'consumed',
    'superseded',
    'exhausted',
    'expired',
    'cancelled',
    'decoy',
  ]),
  authProofAttemptsReservationState: z.enum([
    'admitted',
    'proof_valid',
    'committed',
    'rejected',
    'expired',
  ]),
  reauthGrantsAction: z.enum([
    'password_change',
    'account_delete',
    'logout_all',
    'session_revoke',
    'telegram_confirm',
    'telegram_replace',
    'destination_release',
  ]),
  authAttemptBucketsScopeKind: z.enum(['email', 'network', 'account', 'session']),
  authBucketAliasesScopeKind: z.enum(['email', 'network', 'account', 'session']),
  accountMessageDeliveriesPurpose: z.enum(['registration', 'password_recovery']),
  accountMessageDeliveriesState: z.enum([
    'pending',
    'deferred',
    'in_progress',
    'provider_accepted',
    'failed',
    'uncertain',
    'cancelled',
    'expired',
  ]),
  accountMessageAttemptsOutcome: z.enum([
    'authorized',
    'provider_accepted',
    'definite_non_submission',
    'temporary_rejection',
    'permanent_rejection',
    'uncertain',
  ]),
  apiIdempotencyRecordsState: z.enum(['in_progress', 'completed', 'conflict', 'expired']),
  auditEventsActorKind: z.enum(['user', 'operator', 'system']),
  deletionRequestsState: z.enum(['requested', 'processing', 'blocked', 'completed']),
  cryptoKeyVersionsAlgorithm: z.enum(['aes_256_gcm', 'hmac_sha256']),
  cryptoKeyVersionsState: z.enum(['prepared', 'write', 'read_only', 'retired']),
  keyRotationControlsState: z.enum(['active', 'preparing', 'blocked']),
  cryptoNonceReservationsKeyAlgorithm: z.enum(['aes_256_gcm']),
} as const;

// Zod exposes an array; Drizzle requires a provably nonempty tuple. Preserve the
// exact value union with a checked conversion, without weakening compiler flags.
export function enumValues<T extends string>(values: readonly T[]): [T, ...T[]] {
  const [first, ...rest] = values;
  if (first === undefined) throw new Error('Empty persisted enum');
  return [first, ...rest];
}
