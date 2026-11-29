export type Clock = () => Date;
export {
  loadConfiguration,
  validateEnvironment,
  DeploymentConfig,
  Credentials,
  readProtectedJson,
  publicConfiguration,
  type LoadedConfiguration,
} from './configuration.js';
export {
  Keyring,
  CryptoPurpose,
  constantDigestEqual,
  type KeyringIdentity,
  type DigestBinding,
  type KeyMetadata,
} from './modules/auth/keyring.js';
export {
  PasswordBlocklist,
  PasswordService,
  passwordPolicyVersion,
  blocklistVersion,
} from './modules/auth/passwords.js';
export {
  AuthCrypto,
  type EncryptedEnvelope,
  type PreparedEncryption,
} from './modules/auth/crypto.js';
export { loadAuthPrimitives } from './modules/auth/material.js';
export { newOpaqueSecret, newEmailCode } from './modules/auth/random.js';
export { RegistrationPolicy } from './modules/auth/registration-policy.js';
export { AccountMailPolicy, provisionMailRoute } from './modules/auth/mail-policy.js';
export { AccountMailService, type MailDispatchResult } from './modules/auth/account-mail.js';
export { maintainAccountMail } from './modules/auth/mail-maintenance.js';
export {
  SmtpMailTransport,
  type MailTransport,
  type MailOutcome,
  type AccountMailBody,
} from './modules/auth/mail-transport.js';
export {
  EmailProofService,
  type ProofPermit,
  type ProofReservation,
  type ProofResult,
  type ProofStatusResult,
} from './modules/auth/proof.js';
export {
  RegistrationService,
  type RegistrationResult,
  type ResendResult,
} from './modules/auth/registration.js';
export {
  ClientNetwork,
  TrustedProxyPolicy,
  ClientAddressError,
} from './modules/auth/client-network.js';
export {
  AbuseAdmission,
  type AdmissionOutcome,
  type RequestAdmission,
  type RequestAdmissionOutcome,
  type AuthAdmissionTelemetry,
} from './modules/auth/abuse.js';
export {
  CredentialCheck,
  type CredentialCandidate,
  type CredentialCheckResult,
} from './modules/auth/credential-check.js';
export { Database, type Transaction } from './database/connection.js';
export { AuthServiceError } from './modules/auth/auth-error.js';
export {
  GrantService,
  type GrantUsePermit,
  type IssuedActionGrant,
} from './modules/auth/grants.js';
export { IdentityInputError } from './modules/auth/identity.js';
export { RecoveryService, type RecoveryResult } from './modules/auth/recovery.js';
export { PasswordResetService } from './modules/auth/password-reset.js';
export { AccountService } from './modules/auth/account.js';
export { SessionControlService } from './modules/auth/session-controls.js';
export { DeletionService } from './modules/auth/deletion.js';
export { quarantineRestoredAuth } from './modules/auth/restore-guard.js';
export {
  authCleanupVersion,
  futureAccountCleanupRequirements,
  authCleanupSchemaSupported,
  expirePendingAccounts,
  claimAccountCleanup,
  stepAccountCleanup,
  maintainAuthMetadata,
  pruneDeletionTombstones,
  pruneExpiredAuthProofs,
  pruneExpiredAuthFamilies,
  pruneExpiredBrowserContexts,
  type AuthCleanupClaim,
  type AccountCleanupModuleContract,
} from './modules/auth/cleanup.js';
export { maintainRenewalReplays } from './modules/auth/renewal-maintenance.js';
export { RenewalService, type RenewalCredentials } from './modules/auth/renewal.js';
export { NativeAuthService, nativePresentation } from './modules/auth/native-auth.js';
export {
  BrowserAuthService,
  BrowserAuthError,
  type WebAuthResponse,
} from './modules/auth/browser-auth.js';
export {
  WebPolicy,
  WebBoundaryError,
  webCookieNames,
  clearWebCookie,
} from './modules/auth/web-policy.js';
export {
  SessionService,
  type BrowserLoginPermit,
  type IssuedCredentials,
  type LoginResult,
  type SessionPrincipal,
  type AuthorizationResult,
} from './modules/auth/sessions.js';
export {
  accessPresentation,
  accountScope,
  type Transport,
  type AuthHeaders,
  type AccessScope,
} from './modules/auth/session-transport.js';
export { migrate } from './database/migrations/migrate.js';
export { Queue, queueSchemaVersion } from './jobs/queue.js';
export { OutboxV1 } from './jobs/outbox-payload.js';
export {
  insertOutbox,
  claimOutbox,
  finishOutbox,
  publishClaim,
  queuePublisher,
  type Claim,
  type Publisher,
} from './jobs/outbox.js';
export { coreReadiness } from './readiness.js';
export { resendAuthFlow } from './modules/auth/flow-dispatch.js';
export { probeWorker, ProbeRecord } from './lifecycle/probe.js';
