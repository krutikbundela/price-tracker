// D25 auth/core persistence. Importing this module constructs metadata only.
import { sql } from 'drizzle-orm';
import {
  uuid,
  text,
  bigint,
  smallint,
  integer,
  boolean,
  jsonb,
  check,
  unique,
  uniqueIndex,
  primaryKey,
  index,
  foreignKey,
  type PgTableExtraConfigValue,
} from 'drizzle-orm/pg-core';
import { AuthValues, enumValues } from './auth-values.js';
import { app, instant, bytes } from './schema-base.js';

export const users = app.table(
  'users',
  {
    id: uuid('id').notNull(),
    emailAddress: text('email_address'),
    canonicalEmail: text('canonical_email'),
    emailNormalizationVersion: text('email_normalization_version')
      .notNull()
      .default(sql`'email-ascii-v1'`),
    displayName: text('display_name'),
    status: text('status', { enum: enumValues(AuthValues.usersStatus.options) })
      .notNull()
      .default(sql`'pending_verification'`),
    emailVerifiedAt: instant('email_verified_at'),
    pendingExpiresAt: instant('pending_expires_at'),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    controlRevision: bigint('control_revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    externalEffectsEnabled: boolean('external_effects_enabled')
      .notNull()
      .default(sql`false`),
    deletionRequestedAt: instant('deletion_requested_at'),
    deletedAt: instant('deleted_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_users', columns: [t.id] }),
    check(
      'ck_users_email_address',
      sql`${t.emailAddress} IS NULL OR (octet_length(${t.emailAddress})<=254 AND octet_length(${t.emailAddress})=length(${t.emailAddress}))`,
    ),
    check(
      'ck_users_canonical_email',
      sql`${t.canonicalEmail} IS NULL OR (octet_length(${t.canonicalEmail})<=254 AND octet_length(${t.canonicalEmail})=length(${t.canonicalEmail}))`,
    ),
    check(
      'ck_users_email_normalization_version',
      sql`octet_length(${t.emailNormalizationVersion})<=40 AND octet_length(${t.emailNormalizationVersion})=length(${t.emailNormalizationVersion}) AND length(btrim(${t.emailNormalizationVersion}))>0`,
    ),
    check(
      'ck_users_display_name',
      sql`${t.displayName} IS NULL OR (length(${t.displayName})<=80 AND octet_length(${t.displayName})<=320)`,
    ),
    check(
      'ck_users_status',
      sql`${t.status} IN ('pending_verification','active','suspended','deletion_requested','deleting','deleted')`,
    ),
    check('ck_users_security_epoch', sql`${t.securityEpoch}>=1`),
    check('ck_users_control_revision', sql`${t.controlRevision}>=1`),
    check('ck_users_revision', sql`${t.revision}>=1`),
    unique('uq_users_email').on(t.canonicalEmail),
    index('ix_users_pending_cleanup')
      .on(t.pendingExpiresAt, t.id)
      .where(sql`${t.status}='pending_verification'`),
    check(
      'ck_users_row',
      sql`(((${t.status}='deleted' AND ${t.emailAddress} IS NULL AND ${t.canonicalEmail} IS NULL AND ${t.displayName} IS NULL) OR (${t.status}<>'deleted' AND ${t.emailAddress} IS NOT NULL AND ${t.canonicalEmail} IS NOT NULL)) AND (${t.canonicalEmail} IS NULL OR ${t.canonicalEmail}=lower(${t.emailAddress})) AND (${t.status}<>'active' OR ${t.emailVerifiedAt} IS NOT NULL) AND (${t.status}='active' OR NOT ${t.externalEffectsEnabled}))`,
    ),
  ],
);

export const passwordCredentials = app.table(
  'password_credentials',
  {
    userId: uuid('user_id').notNull(),
    passwordPhc: text('password_phc').notNull(),
    passwordPolicyVersion: text('password_policy_version').notNull(),
    blocklistVersion: text('blocklist_version').notNull(),
    changedAt: instant('changed_at').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_password_credentials', columns: [t.userId] }),
    check(
      'ck_password_credentials_password_phc',
      sql`octet_length(${t.passwordPhc})<=512 AND octet_length(${t.passwordPhc})=length(${t.passwordPhc}) AND length(btrim(${t.passwordPhc}))>0`,
    ),
    check(
      'ck_password_credentials_password_policy_version',
      sql`octet_length(${t.passwordPolicyVersion})<=40 AND octet_length(${t.passwordPolicyVersion})=length(${t.passwordPolicyVersion}) AND length(btrim(${t.passwordPolicyVersion}))>0`,
    ),
    check(
      'ck_password_credentials_blocklist_version',
      sql`octet_length(${t.blocklistVersion})<=80 AND octet_length(${t.blocklistVersion})=length(${t.blocklistVersion}) AND length(btrim(${t.blocklistVersion}))>0`,
    ),
    check('ck_password_credentials_revision', sql`${t.revision}>=1`),
    foreignKey({
      name: 'fk_password_credentials_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

export const userPreferences = app.table(
  'user_preferences',
  {
    userId: uuid('user_id').notNull(),
    timezone: text('timezone')
      .notNull()
      .default(sql`'Asia/Kolkata'`),
    globalAlertsPaused: boolean('global_alerts_paused')
      .notNull()
      .default(sql`false`),
    telegramAlertsEnabled: boolean('telegram_alerts_enabled')
      .notNull()
      .default(sql`false`),
    quietHoursEnabled: boolean('quiet_hours_enabled')
      .notNull()
      .default(sql`false`),
    quietStartMinute: smallint('quiet_start_minute'),
    quietEndMinute: smallint('quiet_end_minute'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_user_preferences', columns: [t.userId] }),
    check(
      'ck_user_preferences_timezone',
      sql`octet_length(${t.timezone})<=80 AND octet_length(${t.timezone})=length(${t.timezone}) AND length(btrim(${t.timezone}))>0`,
    ),
    check('ck_user_preferences_revision', sql`${t.revision}>=1`),
    foreignKey({
      name: 'fk_user_preferences_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_user_preferences_row',
      sql`((${t.quietStartMinute} IS NULL OR ${t.quietStartMinute} BETWEEN 0 AND 1439) AND (${t.quietEndMinute} IS NULL OR ${t.quietEndMinute} BETWEEN 0 AND 1439) AND ((NOT ${t.quietHoursEnabled} AND ${t.quietStartMinute} IS NULL AND ${t.quietEndMinute} IS NULL) OR (${t.quietHoursEnabled} AND ${t.quietStartMinute} IS NOT NULL AND ${t.quietEndMinute} IS NOT NULL AND ${t.quietStartMinute}<>${t.quietEndMinute})))`,
    ),
  ],
);

export const sessions = app.table(
  'sessions',
  {
    id: uuid('id').notNull(),
    transport: text('transport', {
      enum: enumValues(AuthValues.sessionsTransport.options),
    }).notNull(),
    state: text('state', { enum: enumValues(AuthValues.sessionsState.options) })
      .notNull()
      .default(sql`'active'`),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' }).notNull(),
    issuedAt: instant('issued_at').notNull(),
    absoluteExpiresAt: instant('absolute_expires_at').notNull(),
    idleExpiresAt: instant('idle_expires_at').notNull(),
    lastUsedAt: instant('last_used_at').notNull(),
    revokedAt: instant('revoked_at'),
    revocationReason: text('revocation_reason'),
    rotationVersion: bigint('rotation_version', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    settlingUntil: instant('settling_until'),
    csrfRevision: bigint('csrf_revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    clientLabel: text('client_label'),
    browserContextId: uuid('browser_context_id'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    userId: uuid('user_id').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_sessions', columns: [t.id] }),
    check('ck_sessions_transport', sql`${t.transport} IN ('web','native')`),
    check('ck_sessions_state', sql`${t.state} IN ('active','revoked','expired')`),
    check('ck_sessions_security_epoch', sql`${t.securityEpoch}>=1`),
    check(
      'ck_sessions_revocation_reason',
      sql`${t.revocationReason} IS NULL OR (octet_length(${t.revocationReason})<=80 AND octet_length(${t.revocationReason})=length(${t.revocationReason}))`,
    ),
    check('ck_sessions_rotation_version', sql`${t.rotationVersion}>=1`),
    check('ck_sessions_csrf_revision', sql`${t.csrfRevision}>=1`),
    check(
      'ck_sessions_client_label',
      sql`${t.clientLabel} IS NULL OR (length(${t.clientLabel})<=80 AND octet_length(${t.clientLabel})<=320)`,
    ),
    check('ck_sessions_revision', sql`${t.revision}>=1`),
    unique('uq_sessions_owned').on(t.id, t.userId),
    index('ix_sessions_owner_state').on(t.userId, t.state, t.lastUsedAt.desc(), t.id),
    index('ix_sessions_expiry').on(t.state, t.absoluteExpiresAt, t.id),
    index('ix_sessions_idle').on(t.state, t.idleExpiresAt, t.id),
    foreignKey({
      name: 'fk_sessions_browser_context',
      columns: [t.browserContextId],
      foreignColumns: [browserAuthContexts.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_sessions_browser_context_ref').on(t.browserContextId),
    foreignKey({ name: 'fk_sessions_user', columns: [t.userId], foreignColumns: [users.id] })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_sessions_row',
      sql`(${t.absoluteExpiresAt}-${t.issuedAt}=interval '2592000 seconds' AND ${t.idleExpiresAt}>${t.issuedAt} AND ${t.lastUsedAt}>=${t.issuedAt} AND (${t.transport}='web' OR ${t.browserContextId} IS NULL) AND ((${t.state}='revoked' AND ${t.revokedAt} IS NOT NULL AND ${t.revocationReason} IS NOT NULL) OR (${t.state}<>'revoked' AND ${t.revokedAt} IS NULL AND ${t.revocationReason} IS NULL)))`,
    ),
  ],
);

export const sessionTokens = app.table(
  'session_tokens',
  {
    id: uuid('id').notNull(),
    sessionId: uuid('session_id').notNull(),
    kind: text('kind', { enum: enumValues(AuthValues.sessionTokensKind.options) }).notNull(),
    transport: text('transport', {
      enum: enumValues(AuthValues.sessionTokensTransport.options),
    }).notNull(),
    digestKeyId: text('digest_key_id').notNull(),
    tokenDigest: bytes('token_digest').notNull(),
    rotationVersion: bigint('rotation_version', { mode: 'bigint' }).notNull(),
    state: text('state', { enum: enumValues(AuthValues.sessionTokensState.options) }).notNull(),
    issuedAt: instant('issued_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    consumedAt: instant('consumed_at'),
    consumedOperationDigest: bytes('consumed_operation_digest'),
    revokedAt: instant('revoked_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    userId: uuid('user_id').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_session_tokens', columns: [t.id] }),
    check('ck_session_tokens_kind', sql`${t.kind} IN ('access','renewal')`),
    check('ck_session_tokens_transport', sql`${t.transport} IN ('web','native')`),
    check(
      'ck_session_tokens_digest_key_id',
      sql`octet_length(${t.digestKeyId})<=80 AND octet_length(${t.digestKeyId})=length(${t.digestKeyId}) AND length(btrim(${t.digestKeyId}))>0`,
    ),
    check('ck_session_tokens_token_digest', sql`octet_length(${t.tokenDigest})=32`),
    check('ck_session_tokens_rotation_version', sql`${t.rotationVersion}>=1`),
    check('ck_session_tokens_state', sql`${t.state} IN ('current','consumed','revoked','expired')`),
    check(
      'ck_session_tokens_consumed_operation_digest',
      sql`${t.consumedOperationDigest} IS NULL OR (octet_length(${t.consumedOperationDigest})=32)`,
    ),
    unique('uq_session_tokens_digest').on(t.digestKeyId, t.tokenDigest),
    uniqueIndex('uq_session_tokens_current_kind')
      .on(t.sessionId, t.kind)
      .where(sql`${t.state}='current'`),
    unique('uq_session_tokens_rotation_kind').on(t.sessionId, t.rotationVersion, t.kind),
    unique('uq_session_tokens_family').on(t.id, t.sessionId, t.userId),
    unique('uq_session_tokens_owned').on(t.id, t.userId),
    foreignKey({
      name: 'fk_session_tokens_session',
      columns: [t.sessionId, t.userId],
      foreignColumns: [sessions.id, sessions.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_tokens_session_ref').on(t.sessionId, t.userId),
    foreignKey({
      name: 'fk_session_tokens_digest_key',
      columns: [t.digestKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({ name: 'fk_session_tokens_user', columns: [t.userId], foreignColumns: [users.id] })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_tokens_user_ref').on(t.userId),
    check(
      'ck_session_tokens_row',
      sql`(${t.expiresAt}>${t.issuedAt} AND (${t.kind}<>'access' OR ${t.expiresAt}-${t.issuedAt}<=interval '900 seconds') AND ((${t.state}='consumed' AND ${t.kind}='renewal' AND ${t.consumedAt} IS NOT NULL AND ${t.consumedOperationDigest} IS NOT NULL) OR (${t.state}<>'consumed' AND ${t.consumedAt} IS NULL AND ${t.consumedOperationDigest} IS NULL)))`,
    ),
  ],
);

export const sessionRotationReplays = app.table(
  'session_rotation_replays',
  {
    id: uuid('id').notNull(),
    sessionId: uuid('session_id').notNull(),
    rotationVersion: bigint('rotation_version', { mode: 'bigint' }).notNull(),
    operationDigest: bytes('operation_digest').notNull(),
    operationKeyId: text('operation_key_id').notNull(),
    oldRenewalTokenId: uuid('old_renewal_token_id').notNull(),
    replacementAccessTokenId: uuid('replacement_access_token_id').notNull(),
    replacementRenewalTokenId: uuid('replacement_renewal_token_id').notNull(),
    committedAt: instant('committed_at').notNull(),
    replayExpiresAt: instant('replay_expires_at').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    userId: uuid('user_id').notNull(),
    payloadCryptoVersion: smallint('payload_crypto_version'),
    payloadKeyId: text('payload_key_id'),
    payloadNonce: bytes('payload_nonce'),
    payloadCiphertext: bytes('payload_ciphertext'),
    payloadTag: bytes('payload_tag'),
    payloadEnvelopeRevision: bigint('payload_envelope_revision', { mode: 'bigint' }),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_session_rotation_replays', columns: [t.id] }),
    check('ck_session_rotation_replays_rotation_version', sql`${t.rotationVersion}>=1`),
    check(
      'ck_session_rotation_replays_operation_digest',
      sql`octet_length(${t.operationDigest})=32`,
    ),
    check(
      'ck_session_rotation_replays_operation_key_id',
      sql`octet_length(${t.operationKeyId})<=80 AND octet_length(${t.operationKeyId})=length(${t.operationKeyId}) AND length(btrim(${t.operationKeyId}))>0`,
    ),
    check(
      'ck_session_rotation_replays_payload_key_id',
      sql`${t.payloadKeyId} IS NULL OR (octet_length(${t.payloadKeyId})<=80 AND octet_length(${t.payloadKeyId})=length(${t.payloadKeyId}))`,
    ),
    check(
      'ck_session_rotation_replays_payload_nonce',
      sql`${t.payloadNonce} IS NULL OR (octet_length(${t.payloadNonce})=12)`,
    ),
    check(
      'ck_session_rotation_replays_payload_ciphertext',
      sql`${t.payloadCiphertext} IS NULL OR (octet_length(${t.payloadCiphertext}) BETWEEN 1 AND 8192)`,
    ),
    check(
      'ck_session_rotation_replays_payload_tag',
      sql`${t.payloadTag} IS NULL OR (octet_length(${t.payloadTag})=16)`,
    ),
    check(
      'ck_session_rotation_replays_payload_envelope_revision',
      sql`${t.payloadEnvelopeRevision} IS NULL OR (${t.payloadEnvelopeRevision}>=1)`,
    ),
    unique('uq_session_rotation_replays_rotation').on(t.sessionId, t.rotationVersion),
    unique('uq_session_rotation_replays_operation').on(
      t.sessionId,
      t.operationKeyId,
      t.operationDigest,
    ),
    unique('uq_session_rotation_replays_owned').on(t.id, t.userId),
    unique('uq_session_rotation_replays_payload_nonce').on(t.payloadKeyId, t.payloadNonce),
    index('ix_session_rotation_replays_expiry').on(t.replayExpiresAt, t.id),
    index('ix_session_rotation_replays_payload_cleanup')
      .on(t.replayExpiresAt, t.id)
      .where(sql`${t.payloadCiphertext} IS NOT NULL`),
    foreignKey({
      name: 'fk_session_rotation_replays_session',
      columns: [t.sessionId, t.userId],
      foreignColumns: [sessions.id, sessions.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_session_ref').on(t.sessionId, t.userId),
    foreignKey({
      name: 'fk_session_rotation_replays_operation_key',
      columns: [t.operationKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_operation_key_ref').on(t.operationKeyId),
    foreignKey({
      name: 'fk_session_rotation_replays_old_renewal',
      columns: [t.oldRenewalTokenId, t.sessionId, t.userId],
      foreignColumns: [sessionTokens.id, sessionTokens.sessionId, sessionTokens.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_old_renewal_ref').on(
      t.oldRenewalTokenId,
      t.sessionId,
      t.userId,
    ),
    foreignKey({
      name: 'fk_session_rotation_replays_replacement_access',
      columns: [t.replacementAccessTokenId, t.sessionId, t.userId],
      foreignColumns: [sessionTokens.id, sessionTokens.sessionId, sessionTokens.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_replacement_access_ref').on(
      t.replacementAccessTokenId,
      t.sessionId,
      t.userId,
    ),
    foreignKey({
      name: 'fk_session_rotation_replays_replacement_renewal',
      columns: [t.replacementRenewalTokenId, t.sessionId, t.userId],
      foreignColumns: [sessionTokens.id, sessionTokens.sessionId, sessionTokens.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_replacement_renewal_ref').on(
      t.replacementRenewalTokenId,
      t.sessionId,
      t.userId,
    ),
    foreignKey({
      name: 'fk_session_rotation_replays_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_session_rotation_replays_user_ref').on(t.userId),
    foreignKey({
      name: 'fk_session_rotation_replays_payload_nonce',
      columns: [t.payloadKeyId, t.payloadNonce],
      foreignColumns: [cryptoNonceReservations.keyId, cryptoNonceReservations.nonce],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_session_rotation_replays_row',
      sql`(${t.replayExpiresAt}-${t.committedAt}=interval '60 seconds')`,
    ),
    check(
      'ck_session_rotation_replays_payload_complete',
      sql`(${t.payloadCryptoVersion} IS NULL AND ${t.payloadKeyId} IS NULL AND ${t.payloadNonce} IS NULL AND ${t.payloadCiphertext} IS NULL AND ${t.payloadTag} IS NULL AND ${t.payloadEnvelopeRevision} IS NULL) OR (${t.payloadCryptoVersion} IS NOT NULL AND ${t.payloadCryptoVersion}=1 AND ${t.payloadKeyId} IS NOT NULL AND ${t.payloadNonce} IS NOT NULL AND ${t.payloadCiphertext} IS NOT NULL AND ${t.payloadTag} IS NOT NULL AND ${t.payloadEnvelopeRevision} IS NOT NULL)`,
    ),
  ],
);

export const browserAuthContexts = app.table(
  'browser_auth_contexts',
  {
    id: uuid('id').notNull(),
    digestKeyId: text('digest_key_id'),
    contextDigest: bytes('context_digest'),
    proofErasedAt: instant('proof_erased_at'),
    expiresAt: instant('expires_at').notNull(),
    operationRevision: bigint('operation_revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    currentSessionId: uuid('current_session_id'),
    currentUserId: uuid('current_user_id'),
    lastOperation: text('last_operation', {
      enum: enumValues(AuthValues.browserAuthContextsLastOperation.options),
    })
      .notNull()
      .default(sql`'none'`),
    lastOperationAt: instant('last_operation_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_browser_auth_contexts', columns: [t.id] }),
    check(
      'ck_browser_auth_contexts_digest_key_id',
      sql`octet_length(${t.digestKeyId})<=80 AND octet_length(${t.digestKeyId})=length(${t.digestKeyId}) AND length(btrim(${t.digestKeyId}))>0`,
    ),
    check('ck_browser_auth_contexts_context_digest', sql`octet_length(${t.contextDigest})=32`),
    check('ck_browser_auth_contexts_operation_revision', sql`${t.operationRevision}>=1`),
    check(
      'ck_browser_auth_contexts_last_operation',
      sql`${t.lastOperation} IN ('none','login','logout')`,
    ),
    check('ck_browser_auth_contexts_revision', sql`${t.revision}>=1`),
    unique('uq_browser_auth_contexts_digest').on(t.digestKeyId, t.contextDigest),
    index('ix_browser_auth_contexts_expiry').on(t.expiresAt, t.id),
    foreignKey({
      name: 'fk_browser_auth_contexts_current_session',
      columns: [t.currentSessionId, t.currentUserId],
      foreignColumns: [sessions.id, sessions.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_browser_auth_contexts_current_session_ref').on(t.currentSessionId, t.currentUserId),
    foreignKey({
      name: 'fk_browser_auth_contexts_current_user',
      columns: [t.currentUserId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_browser_auth_contexts_current_user_ref').on(t.currentUserId),
    foreignKey({
      name: 'fk_browser_auth_contexts_digest_key',
      columns: [t.digestKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_browser_auth_contexts_row',
      sql`(${t.expiresAt}-${t.createdAt}=interval '2592000 seconds' AND ((${t.currentSessionId} IS NULL)=(${t.currentUserId} IS NULL)) AND ((${t.proofErasedAt} IS NULL AND ${t.digestKeyId} IS NOT NULL AND ${t.contextDigest} IS NOT NULL) OR (${t.proofErasedAt} IS NOT NULL AND ${t.proofErasedAt}>=${t.createdAt} AND ${t.digestKeyId} IS NULL AND ${t.contextDigest} IS NULL AND ${t.currentSessionId} IS NULL AND ${t.currentUserId} IS NULL AND ${t.lastOperation}='logout' AND ${t.lastOperationAt} IS NOT NULL AND ${t.lastOperationAt}=${t.proofErasedAt})))`,
    ),
  ],
);

export const preauthContexts = app.table(
  'preauth_contexts',
  {
    id: uuid('id').notNull(),
    digestKeyId: text('digest_key_id').notNull(),
    contextDigest: bytes('context_digest').notNull(),
    expiresAt: instant('expires_at').notNull(),
    csrfRevision: bigint('csrf_revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    consumedAt: instant('consumed_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_preauth_contexts', columns: [t.id] }),
    check(
      'ck_preauth_contexts_digest_key_id',
      sql`octet_length(${t.digestKeyId})<=80 AND octet_length(${t.digestKeyId})=length(${t.digestKeyId}) AND length(btrim(${t.digestKeyId}))>0`,
    ),
    check('ck_preauth_contexts_context_digest', sql`octet_length(${t.contextDigest})=32`),
    check('ck_preauth_contexts_csrf_revision', sql`${t.csrfRevision}>=1`),
    unique('uq_preauth_contexts_digest').on(t.digestKeyId, t.contextDigest),
    index('ix_preauth_contexts_expiry').on(t.expiresAt, t.id),
    foreignKey({
      name: 'fk_preauth_contexts_digest_key',
      columns: [t.digestKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check('ck_preauth_contexts_row', sql`(${t.expiresAt}-${t.createdAt}=interval '1800 seconds')`),
  ],
);

export const authChallenges = app.table(
  'auth_challenges',
  {
    id: uuid('id').notNull(),
    userId: uuid('user_id'),
    flowKeyId: text('flow_key_id').notNull(),
    flowDigest: bytes('flow_digest').notNull(),
    purpose: text('purpose', {
      enum: enumValues(AuthValues.authChallengesPurpose.options),
    }).notNull(),
    state: text('state', { enum: enumValues(AuthValues.authChallengesState.options) }).notNull(),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' }),
    accountRevision: bigint('account_revision', { mode: 'bigint' }),
    credentialRevision: bigint('credential_revision', { mode: 'bigint' }),
    codeKeyId: text('code_key_id'),
    codeDigest: bytes('code_digest'),
    candidatePasswordPhc: text('candidate_password_phc'),
    passwordPolicyVersion: text('password_policy_version'),
    blocklistVersion: text('blocklist_version'),
    issuedAt: instant('issued_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    attemptCount: smallint('attempt_count')
      .notNull()
      .default(sql`0`),
    consumedAt: instant('consumed_at'),
    supersededById: uuid('superseded_by_id'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_auth_challenges', columns: [t.id] }),
    check(
      'ck_auth_challenges_flow_key_id',
      sql`octet_length(${t.flowKeyId})<=80 AND octet_length(${t.flowKeyId})=length(${t.flowKeyId}) AND length(btrim(${t.flowKeyId}))>0`,
    ),
    check('ck_auth_challenges_flow_digest', sql`octet_length(${t.flowDigest})=32`),
    check('ck_auth_challenges_purpose', sql`${t.purpose} IN ('registration','password_recovery')`),
    check(
      'ck_auth_challenges_state',
      sql`${t.state} IN ('issued','consumed','superseded','exhausted','expired','cancelled','decoy')`,
    ),
    check(
      'ck_auth_challenges_security_epoch',
      sql`${t.securityEpoch} IS NULL OR (${t.securityEpoch}>=1)`,
    ),
    check(
      'ck_auth_challenges_account_revision',
      sql`${t.accountRevision} IS NULL OR (${t.accountRevision}>=1)`,
    ),
    check(
      'ck_auth_challenges_credential_revision',
      sql`${t.credentialRevision} IS NULL OR (${t.credentialRevision}>=1)`,
    ),
    check(
      'ck_auth_challenges_code_key_id',
      sql`${t.codeKeyId} IS NULL OR (octet_length(${t.codeKeyId})<=80 AND octet_length(${t.codeKeyId})=length(${t.codeKeyId}))`,
    ),
    check(
      'ck_auth_challenges_code_digest',
      sql`${t.codeDigest} IS NULL OR (octet_length(${t.codeDigest})=32)`,
    ),
    check(
      'ck_auth_challenges_candidate_password_phc',
      sql`${t.candidatePasswordPhc} IS NULL OR (octet_length(${t.candidatePasswordPhc})<=512 AND octet_length(${t.candidatePasswordPhc})=length(${t.candidatePasswordPhc}))`,
    ),
    check(
      'ck_auth_challenges_password_policy_version',
      sql`${t.passwordPolicyVersion} IS NULL OR (octet_length(${t.passwordPolicyVersion})<=40 AND octet_length(${t.passwordPolicyVersion})=length(${t.passwordPolicyVersion}))`,
    ),
    check(
      'ck_auth_challenges_blocklist_version',
      sql`${t.blocklistVersion} IS NULL OR (octet_length(${t.blocklistVersion})<=80 AND octet_length(${t.blocklistVersion})=length(${t.blocklistVersion}))`,
    ),
    check('ck_auth_challenges_revision', sql`${t.revision}>=1`),
    unique('uq_auth_challenges_owned').on(t.id, t.userId),
    unique('uq_auth_challenges_flow').on(t.flowKeyId, t.flowDigest),
    uniqueIndex('uq_auth_challenges_current')
      .on(t.userId, t.purpose)
      .where(sql`${t.state}='issued'`),
    index('ix_auth_challenges_expiry').on(t.state, t.expiresAt, t.id),
    foreignKey({ name: 'fk_auth_challenges_user', columns: [t.userId], foreignColumns: [users.id] })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_auth_challenges_user_ref').on(t.userId),
    foreignKey({
      name: 'fk_auth_challenges_flow_key',
      columns: [t.flowKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      name: 'fk_auth_challenges_code_key',
      columns: [t.codeKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_auth_challenges_code_key_ref').on(t.codeKeyId),
    foreignKey({
      name: 'fk_auth_challenges_superseded_by',
      columns: [t.supersededById],
      foreignColumns: [authChallenges.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_auth_challenges_superseded_by_ref').on(t.supersededById),
    check(
      'ck_auth_challenges_row',
      sql`(${t.attemptCount} BETWEEN 0 AND 5 AND ${t.expiresAt}-${t.issuedAt}=interval '600 seconds' AND ((${t.codeKeyId} IS NULL)=(${t.codeDigest} IS NULL)) AND ((${t.state}='decoy' AND ${t.userId} IS NULL AND ${t.codeDigest} IS NULL AND ${t.candidatePasswordPhc} IS NULL AND ${t.passwordPolicyVersion} IS NULL AND ${t.blocklistVersion} IS NULL) OR (${t.state}<>'decoy' AND ${t.userId} IS NOT NULL)) AND (${t.state}<>'issued' OR (${t.codeDigest} IS NOT NULL AND ${t.accountRevision} IS NOT NULL AND ${t.securityEpoch} IS NOT NULL)) AND ((${t.state}='issued' AND ${t.purpose}='registration' AND ${t.candidatePasswordPhc} IS NOT NULL AND ${t.passwordPolicyVersion} IS NOT NULL AND ${t.blocklistVersion} IS NOT NULL) OR ((${t.state}<>'issued' OR ${t.purpose}<>'registration') AND ${t.candidatePasswordPhc} IS NULL AND ${t.passwordPolicyVersion} IS NULL AND ${t.blocklistVersion} IS NULL)))`,
    ),
  ],
);

export const authProofAttempts = app.table(
  'auth_proof_attempts',
  {
    id: uuid('id').notNull(),
    challengeId: uuid('challenge_id').notNull(),
    attemptNumber: smallint('attempt_number').notNull(),
    reservationState: text('reservation_state', {
      enum: enumValues(AuthValues.authProofAttemptsReservationState.options),
    }).notNull(),
    accountRevision: bigint('account_revision', { mode: 'bigint' }).notNull(),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' }).notNull(),
    credentialRevision: bigint('credential_revision', { mode: 'bigint' }),
    admittedAt: instant('admitted_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    completedAt: instant('completed_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_auth_proof_attempts', columns: [t.id] }),
    check(
      'ck_auth_proof_attempts_reservation_state',
      sql`${t.reservationState} IN ('admitted','proof_valid','committed','rejected','expired')`,
    ),
    check('ck_auth_proof_attempts_account_revision', sql`${t.accountRevision}>=1`),
    check('ck_auth_proof_attempts_security_epoch', sql`${t.securityEpoch}>=1`),
    check(
      'ck_auth_proof_attempts_credential_revision',
      sql`${t.credentialRevision} IS NULL OR (${t.credentialRevision}>=1)`,
    ),
    unique('uq_auth_proof_attempts_number').on(t.challengeId, t.attemptNumber),
    foreignKey({
      name: 'fk_auth_proof_attempts_challenge',
      columns: [t.challengeId],
      foreignColumns: [authChallenges.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_auth_proof_attempts_row',
      sql`(${t.attemptNumber} BETWEEN 1 AND 5 AND ${t.expiresAt}>${t.admittedAt})`,
    ),
  ],
);

export const reauthGrants = app.table(
  'reauth_grants',
  {
    id: uuid('id').notNull(),
    digestKeyId: text('digest_key_id').notNull(),
    grantDigest: bytes('grant_digest').notNull(),
    sessionId: uuid('session_id').notNull(),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' }).notNull(),
    action: text('action', { enum: enumValues(AuthValues.reauthGrantsAction.options) }).notNull(),
    boundRecordId: uuid('bound_record_id'),
    boundRevision: bigint('bound_revision', { mode: 'bigint' }),
    issuedAt: instant('issued_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    consumedAt: instant('consumed_at'),
    invalidatedAt: instant('invalidated_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    userId: uuid('user_id').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_reauth_grants', columns: [t.id] }),
    check(
      'ck_reauth_grants_digest_key_id',
      sql`octet_length(${t.digestKeyId})<=80 AND octet_length(${t.digestKeyId})=length(${t.digestKeyId}) AND length(btrim(${t.digestKeyId}))>0`,
    ),
    check('ck_reauth_grants_grant_digest', sql`octet_length(${t.grantDigest})=32`),
    check('ck_reauth_grants_security_epoch', sql`${t.securityEpoch}>=1`),
    check(
      'ck_reauth_grants_action',
      sql`${t.action} IN ('password_change','account_delete','logout_all','session_revoke','telegram_confirm','telegram_replace','destination_release')`,
    ),
    check(
      'ck_reauth_grants_bound_revision',
      sql`${t.boundRevision} IS NULL OR (${t.boundRevision}>=1)`,
    ),
    unique('uq_reauth_grants_digest').on(t.digestKeyId, t.grantDigest),
    unique('uq_reauth_grants_owned').on(t.id, t.userId),
    index('ix_reauth_grants_expiry').on(t.expiresAt, t.id),
    foreignKey({
      name: 'fk_reauth_grants_session',
      columns: [t.sessionId, t.userId],
      foreignColumns: [sessions.id, sessions.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_reauth_grants_session_ref').on(t.sessionId, t.userId),
    foreignKey({
      name: 'fk_reauth_grants_digest_key',
      columns: [t.digestKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({ name: 'fk_reauth_grants_user', columns: [t.userId], foreignColumns: [users.id] })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_reauth_grants_user_ref').on(t.userId),
    check(
      'ck_reauth_grants_row',
      sql`(${t.expiresAt}-${t.issuedAt}=interval '300 seconds' AND ((${t.boundRecordId} IS NULL)=(${t.boundRevision} IS NULL)))`,
    ),
  ],
);

export const authAttemptBuckets = app.table(
  'auth_attempt_buckets',
  {
    id: uuid('id').notNull(),
    policyKey: text('policy_key').notNull(),
    scopeKind: text('scope_kind', {
      enum: enumValues(AuthValues.authAttemptBucketsScopeKind.options),
    }).notNull(),
    scopeRecordId: uuid('scope_record_id'),
    windowSeconds: integer('window_seconds').notNull(),
    limitCount: integer('limit_count').notNull(),
    blockedUntil: instant('blocked_until'),
    lastActivityAt: instant('last_activity_at').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_auth_attempt_buckets', columns: [t.id] }),
    check(
      'ck_auth_attempt_buckets_policy_key',
      sql`octet_length(${t.policyKey})<=80 AND octet_length(${t.policyKey})=length(${t.policyKey}) AND length(btrim(${t.policyKey}))>0`,
    ),
    check(
      'ck_auth_attempt_buckets_scope_kind',
      sql`${t.scopeKind} IN ('email','network','account','session')`,
    ),
    check('ck_auth_attempt_buckets_revision', sql`${t.revision}>=1`),
    check(
      'ck_auth_attempt_buckets_row',
      sql`(${t.windowSeconds} BETWEEN 1 AND 86400 AND ${t.limitCount} BETWEEN 1 AND 10000)`,
    ),
  ],
);

export const authBucketAliases = app.table(
  'auth_bucket_aliases',
  {
    policyKey: text('policy_key').notNull(),
    scopeKind: text('scope_kind', {
      enum: enumValues(AuthValues.authBucketAliasesScopeKind.options),
    }).notNull(),
    keyId: text('key_id').notNull(),
    fingerprint: bytes('fingerprint').notNull(),
    bucketId: uuid('bucket_id').notNull(),
    createdAt: instant('created_at').notNull(),
    retiredAt: instant('retired_at'),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({
      name: 'pk_auth_bucket_aliases',
      columns: [t.policyKey, t.scopeKind, t.keyId, t.fingerprint],
    }),
    check(
      'ck_auth_bucket_aliases_policy_key',
      sql`octet_length(${t.policyKey})<=80 AND octet_length(${t.policyKey})=length(${t.policyKey}) AND length(btrim(${t.policyKey}))>0`,
    ),
    check(
      'ck_auth_bucket_aliases_scope_kind',
      sql`${t.scopeKind} IN ('email','network','account','session')`,
    ),
    check(
      'ck_auth_bucket_aliases_key_id',
      sql`octet_length(${t.keyId})<=80 AND octet_length(${t.keyId})=length(${t.keyId}) AND length(btrim(${t.keyId}))>0`,
    ),
    check('ck_auth_bucket_aliases_fingerprint', sql`octet_length(${t.fingerprint})=32`),
    foreignKey({
      name: 'fk_auth_bucket_aliases_bucket',
      columns: [t.bucketId],
      foreignColumns: [authAttemptBuckets.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_auth_bucket_aliases_bucket_ref').on(t.bucketId),
    foreignKey({
      name: 'fk_auth_bucket_aliases_key',
      columns: [t.keyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_auth_bucket_aliases_key_ref').on(t.keyId),
  ],
);

export const authAttemptEvents = app.table(
  'auth_attempt_events',
  {
    id: uuid('id').notNull(),
    bucketId: uuid('bucket_id').notNull(),
    admissionId: uuid('admission_id').notNull(),
    operation: text('operation').notNull(),
    admittedAt: instant('admitted_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    units: smallint('units')
      .notNull()
      .default(sql`1`),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_auth_attempt_events', columns: [t.id] }),
    check(
      'ck_auth_attempt_events_operation',
      sql`octet_length(${t.operation})<=80 AND octet_length(${t.operation})=length(${t.operation}) AND length(btrim(${t.operation}))>0`,
    ),
    unique('uq_auth_attempt_events_admission').on(t.bucketId, t.admissionId),
    index('ix_auth_attempt_events_window').on(t.bucketId, t.admittedAt, t.id),
    index('ix_auth_attempt_events_expiry').on(t.expiresAt, t.id),
    index('ix_auth_attempt_events_admission').on(t.admissionId, t.bucketId),
    foreignKey({
      name: 'fk_auth_attempt_events_bucket',
      columns: [t.bucketId],
      foreignColumns: [authAttemptBuckets.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check('ck_auth_attempt_events_row', sql`(${t.units}>0 AND ${t.expiresAt}>${t.admittedAt})`),
  ],
);

export const accountMessageDeliveries = app.table(
  'account_message_deliveries',
  {
    id: uuid('id').notNull(),
    challengeId: uuid('challenge_id').notNull(),
    messageIdentity: uuid('message_identity').notNull(),
    purpose: text('purpose', {
      enum: enumValues(AuthValues.accountMessageDeliveriesPurpose.options),
    }).notNull(),
    state: text('state', { enum: enumValues(AuthValues.accountMessageDeliveriesState.options) })
      .notNull()
      .default(sql`'pending'`),
    notBefore: instant('not_before').notNull(),
    expiresAt: instant('expires_at').notNull(),
    attemptCount: smallint('attempt_count')
      .notNull()
      .default(sql`0`),
    accountRevision: bigint('account_revision', { mode: 'bigint' }).notNull(),
    securityEpoch: bigint('security_epoch', { mode: 'bigint' }).notNull(),
    terminalAt: instant('terminal_at'),
    lastReason: text('last_reason'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    userId: uuid('user_id').notNull(),
    claimGeneration: bigint('claim_generation', { mode: 'bigint' })
      .notNull()
      .default(sql`0`),
    claimOwner: uuid('claim_owner'),
    leaseExpiresAt: instant('lease_expires_at'),
    heartbeatAt: instant('heartbeat_at'),
    payloadCryptoVersion: smallint('payload_crypto_version'),
    payloadKeyId: text('payload_key_id'),
    payloadNonce: bytes('payload_nonce'),
    payloadCiphertext: bytes('payload_ciphertext'),
    payloadTag: bytes('payload_tag'),
    payloadEnvelopeRevision: bigint('payload_envelope_revision', { mode: 'bigint' }),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_account_message_deliveries', columns: [t.id] }),
    check(
      'ck_account_message_deliveries_purpose',
      sql`${t.purpose} IN ('registration','password_recovery')`,
    ),
    check(
      'ck_account_message_deliveries_state',
      sql`${t.state} IN ('pending','deferred','in_progress','provider_accepted','failed','uncertain','cancelled','expired')`,
    ),
    check('ck_account_message_deliveries_account_revision', sql`${t.accountRevision}>=1`),
    check('ck_account_message_deliveries_security_epoch', sql`${t.securityEpoch}>=1`),
    check(
      'ck_account_message_deliveries_last_reason',
      sql`${t.lastReason} IS NULL OR (octet_length(${t.lastReason})<=80 AND octet_length(${t.lastReason})=length(${t.lastReason}))`,
    ),
    check('ck_account_message_deliveries_revision', sql`${t.revision}>=1`),
    check('ck_account_message_deliveries_claim_generation', sql`${t.claimGeneration}>=0`),
    check(
      'ck_account_message_deliveries_payload_key_id',
      sql`${t.payloadKeyId} IS NULL OR (octet_length(${t.payloadKeyId})<=80 AND octet_length(${t.payloadKeyId})=length(${t.payloadKeyId}))`,
    ),
    check(
      'ck_account_message_deliveries_payload_nonce',
      sql`${t.payloadNonce} IS NULL OR (octet_length(${t.payloadNonce})=12)`,
    ),
    check(
      'ck_account_message_deliveries_payload_ciphertext',
      sql`${t.payloadCiphertext} IS NULL OR (octet_length(${t.payloadCiphertext}) BETWEEN 1 AND 8192)`,
    ),
    check(
      'ck_account_message_deliveries_payload_tag',
      sql`${t.payloadTag} IS NULL OR (octet_length(${t.payloadTag})=16)`,
    ),
    check(
      'ck_account_message_deliveries_payload_envelope_revision',
      sql`${t.payloadEnvelopeRevision} IS NULL OR (${t.payloadEnvelopeRevision}>=1)`,
    ),
    unique('uq_account_message_deliveries_challenge').on(t.challengeId),
    unique('uq_account_message_deliveries_message').on(t.messageIdentity),
    unique('uq_account_message_deliveries_owned').on(t.id, t.userId),
    unique('uq_account_message_deliveries_payload_nonce').on(t.payloadKeyId, t.payloadNonce),
    index('ix_account_message_deliveries_due')
      .on(t.state, t.notBefore, t.id)
      .where(sql`${t.state} IN ('pending','deferred')`),
    index('ix_account_message_deliveries_expiry').on(t.expiresAt, t.id),
    index('ix_account_message_deliveries_claims')
      .on(t.leaseExpiresAt, t.id)
      .where(sql`${t.state}='in_progress'`),
    index('ix_account_message_deliveries_uncertain')
      .on(t.notBefore, t.id)
      .where(sql`${t.state}='uncertain'`),
    index('ix_account_message_deliveries_terminal_cleanup')
      .on(t.terminalAt, t.id)
      .where(sql`${t.terminalAt} IS NOT NULL AND ${t.payloadCiphertext} IS NOT NULL`),
    foreignKey({
      name: 'fk_account_message_deliveries_challenge',
      columns: [t.challengeId, t.userId],
      foreignColumns: [authChallenges.id, authChallenges.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_account_message_deliveries_challenge_ref').on(t.challengeId, t.userId),
    foreignKey({
      name: 'fk_account_message_deliveries_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_account_message_deliveries_user_ref').on(t.userId),
    foreignKey({
      name: 'fk_account_message_deliveries_payload_nonce',
      columns: [t.payloadKeyId, t.payloadNonce],
      foreignColumns: [cryptoNonceReservations.keyId, cryptoNonceReservations.nonce],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_account_message_deliveries_row',
      sql`(${t.attemptCount} BETWEEN 0 AND 3 AND ${t.expiresAt}>${t.notBefore}) AND ((${t.claimOwner} IS NULL)=(${t.leaseExpiresAt} IS NULL))`,
    ),
    check(
      'ck_account_message_deliveries_payload_complete',
      sql`(${t.payloadCryptoVersion} IS NULL AND ${t.payloadKeyId} IS NULL AND ${t.payloadNonce} IS NULL AND ${t.payloadCiphertext} IS NULL AND ${t.payloadTag} IS NULL AND ${t.payloadEnvelopeRevision} IS NULL) OR (${t.payloadCryptoVersion} IS NOT NULL AND ${t.payloadCryptoVersion}=1 AND ${t.payloadKeyId} IS NOT NULL AND ${t.payloadNonce} IS NOT NULL AND ${t.payloadCiphertext} IS NOT NULL AND ${t.payloadTag} IS NOT NULL AND ${t.payloadEnvelopeRevision} IS NOT NULL)`,
    ),
  ],
);

export const accountMessageAttempts = app.table(
  'account_message_attempts',
  {
    id: uuid('id').notNull(),
    deliveryId: uuid('delivery_id').notNull(),
    attemptNumber: smallint('attempt_number').notNull(),
    claimGeneration: bigint('claim_generation', { mode: 'bigint' }).notNull(),
    authorizedAt: instant('authorized_at').notNull(),
    startDeadline: instant('start_deadline').notNull(),
    sendDeadline: instant('send_deadline').notNull(),
    startedAt: instant('started_at'),
    finishedAt: instant('finished_at'),
    outcome: text('outcome', {
      enum: enumValues(AuthValues.accountMessageAttemptsOutcome.options),
    }).notNull(),
    providerMessageId: text('provider_message_id'),
    retryNotBefore: instant('retry_not_before'),
    reasonCode: text('reason_code'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    userId: uuid('user_id').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_account_message_attempts', columns: [t.id] }),
    check('ck_account_message_attempts_claim_generation', sql`${t.claimGeneration}>=0`),
    check(
      'ck_account_message_attempts_outcome',
      sql`${t.outcome} IN ('authorized','provider_accepted','definite_non_submission','temporary_rejection','permanent_rejection','uncertain')`,
    ),
    check(
      'ck_account_message_attempts_provider_message_id',
      sql`${t.providerMessageId} IS NULL OR (octet_length(${t.providerMessageId})<=256 AND octet_length(${t.providerMessageId})=length(${t.providerMessageId}))`,
    ),
    check(
      'ck_account_message_attempts_reason_code',
      sql`${t.reasonCode} IS NULL OR (octet_length(${t.reasonCode})<=80 AND octet_length(${t.reasonCode})=length(${t.reasonCode}))`,
    ),
    unique('uq_account_message_attempts_number').on(t.deliveryId, t.attemptNumber),
    unique('uq_account_message_attempts_owned').on(t.id, t.userId),
    foreignKey({
      name: 'fk_account_message_attempts_delivery',
      columns: [t.deliveryId, t.userId],
      foreignColumns: [accountMessageDeliveries.id, accountMessageDeliveries.userId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_account_message_attempts_delivery_ref').on(t.deliveryId, t.userId),
    foreignKey({
      name: 'fk_account_message_attempts_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_account_message_attempts_user_ref').on(t.userId),
    check(
      'ck_account_message_attempts_row',
      sql`(${t.attemptNumber} BETWEEN 1 AND 3 AND ${t.startDeadline}>=${t.authorizedAt} AND ${t.startDeadline}-${t.authorizedAt}<=interval '2 seconds' AND ${t.sendDeadline}>=${t.startDeadline} AND ${t.sendDeadline}-${t.authorizedAt}<=interval '20 seconds')`,
    ),
  ],
);

export const apiIdempotencyRecords = app.table(
  'api_idempotency_records',
  {
    id: uuid('id').notNull(),
    operation: text('operation').notNull(),
    keyDigest: bytes('key_digest').notNull(),
    keyId: text('key_id').notNull(),
    requestFingerprint: bytes('request_fingerprint').notNull(),
    fingerprintKeyId: text('fingerprint_key_id').notNull(),
    state: text('state', { enum: enumValues(AuthValues.apiIdempotencyRecordsState.options) })
      .notNull()
      .default(sql`'in_progress'`),
    resourceId: uuid('resource_id'),
    resourceRevision: bigint('resource_revision', { mode: 'bigint' }),
    responseStatus: smallint('response_status'),
    safeResult: jsonb('safe_result'),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    userId: uuid('user_id').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_api_idempotency_records', columns: [t.id] }),
    check(
      'ck_api_idempotency_records_operation',
      sql`octet_length(${t.operation})<=80 AND octet_length(${t.operation})=length(${t.operation}) AND length(btrim(${t.operation}))>0`,
    ),
    check('ck_api_idempotency_records_key_digest', sql`octet_length(${t.keyDigest})=32`),
    check(
      'ck_api_idempotency_records_key_id',
      sql`octet_length(${t.keyId})<=80 AND octet_length(${t.keyId})=length(${t.keyId}) AND length(btrim(${t.keyId}))>0`,
    ),
    check(
      'ck_api_idempotency_records_request_fingerprint',
      sql`octet_length(${t.requestFingerprint})=32`,
    ),
    check(
      'ck_api_idempotency_records_fingerprint_key_id',
      sql`octet_length(${t.fingerprintKeyId})<=80 AND octet_length(${t.fingerprintKeyId})=length(${t.fingerprintKeyId}) AND length(btrim(${t.fingerprintKeyId}))>0`,
    ),
    check(
      'ck_api_idempotency_records_state',
      sql`${t.state} IN ('in_progress','completed','conflict','expired')`,
    ),
    check(
      'ck_api_idempotency_records_resource_revision',
      sql`${t.resourceRevision} IS NULL OR (${t.resourceRevision}>=1)`,
    ),
    check(
      'ck_api_idempotency_records_safe_result',
      sql`${t.safeResult} IS NULL OR (octet_length(${t.safeResult}::text)<=8192 AND jsonb_typeof(${t.safeResult})='object' AND ${t.safeResult} ?& ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'] AND (${t.safeResult}-ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'])='{}'::jsonb AND ${t.safeResult}->'schemaVersion'='1'::jsonb AND (${t.safeResult}->'reasonCode'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'reasonCode')='string' AND ${t.safeResult}->>'reasonCode' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.safeResult}->'status'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'status')='string' AND ${t.safeResult}->>'status' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.safeResult}->'version'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'version')='string' AND ${t.safeResult}->>'version' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.safeResult}->'outcome'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'outcome')='string' AND ${t.safeResult}->>'outcome' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.safeResult}->'reference'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'reference')='string' AND ${t.safeResult}->>'reference' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND (${t.safeResult}->'correlationId'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'correlationId')='string' AND ${t.safeResult}->>'correlationId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND (${t.safeResult}->'httpStatus'='null'::jsonb OR (jsonb_typeof(${t.safeResult}->'httpStatus')='number' AND ${t.safeResult}->>'httpStatus' ~ '^[1-5][0-9]{2}$')) AND CASE WHEN jsonb_typeof(${t.safeResult}->'diagnosticCodes')='array' THEN jsonb_array_length(${t.safeResult}->'diagnosticCodes')<=16 AND NOT jsonb_path_exists(${t.safeResult}, '$.diagnosticCodes[*] ? (@.type() != "string" || !(@ like_regex "^[a-z][a-z0-9_]{0,79}$"))') ELSE false END)`,
    ),
    check('ck_api_idempotency_records_revision', sql`${t.revision}>=1`),
    unique('uq_api_idempotency_records_operation_key').on(
      t.userId,
      t.operation,
      t.keyId,
      t.keyDigest,
    ),
    unique('uq_api_idempotency_records_owned').on(t.id, t.userId),
    index('ix_api_idempotency_records_expiry').on(t.expiresAt, t.id),
    foreignKey({
      name: 'fk_api_idempotency_records_key',
      columns: [t.keyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_api_idempotency_records_key_ref').on(t.keyId),
    foreignKey({
      name: 'fk_api_idempotency_records_fingerprint_key',
      columns: [t.fingerprintKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_api_idempotency_records_fingerprint_key_ref').on(t.fingerprintKeyId),
    foreignKey({
      name: 'fk_api_idempotency_records_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_api_idempotency_records_row',
      sql`((${t.responseStatus} IS NULL OR ${t.responseStatus} BETWEEN 100 AND 599))`,
    ),
  ],
);

export const auditEvents = app.table(
  'audit_events',
  {
    id: uuid('id').notNull(),
    actorKind: text('actor_kind', {
      enum: enumValues(AuthValues.auditEventsActorKind.options),
    }).notNull(),
    actorUserId: uuid('actor_user_id'),
    actorReference: text('actor_reference'),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: uuid('target_id'),
    subjectUserId: uuid('subject_user_id'),
    reasonCode: text('reason_code'),
    metadata: jsonb('metadata'),
    retainUntil: instant('retain_until').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_audit_events', columns: [t.id] }),
    check('ck_audit_events_actor_kind', sql`${t.actorKind} IN ('user','operator','system')`),
    check(
      'ck_audit_events_actor_reference',
      sql`${t.actorReference} IS NULL OR (octet_length(${t.actorReference})<=80 AND octet_length(${t.actorReference})=length(${t.actorReference}))`,
    ),
    check(
      'ck_audit_events_action',
      sql`octet_length(${t.action})<=80 AND octet_length(${t.action})=length(${t.action}) AND length(btrim(${t.action}))>0`,
    ),
    check(
      'ck_audit_events_target_type',
      sql`octet_length(${t.targetType})<=80 AND octet_length(${t.targetType})=length(${t.targetType}) AND length(btrim(${t.targetType}))>0`,
    ),
    check(
      'ck_audit_events_reason_code',
      sql`${t.reasonCode} IS NULL OR (octet_length(${t.reasonCode})<=80 AND octet_length(${t.reasonCode})=length(${t.reasonCode}))`,
    ),
    check(
      'ck_audit_events_metadata',
      sql`${t.metadata} IS NULL OR (octet_length(${t.metadata}::text)<=4096 AND jsonb_typeof(${t.metadata})='object' AND ${t.metadata} ?& ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'] AND (${t.metadata}-ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'])='{}'::jsonb AND ${t.metadata}->'schemaVersion'='1'::jsonb AND (${t.metadata}->'reasonCode'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'reasonCode')='string' AND ${t.metadata}->>'reasonCode' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.metadata}->'status'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'status')='string' AND ${t.metadata}->>'status' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.metadata}->'version'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'version')='string' AND ${t.metadata}->>'version' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.metadata}->'outcome'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'outcome')='string' AND ${t.metadata}->>'outcome' ~ '^[a-z][a-z0-9_]{0,79}$')) AND (${t.metadata}->'reference'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'reference')='string' AND ${t.metadata}->>'reference' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND (${t.metadata}->'correlationId'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'correlationId')='string' AND ${t.metadata}->>'correlationId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND (${t.metadata}->'httpStatus'='null'::jsonb OR (jsonb_typeof(${t.metadata}->'httpStatus')='number' AND ${t.metadata}->>'httpStatus' ~ '^[1-5][0-9]{2}$')) AND CASE WHEN jsonb_typeof(${t.metadata}->'diagnosticCodes')='array' THEN jsonb_array_length(${t.metadata}->'diagnosticCodes')<=16 AND NOT jsonb_path_exists(${t.metadata}, '$.diagnosticCodes[*] ? (@.type() != "string" || !(@ like_regex "^[a-z][a-z0-9_]{0,79}$"))') ELSE false END)`,
    ),
    index('ix_audit_events_subject').on(t.subjectUserId, t.createdAt.desc(), t.id),
    index('ix_audit_events_retention').on(t.retainUntil, t.id),
    foreignKey({
      name: 'fk_audit_events_actor_user',
      columns: [t.actorUserId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('set null'),
    index('ix_audit_events_actor_user_ref').on(t.actorUserId),
    foreignKey({
      name: 'fk_audit_events_subject_user',
      columns: [t.subjectUserId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('set null'),
    check(
      'ck_audit_events_row',
      sql`(${t.retainUntil}>=${t.createdAt} AND ${t.retainUntil}-${t.createdAt}<=interval '2592000 seconds')`,
    ),
  ],
);

export const deletionRequests = app.table(
  'deletion_requests',
  {
    id: uuid('id').notNull(),
    requestOperationId: uuid('request_operation_id').notNull(),
    state: text('state', { enum: enumValues(AuthValues.deletionRequestsState.options) })
      .notNull()
      .default(sql`'requested'`),
    requestedAt: instant('requested_at').notNull(),
    effectsClosedAt: instant('effects_closed_at').notNull(),
    cleanupStage: text('cleanup_stage').notNull(),
    lastReason: text('last_reason'),
    completedAt: instant('completed_at'),
    privatePurgeVerifiedAt: instant('private_purge_verified_at'),
    destinationReleaseVerifiedAt: instant('destination_release_verified_at'),
    emailReleaseVerifiedAt: instant('email_release_verified_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    userId: uuid('user_id').notNull(),
    claimGeneration: bigint('claim_generation', { mode: 'bigint' })
      .notNull()
      .default(sql`0`),
    claimOwner: uuid('claim_owner'),
    leaseExpiresAt: instant('lease_expires_at'),
    heartbeatAt: instant('heartbeat_at'),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_deletion_requests', columns: [t.id] }),
    check(
      'ck_deletion_requests_state',
      sql`${t.state} IN ('requested','processing','blocked','completed')`,
    ),
    check(
      'ck_deletion_requests_cleanup_stage',
      sql`octet_length(${t.cleanupStage})<=80 AND octet_length(${t.cleanupStage})=length(${t.cleanupStage}) AND length(btrim(${t.cleanupStage}))>0`,
    ),
    check(
      'ck_deletion_requests_last_reason',
      sql`${t.lastReason} IS NULL OR (octet_length(${t.lastReason})<=80 AND octet_length(${t.lastReason})=length(${t.lastReason}))`,
    ),
    check('ck_deletion_requests_revision', sql`${t.revision}>=1`),
    check('ck_deletion_requests_claim_generation', sql`${t.claimGeneration}>=0`),
    unique('uq_deletion_requests_account').on(t.userId),
    unique('uq_deletion_requests_operation').on(t.requestOperationId),
    unique('uq_deletion_requests_owned').on(t.id, t.userId),
    index('ix_deletion_requests_due')
      .on(t.requestedAt, t.id)
      .where(sql`${t.state}<>'completed'`),
    index('ix_deletion_requests_retention')
      .on(t.completedAt, t.id)
      .where(sql`${t.state}='completed'`),
    foreignKey({
      name: 'fk_deletion_requests_user',
      columns: [t.userId],
      foreignColumns: [users.id],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    check(
      'ck_deletion_requests_row',
      sql`(${t.state}<>'completed' OR (${t.completedAt} IS NOT NULL AND ${t.privatePurgeVerifiedAt} IS NOT NULL AND ${t.destinationReleaseVerifiedAt} IS NOT NULL AND ${t.emailReleaseVerifiedAt} IS NOT NULL)) AND ((${t.claimOwner} IS NULL)=(${t.leaseExpiresAt} IS NULL))`,
    ),
  ],
);

export const cryptoKeyVersions = app.table(
  'crypto_key_versions',
  {
    keyId: text('key_id').notNull(),
    algorithm: text('algorithm', {
      enum: enumValues(AuthValues.cryptoKeyVersionsAlgorithm.options),
    }).notNull(),
    purpose: text('purpose').notNull(),
    materialFingerprint: bytes('material_fingerprint').notNull(),
    state: text('state', { enum: enumValues(AuthValues.cryptoKeyVersionsState.options) }).notNull(),
    environmentScope: text('environment_scope').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_crypto_key_versions', columns: [t.keyId] }),
    check(
      'ck_crypto_key_versions_key_id',
      sql`octet_length(${t.keyId})<=80 AND octet_length(${t.keyId})=length(${t.keyId}) AND length(btrim(${t.keyId}))>0`,
    ),
    check('ck_crypto_key_versions_algorithm', sql`${t.algorithm} IN ('aes_256_gcm','hmac_sha256')`),
    check(
      'ck_crypto_key_versions_purpose',
      sql`octet_length(${t.purpose})<=80 AND octet_length(${t.purpose})=length(${t.purpose}) AND length(btrim(${t.purpose}))>0`,
    ),
    check(
      'ck_crypto_key_versions_material_fingerprint',
      sql`octet_length(${t.materialFingerprint})=32`,
    ),
    check(
      'ck_crypto_key_versions_state',
      sql`${t.state} IN ('prepared','write','read_only','retired')`,
    ),
    check(
      'ck_crypto_key_versions_environment_scope',
      sql`octet_length(${t.environmentScope})<=64 AND octet_length(${t.environmentScope})=length(${t.environmentScope}) AND length(btrim(${t.environmentScope}))>0`,
    ),
    uniqueIndex('uq_crypto_key_versions_writer')
      .on(t.environmentScope, t.purpose)
      .where(sql`${t.state}='write'`),
    unique('uq_crypto_key_versions_material').on(t.materialFingerprint),
    unique('uq_crypto_key_versions_algorithm').on(t.keyId, t.algorithm),
  ],
);

export const keyRotationControls = app.table(
  'key_rotation_controls',
  {
    purpose: text('purpose').notNull(),
    currentKeyId: text('current_key_id').notNull(),
    previousKeyId: text('previous_key_id'),
    state: text('state', { enum: enumValues(AuthValues.keyRotationControlsState.options) })
      .notNull()
      .default(sql`'active'`),
    transitionReference: text('transition_reference'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_key_rotation_controls', columns: [t.purpose] }),
    check(
      'ck_key_rotation_controls_purpose',
      sql`octet_length(${t.purpose})<=80 AND octet_length(${t.purpose})=length(${t.purpose}) AND length(btrim(${t.purpose}))>0`,
    ),
    check(
      'ck_key_rotation_controls_current_key_id',
      sql`octet_length(${t.currentKeyId})<=80 AND octet_length(${t.currentKeyId})=length(${t.currentKeyId}) AND length(btrim(${t.currentKeyId}))>0`,
    ),
    check(
      'ck_key_rotation_controls_previous_key_id',
      sql`${t.previousKeyId} IS NULL OR (octet_length(${t.previousKeyId})<=80 AND octet_length(${t.previousKeyId})=length(${t.previousKeyId}))`,
    ),
    check('ck_key_rotation_controls_state', sql`${t.state} IN ('active','preparing','blocked')`),
    check(
      'ck_key_rotation_controls_transition_reference',
      sql`${t.transitionReference} IS NULL OR (octet_length(${t.transitionReference})<=80 AND octet_length(${t.transitionReference})=length(${t.transitionReference}))`,
    ),
    check('ck_key_rotation_controls_revision', sql`${t.revision}>=1`),
    foreignKey({
      name: 'fk_key_rotation_controls_current_key',
      columns: [t.currentKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_key_rotation_controls_current_key_ref').on(t.currentKeyId),
    foreignKey({
      name: 'fk_key_rotation_controls_previous_key',
      columns: [t.previousKeyId],
      foreignColumns: [cryptoKeyVersions.keyId],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_key_rotation_controls_previous_key_ref').on(t.previousKeyId),
    check(
      'ck_key_rotation_controls_row',
      sql`(${t.previousKeyId} IS NULL OR ${t.previousKeyId}<>${t.currentKeyId})`,
    ),
  ],
);

export const cryptoNonceReservations = app.table(
  'crypto_nonce_reservations',
  {
    keyId: text('key_id').notNull(),
    nonce: bytes('nonce').notNull(),
    keyAlgorithm: text('key_algorithm', {
      enum: enumValues(AuthValues.cryptoNonceReservationsKeyAlgorithm.options),
    })
      .notNull()
      .default(sql`'aes_256_gcm'`),
    purpose: text('purpose').notNull(),
    bindingReference: text('binding_reference').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_crypto_nonce_reservations', columns: [t.keyId, t.nonce] }),
    check(
      'ck_crypto_nonce_reservations_key_id',
      sql`octet_length(${t.keyId})<=80 AND octet_length(${t.keyId})=length(${t.keyId}) AND length(btrim(${t.keyId}))>0`,
    ),
    check('ck_crypto_nonce_reservations_nonce', sql`octet_length(${t.nonce})=12`),
    check('ck_crypto_nonce_reservations_key_algorithm', sql`${t.keyAlgorithm} IN ('aes_256_gcm')`),
    check(
      'ck_crypto_nonce_reservations_purpose',
      sql`octet_length(${t.purpose})<=80 AND octet_length(${t.purpose})=length(${t.purpose}) AND length(btrim(${t.purpose}))>0`,
    ),
    check(
      'ck_crypto_nonce_reservations_binding_reference',
      sql`octet_length(${t.bindingReference})<=160 AND octet_length(${t.bindingReference})=length(${t.bindingReference}) AND length(btrim(${t.bindingReference}))>0`,
    ),
    foreignKey({
      name: 'fk_crypto_nonce_reservations_key_algorithm',
      columns: [t.keyId, t.keyAlgorithm],
      foreignColumns: [cryptoKeyVersions.keyId, cryptoKeyVersions.algorithm],
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('ix_crypto_nonce_reservations_key_algorithm_ref').on(t.keyId, t.keyAlgorithm),
  ],
);
