import { randomUUID, createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { QueryResultRow, QueryResult } from 'pg';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import {
  scopePurpose,
  decideBudget,
  BudgetUnavailable,
  type BudgetPolicy,
} from './abuse-policy.js';

export type BudgetSubject =
  | {
      readonly policy: BudgetPolicy;
      readonly value: string;
      readonly recordId: string | null;
      readonly sourceAdmissionId?: never;
    }
  | {
      readonly policy: BudgetPolicy;
      readonly sourceAdmissionId: string;
      readonly recordId: null;
      readonly value?: never;
    };
export type AdmissionOutcome =
  | { status: 'admitted' }
  | { status: 'limited'; retryAfterSeconds: number }
  | { status: 'unavailable' };
export type StoredAdmissionOutcome =
  | { status: 'admitted'; admittedAt: Date; admissionId: string }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
interface Alias {
  keyId: string;
  digest: Buffer;
}
interface Work {
  subject: BudgetSubject;
  aliases: readonly Alias[];
  bucket: string;
}
interface BucketRow extends QueryResultRow {
  id: string;
  policy_key: string;
  scope_kind: string;
  scope_record_id: string | null;
  window_seconds: number;
  limit_count: number;
  blocked_until: Date | null;
  last_activity_at: Date;
}
interface EventRow extends QueryResultRow {
  id: string;
  bucket_id: string;
  admission_id: string;
  operation: string;
  admitted_at: Date;
  expires_at: Date;
  units: number;
}
interface AliasRow extends QueryResultRow {
  policy_key: string;
  scope_kind: string;
  key_id: string;
  fingerprint: Buffer;
  bucket_id: string;
}
class Denied extends Error {
  constructor(readonly seconds: number) {
    super('Security admission limited');
  }
}
class RetryLookup extends Error {}
const timestamp = (value: Date): number => {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) throw new BudgetUnavailable();
  return value.getTime();
};
function aliasLock(subject: BudgetSubject, alias: Alias): bigint {
  return createHash('sha256')
    .update(
      JSON.stringify([
        'pt.auth-budget-lock.v1',
        subject.policy.key,
        subject.policy.scope,
        alias.keyId,
        alias.digest.toString('hex'),
      ]),
    )
    .digest()
    .readBigInt64BE();
}
export class AbuseStore {
  constructor(
    private readonly db: Database,
    private readonly crypto: AuthCrypto,
  ) {}
  async reserve(
    operation: string,
    subjects: readonly BudgetSubject[],
  ): Promise<StoredAdmissionOutcome> {
    assertOutsideTransaction();
    if (
      subjects.length < 1 ||
      subjects.length > 4 ||
      new Set(subjects.map((value) => value.policy.key)).size !== subjects.length
    )
      return { status: 'unavailable' };
    const admission = randomUUID(),
      deadline = performance.now() + 2000;
    try {
      const work: Work[] = subjects.map((subject) => ({
        subject,
        bucket: '',
        aliases:
          subject.sourceAdmissionId === undefined
            ? this.crypto.fingerprints(
                scopePurpose[subject.policy.scope],
                {
                  ownerId: subject.policy.scope === 'account' ? subject.recordId : null,
                  recordId: subject.policy.scope === 'session' ? subject.recordId : null,
                  securityEpoch: null,
                  revision: null,
                  transport: null,
                  context: subject.policy.key,
                },
                subject.value,
              )
            : [],
      }));
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await this.db.transaction(async (transaction) => {
            const q = async <T extends QueryResultRow = QueryResultRow>(
              text: string,
              values: unknown[] = [],
            ): Promise<QueryResult<T>> => {
              const remaining = Math.floor(deadline - performance.now());
              if (remaining <= 0) throw new BudgetUnavailable();
              await transaction.client.query("SELECT set_config('statement_timeout',$1,true)", [
                String(remaining),
              ]);
              return transaction.client.query<T>(text, values);
            };
            await q('SELECT 1');
            const purposes = [
              ...new Set(subjects.map((value) => scopePurpose[value.policy.scope])),
            ];
            await this.crypto.lockSelection(transaction, purposes);
            const locks = [
              ...new Set(
                work.flatMap((value) =>
                  value.aliases.map((alias) => aliasLock(value.subject, alias)),
                ),
              ),
            ].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
            for (const lock of locks)
              await q('SELECT pg_advisory_xact_lock($1::bigint)', [lock.toString()]);
            const initialNow = (
              await q<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
            ).rows[0]?.now;
            if (!initialNow) throw new BudgetUnavailable();
            const referencedBuckets = async (item: Work): Promise<string[]> => {
              if (
                !item.subject.sourceAdmissionId ||
                item.subject.policy.scope !== 'email' ||
                item.subject.recordId !== null
              )
                throw new BudgetUnavailable();
              const rows = await q<{ bucket_id: string }>(
                `SELECT DISTINCT e.bucket_id FROM app.auth_attempt_events e
                JOIN app.auth_attempt_buckets b ON b.id=e.bucket_id WHERE e.admission_id=$1::uuid AND e.operation='message'
                AND b.policy_key=$2 AND b.scope_kind='email' AND e.admitted_at>$3::timestamptz-interval '600 seconds'
                ORDER BY e.bucket_id LIMIT 3`,
                [item.subject.sourceAdmissionId, item.subject.policy.key, initialNow],
              );
              if (rows.rows.length < 1 || rows.rows.length > 2) throw new BudgetUnavailable();
              return rows.rows.map((row) => row.bucket_id);
            };
            // Nonexistent aliases are serialized by the same purpose/key/digest locks.
            const groups = new Map<Work, string[]>();
            for (const item of work) {
              if (item.subject.sourceAdmissionId !== undefined) {
                groups.set(item, await referencedBuckets(item));
                continue;
              }
              const found: string[] = [];
              for (const alias of item.aliases) {
                const result = await q<{ bucket_id: string }>(
                  `SELECT bucket_id FROM app.auth_bucket_aliases
                WHERE policy_key=$1 AND scope_kind=$2 AND key_id=$3 AND fingerprint=$4`,
                  [item.subject.policy.key, item.subject.policy.scope, alias.keyId, alias.digest],
                );
                if (result.rows[0]) found.push(result.rows[0].bucket_id);
              }
              const ids = [...new Set(found)].sort();
              if (!ids.length) {
                const id = randomUUID();
                await q(
                  `INSERT INTO app.auth_attempt_buckets(id,policy_key,scope_kind,scope_record_id,window_seconds,limit_count,last_activity_at)
                VALUES($1,$2,$3,$4,$5,$6,$7)`,
                  [
                    id,
                    item.subject.policy.key,
                    item.subject.policy.scope,
                    item.subject.recordId,
                    item.subject.policy.seconds,
                    item.subject.policy.limit,
                    initialNow,
                  ],
                );
                ids.push(id);
              }
              groups.set(item, ids);
            }
            const allIds = [...new Set([...groups.values()].flat())].sort();
            const locked = await q<BucketRow>(
              `SELECT id,policy_key,scope_kind,scope_record_id,window_seconds,limit_count,blocked_until,last_activity_at
            FROM app.auth_attempt_buckets WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE`,
              [allIds],
            );
            if (locked.rows.length !== allIds.length) throw new RetryLookup();
            const byId = new Map(locked.rows.map((row) => [row.id, row]));
            const freshNow = (
              await q<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
            ).rows[0]?.now;
            if (!freshNow) throw new BudgetUnavailable();
            const now = new Date(
              Math.max(
                timestamp(freshNow),
                ...locked.rows.map((row) => timestamp(row.last_activity_at)),
              ),
            );
            let retryAfter = 0;
            for (const item of work) {
              const ids = groups.get(item);
              if (!ids?.length) throw new BudgetUnavailable();
              for (const id of ids) {
                const row = byId.get(id);
                if (
                  !row ||
                  row.policy_key !== item.subject.policy.key ||
                  row.scope_kind !== item.subject.policy.scope ||
                  row.scope_record_id !== item.subject.recordId ||
                  row.window_seconds !== item.subject.policy.seconds ||
                  row.limit_count !== item.subject.policy.limit
                )
                  throw new BudgetUnavailable();
              }
              // A concurrent merge may have moved an alias while this row lock waited.
              if (item.subject.sourceAdmissionId !== undefined) {
                const latest = await referencedBuckets(item);
                if (latest.length !== ids.length || latest.some((id, index) => id !== ids[index]))
                  throw new RetryLookup();
              }
              for (const alias of item.aliases) {
                const current = (
                  await q<{ bucket_id: string }>(
                    `SELECT bucket_id FROM app.auth_bucket_aliases
                WHERE policy_key=$1 AND scope_kind=$2 AND key_id=$3 AND fingerprint=$4`,
                    [item.subject.policy.key, item.subject.policy.scope, alias.keyId, alias.digest],
                  )
                ).rows[0];
                if (current && !ids.includes(current.bucket_id)) throw new RetryLookup();
              }
              item.bucket = ids[0] ?? '';
              const events = await q<EventRow>(
                `SELECT id,bucket_id,admission_id,operation,admitted_at,expires_at,units
              FROM app.auth_attempt_events WHERE bucket_id=ANY($1::uuid[]) AND
              (expires_at>$2 OR (operation='message' AND admitted_at>$2::timestamptz-interval '600 seconds'))
              ORDER BY admitted_at,id LIMIT 10001 FOR UPDATE`,
                [ids, now],
              );
              if (events.rows.length > 10000) throw new BudgetUnavailable();
              const unique = new Map<string, EventRow>();
              for (const event of events.rows) {
                const previous = unique.get(event.admission_id);
                if (previous) {
                  // Only genuinely identical admitted facts can be deduplicated.
                  if (
                    previous.operation !== event.operation ||
                    previous.units !== event.units ||
                    timestamp(previous.admitted_at) !== timestamp(event.admitted_at) ||
                    timestamp(previous.expires_at) !== timestamp(event.expires_at)
                  )
                    throw new BudgetUnavailable();
                  await q('DELETE FROM app.auth_attempt_events WHERE id=$1', [event.id]);
                } else unique.set(event.admission_id, event);
              }
              const blocked = Math.max(
                ...ids.map((id) => byId.get(id)?.blocked_until?.getTime() ?? 0),
              );
              const decision = decideBudget(
                item.subject.policy,
                now,
                [...unique.values()].map((row) => ({
                  admittedAt: row.admitted_at,
                  expiresAt: row.expires_at,
                  units: row.units,
                })),
                blocked ? new Date(blocked) : null,
              );
              if (!decision.allowed) retryAfter = Math.max(retryAfter, decision.retryAfterSeconds);
              if (ids.length > 1) {
                const aliases = await q<AliasRow>(
                  `SELECT policy_key,scope_kind,key_id,fingerprint,bucket_id FROM app.auth_bucket_aliases
                WHERE bucket_id=ANY($1::uuid[]) ORDER BY policy_key,scope_kind,key_id,fingerprint LIMIT 65 FOR UPDATE`,
                  [ids],
                );
                if (
                  aliases.rows.length > 64 ||
                  aliases.rows.some(
                    (row) =>
                      row.policy_key !== item.subject.policy.key ||
                      row.scope_kind !== item.subject.policy.scope,
                  )
                )
                  throw new BudgetUnavailable();
                // Keep recent issuance references with the canonical bucket even
                // after their60-second spacing expiry. Older facts remain for cleanup.
                for (const event of unique.values())
                  if (event.bucket_id !== item.bucket)
                    await q('UPDATE app.auth_attempt_events SET bucket_id=$1 WHERE id=$2', [
                      item.bucket,
                      event.id,
                    ]);
                await q(
                  'UPDATE app.auth_bucket_aliases SET bucket_id=$1 WHERE bucket_id=ANY($2::uuid[])',
                  [item.bucket, ids],
                );
                await q('UPDATE app.auth_attempt_buckets SET blocked_until=$1 WHERE id=$2', [
                  blocked ? new Date(blocked) : null,
                  item.bucket,
                ]);
              }
              for (const alias of item.aliases)
                await q(
                  `INSERT INTO app.auth_bucket_aliases(policy_key,scope_kind,key_id,fingerprint,bucket_id,created_at)
              VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(policy_key,scope_kind,key_id,fingerprint) DO NOTHING`,
                  [
                    item.subject.policy.key,
                    item.subject.policy.scope,
                    alias.keyId,
                    alias.digest,
                    item.bucket,
                    now,
                  ],
                );
            }
            // Denial rolls back alias creation/merge too; rejected identities cannot
            // create an unbounded set of empty buckets after their network cap.
            if (retryAfter) throw new Denied(retryAfter);
            for (const item of work) {
              await q(
                `INSERT INTO app.auth_attempt_events(id,bucket_id,admission_id,operation,admitted_at,expires_at)
              VALUES($1,$2,$3,$4,$5,$6)`,
                [
                  randomUUID(),
                  item.bucket,
                  admission,
                  operation,
                  now,
                  new Date(now.getTime() + item.subject.policy.seconds * 1000),
                ],
              );
              await q(
                'UPDATE app.auth_attempt_buckets SET last_activity_at=$1,updated_at=$1,revision=revision+1 WHERE id=$2',
                [now, item.bucket],
              );
            }
            return {
              status: 'admitted',
              admittedAt: new Date(now.getTime()),
              admissionId: admission,
            } as const;
          });
        } catch (error) {
          if (error instanceof Denied)
            return { status: 'limited', retryAfterSeconds: error.seconds };
          const code = (error as { code?: string }).code;
          if (error instanceof RetryLookup || code === '40001' || code === '40P01') continue;
          throw error;
        }
      }
    } catch {
      /* No raw identity, fingerprint, credentials or driver error is emitted. */
    }
    return { status: 'unavailable' };
  }
}
