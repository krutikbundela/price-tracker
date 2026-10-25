// D25 section12 resource records. Metadata only; currently owned by SMTP dispatch.
import { sql } from 'drizzle-orm';
import {
  uuid,
  text,
  bigint,
  integer,
  boolean,
  primaryKey,
  unique,
  index,
  check,
  foreignKey,
  type PgTableExtraConfigValue,
} from 'drizzle-orm/pg-core';
import { app, instant } from './schema-base.js';

export const resourceAdmissionState = app.table(
  'resource_admission_state',
  {
    id: uuid('id').notNull(),
    resourceKind: text('resource_kind').notNull(),
    resourceKey: text('resource_key').notNull(),
    policyVersion: text('policy_version').notNull(),
    windowKind: text('window_kind').notNull(),
    windowSeconds: integer('window_seconds'),
    windowStartedAt: instant('window_started_at'),
    windowEndsAt: instant('window_ends_at'),
    limitUnits: bigint('limit_units', { mode: 'bigint' }),
    minimumSpacingMs: integer('minimum_spacing_ms').notNull().default(0),
    nextNotBefore: instant('next_not_before'),
    controlRevision: bigint('control_revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    enabled: boolean('enabled').notNull().default(false),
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
    primaryKey({ name: 'pk_resource_admission_state', columns: [t.id] }),
    unique('uq_resource_admission_state_resource').on(t.resourceKind, t.resourceKey),
    check(
      'ck_resource_admission_state_kind',
      sql`${t.resourceKind} IN ('acquisition_global','store','provider_account','route','target','locator','renderer','telegram_bot','telegram_chat','smtp')`,
    ),
    check(
      'ck_resource_admission_state_key',
      sql`octet_length(${t.resourceKey}) BETWEEN 1 AND 160 AND octet_length(${t.resourceKey})=length(${t.resourceKey})`,
    ),
    check(
      'ck_resource_admission_state_policy',
      sql`octet_length(${t.policyVersion}) BETWEEN 1 AND 80 AND octet_length(${t.policyVersion})=length(${t.policyVersion})`,
    ),
    check(
      'ck_resource_admission_state_revision',
      sql`${t.revision}>=1 AND ${t.controlRevision}>=1`,
    ),
    check(
      'ck_resource_admission_state_window',
      sql`(${t.windowKind}='fixed' AND ${t.windowStartedAt} IS NOT NULL AND ${t.windowEndsAt} IS NOT NULL AND ${t.windowEndsAt}>${t.windowStartedAt} AND ${t.limitUnits} IS NOT NULL AND ${t.limitUnits}>0) OR (${t.windowKind}='rolling' AND ${t.windowSeconds} IS NOT NULL AND ${t.windowSeconds}>0 AND ${t.limitUnits} IS NOT NULL AND ${t.limitUnits}>0) OR (${t.windowKind}='spacing' AND ${t.minimumSpacingMs}>0 AND ${t.windowSeconds} IS NULL AND ${t.windowStartedAt} IS NULL AND ${t.windowEndsAt} IS NULL AND ${t.limitUnits} IS NULL)`,
    ),
    check('ck_resource_admission_state_spacing', sql`${t.minimumSpacingMs}>=0`),
  ],
);

export const quotaReservations = app.table(
  'quota_reservations',
  {
    id: uuid('id').notNull(),
    resourceStateId: uuid('resource_state_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    attemptId: uuid('attempt_id').notNull(),
    requestIndex: integer('request_index').notNull(),
    units: bigint('units', { mode: 'bigint' }).notNull(),
    reservedAt: instant('reserved_at').notNull(),
    countsUntil: instant('counts_until').notNull(),
    transmissionDeadline: instant('transmission_deadline').notNull(),
    state: text('state').notNull().default('spent'),
    resolvedAt: instant('resolved_at'),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_quota_reservations', columns: [t.id] }),
    foreignKey({
      name: 'fk_quota_reservations_resource',
      columns: [t.resourceStateId],
      foreignColumns: [resourceAdmissionState.id],
    })
      .onDelete('restrict')
      .onUpdate('restrict'),
    unique('uq_quota_reservations_request').on(
      t.resourceStateId,
      t.operationId,
      t.attemptId,
      t.requestIndex,
    ),
    index('ix_quota_reservations_window').on(t.resourceStateId, t.reservedAt, t.id),
    check(
      'ck_quota_reservations_row',
      sql`${t.units}>0 AND ${t.countsUntil}>${t.reservedAt} AND ${t.transmissionDeadline}>=${t.reservedAt} AND ${t.state} IN ('spent','proven_unused') AND ((${t.state}='spent' AND ${t.resolvedAt} IS NULL) OR (${t.state}='proven_unused' AND ${t.resolvedAt} IS NOT NULL))`,
    ),
  ],
);

export const resourcePermits = app.table(
  'resource_permits',
  {
    resourceStateId: uuid('resource_state_id').notNull(),
    slotNumber: integer('slot_number').notNull(),
    operationId: uuid('operation_id'),
    claimGeneration: bigint('claim_generation', { mode: 'bigint' })
      .notNull()
      .default(sql`0`),
    leaseExpiresAt: instant('lease_expires_at'),
    operationDeadline: instant('operation_deadline'),
    recoveryNotBefore: instant('recovery_not_before'),
  },
  (t): PgTableExtraConfigValue[] => [
    primaryKey({ name: 'pk_resource_permits', columns: [t.resourceStateId, t.slotNumber] }),
    foreignKey({
      name: 'fk_resource_permits_resource',
      columns: [t.resourceStateId],
      foreignColumns: [resourceAdmissionState.id],
    })
      .onDelete('restrict')
      .onUpdate('restrict'),
    check(
      'ck_resource_permits_row',
      sql`${t.slotNumber}>0 AND ${t.claimGeneration}>=0 AND ((${t.operationId} IS NULL AND ${t.leaseExpiresAt} IS NULL AND ${t.operationDeadline} IS NULL AND ${t.recoveryNotBefore} IS NULL) OR (${t.operationId} IS NOT NULL AND ${t.leaseExpiresAt} IS NOT NULL AND ${t.operationDeadline} IS NOT NULL AND ${t.recoveryNotBefore} IS NOT NULL AND ${t.recoveryNotBefore}>=${t.operationDeadline}))`,
    ),
  ],
);
