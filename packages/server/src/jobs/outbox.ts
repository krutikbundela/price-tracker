import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Id, Instant } from '@price-tracker/contracts';
import type { Database, Transaction } from '../database/connection.js';
import { OutboxV1, WorkKind } from './outbox-payload.js';
import type { Queue } from './queue.js';

const ascii = (n: number) =>
  z
    .string()
    .min(1)
    .max(n)
    .refine(
      (v) =>
        v.trim().length > 0 &&
        Array.from(v).every((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126),
    );
const intent = z
  .strictObject({
    kind: WorkKind,
    aggregateId: Id,
    deduplicationKey: ascii(200),
    payload: OutboxV1,
    notBefore: Instant,
    expiresAt: Instant.nullable(),
  })
  .refine((v) => v.kind === v.payload.workKind);
export async function insertOutbox(
  tx: Transaction,
  input: z.infer<typeof intent>,
): Promise<string> {
  const value = intent.parse(input),
    id = randomUUID();
  const result = await tx.client.query<{ id: string }>(
    `INSERT INTO app.outbox_events(id,kind,aggregate_id,deduplication_key,payload,not_before,expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(deduplication_key) DO NOTHING RETURNING id`,
    [
      id,
      value.kind,
      value.aggregateId,
      value.deduplicationKey,
      JSON.stringify(value.payload),
      value.notBefore,
      value.expiresAt,
    ],
  );
  if (result.rows[0]) return result.rows[0].id;
  const existing = await tx.client.query<{ id: string; equal: boolean }>(
    `SELECT id,kind=$2 AND aggregate_id=$3 AND payload=$4::jsonb AND not_before=$5::timestamptz AND expires_at IS NOT DISTINCT FROM $6::timestamptz AS equal FROM app.outbox_events WHERE deduplication_key=$1`,
    [
      value.deduplicationKey,
      value.kind,
      value.aggregateId,
      JSON.stringify(value.payload),
      value.notBefore,
      value.expiresAt,
    ],
  );
  if (existing.rows[0]?.equal !== true) throw new Error('Outbox deduplication conflict');
  return existing.rows[0].id;
}
export interface Claim {
  id: string;
  generation: string;
  owner: string;
  kind: z.infer<typeof WorkKind>;
  payload: OutboxV1;
}
export async function claimOutbox(
  db: Database,
  owner: string,
  limit = 50,
  leaseMs = 90000,
  kinds: readonly z.infer<typeof WorkKind>[] = WorkKind.options,
): Promise<Claim[]> {
  Id.parse(owner);
  z.int().min(1).max(50).parse(limit);
  z.int().min(100).max(90000).parse(leaseMs);
  const selected = z
    .array(WorkKind)
    .min(1)
    .max(8)
    .refine((values) => new Set(values).size === values.length)
    .parse([...kinds]);
  return db.transaction(async ({ client }) => {
    await client.query(
      `UPDATE app.outbox_events SET state='exhausted',updated_at=clock_timestamp(),revision=revision+1,last_reason='dispatch_exhausted',claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL WHERE kind=ANY($1::text[]) AND id IN (SELECT id FROM app.outbox_events WHERE kind=ANY($1::text[]) AND state='claimed' AND lease_expires_at<=clock_timestamp() AND dispatch_count>=10 ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED)`,
      [selected],
    );
    await client.query(
      `UPDATE app.outbox_events SET state='cancelled',updated_at=clock_timestamp(),revision=revision+1,last_reason='expired' WHERE kind=ANY($1::text[]) AND state IN ('pending','claimed') AND expires_at<=clock_timestamp() AND id IN (SELECT id FROM app.outbox_events WHERE kind=ANY($1::text[]) AND state IN ('pending','claimed') AND expires_at<=clock_timestamp() ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED)`,
      [selected],
    );
    const result = await client.query<{
      id: string;
      generation: string;
      kind: unknown;
      payload: unknown;
    }>(
      `WITH due AS (SELECT id FROM app.outbox_events WHERE kind=ANY($4::text[]) AND (state='pending' OR (state='claimed' AND lease_expires_at<=clock_timestamp())) AND not_before<=clock_timestamp() AND (expires_at IS NULL OR expires_at>clock_timestamp()) AND dispatch_count<10 ORDER BY not_before,id LIMIT $2 FOR UPDATE SKIP LOCKED) UPDATE app.outbox_events o SET state='claimed',claim_generation=claim_generation+1,claim_owner=$1,lease_expires_at=LEAST(clock_timestamp()+$3*interval '1 millisecond',COALESCE(expires_at,'infinity'::timestamptz)),heartbeat_at=clock_timestamp(),dispatch_count=dispatch_count+1,updated_at=clock_timestamp(),revision=revision+1 FROM due WHERE o.id=due.id RETURNING o.id,claim_generation::text AS generation,kind,payload`,
      [owner, limit, leaseMs, selected],
    );
    return result.rows.map((row) => ({
      id: row.id,
      generation: row.generation,
      owner,
      kind: WorkKind.parse(row.kind),
      payload: OutboxV1.parse(row.payload),
    }));
  });
}
export async function finishOutbox(db: Database, claim: Claim, queueJob: string): Promise<boolean> {
  ascii(100).parse(queueJob);
  return db.transaction(
    async ({ client }) =>
      (
        await client.query(
          `UPDATE app.outbox_events SET state='dispatched',dispatched_at=clock_timestamp(),queue_job_reference=$4,last_reason=NULL,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,updated_at=clock_timestamp(),revision=revision+1 WHERE id=$1 AND state='claimed' AND claim_generation=$2 AND claim_owner=$3 AND lease_expires_at>clock_timestamp() AND (expires_at IS NULL OR expires_at>clock_timestamp()) RETURNING id`,
          [claim.id, claim.generation, claim.owner, queueJob],
        )
      ).rowCount === 1,
  );
}
export interface Publisher {
  send(claim: Claim): Promise<string | null>;
  retained(claim: Claim): Promise<string | null>;
}
// Both publication and reconciliation happen outside SQL. No domain handler is invented here.
export async function publishClaim(
  db: Database,
  claim: Claim,
  publisher: Publisher,
): Promise<'dispatched' | 'uncertain' | 'stale'> {
  try {
    const current = await db.connection(
      async (c) =>
        (
          await c.query(
            "SELECT id FROM app.outbox_events WHERE id=$1 AND state='claimed' AND claim_generation=$2 AND claim_owner=$3 AND lease_expires_at>clock_timestamp() AND (expires_at IS NULL OR expires_at>clock_timestamp())",
            [claim.id, claim.generation, claim.owner],
          )
        ).rowCount === 1,
    );
    if (!current) return 'stale';
    const id = (await publisher.send(claim)) ?? (await publisher.retained(claim));
    if (!id) return 'uncertain';
    return (await finishOutbox(db, claim, id)) ? 'dispatched' : 'stale';
  } catch {
    return 'uncertain';
  }
}
export function queuePublisher(queue: Queue, name: string): Publisher {
  return {
    send: (claim) => queue.send(name, OutboxV1.parse(claim.payload), claim.id),
    retained: async (claim) => {
      const job = await queue.find(name, claim.id);
      if (!job || !['created', 'retry', 'active', 'completed'].includes(job.state)) return null;
      const data = OutboxV1.safeParse(job.data);
      return data.success && JSON.stringify(data.data) === JSON.stringify(claim.payload)
        ? job.id
        : null;
    },
  };
}
