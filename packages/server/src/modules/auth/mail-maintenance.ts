import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { mailResourceKey } from './mail-policy.js';
import {
  lockMail,
  mailNow,
  mailTime,
  mailEligibility,
  terminalMail,
  deferMail,
  wakeMail,
  type MailRow,
  type MailAttempt,
} from './mail-store.js';

// No transport or key material: expiry/erasure must work even when sending is
// disabled, missing SMTP controls or waiting for a retired-key repair.
export async function maintainAccountMail(
  db: Database,
  limit = 20,
  jitter: (base: number) => number = (base) => randomInt(0, Math.floor(base / 5) + 1),
): Promise<number> {
  assertOutsideTransaction();
  z.int().min(1).max(20).parse(limit);
  if (db.config.role !== 'worker') throw new Error('Mail maintenance role unavailable');
  const ids = await db.connection(
    async (client) =>
      (
        await client.query<{ id: string }>(
          `SELECT id FROM (
  (SELECT d.id,c.expires_at AS due,0 AS priority FROM app.auth_challenges c JOIN app.account_message_deliveries d ON d.challenge_id=c.id WHERE c.state='issued' AND c.expires_at<=clock_timestamp() ORDER BY c.expires_at,c.id LIMIT $1)
  UNION ALL (SELECT id,lease_expires_at AS due,3 AS priority FROM app.account_message_deliveries WHERE state='in_progress' AND lease_expires_at<=clock_timestamp() ORDER BY lease_expires_at,id LIMIT $1)
  UNION ALL (SELECT id,not_before AS due,4 AS priority FROM app.account_message_deliveries WHERE state IN ('pending','deferred','uncertain') AND terminal_at IS NULL AND not_before<=clock_timestamp() ORDER BY not_before,id LIMIT $1)
  UNION ALL (SELECT d.id,p.recovery_not_before AS due,2 AS priority FROM app.resource_permits p JOIN app.resource_admission_state r ON r.id=p.resource_state_id JOIN app.account_message_deliveries d ON d.id=p.operation_id WHERE r.resource_kind='smtp' AND r.resource_key=$2 AND p.lease_expires_at<=clock_timestamp() AND p.recovery_not_before<=clock_timestamp() ORDER BY p.recovery_not_before,p.slot_number LIMIT $1)
  UNION ALL (SELECT id,terminal_at AS due,1 AS priority FROM app.account_message_deliveries WHERE terminal_at IS NOT NULL AND payload_ciphertext IS NOT NULL ORDER BY terminal_at,id LIMIT $1)
 ) candidates GROUP BY id ORDER BY min(priority),min(due),id LIMIT $1`,
          [limit, mailResourceKey],
        )
      ).rows,
  );
  for (const { id } of ids)
    await db.transaction(async (tx) => {
      const locked = await lockMail(tx, id);
      if (!locked) return;
      let { row } = locked;
      const now = await mailNow(tx),
        eligibility = mailEligibility(locked.context, row, now);
      if (eligibility === 'expired') {
        await tx.client.query('SELECT app.auth_mail_expire_proof($1)', [id]);
        row =
          (
            await tx.client.query<MailRow>(
              'SELECT * FROM app.account_message_deliveries WHERE id=$1',
              [id],
            )
          ).rows[0] ?? row;
        if (row.terminal_at === null) {
          await terminalMail(tx, row, 'expired', 'proof_expired', now);
          row =
            (
              await tx.client.query<MailRow>(
                'SELECT * FROM app.account_message_deliveries WHERE id=$1',
                [id],
              )
            ).rows[0] ?? row;
        }
      } else if (eligibility === 'invalid' && row.terminal_at === null) {
        await terminalMail(tx, row, 'cancelled', 'proof_no_longer_current', now);
        row =
          (
            await tx.client.query<MailRow>(
              'SELECT * FROM app.account_message_deliveries WHERE id=$1',
              [id],
            )
          ).rows[0] ?? row;
      }
      const route = (
        await tx.client.query<{ id: string; enabled: boolean }>(
          "SELECT id,enabled FROM app.resource_admission_state WHERE resource_kind='smtp' AND resource_key=$1 FOR UPDATE",
          [mailResourceKey],
        )
      ).rows[0];
      const attempts = (
        await tx.client.query<MailAttempt>(
          'SELECT * FROM app.account_message_attempts WHERE delivery_id=$1 ORDER BY attempt_number LIMIT 4 FOR UPDATE',
          [id],
        )
      ).rows;
      if (attempts.length > 3) throw new Error('Unbounded mail reconciliation');
      let recovered: MailAttempt | undefined, retryAt: Date | undefined;
      for (const attempt of attempts)
        if (
          attempt.outcome === 'authorized' &&
          mailTime(attempt.send_deadline) + 5000 <= mailTime(now)
        ) {
          recovered = attempt;
          if (row.terminal_at === null && attempt.attempt_number < 3) {
            const base = attempt.attempt_number === 1 ? 30000 : 60000,
              delay = jitter(base);
            if (!Number.isInteger(delay) || delay < 0 || delay > base / 5)
              throw new Error('Mail retry jitter unavailable');
            retryAt = new Date(mailTime(now) + base + delay);
          }
          await tx.client.query(
            "UPDATE app.account_message_attempts SET outcome=$2,finished_at=$3,retry_not_before=$4,reason_code='recovered_unconfirmed_attempt' WHERE id=$1 AND outcome='authorized'",
            [
              attempt.id,
              attempt.started_at === null ? 'definite_non_submission' : 'uncertain',
              now,
              retryAt ?? null,
            ],
          );
        }
      if (route) {
        const slots = (
          await tx.client.query<{
            slot_number: number;
            claim_generation: string;
            lease_expires_at: Date | null;
            recovery_not_before: Date | null;
          }>(
            'SELECT slot_number,claim_generation::text,lease_expires_at,recovery_not_before FROM app.resource_permits WHERE resource_state_id=$1 AND operation_id=$2 ORDER BY slot_number LIMIT 3 FOR UPDATE',
            [route.id, id],
          )
        ).rows;
        if (slots.length > 2) throw new Error('Mail permit pool unavailable');
        for (const slot of slots)
          if (
            slot.lease_expires_at &&
            slot.recovery_not_before &&
            mailTime(slot.lease_expires_at) <= mailTime(now) &&
            mailTime(slot.recovery_not_before) <= mailTime(now)
          )
            await tx.client.query(
              'UPDATE app.resource_permits SET operation_id=NULL,lease_expires_at=NULL,operation_deadline=NULL,recovery_not_before=NULL WHERE resource_state_id=$1 AND slot_number=$2 AND operation_id=$3 AND claim_generation=$4',
              [route.id, slot.slot_number, id, slot.claim_generation],
            );
      }
      if (row.terminal_at !== null) {
        if (row.payload_ciphertext !== null)
          await terminalMail(
            tx,
            row,
            ['provider_accepted', 'cancelled', 'expired', 'uncertain'].includes(row.state)
              ? (row.state as 'provider_accepted' | 'cancelled' | 'expired' | 'uncertain')
              : 'failed',
            'terminal_cleanup',
            now,
          );
        return;
      }
      if (recovered && row.attempt_count >= 3) {
        await terminalMail(
          tx,
          row,
          recovered.started_at === null ? 'failed' : 'uncertain',
          'attempts_exhausted',
          now,
        );
        return;
      }
      if (recovered && retryAt) {
        await deferMail(
          tx,
          row,
          retryAt,
          'mail_claim_recovered',
          now,
          recovered.started_at === null ? 'deferred' : 'uncertain',
        );
        return;
      }
      if (
        row.state === 'in_progress' &&
        row.lease_expires_at &&
        mailTime(row.lease_expires_at) <= mailTime(now)
      ) {
        await deferMail(
          tx,
          row,
          new Date(mailTime(now) + 1000),
          'mail_claim_recovered_before_authorization',
          now,
        );
        return;
      }
      if (
        !route?.enabled ||
        !['pending', 'deferred', 'uncertain'].includes(row.state) ||
        mailTime(row.not_before) > mailTime(now)
      )
        return;
      const wake = (
        await tx.client.query<{ state: string; updated_at: Date }>(
          "SELECT state,updated_at FROM app.outbox_events WHERE kind='account_mail' AND aggregate_id=$1 ORDER BY updated_at DESC,id DESC LIMIT 1 FOR UPDATE",
          [id],
        )
      ).rows[0];
      if (
        wake &&
        (['pending', 'claimed'].includes(wake.state) ||
          mailTime(wake.updated_at) + 30000 > mailTime(now))
      )
        return;
      // A lost/completed broker wake conveys no authority. Reissue a bounded stable
      // revision after30s, never append one new wake per worker tick.
      const revision = (BigInt(row.revision) + 1n).toString();
      await tx.client.query(
        'UPDATE app.account_message_deliveries SET revision=$2,updated_at=$3 WHERE id=$1',
        [id, revision, now],
      );
      await wakeMail(tx, row, row.not_before, revision, row.claim_generation);
    });
  return ids.length;
}
