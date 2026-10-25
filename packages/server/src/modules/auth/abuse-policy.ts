import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
import type { CryptoPurpose } from './keyring.js';

export type BudgetScope = 'network' | 'email' | 'account' | 'session';
export interface BudgetPolicy {
  readonly key: string;
  readonly scope: BudgetScope;
  readonly seconds: number;
  readonly limit: number;
}
const policy = (key: string, scope: BudgetScope, seconds: number, limit: number): BudgetPolicy =>
  Object.freeze({ key, scope, seconds, limit });
export const budgets = Object.freeze({
  network: policy('api_network_minute_v1', 'network', 60, 300),
  anonymous: policy('api_anonymous_minute_v1', 'network', 60, 30),
  account: policy('api_account_minute_v1', 'account', 60, 120),
  messageNetwork: policy('auth_message_network_hour_v1', 'network', 3600, 10),
  registrationSpacing: policy('auth_registration_identity_spacing_v1', 'email', 60, 1),
  registrationHour: policy('auth_registration_identity_hour_v1', 'email', 3600, 5),
  registrationDay: policy('auth_registration_identity_day_v1', 'email', 86400, 10),
  recoverySpacing: policy('auth_recovery_identity_spacing_v1', 'email', 60, 1),
  recoveryHour: policy('auth_recovery_identity_hour_v1', 'email', 3600, 5),
  recoveryDay: policy('auth_recovery_identity_day_v1', 'email', 86400, 10),
  loginIdentity: policy('auth_login_identity_v1', 'email', 900, 10),
  loginNetwork: policy('auth_login_network_v1', 'network', 900, 50),
  proofNetwork: policy('auth_proof_network_v1', 'network', 600, 30),
  reauthSession: policy('auth_reauth_session_v1', 'session', 600, 5),
  preauthNetwork: policy('auth_preauth_network_v1', 'network', 60, 10),
  renewalSession: policy('auth_renewal_session_v1', 'session', 60, 10),
});
export const scopePurpose: Readonly<Record<BudgetScope, CryptoPurpose>> = Object.freeze({
  network: 'abuse_network',
  email: 'abuse_email',
  account: 'abuse_account',
  session: 'abuse_session',
});
export const AuthOperation = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('login'), email: z.string().max(1024) }),
  z.strictObject({
    kind: z.literal('message'),
    email: z.string().max(1024),
    purpose: z.enum(['registration', 'password_recovery']),
  }),
  z.strictObject({
    kind: z.literal('resend'),
    admissionId: Id,
    purpose: z.enum(['registration', 'password_recovery']),
  }),
  z.strictObject({ kind: z.literal('proof') }),
  z.strictObject({ kind: z.literal('reauth') }),
  z.strictObject({ kind: z.literal('preauth') }),
  z.strictObject({ kind: z.literal('renewal') }),
]);
export type AuthOperation = z.infer<typeof AuthOperation>;
export interface BudgetEvent {
  readonly admittedAt: Date;
  readonly expiresAt: Date;
  readonly units: number;
}
export type BudgetDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number };
export class BudgetUnavailable extends Error {
  constructor() {
    super('Security admission unavailable');
  }
}
export function decideBudget(
  policy: BudgetPolicy,
  now: Date,
  events: readonly BudgetEvent[],
  blockedUntil: Date | null,
): BudgetDecision {
  if (
    !Number.isFinite(now.getTime()) ||
    events.length > 10000 ||
    !Number.isSafeInteger(policy.limit) ||
    !Number.isSafeInteger(policy.seconds) ||
    policy.limit < 1 ||
    policy.limit > 10000 ||
    policy.seconds < 1 ||
    policy.seconds > 86400
  )
    throw new BudgetUnavailable();
  let retryAt = now.getTime();
  if (blockedUntil !== null) {
    const timestamp = blockedUntil.getTime();
    if (!Number.isFinite(timestamp) || timestamp > now.getTime() + policy.seconds * 1000)
      throw new BudgetUnavailable();
    retryAt = Math.max(retryAt, timestamp);
  }
  const active: BudgetEvent[] = [];
  for (const event of events) {
    if (
      !Number.isSafeInteger(event.units) ||
      event.units < 1 ||
      event.admittedAt.getTime() > now.getTime() ||
      !Number.isFinite(event.admittedAt.getTime()) ||
      event.expiresAt.getTime() - event.admittedAt.getTime() !== policy.seconds * 1000
    )
      throw new BudgetUnavailable();
    if (event.expiresAt.getTime() > now.getTime()) active.push(event);
  }
  let used = active.reduce((sum, event) => sum + BigInt(event.units), 0n);
  for (const event of [...active].sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())) {
    if (used < BigInt(policy.limit)) break;
    used -= BigInt(event.units);
    retryAt = Math.max(retryAt, event.expiresAt.getTime());
  }
  return retryAt <= now.getTime()
    ? { allowed: true }
    : {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.min(policy.seconds, Math.ceil((retryAt - now.getTime()) / 1000)),
        ),
      };
}
