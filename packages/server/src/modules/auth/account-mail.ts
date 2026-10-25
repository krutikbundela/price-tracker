import { randomUUID, randomInt } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { AccountMailBody } from './crypto-body.js';
import { AccountMailPolicy, mailResourceKey } from './mail-policy.js';
import type { MailTransport, MailOutcome } from './mail-transport.js';
import {
  mailTime,
  mailNow,
  lockMail,
  mailEligibility,
  mailEnvelope,
  sameEnvelope,
  terminalMail,
  deferMail,
  type MailRow,
  type MailAttempt,
} from './mail-store.js';
import { maintainAccountMail } from './mail-maintenance.js';

export type MailDispatchResult = {
  status:
    | 'disabled'
    | 'not_due'
    | 'busy'
    | 'skipped'
    | 'deferred'
    | 'provider_accepted'
    | 'failed'
    | 'expired'
    | 'uncertain'
    | 'unavailable';
};
interface Route {
  id: string;
  policy_version: string;
  window_kind: string;
  window_seconds: number | null;
  limit_units: string | null;
  enabled: boolean;
  next_not_before: Date | null;
  updated_at: Date;
}
interface Slot {
  slot_number: number;
  operation_id: string | null;
  claim_generation: string;
  lease_expires_at: Date | null;
  operation_deadline: Date | null;
  recovery_not_before: Date | null;
}
interface Authorization {
  row: MailRow;
  attemptId: string;
  number: number;
  resourceId: string;
  slot: number;
  resourceGeneration: string;
  startDeadline: Date;
  sendDeadline: Date;
  monotonicStart: number;
}
type Authorized = { status: 'authorized'; value: Authorization } | MailDispatchResult;
const safeOutcome = z
  .strictObject({
    outcome: z.enum([
      'provider_accepted',
      'definite_non_submission',
      'temporary_rejection',
      'permanent_rejection',
      'uncertain',
    ]),
    reason: z.enum([
      'smtp_accepted',
      'not_submitted',
      'temporary_rejection',
      'recipient_rejected',
      'configuration_rejected',
      'deadline',
      'aborted',
    ]),
    providerNotBefore: z.date().optional(),
  })
  .refine((value) => {
    const reasons: Record<MailOutcome['outcome'], readonly MailOutcome['reason'][]> = {
      provider_accepted: ['smtp_accepted'],
      definite_non_submission: ['not_submitted', 'deadline', 'aborted'],
      temporary_rejection: ['temporary_rejection'],
      permanent_rejection: ['recipient_rejected', 'configuration_rejected'],
      uncertain: ['deadline', 'aborted'],
    };
    return (
      reasons[value.outcome].includes(value.reason) &&
      (!value.providerNotBefore ||
        !['provider_accepted', 'permanent_rejection'].includes(value.outcome))
    );
  });
const no = (): MailDispatchResult => ({ status: 'unavailable' });

// Every method is explicit: no import-time resources or dispatch timers. Only this
// worker-owned service may turn a stable ID into one bounded transport operation.
export class AccountMailService {
  #db: Database;
  #crypto: AuthCrypto;
  #policy: AccountMailPolicy;
  #transport: MailTransport;
  #instance: string;
  #jitter: (base: number) => number;
  #closing = false;
  #active = new Set<Promise<MailDispatchResult>>();
  #controllers = new Set<AbortController>();
  constructor(input: {
    db: Database;
    crypto: AuthCrypto;
    policy: AccountMailPolicy;
    transport: MailTransport;
    instance?: string;
    jitter?: (base: number) => number;
  }) {
    if (
      input.db.config.role !== 'worker' ||
      !input.policy.matches(input.db.config) ||
      (input.transport.kind === 'synthetic' && input.db.config.environment !== 'test')
    )
      throw new Error('Account-mail composition unavailable');
    this.#db = input.db;
    this.#crypto = input.crypto;
    this.#policy = input.policy;
    this.#transport = input.transport;
    this.#instance = Id.parse(input.instance ?? randomUUID());
    this.#jitter = input.jitter ?? ((base) => randomInt(0, Math.floor(base / 5) + 1));
  }
  dispatch(id: string, signal?: AbortSignal): Promise<MailDispatchResult> {
    assertOutsideTransaction();
    Id.parse(id);
    if (this.#closing || signal?.aborted) return Promise.resolve(no());
    if (!this.#policy.value.enabled) return Promise.resolve({ status: 'disabled' });
    // Process-local cap is only a resource bound; the authoritative two-slot limit
    // and quotas are shared in PG and survive replicas and restarts.
    if (this.#active.size >= 2) return Promise.resolve({ status: 'busy' });
    const controller = new AbortController(),
      abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    this.#controllers.add(controller);
    const operation = this.#dispatch(id, controller)
      .catch(no)
      .finally(() => {
        this.#active.delete(operation);
        this.#controllers.delete(controller);
        signal?.removeEventListener('abort', abort);
      });
    this.#active.add(operation);
    return operation;
  }
  get availableSlots(): number {
    return Math.max(0, 2 - this.#active.size);
  }
  async #claim(id: string, signal: AbortSignal): Promise<MailRow | MailDispatchResult> {
    return this.#db.transaction(async (tx) => {
      await this.#crypto.lockSelection(tx, ['account_mail']);
      const locked = await lockMail(tx, id);
      if (!locked) return { status: 'skipped' };
      const { context, row } = locked,
        now = await mailNow(tx);
      if (signal.aborted || this.#closing) throw new Error('Mail draining');
      if (
        row.terminal_at !== null ||
        ['provider_accepted', 'failed', 'cancelled', 'expired'].includes(row.state)
      ) {
        if (row.payload_ciphertext !== null)
          await terminalMail(
            tx,
            row,
            row.state === 'uncertain'
              ? 'uncertain'
              : row.state === 'provider_accepted'
                ? 'provider_accepted'
                : row.state === 'expired'
                  ? 'expired'
                  : row.state === 'cancelled'
                    ? 'cancelled'
                    : 'failed',
            'terminal_cleanup',
            now,
          );
        return { status: 'skipped' };
      }
      const eligible = mailEligibility(context, row, now);
      if (eligible !== 'eligible') {
        if (eligible === 'expired')
          await tx.client.query('SELECT app.auth_mail_expire_proof($1)', [id]);
        await terminalMail(
          tx,
          row,
          eligible === 'expired' ? 'expired' : 'cancelled',
          eligible === 'expired' ? 'proof_expired' : 'proof_no_longer_current',
          now,
        );
        return { status: eligible === 'expired' ? 'expired' : 'skipped' };
      }
      if (mailTime(row.expires_at) - mailTime(now) < 60000) {
        await terminalMail(tx, row, 'expired', 'insufficient_usable_lifetime', now);
        return { status: 'expired' };
      }
      if (mailTime(row.not_before) > mailTime(now)) return { status: 'not_due' };
      if (
        row.claim_owner !== null &&
        row.lease_expires_at !== null &&
        mailTime(row.lease_expires_at) > mailTime(now)
      )
        return { status: 'busy' };
      // Reclaim only this delivery's prior attempt after its saved deadline+grace.
      const attempts = await tx.client.query<MailAttempt>(
        'SELECT * FROM app.account_message_attempts WHERE delivery_id=$1 ORDER BY attempt_number LIMIT 4 FOR UPDATE',
        [id],
      );
      if (attempts.rows.length > 3) throw new Error('Unbounded account-mail attempts');
      let recovered: MailAttempt | undefined, retryAt: Date | undefined;
      for (const attempt of attempts.rows)
        if (attempt.outcome === 'authorized') {
          if (mailTime(attempt.send_deadline) + 5000 > mailTime(now)) return { status: 'busy' };
          recovered = attempt;
          if (attempt.attempt_number < 3) {
            const base = attempt.attempt_number === 1 ? 30000 : 60000,
              jitter = this.#jitter(base);
            if (!Number.isInteger(jitter) || jitter < 0 || jitter > base / 5)
              throw new Error('Mail retry jitter unavailable');
            retryAt = new Date(mailTime(now) + base + jitter);
          }
          await tx.client.query(
            "UPDATE app.account_message_attempts SET outcome=$2,finished_at=$3,reason_code='recovered_unconfirmed_attempt',retry_not_before=$4 WHERE id=$1 AND outcome='authorized'",
            [
              attempt.id,
              attempt.started_at === null ? 'definite_non_submission' : 'uncertain',
              now,
              retryAt ?? null,
            ],
          );
        }
      if (row.attempt_count >= 3) {
        const state = attempts.rows.some(
          (a) => a.outcome === 'uncertain' || (a.outcome === 'authorized' && a.started_at !== null),
        )
          ? 'uncertain'
          : 'failed';
        await terminalMail(tx, row, state, 'attempts_exhausted', now);
        return { status: state };
      }
      if (recovered && retryAt)
        return {
          status: await deferMail(
            tx,
            row,
            retryAt,
            'mail_claim_recovered',
            now,
            recovered.started_at === null ? 'deferred' : 'uncertain',
          ),
        };
      const updated = await tx.client.query<MailRow>(
        `UPDATE app.account_message_deliveries SET state='in_progress',claim_generation=claim_generation+1,claim_owner=$2,lease_expires_at=$3::timestamptz+interval '45 seconds',heartbeat_at=$3,revision=revision+1,updated_at=$3 WHERE id=$1 RETURNING *`,
        [id, this.#instance, now],
      );
      const current = updated.rows[0];
      if (!current) throw new Error('Missing mail claim');
      return current;
    });
  }
  async #route(tx: Transaction): Promise<Route> {
    const route = (
        await tx.client.query<Route>(
          "SELECT id,policy_version,window_kind,window_seconds,limit_units::text,enabled,next_not_before,updated_at FROM app.resource_admission_state WHERE resource_kind='smtp' AND resource_key=$1 FOR UPDATE",
          [mailResourceKey],
        )
      ).rows[0],
      p = this.#policy.value;
    if (
      !route ||
      route.policy_version !== p.policyVersion ||
      route.window_kind !== 'rolling' ||
      route.window_seconds !== p.windowSeconds ||
      route.limit_units !== String(p.limitUnits)
    )
      throw new Error('Mail route policy unavailable');
    return route;
  }
  async #authorize(
    claim: MailRow,
    body: z.infer<typeof AccountMailBody>,
    signal: AbortSignal,
  ): Promise<Authorized> {
    const monotonicStart = performance.now();
    return this.#db.transaction(async (tx) => {
      await this.#crypto.lockSelection(tx, ['account_mail']);
      const locked = await lockMail(tx, claim.id);
      if (!locked) return { status: 'skipped' };
      const { context, row } = locked;
      let now = await mailNow(tx);
      if (signal.aborted || this.#closing) throw new Error('Mail draining');
      if (
        row.state !== 'in_progress' ||
        row.claim_owner !== this.#instance ||
        row.claim_generation !== claim.claim_generation ||
        !row.lease_expires_at ||
        mailTime(row.lease_expires_at) <= mailTime(now)
      )
        return { status: 'busy' };
      if (
        mailEligibility(context, row, now) !== 'eligible' ||
        !sameEnvelope(row, claim) ||
        body.email !== context.email_address ||
        body.purpose !== row.purpose ||
        body.messageIdentity !== row.message_identity ||
        body.expiresAt !== row.expires_at.toISOString()
      ) {
        await terminalMail(tx, row, 'cancelled', 'proof_no_longer_current', now);
        return { status: 'skipped' };
      }
      const route = await this.#route(tx);
      const slots = (
        await tx.client.query<Slot>(
          'SELECT * FROM app.resource_permits WHERE resource_state_id=$1 ORDER BY slot_number FOR UPDATE',
          [route.id],
        )
      ).rows;
      now = await mailNow(tx);
      if (mailTime(now) < mailTime(route.updated_at)) throw new Error('Mail clock unavailable');
      if (slots.length !== 2 || slots.map((s) => s.slot_number).join(',') !== '1,2')
        throw new Error('Mail slot pool unavailable');
      if (mailTime(row.expires_at) - mailTime(now) < 60000) {
        await terminalMail(tx, row, 'expired', 'insufficient_usable_lifetime', now);
        return { status: 'expired' };
      }
      if (!route.enabled) {
        const deferred = await deferMail(
          tx,
          row,
          new Date(mailTime(now) + 60000),
          'mail_route_disabled',
          now,
        );
        return { status: deferred === 'expired' ? 'expired' : 'disabled' };
      }
      if (route.next_not_before && mailTime(route.next_not_before) > mailTime(now))
        return {
          status: await deferMail(tx, row, route.next_not_before, 'mail_route_delayed', now),
        };
      const reservations = (
        await tx.client.query<{ units: string; reserved_at: Date; counts_until: Date }>(
          "SELECT units::text,reserved_at,counts_until FROM app.quota_reservations WHERE resource_state_id=$1 AND state='spent' AND counts_until>$2 ORDER BY reserved_at,id LIMIT 10001",
          [route.id, now],
        )
      ).rows;
      if (
        reservations.length > 10000 ||
        reservations.some((r) => mailTime(r.reserved_at) > mailTime(now))
      )
        throw new Error('Mail quota history unavailable');
      const used = reservations.reduce((n, r) => n + BigInt(r.units), 0n);
      if (used >= BigInt(this.#policy.value.limitUnits)) {
        const next = new Date(Math.min(...reservations.map((r) => mailTime(r.counts_until))));
        await tx.client.query(
          'UPDATE app.resource_admission_state SET next_not_before=$2,updated_at=$3,revision=revision+1 WHERE id=$1',
          [route.id, next, now],
        );
        return { status: await deferMail(tx, row, next, 'mail_quota_delayed', now) };
      }
      // Never silently reclaim another owner's permit. Maintenance first records
      // that delivery's uncertainty under its own account/challenge locks.
      const slot = slots.find((s) => s.operation_id === null);
      if (!slot) {
        const next = new Date(
          Math.max(
            mailTime(now) + 1000,
            Math.min(
              ...slots.map((s) =>
                Math.max(
                  s.lease_expires_at ? mailTime(s.lease_expires_at) : 0,
                  s.recovery_not_before ? mailTime(s.recovery_not_before) : 0,
                ),
              ),
            ),
          ),
        );
        return { status: await deferMail(tx, row, next, 'mail_concurrency_delayed', now) };
      }
      if (row.attempt_count >= 3) throw new Error('Mail attempt ceiling');
      const attemptId = randomUUID(),
        number = row.attempt_count + 1,
        resourceGeneration = (BigInt(slot.claim_generation) + 1n).toString(),
        startDeadline = new Date(mailTime(now) + 2000),
        sendDeadline = new Date(mailTime(now) + 20000);
      await tx.client.query(
        "INSERT INTO app.account_message_attempts(id,user_id,delivery_id,attempt_number,claim_generation,authorized_at,start_deadline,send_deadline,outcome) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'authorized')",
        [
          attemptId,
          row.user_id,
          row.id,
          number,
          row.claim_generation,
          now,
          startDeadline,
          sendDeadline,
        ],
      );
      await tx.client.query(
        'UPDATE app.resource_permits SET operation_id=$3,claim_generation=$4,lease_expires_at=$5,operation_deadline=$6,recovery_not_before=$7 WHERE resource_state_id=$1 AND slot_number=$2',
        [
          route.id,
          slot.slot_number,
          row.id,
          resourceGeneration,
          new Date(mailTime(now) + 45000),
          sendDeadline,
          new Date(mailTime(sendDeadline) + 5000),
        ],
      );
      await tx.client.query(
        'INSERT INTO app.quota_reservations(id,resource_state_id,operation_id,attempt_id,request_index,units,reserved_at,counts_until,transmission_deadline) VALUES($1,$2,$3,$4,1,1,$5,$6,$7)',
        [
          randomUUID(),
          route.id,
          row.id,
          attemptId,
          now,
          new Date(mailTime(now) + this.#policy.value.windowSeconds * 1000),
          sendDeadline,
        ],
      );
      await tx.client.query(
        'UPDATE app.resource_admission_state SET next_not_before=NULL,updated_at=$2,revision=revision+1 WHERE id=$1',
        [route.id, now],
      );
      await tx.client.query(
        'UPDATE app.account_message_deliveries SET attempt_count=$2,updated_at=$3,revision=revision+1 WHERE id=$1',
        [row.id, number, now],
      );
      if (signal.aborted || this.#closing) throw new Error('Mail draining');
      return {
        status: 'authorized',
        value: {
          row,
          attemptId,
          number,
          resourceId: route.id,
          slot: slot.slot_number,
          resourceGeneration,
          startDeadline,
          sendDeadline,
          monotonicStart,
        },
      };
    });
  }
  async #start(auth: Authorization): Promise<boolean> {
    return this.#db.connection(
      async (client) =>
        (
          await client.query(
            `UPDATE app.account_message_attempts a SET started_at=clock_timestamp() WHERE a.id=$1 AND a.outcome='authorized' AND a.started_at IS NULL AND a.claim_generation=$2 AND a.start_deadline>clock_timestamp()
  AND EXISTS(SELECT 1 FROM app.account_message_deliveries d WHERE d.id=a.delivery_id AND d.state='in_progress' AND d.claim_owner=$3 AND d.claim_generation=a.claim_generation AND d.lease_expires_at>clock_timestamp() AND d.expires_at>=clock_timestamp()+interval '60 seconds')
  AND EXISTS(SELECT 1 FROM app.resource_permits p WHERE p.resource_state_id=$4 AND p.slot_number=$5 AND p.operation_id=a.delivery_id AND p.claim_generation=$6 AND p.operation_deadline>clock_timestamp()) RETURNING a.id`,
            [
              auth.attemptId,
              auth.row.claim_generation,
              this.#instance,
              auth.resourceId,
              auth.slot,
              auth.resourceGeneration,
            ],
          )
        ).rowCount === 1,
    );
  }
  async #heartbeat(auth: Authorization): Promise<void> {
    const ok = await this.#db.connection(
      async (client) =>
        (
          await client.query(
            "UPDATE app.account_message_deliveries SET heartbeat_at=clock_timestamp(),lease_expires_at=clock_timestamp()+interval '45 seconds' WHERE id=$1 AND state='in_progress' AND claim_generation=$2 AND claim_owner=$3 AND lease_expires_at>clock_timestamp() RETURNING id",
            [auth.row.id, auth.row.claim_generation, this.#instance],
          )
        ).rowCount === 1,
    );
    if (!ok) throw new Error('Mail heartbeat fenced');
  }
  async #finish(auth: Authorization, result: MailOutcome): Promise<MailDispatchResult> {
    return this.#db.transaction(async (tx) => {
      const locked = await lockMail(tx, auth.row.id);
      if (!locked) return { status: 'skipped' };
      const { row } = locked,
        now = await mailNow(tx),
        route = await this.#route(tx);
      if (mailTime(now) < mailTime(auth.sendDeadline) - 20000)
        throw new Error('Mail completion clock unavailable');
      const attempt = (
        await tx.client.query<MailAttempt>(
          'SELECT * FROM app.account_message_attempts WHERE id=$1 AND delivery_id=$2 FOR UPDATE',
          [auth.attemptId, row.id],
        )
      ).rows[0];
      if (
        !attempt ||
        attempt.claim_generation !== auth.row.claim_generation ||
        attempt.outcome !== 'authorized'
      )
        return { status: 'skipped' };
      let next: Date | null = null;
      if (
        ['uncertain', 'temporary_rejection', 'definite_non_submission'].includes(result.outcome) &&
        auth.number < 3
      ) {
        const base = auth.number === 1 ? 30000 : 60000,
          jitter = this.#jitter(base);
        if (!Number.isInteger(jitter) || jitter < 0 || jitter > base / 5)
          throw new Error('Mail retry jitter unavailable');
        next = new Date(
          Math.max(
            mailTime(now) + base + jitter,
            result.providerNotBefore ? mailTime(result.providerNotBefore) : 0,
            result.outcome === 'uncertain' ? mailTime(auth.sendDeadline) + 5000 : 0,
          ),
        );
      }
      await tx.client.query(
        "UPDATE app.account_message_attempts SET outcome=$2,finished_at=$3,retry_not_before=$4,reason_code=$5 WHERE id=$1 AND outcome='authorized'",
        [attempt.id, result.outcome, now, next, result.reason],
      );
      if (result.reason === 'configuration_rejected')
        await tx.client.query('SELECT app.auth_mail_disable_route($1)', [route.id]);
      // Known completion can release its own slot. Uncertainty preserves the saved
      // deadline/grace and a conditional permit generation until reconciliation.
      if (result.outcome === 'uncertain')
        await tx.client.query(
          'UPDATE app.resource_permits SET lease_expires_at=recovery_not_before WHERE resource_state_id=$1 AND slot_number=$2 AND operation_id=$3 AND claim_generation=$4',
          [auth.resourceId, auth.slot, row.id, auth.resourceGeneration],
        );
      else
        await tx.client.query(
          'UPDATE app.resource_permits SET operation_id=NULL,lease_expires_at=NULL,operation_deadline=NULL,recovery_not_before=NULL WHERE resource_state_id=$1 AND slot_number=$2 AND operation_id=$3 AND claim_generation=$4',
          [auth.resourceId, auth.slot, row.id, auth.resourceGeneration],
        );
      if (
        row.claim_owner !== this.#instance ||
        row.claim_generation !== auth.row.claim_generation ||
        row.state !== 'in_progress'
      )
        return { status: 'skipped' };
      if (result.outcome === 'provider_accepted') {
        await terminalMail(tx, row, 'provider_accepted', result.reason, now);
        return { status: 'provider_accepted' };
      }
      if (result.outcome === 'permanent_rejection') {
        await terminalMail(tx, row, 'failed', result.reason, now);
        return { status: 'failed' };
      }
      if (next)
        return {
          status: await deferMail(
            tx,
            row,
            next,
            result.reason,
            now,
            result.outcome === 'uncertain' ? 'uncertain' : 'deferred',
          ),
        };
      await terminalMail(
        tx,
        row,
        result.outcome === 'uncertain' ? 'uncertain' : 'failed',
        'attempts_exhausted',
        now,
      );
      return { status: result.outcome === 'uncertain' ? 'uncertain' : 'failed' };
    });
  }
  async #dispatch(id: string, controller: AbortController): Promise<MailDispatchResult> {
    const claimed = await this.#claim(id, controller.signal);
    if ('status' in claimed) return claimed;
    const opened = AccountMailBody.parse(
      await this.#crypto.open(
        {
          purpose: 'account_mail',
          ownerId: claimed.user_id,
          recordId: claimed.id,
          envelopeRevision: mailEnvelope(claimed).envelopeRevision,
        },
        mailEnvelope(claimed),
      ),
    );
    if (controller.signal.aborted || this.#closing) return no();
    const authorized = await this.#authorize(claimed, opened, controller.signal);
    if (authorized.status !== 'authorized') return authorized;
    const auth = authorized.value;
    if (
      controller.signal.aborted ||
      this.#closing ||
      performance.now() - auth.monotonicStart >= 2000 ||
      !(await this.#start(auth)) ||
      performance.now() - auth.monotonicStart >= 2000
    )
      return this.#finish(auth, { outcome: 'definite_non_submission', reason: 'not_submitted' });
    let heartbeat: ReturnType<typeof setTimeout> | undefined,
      deadline: ReturnType<typeof setTimeout> | undefined,
      running = true;
    const beat = () => {
      if (!running) return;
      heartbeat = setTimeout(() => {
        if (!running) return;
        this.#heartbeat(auth).then(
          () => {
            if (running && !controller.signal.aborted) beat();
          },
          () => {
            if (running) controller.abort();
          },
        );
      }, 10000);
    };
    beat();
    let outcome: MailOutcome;
    try {
      const timeoutMs = Math.max(1, Math.floor(20000 - (performance.now() - auth.monotonicStart)));
      outcome = await new Promise<MailOutcome>((resolve) => {
        let settled = false;
        const complete = (value: MailOutcome) => {
          if (settled) return;
          settled = true;
          controller.signal.removeEventListener('abort', abort);
          resolve(value);
        };
        const abort = () => complete({ outcome: 'uncertain', reason: 'aborted' });
        controller.signal.addEventListener('abort', abort, { once: true });
        deadline = setTimeout(() => {
          complete({ outcome: 'uncertain', reason: 'deadline' });
          controller.abort();
        }, timeoutMs);
        if (controller.signal.aborted) {
          abort();
          return;
        }
        assertOutsideTransaction();
        Promise.resolve()
          .then(() => {
            const elapsed = performance.now() - auth.monotonicStart;
            if (
              controller.signal.aborted ||
              elapsed >= 2000 ||
              mailTime(auth.row.expires_at) - mailTime(auth.sendDeadline) + 20000 - elapsed < 60000
            )
              return { outcome: 'definite_non_submission', reason: 'not_submitted' } as const;
            return this.#transport.send(Object.freeze(opened), {
              signal: controller.signal,
              timeoutMs: Math.max(1, Math.floor(20000 - elapsed)),
            });
          })
          .then(
            (value) => {
              if (performance.now() - auth.monotonicStart >= 20000) {
                complete({ outcome: 'uncertain', reason: 'deadline' });
                controller.abort();
                return;
              }
              const parsed = safeOutcome.safeParse(value);
              complete(
                parsed.success
                  ? {
                      outcome: parsed.data.outcome,
                      reason: parsed.data.reason,
                      ...(parsed.data.providerNotBefore === undefined
                        ? {}
                        : { providerNotBefore: new Date(parsed.data.providerNotBefore.getTime()) }),
                    }
                  : { outcome: 'uncertain', reason: 'deadline' },
              );
            },
            () => complete({ outcome: 'uncertain', reason: 'deadline' }),
          );
      });
    } finally {
      running = false;
      if (heartbeat) clearTimeout(heartbeat);
      if (deadline) clearTimeout(deadline);
    }
    return this.#finish(auth, outcome);
  }
  async maintain(limit = 20): Promise<number> {
    assertOutsideTransaction();
    z.int().min(1).max(20).parse(limit);
    if (this.#closing) return 0;
    return maintainAccountMail(this.#db, limit, this.#jitter);
  }
  async close(): Promise<void> {
    this.#closing = true;
    for (const controller of this.#controllers) controller.abort();
    await Promise.allSettled([...this.#active]);
  }
  toJSON(): never {
    throw new Error('Account-mail service is not serializable');
  }
}
