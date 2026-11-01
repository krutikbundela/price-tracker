import { z } from 'zod';
import { Secret, Instant, Id, Revision, text } from './scalars.js';

// Bounded raw input shape. Server identity/NFC/blocklist policy is additionally
// required; parsing this DTO does not establish credential validity or eligibility.
export const SignupInput = z.strictObject({
  email: z.string().min(1).max(1024),
  password: z.string().min(1).max(2048).meta({ writeOnly: true }),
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
export const ResendInput = z.strictObject({ flowHandle: Secret.meta({ writeOnly: true }) });
export type ResendInput = z.infer<typeof ResendInput>;
export const VerifyEmailInput = z.strictObject({
  flowHandle: Secret.meta({ writeOnly: true }),
  code: z
    .string()
    .length(8)
    .regex(/^[0-9]{8}$/)
    .meta({ writeOnly: true }),
});
export const ProofStatusInput = z.strictObject({
  flowHandle: Secret.meta({ writeOnly: true }),
  receiptKey: Secret.meta({ writeOnly: true }),
});
export type VerifyEmailInput = z.infer<typeof VerifyEmailInput>;
export type ProofStatusInput = z.infer<typeof ProofStatusInput>;
export const LoginInput = z.strictObject({
  email: z.string().min(1).max(1024),
  password: z.string().min(1).max(2048).meta({ writeOnly: true }),
  clientLabel: text(80).optional(),
});
export const WebLoginInput = LoginInput.extend({ expectedContextRevision: Revision });
export const WebLogoutInput = z.strictObject({ expectedContextRevision: Revision });
export const User = z.strictObject({
  id: Id,
  revision: Revision,
  email: z.string().min(1).max(254),
  emailVerified: z.literal(true),
  displayName: text(80).nullable(),
  status: z.literal('active'),
  createdAt: Instant,
});
export const SessionSummary = z.strictObject({
  id: Id,
  revision: Revision,
  transport: z.enum(['web', 'native']),
  state: z.enum(['active', 'revoked', 'expired']),
  clientLabel: text(80).nullable(),
  issuedAt: Instant,
  lastUsedAt: Instant,
  absoluteExpiresAt: Instant,
  idleExpiresAt: Instant,
  current: z.boolean(),
  revokedAt: Instant.nullable(),
});
export const WebBootstrap = z
  .strictObject({
    mode: z.enum(['anonymous', 'signed_in']),
    csrfToken: Secret,
    csrfExpiresAt: Instant,
    contextRevision: Revision,
    accountId: Id.nullable(),
    sessionId: Id.nullable(),
    accessExpiresAt: Instant.nullable(),
  })
  .refine((v) =>
    v.mode === 'signed_in'
      ? v.accountId !== null && v.sessionId !== null && v.accessExpiresAt !== null
      : v.accountId === null && v.sessionId === null && v.accessExpiresAt === null,
  );
export const WebSession = z
  .strictObject({
    user: User,
    session: SessionSummary,
    accessExpiresAt: Instant,
    rotationVersion: Revision,
    csrfToken: Secret,
    csrfExpiresAt: Instant,
    contextRevision: Revision,
  })
  .refine(
    (v) => v.session.transport === 'web' && v.session.state === 'active' && v.session.current,
  );
export type LoginInput = z.infer<typeof LoginInput>;
export type WebLoginInput = z.infer<typeof WebLoginInput>;
export type WebLogoutInput = z.infer<typeof WebLogoutInput>;
export type User = z.infer<typeof User>;
export type SessionSummary = z.infer<typeof SessionSummary>;
export const SessionControlInput = z.strictObject({
  expectedRevision: Revision,
  grant: Secret.meta({ writeOnly: true }),
});
export type SessionControlInput = z.infer<typeof SessionControlInput>;
const DeletionOperationId = Id.regex(
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
);
export const AccountDeleteInput = z.strictObject({
  operationId: DeletionOperationId,
  expectedRevision: Revision,
  grant: Secret.meta({ writeOnly: true }),
  confirm: z.literal('delete_my_account'),
});
export const DeletionStatusInput = z.strictObject({
  operationId: DeletionOperationId,
  receiptKey: Secret.meta({ writeOnly: true }),
});
export const DeletionAccepted = z.strictObject({
  requestId: Id,
  operationId: DeletionOperationId,
  state: z.enum(['requested', 'processing', 'blocked', 'completed']),
  requestedAt: Instant,
  effectsClosedAt: Instant,
  receiptExpiresAt: Instant,
});
export const DeletionStatus = z
  .strictObject({
    state: z.enum(['requested', 'processing', 'blocked', 'completed', 'unavailable']),
    requestedAt: Instant.nullable(),
    effectsClosedAt: Instant.nullable(),
    completedAt: Instant.nullable(),
    receiptExpiresAt: Instant.nullable(),
  })
  .refine(
    (value) =>
      value.state !== 'unavailable' ||
      [value.requestedAt, value.effectsClosedAt, value.completedAt, value.receiptExpiresAt].every(
        (v) => v === null,
      ),
  );
export type AccountDeleteInput = z.infer<typeof AccountDeleteInput>;
export type DeletionStatusInput = z.infer<typeof DeletionStatusInput>;
export type DeletionAccepted = z.infer<typeof DeletionAccepted>;
export type DeletionStatus = z.infer<typeof DeletionStatus>;
export type WebBootstrap = z.infer<typeof WebBootstrap>;
export type WebSession = z.infer<typeof WebSession>;
export const NativeSessionDiscovery = z
  .strictObject({
    user: User,
    session: SessionSummary,
    accessExpiresAt: Instant,
    rotationVersion: Revision,
  })
  .refine(
    (value) =>
      value.session.transport === 'native' &&
      value.session.state === 'active' &&
      value.session.current,
  );
export const NativeSession = z
  .strictObject({
    user: User,
    session: SessionSummary,
    accessSecret: Secret,
    renewalSecret: Secret,
    accessExpiresAt: Instant,
    rotationVersion: Revision,
  })
  .refine(
    (value) =>
      value.session.transport === 'native' &&
      value.session.state === 'active' &&
      value.session.current &&
      value.accessSecret !== value.renewalSecret,
  );
export type NativeSessionDiscovery = z.infer<typeof NativeSessionDiscovery>;
export type NativeSession = z.infer<typeof NativeSession>;
export const RenewInput = z.strictObject({ operationId: Secret.meta({ writeOnly: true }) });
export const NativeRenewInput = RenewInput.extend({
  renewalSecret: Secret.meta({ writeOnly: true }),
});
export type RenewInput = z.infer<typeof RenewInput>;
export type NativeRenewInput = z.infer<typeof NativeRenewInput>;
export const GrantTarget = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.enum(['password_change', 'account_delete', 'logout_all']),
    accountRevision: Revision,
  }),
  z.strictObject({ action: z.literal('session_revoke'), sessionId: Id, sessionRevision: Revision }),
  z.strictObject({
    action: z.literal('telegram_confirm'),
    challengeId: Id,
    challengeRevision: Revision,
  }),
  z.strictObject({
    action: z.enum(['telegram_replace', 'destination_release']),
    destinationId: Id,
    destinationRevision: Revision,
  }),
]);
export const ReauthInput = z.strictObject({
  password: z.string().min(1).max(2048).meta({ writeOnly: true }),
  target: GrantTarget,
});
export const ActionGrant = z.strictObject({
  grant: Secret,
  expiresAt: Instant,
  target: GrantTarget,
});
export type GrantTarget = z.infer<typeof GrantTarget>;
export type ReauthInput = z.infer<typeof ReauthInput>;
export type ActionGrant = z.infer<typeof ActionGrant>;
export const RecoveryInput = z.strictObject({ email: SignupInput.shape.email });
export const ResetPasswordInput = VerifyEmailInput.extend({
  newPassword: SignupInput.shape.password,
});
export type RecoveryInput = z.infer<typeof RecoveryInput>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordInput>;
export const ProfilePatch = z
  .strictObject({ expectedRevision: Revision, displayName: text(80).nullable().optional() })
  .refine((value) => value.displayName !== undefined);
export const PasswordChangeInput = z.strictObject({
  expectedRevision: Revision,
  grant: Secret.meta({ writeOnly: true }),
  newPassword: SignupInput.shape.password,
});
export const OperationStatusInput = z.strictObject({
  operation: z.string().min(1).max(80),
  idempotencyKey: Secret.meta({ writeOnly: true }),
});
export type ProfilePatch = z.infer<typeof ProfilePatch>;
export type PasswordChangeInput = z.infer<typeof PasswordChangeInput>;
export type OperationStatusInput = z.infer<typeof OperationStatusInput>;
