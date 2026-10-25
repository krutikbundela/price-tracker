import {
  uuid,
  bigint,
  text,
  jsonb,
  integer,
  check,
  unique,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { OutboxV1 } from '../jobs/outbox-payload.js';

import { app, instant } from './schema-base.js';
export * from './auth-schema.js';
export * from './resource-schema.js';

export const outboxEvents = app.table(
  'outbox_events',
  {
    id: uuid('id').notNull(),
    createdAt: instant('created_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    updatedAt: instant('updated_at')
      .notNull()
      .default(sql`clock_timestamp()`),
    revision: bigint('revision', { mode: 'bigint' })
      .notNull()
      .default(sql`1`),
    claimGeneration: bigint('claim_generation', { mode: 'bigint' })
      .notNull()
      .default(sql`0`),
    claimOwner: uuid('claim_owner'),
    leaseExpiresAt: instant('lease_expires_at'),
    heartbeatAt: instant('heartbeat_at'),
    kind: text('kind').notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    deduplicationKey: text('deduplication_key').notNull(),
    payload: jsonb('payload').$type<OutboxV1>().notNull(),
    state: text('state').notNull().default('pending'),
    notBefore: instant('not_before').notNull(),
    expiresAt: instant('expires_at'),
    dispatchCount: integer('dispatch_count').notNull().default(0),
    dispatchedAt: instant('dispatched_at'),
    queueJobReference: text('queue_job_reference'),
    lastReason: text('last_reason'),
  },
  (t) => [
    primaryKey({ name: 'pk_outbox_events', columns: [t.id] }),
    unique('uq_outbox_events_deduplication').on(t.deduplicationKey),
    index('ix_outbox_events_due')
      .on(t.notBefore, t.id)
      .where(sql`${t.state}='pending'`),
    index('ix_outbox_events_account_mail')
      .on(t.aggregateId, t.updatedAt, t.id)
      .where(sql`${t.kind}='account_mail'`),
    check('ck_outbox_events_row', sql`(${t.claimOwner} IS NULL)=(${t.leaseExpiresAt} IS NULL)`),
    check('ck_outbox_events_revision', sql`${t.revision}>=1`),
    check('ck_outbox_events_claim_generation', sql`${t.claimGeneration}>=0`),
    check('ck_outbox_events_dispatch_count', sql`${t.dispatchCount}>=0`),
    check(
      'ck_outbox_events_kind',
      sql`${t.kind} IN ('resolve','collect','evaluate','fanout','deliver','account_mail','delete_account','recompute')`,
    ),
    check(
      'ck_outbox_events_state',
      sql`${t.state} IN ('pending','claimed','dispatched','exhausted','cancelled')`,
    ),
    check(
      'ck_outbox_events_deduplication_key',
      sql`octet_length(${t.deduplicationKey})=length(${t.deduplicationKey}) AND octet_length(${t.deduplicationKey})<=200 AND length(btrim(${t.deduplicationKey}))>0`,
    ),
    check(
      'ck_outbox_events_queue_job_reference',
      sql`${t.queueJobReference} IS NULL OR (octet_length(${t.queueJobReference})=length(${t.queueJobReference}) AND octet_length(${t.queueJobReference})<=100)`,
    ),
    check(
      'ck_outbox_events_last_reason',
      sql`${t.lastReason} IS NULL OR (octet_length(${t.lastReason})=length(${t.lastReason}) AND octet_length(${t.lastReason})<=80)`,
    ),
    check(
      'ck_outbox_events_payload',
      sql`jsonb_typeof(${t.payload})='object' AND octet_length(${t.payload}::text)<=4096 AND ${t.payload} ?& ARRAY['schemaVersion','workKind','recordId','revision','generation','continuationReference'] AND (${t.payload}-ARRAY['schemaVersion','workKind','recordId','revision','generation','continuationReference'])='{}'::jsonb AND ${t.payload}->'schemaVersion'='1'::jsonb AND jsonb_typeof(${t.payload}->'workKind')='string' AND ${t.payload}->>'workKind'=${t.kind} AND jsonb_typeof(${t.payload}->'recordId')='string' AND ${t.payload}->>'recordId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND (${t.payload}->'continuationReference'='null'::jsonb OR (jsonb_typeof(${t.payload}->'continuationReference')='string' AND ${t.payload}->>'continuationReference' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND (${t.payload}->'revision'='null'::jsonb OR (jsonb_typeof(${t.payload}->'revision')='string' AND CASE WHEN ${t.payload}->>'revision' ~ '^[1-9][0-9]{0,18}$' THEN (${t.payload}->>'revision')::numeric<=9223372036854775807 ELSE false END)) AND (${t.payload}->'generation'='null'::jsonb OR (jsonb_typeof(${t.payload}->'generation')='string' AND CASE WHEN ${t.payload}->>'generation' ~ '^[1-9][0-9]{0,18}$' THEN (${t.payload}->>'generation')::numeric<=9223372036854775807 ELSE false END))`,
    ),
  ],
);
