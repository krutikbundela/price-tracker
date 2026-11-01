import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  expirePendingAccounts,
  claimAccountCleanup,
  stepAccountCleanup,
  maintainAuthMetadata,
  pruneExpiredAuthProofs,
  pruneDeletionTombstones,
} from '@price-tracker/server';
import { mailFixture } from './support/mail-fixture.js';

let f: Awaited<ReturnType<typeof mailFixture>>;
beforeAll(async () => {
  f = await mailFixture(['deadline', 'proof', 'unknown']);
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);

test('pending identity remains reserved until its original 48 hours, then actual purge permits only a new identity', async () => {
  const original = await f.create('deadline');
  const id = original.delivery.user_id as string;
  await f.owner.query(
    "UPDATE app.users SET pending_expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
    [id],
  );
  expect(await expirePendingAccounts(f.workerDb)).toBe(0);
  expect(
    (await f.owner.query('SELECT status FROM app.users WHERE id=$1', [id])).rows[0]?.status,
  ).toBe('pending_verification');
  await f.owner.query(
    "UPDATE app.users SET created_at=clock_timestamp()-interval '172801 seconds' WHERE id=$1",
    [id],
  );
  expect(await expirePendingAccounts(f.workerDb)).toBe(1);
  expect(await expirePendingAccounts(f.workerDb)).toBe(0);
  const claim = (await claimAccountCleanup(f.workerDb, randomUUID()))[0];
  if (!claim) throw Error('Expired account claim missing');
  let result = '';
  for (let n = 0; n < 50; n++) {
    result = await stepAccountCleanup(f.workerDb, claim, 1);
    if (['completed', 'blocked', 'stale'].includes(result)) break;
  }
  expect(result).toBe('completed');
  expect(
    (await f.owner.query('SELECT canonical_email,status FROM app.users WHERE id=$1', [id])).rows[0],
  ).toEqual({ canonical_email: null, status: 'deleted' });
  // Erasure must not reset the independent durable signup spacing limit.
  await expect(f.create('deadline')).rejects.toThrow('signup unavailable');
  // Advance only the original synthetic one-minute admission fact. Longer
  // hourly/daily facts remain unchanged and still participate in admission.
  await f.owner.query(
    "UPDATE app.auth_attempt_events e SET admitted_at=e.admitted_at-interval '61 seconds',expires_at=e.expires_at-interval '61 seconds' FROM app.auth_attempt_buckets b WHERE e.bucket_id=b.id AND b.policy_key='auth_registration_identity_spacing_v1'",
  );
  const replacement = await f.create('deadline');
  expect(replacement.delivery.user_id).not.toBe(id);
  expect(replacement.flow.flowHandle).not.toBe(original.flow.flowHandle);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.auth_challenges WHERE id=$1', [
        original.delivery.challenge_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.deletion_requests WHERE user_id=$1', [
        id,
      ])
    ).rows[0]?.n,
  ).toBe(1);
  expect(await pruneDeletionTombstones(f.workerDb)).toBe(0);
  await f.owner.query(
    "UPDATE app.deletion_requests SET requested_at=clock_timestamp()-interval '2678401 seconds',effects_closed_at=clock_timestamp()-interval '2678401 seconds',completed_at=clock_timestamp()-interval '2592001 seconds' WHERE user_id=$1",
    [id],
  );
  expect(await pruneDeletionTombstones(f.workerDb)).toBe(1);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.users WHERE id=$1', [id])).rows[0]?.n,
  ).toBe(0);
}, 180000);

test('expired proof cleanup removes the verifier, encrypted mail and intent without erasing live abuse facts or nonce namespaces', async () => {
  const p = await f.create('proof');
  const beforeEvents = (
    await f.owner.query('SELECT count(*)::int AS n FROM app.auth_attempt_events')
  ).rows[0]?.n;
  const beforeNonces = (
    await f.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')
  ).rows[0]?.n;
  expect(await pruneExpiredAuthProofs(f.workerDb)).toBe(0);
  await f.owner.query(
    "UPDATE app.auth_challenges SET issued_at=issued_at-interval '601 seconds',expires_at=expires_at-interval '601 seconds' WHERE id=$1",
    [p.delivery.challenge_id],
  );
  expect(await pruneExpiredAuthProofs(f.workerDb)).toBe(1);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.auth_challenges WHERE id=$1', [
        p.delivery.challenge_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE id=$1',
        [p.delivery.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.outbox_events WHERE kind='account_mail' AND aggregate_id=$1",
        [p.delivery.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.auth_attempt_events')).rows[0]?.n,
  ).toBe(beforeEvents);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')).rows[0]
      ?.n,
  ).toBe(beforeNonces);
}, 180000);

test('short admission windows keep their original 600-second reference and live durable buckets', async () => {
  const event = (await f.owner.query('SELECT id FROM app.auth_attempt_events ORDER BY id LIMIT 1'))
    .rows[0]?.id as string;
  if (!event) throw Error('Real admission evidence missing');
  await f.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=clock_timestamp()-interval '301 seconds',expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
    [event],
  );
  await maintainAuthMetadata(f.workerDb);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.auth_attempt_events WHERE id=$1', [
        event,
      ])
    ).rows[0]?.n,
  ).toBe(1);
  await f.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=clock_timestamp()-interval '601 seconds' WHERE id=$1",
    [event],
  );
  await maintainAuthMetadata(f.workerDb);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.auth_attempt_events WHERE id=$1', [
        event,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.auth_attempt_buckets')).rows[0]?.n,
  ).toBeGreaterThan(0);
});

test('an installed unhandled relation blocks purge and canonical release', async () => {
  const p = await f.create('unknown');
  await f.owner.query(
    "UPDATE app.users SET created_at=clock_timestamp()-interval '172801 seconds',pending_expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
    [p.delivery.user_id],
  );
  expect(await expirePendingAccounts(f.workerDb)).toBe(1);
  const claim = (await claimAccountCleanup(f.workerDb, randomUUID()))[0];
  if (!claim) throw Error('Owned claim missing');
  // Deliberate schema-corruption probe in this independently marked disposable run.
  await f.owner.query('CREATE TABLE app.unhandled_cleanup_probe(id uuid PRIMARY KEY)');
  try {
    expect(await stepAccountCleanup(f.workerDb, claim)).toBe('blocked');
    expect(
      (
        await f.owner.query('SELECT canonical_email FROM app.users WHERE id=$1', [
          p.delivery.user_id,
        ])
      ).rows[0]?.canonical_email,
    ).toBe('mail-unknown@example.invalid');
  } finally {
    await f.owner.query('DROP TABLE app.unhandled_cleanup_probe');
  }
}, 180000);
