import type { Transaction } from '../../database/connection.js';
import { insertOutbox } from '../../jobs/outbox.js';
import type { EncryptedEnvelope } from './crypto.js';

export interface MailContext {
  owner_id: string;
  email_address: string | null;
  account_state: string;
  email_verified_at: Date | null;
  account_revision: string;
  security_epoch: string;
  pending_expires_at: Date | null;
  effects_enabled: boolean;
  challenge_id: string;
  challenge_purpose: string;
  challenge_state: string;
  challenge_account_revision: string | null;
  challenge_security_epoch: string | null;
  challenge_credential_revision: string | null;
  credential_revision: string | null;
  challenge_expires_at: Date;
}
export interface MailRow {
  id: string;
  user_id: string;
  challenge_id: string;
  message_identity: string;
  purpose: 'registration' | 'password_recovery';
  state: string;
  not_before: Date;
  expires_at: Date;
  attempt_count: number;
  account_revision: string;
  security_epoch: string;
  terminal_at: Date | null;
  last_reason: string | null;
  claim_generation: string;
  claim_owner: string | null;
  lease_expires_at: Date | null;
  heartbeat_at: Date | null;
  revision: string;
  created_at: Date;
  updated_at: Date;
  payload_crypto_version: number | null;
  payload_key_id: string | null;
  payload_nonce: Buffer | null;
  payload_ciphertext: Buffer | null;
  payload_tag: Buffer | null;
  payload_envelope_revision: string | null;
}
export interface MailAttempt {
  id: string;
  delivery_id: string;
  attempt_number: number;
  claim_generation: string;
  authorized_at: Date;
  start_deadline: Date;
  send_deadline: Date;
  started_at: Date | null;
  finished_at: Date | null;
  outcome: string;
  retry_not_before: Date | null;
}
export const mailTime = (value: Date): number => {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime()))
    throw new Error('Mail clock unavailable');
  return value.getTime();
};
export async function mailNow(tx: Transaction): Promise<Date> {
  const now = (
    await tx.client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
  ).rows[0]?.now;
  if (!now) throw new Error('Mail clock unavailable');
  mailTime(now);
  return now;
}
export async function lockMail(
  tx: Transaction,
  id: string,
): Promise<{ context: MailContext; row: MailRow } | null> {
  const context = (
    await tx.client.query<MailContext>('SELECT * FROM app.auth_mail_context($1)', [id])
  ).rows[0];
  if (!context) return null;
  const row = (
    await tx.client.query<MailRow>(
      'SELECT * FROM app.account_message_deliveries WHERE id=$1 FOR UPDATE',
      [id],
    )
  ).rows[0];
  if (!row || row.user_id !== context.owner_id || row.challenge_id !== context.challenge_id)
    throw new Error('Mail scope unavailable');
  return { context, row };
}
export function mailEligibility(
  context: MailContext,
  row: MailRow,
  now: Date,
): 'eligible' | 'expired' | 'invalid' {
  if (mailTime(now) < mailTime(row.created_at) || mailTime(now) < mailTime(row.updated_at))
    throw new Error('Mail clock unavailable');
  if (
    mailTime(row.expires_at) <= mailTime(now) ||
    (context.account_state === 'pending_verification' &&
      context.pending_expires_at !== null &&
      mailTime(context.pending_expires_at) <= mailTime(now))
  )
    return 'expired';
  if (
    !context.email_address ||
    context.challenge_state !== 'issued' ||
    context.challenge_purpose !== row.purpose ||
    context.challenge_account_revision !== row.account_revision ||
    context.challenge_security_epoch !== row.security_epoch ||
    context.account_revision !== row.account_revision ||
    context.security_epoch !== row.security_epoch ||
    mailTime(context.challenge_expires_at) !== mailTime(row.expires_at)
  )
    return 'invalid';
  if (row.purpose === 'registration')
    return context.account_state === 'pending_verification' && context.pending_expires_at !== null
      ? 'eligible'
      : 'invalid';
  return context.account_state === 'active' &&
    context.email_verified_at !== null &&
    context.effects_enabled &&
    context.credential_revision !== null &&
    context.credential_revision === context.challenge_credential_revision
    ? 'eligible'
    : 'invalid';
}
export function mailEnvelope(row: MailRow): EncryptedEnvelope {
  if (
    row.payload_crypto_version !== 1 ||
    !row.payload_key_id ||
    !row.payload_nonce ||
    !row.payload_ciphertext ||
    !row.payload_tag ||
    !row.payload_envelope_revision
  )
    throw new Error('Mail payload unavailable');
  return {
    cryptoVersion: 1,
    keyId: row.payload_key_id,
    nonce: Buffer.from(row.payload_nonce),
    ciphertext: Buffer.from(row.payload_ciphertext),
    tag: Buffer.from(row.payload_tag),
    envelopeRevision: row.payload_envelope_revision,
  };
}
export function sameEnvelope(left: MailRow, right: MailRow): boolean {
  return (
    left.payload_crypto_version === right.payload_crypto_version &&
    left.payload_key_id === right.payload_key_id &&
    left.payload_envelope_revision === right.payload_envelope_revision &&
    !!left.payload_nonce &&
    !!right.payload_nonce &&
    left.payload_nonce.equals(right.payload_nonce) &&
    !!left.payload_tag &&
    !!right.payload_tag &&
    left.payload_tag.equals(right.payload_tag) &&
    !!left.payload_ciphertext &&
    !!right.payload_ciphertext &&
    left.payload_ciphertext.equals(right.payload_ciphertext)
  );
}
export async function terminalMail(
  tx: Transaction,
  row: MailRow,
  state: 'provider_accepted' | 'failed' | 'cancelled' | 'expired' | 'uncertain',
  reason: string,
  now: Date,
): Promise<void> {
  await tx.client.query(
    `UPDATE app.account_message_deliveries SET state=$2,last_reason=$3,terminal_at=$4,
 payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,
 claim_generation=claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,revision=revision+1,updated_at=$4 WHERE id=$1 AND claim_generation=$5`,
    [row.id, state, reason, now, row.claim_generation],
  );
}
export async function wakeMail(
  tx: Transaction,
  row: MailRow,
  notBefore: Date,
  revision: string,
  generation: string,
): Promise<void> {
  await insertOutbox(tx, {
    kind: 'account_mail',
    aggregateId: row.id,
    deduplicationKey: 'account-mail:' + row.id + ':' + generation + ':' + revision,
    payload: {
      schemaVersion: 1,
      workKind: 'account_mail',
      recordId: row.id,
      revision,
      generation: BigInt(generation) > 0n ? generation : null,
      continuationReference: null,
    },
    notBefore: notBefore.toISOString(),
    expiresAt: row.expires_at.toISOString(),
  });
}
export async function deferMail(
  tx: Transaction,
  row: MailRow,
  notBefore: Date,
  reason: string,
  now: Date,
  state: 'deferred' | 'uncertain' = 'deferred',
): Promise<'deferred' | 'uncertain' | 'expired'> {
  if (mailTime(notBefore) + 60000 > mailTime(row.expires_at)) {
    await terminalMail(tx, row, 'expired', 'insufficient_usable_lifetime', now);
    return 'expired';
  }
  const revision = (BigInt(row.revision) + 1n).toString(),
    generation = (BigInt(row.claim_generation) + 1n).toString();
  await tx.client.query(
    `UPDATE app.account_message_deliveries SET state=$2,last_reason=$3,not_before=$4,
 claim_generation=$5,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,revision=$6,updated_at=$7 WHERE id=$1 AND claim_generation=$8`,
    [row.id, state, reason, notBefore, generation, revision, now, row.claim_generation],
  );
  await wakeMail(tx, row, notBefore, revision, generation);
  return state;
}
