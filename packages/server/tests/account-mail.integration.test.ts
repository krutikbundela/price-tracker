import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { mailFixture } from '../../../tests/support/mail-fixture.js';
import { ageMailRetry, ageMailRecovery } from '../../../tests/support/mail-clock.js';
import {
  maintainAccountMail,
  type AccountMailBody,
  type MailTransport,
  type MailOutcome,
  type Transaction,
} from '@price-tracker/server';
let fixture: Awaited<ReturnType<typeof mailFixture>>;
beforeAll(async () => {
  fixture = await mailFixture([
    'accepted',
    'cancelled',
    'retry',
    'permanent',
    'short',
    'concurrent-a',
    'concurrent-b',
    'concurrent-c',
    'uncertain',
    'stale',
    'expired',
    'quota',
    'disabled',
    'stale-proof',
    'deadline',
    'policy-change',
    'deleted',
    'late-start',
    'priority-pending',
  ]);
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});
function ledger(results: readonly MailOutcome[]) {
  const messages: Readonly<AccountMailBody>[] = [];
  const transport: MailTransport = {
    kind: 'synthetic',
    async send(body) {
      messages.push({ ...body });
      const result = results[messages.length - 1];
      if (!result) throw new Error('Unassigned fake SMTP outcome');
      return result;
    },
  };
  return { transport, messages };
}
test('SMTP acceptance erases the protected payload but is not inbox receipt or account proof', async () => {
  const data = await fixture.create('accepted'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]),
    service = fixture.service(fake.transport);
  const send = fake.transport.send.bind(fake.transport);
  let unlocked = false;
  fake.transport.send = async (body, context) => {
    await fixture.owner.query('BEGIN');
    try {
      await fixture.owner.query('SELECT id FROM app.users WHERE id=$1 FOR UPDATE NOWAIT', [
        data.delivery.user_id,
      ]);
      unlocked = true;
    } finally {
      await fixture.owner.query('ROLLBACK');
    }
    return send(body, context);
  };
  const errors: string[] = [],
    original = fixture.workerDb.connection.bind(fixture.workerDb);
  const diagnostic = vi
    .spyOn(fixture.workerDb, 'connection')
    .mockImplementation(async (operation) => {
      try {
        return await original(operation);
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          typeof error.code === 'string' &&
          /^[A-Z0-9]{5}$/.test(error.code)
        )
          errors.push(
            error.code +
              ('message' in error &&
              typeof error.message === 'string' &&
              /^[a-zA-Z0-9 _:.()-]{1,160}$/.test(error.message)
                ? ':' + error.message
                : ''),
          );
        else errors.push('unavailable');
        throw error;
      }
    });
  let result;
  try {
    result = await service.dispatch(data.delivery.id);
  } finally {
    diagnostic.mockRestore();
  }
  expect(result, 'Safe database diagnostic: ' + errors.join(',')).toEqual({
    status: 'provider_accepted',
  });
  expect(fake.messages).toEqual([data.body]);
  expect(unlocked).toBe(true);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,attempt_count,payload_ciphertext,claim_owner FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({
    state: 'provider_accepted',
    attempt_count: 1,
    payload_ciphertext: null,
    claim_owner: null,
  });
  const attempt = (
    await fixture.owner.query(
      'SELECT outcome,started_at IS NOT NULL AS started,finished_at IS NOT NULL AS finished FROM app.account_message_attempts WHERE delivery_id=$1',
      [data.delivery.id],
    )
  ).rows[0];
  expect(attempt).toEqual({ outcome: 'provider_accepted', started: true, finished: true });
  expect(
    (
      await fixture.owner.query('SELECT status,email_verified_at FROM app.users WHERE id=$1', [
        data.delivery.user_id,
      ])
    ).rows[0],
  ).toEqual({ status: 'pending_verification', email_verified_at: null });
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'skipped' });
  expect(fake.messages).toHaveLength(1);
});
test('superseded challenge work cannot authorize a new transport attempt', async () => {
  const data = await fixture.create('cancelled'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]),
    service = fixture.service(fake.transport);
  await fixture.owner.query(
    "UPDATE app.auth_challenges SET state='cancelled',code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL WHERE id=$1",
    [data.delivery.challenge_id],
  );
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'skipped' });
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_ciphertext,attempt_count FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({ state: 'cancelled', payload_ciphertext: null, attempt_count: 0 });
});
test('permanent recipient rejection terminates its delivery without activating the account', async () => {
  const data = await fixture.create('permanent'),
    fake = ledger([{ outcome: 'permanent_rejection', reason: 'recipient_rejected' }]);
  expect(await fixture.service(fake.transport).dispatch(data.delivery.id)).toEqual({
    status: 'failed',
  });
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({ state: 'failed', payload_ciphertext: null });
});
test('missing usable lifetime expires without a send and leaves the still-valid proof independently usable', async () => {
  const data = await fixture.create('short'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]);
  // Run-owned timestamps only; preserve the ten-minute challenge interval and the
  // delivery/challenge expiry equality. The envelope must not be decrypted/sent.
  await fixture.owner.query(
    "UPDATE app.auth_challenges SET issued_at=issued_at-interval '550 seconds',expires_at=expires_at-interval '550 seconds' WHERE id=$1",
    [data.delivery.challenge_id],
  );
  await fixture.owner.query(
    "UPDATE app.account_message_deliveries SET expires_at=expires_at-interval '550 seconds',not_before=not_before-interval '550 seconds',created_at=created_at-interval '550 seconds',updated_at=updated_at-interval '550 seconds' WHERE id=$1",
    [data.delivery.id],
  );
  expect(await fixture.service(fake.transport).dispatch(data.delivery.id)).toEqual({
    status: 'expired',
  });
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,candidate_password_phc IS NOT NULL AS candidate FROM app.auth_challenges WHERE id=$1',
        [data.delivery.challenge_id],
      )
    ).rows[0],
  ).toEqual({ state: 'issued', candidate: true });
});
test('expired proof cleanup needs neither a live route nor decryption and erases the candidate and payload', async () => {
  const pending = await fixture.create('priority-pending');
  await ageMailRetry(fixture.owner, pending.delivery.id, 650);
  const data = await fixture.create('expired');
  await fixture.owner.query(
    "UPDATE app.auth_challenges SET issued_at=issued_at-interval '601 seconds',expires_at=expires_at-interval '601 seconds' WHERE id=$1",
    [data.delivery.challenge_id],
  );
  await fixture.owner.query(
    "UPDATE app.account_message_deliveries SET expires_at=expires_at-interval '601 seconds',not_before=not_before-interval '601 seconds',created_at=created_at-interval '601 seconds',updated_at=updated_at-interval '601 seconds' WHERE id=$1",
    [data.delivery.id],
  );
  await fixture.owner.query(
    "UPDATE app.resource_admission_state SET enabled=false WHERE resource_kind='smtp'",
  );
  try {
    expect(await maintainAccountMail(fixture.workerDb, 1, () => 0)).toBe(1);
  } finally {
    await fixture.owner.query(
      "UPDATE app.resource_admission_state SET enabled=true WHERE resource_kind='smtp'",
    );
  }
  expect(
    (
      await fixture.owner.query(
        'SELECT state,candidate_password_phc,code_digest FROM app.auth_challenges WHERE id=$1',
        [data.delivery.challenge_id],
      )
    ).rows[0],
  ).toEqual({ state: 'expired', candidate_password_phc: null, code_digest: null });
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({ state: 'expired', payload_ciphertext: null });
  expect(
    (
      await fixture.owner.query('SELECT state FROM app.account_message_deliveries WHERE id=$1', [
        pending.delivery.id,
      ])
    ).rows[0]?.state,
  ).toBe('pending');
});

// Explicit clock controls affect only this run's synthetic attempt/lease records.
// They are not real elapsed-time, inbox-receipt or historical-price evidence.
async function ageRetry(id: string, seconds: number) {
  await ageMailRetry(fixture.owner, id, seconds);
}
async function ageRecovery(id: string, seconds: number) {
  await ageMailRecovery(fixture.owner, id, seconds);
}
function heldTransport() {
  const messages: Readonly<AccountMailBody>[] = [];
  let release: ((value: MailOutcome) => void) | null = null,
    enter: (() => void) | null = null;
  const entered = new Promise<void>((resolve) => {
    enter = resolve;
  });
  const transport: MailTransport = {
    kind: 'synthetic',
    send(body) {
      messages.push({ ...body });
      return new Promise((resolve) => {
        release = resolve;
        enter?.();
      });
    },
  };
  return {
    transport,
    messages,
    entered,
    finish(result: MailOutcome = { outcome: 'provider_accepted', reason: 'smtp_accepted' }) {
      if (!release) throw new Error('Synthetic send not started');
      release(result);
    },
  };
}

test('retry preserves code, expiry, destination and message identity and stops after three authorized attempts', async () => {
  const data = await fixture.create('retry'),
    fake = ledger([
      { outcome: 'temporary_rejection', reason: 'temporary_rejection' },
      { outcome: 'temporary_rejection', reason: 'temporary_rejection' },
      { outcome: 'provider_accepted', reason: 'smtp_accepted' },
    ]),
    service = fixture.service(fake.transport);
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'deferred' });
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'not_due' });
  await ageRetry(data.delivery.id, 31);
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'deferred' });
  await ageRetry(data.delivery.id, 61);
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'provider_accepted' });
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'skipped' });
  expect(fake.messages).toEqual([data.body, data.body, data.body]);
  const attempts = (
    await fixture.owner.query(
      'SELECT attempt_number,outcome,retry_not_before,finished_at FROM app.account_message_attempts WHERE delivery_id=$1 ORDER BY attempt_number',
      [data.delivery.id],
    )
  ).rows;
  expect(attempts.map((a) => a.attempt_number)).toEqual([1, 2, 3]);
  expect(attempts[0]?.retry_not_before.getTime() - attempts[0]?.finished_at.getTime()).toBe(30000);
  expect(attempts[1]?.retry_not_before.getTime() - attempts[1]?.finished_at.getTime()).toBe(60000);
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.auth_challenges WHERE user_id=$1',
        [data.delivery.user_id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});

test('replicas share exactly two SMTP slots and release known completed calls', async () => {
  const a = await fixture.create('concurrent-a'),
    b = await fixture.create('concurrent-b'),
    c = await fixture.create('concurrent-c'),
    portA = heldTransport(),
    portB = heldTransport(),
    portC = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]);
  const serviceA = fixture.service(portA.transport),
    serviceB = await fixture.replicaService(portB.transport),
    serviceC = await fixture.replicaService(portC.transport);
  const first = serviceA.dispatch(a.delivery.id);
  await portA.entered;
  const second = serviceB.dispatch(b.delivery.id);
  await portB.entered;
  try {
    expect(await serviceC.dispatch(c.delivery.id)).toEqual({ status: 'deferred' });
    expect(portC.messages).toHaveLength(0);
    expect(
      (
        await fixture.owner.query(
          'SELECT count(*)::int AS n FROM app.resource_permits WHERE operation_id IS NOT NULL',
        )
      ).rows[0]?.n,
    ).toBe(2);
  } finally {
    portA.finish();
    portB.finish();
    await Promise.all([first, second]);
  }
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.resource_permits WHERE operation_id IS NOT NULL',
      )
    ).rows[0]?.n,
  ).toBe(0);
  await ageRetry(c.delivery.id, 46);
  expect(await serviceC.dispatch(c.delivery.id)).toEqual({ status: 'provider_accepted' });
  expect(portC.messages).toEqual([c.body]);
  await fixture.closeReplicas();
});

test('uncertain transmissions retain the identical message and a saved deadline/grace without an immediate retry', async () => {
  const data = await fixture.create('uncertain'),
    fake = ledger([
      { outcome: 'uncertain', reason: 'deadline' },
      { outcome: 'provider_accepted', reason: 'smtp_accepted' },
    ]),
    service = fixture.service(fake.transport);
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'uncertain' });
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'not_due' });
  const attempt = (
    await fixture.owner.query(
      'SELECT send_deadline,retry_not_before FROM app.account_message_attempts WHERE delivery_id=$1',
      [data.delivery.id],
    )
  ).rows[0];
  expect(attempt?.retry_not_before.getTime()).toBeGreaterThanOrEqual(
    attempt?.send_deadline.getTime() + 5000,
  );
  await ageRecovery(data.delivery.id, 46);
  await service.maintain();
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'provider_accepted' });
  expect(fake.messages).toEqual([data.body, data.body]);
  expect(
    (
      await fixture.owner.query(
        'SELECT outcome FROM app.account_message_attempts WHERE delivery_id=$1 ORDER BY attempt_number',
        [data.delivery.id],
      )
    ).rows.map((a) => a.outcome),
  ).toEqual(['uncertain', 'provider_accepted']);
});

test('stale completion cannot overwrite a new claim or release the replacement permit', async () => {
  const data = await fixture.create('stale'),
    old = heldTransport(),
    next = heldTransport(),
    serviceA = fixture.service(old.transport),
    serviceB = await fixture.replicaService(next.transport);
  const first = serviceA.dispatch(data.delivery.id);
  await old.entered;
  await ageRecovery(data.delivery.id, 46);
  await serviceB.maintain();
  expect(await serviceB.dispatch(data.delivery.id)).toEqual({ status: 'not_due' });
  await ageRetry(data.delivery.id, 31);
  const second = serviceB.dispatch(data.delivery.id);
  await next.entered;
  old.finish();
  expect(await first).toEqual({ status: 'skipped' });
  expect(
    (
      await fixture.owner.query('SELECT state FROM app.account_message_deliveries WHERE id=$1', [
        data.delivery.id,
      ])
    ).rows[0]?.state,
  ).toBe('in_progress');
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.resource_permits WHERE operation_id=$1',
        [data.delivery.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
  next.finish();
  expect(await second).toEqual({ status: 'provider_accepted' });
  expect(old.messages).toEqual(next.messages);
  await fixture.closeReplicas();
});

test('deletion state and account epoch change refuse new SMTP authorization', async () => {
  const data = await fixture.create('deleted'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]);
  await fixture.owner.query(
    "UPDATE app.users SET status='deletion_requested',external_effects_enabled=false,security_epoch=security_epoch+1,revision=revision+1 WHERE id=$1",
    [data.delivery.user_id],
  );
  expect(await fixture.service(fake.transport).dispatch(data.delivery.id)).toEqual({
    status: 'skipped',
  });
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.account_message_attempts WHERE delivery_id=$1',
        [data.delivery.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('a changed route policy fails closed instead of silently resetting its allowance', async () => {
  const data = await fixture.create('policy-change'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]);
  await fixture.owner.query(
    "UPDATE app.resource_admission_state SET policy_version='synthetic-mail-v2' WHERE resource_kind='smtp'",
  );
  try {
    expect(await fixture.service(fake.transport).dispatch(data.delivery.id)).toEqual({
      status: 'unavailable',
    });
    expect(fake.messages).toHaveLength(0);
  } finally {
    await fixture.owner.query(
      "UPDATE app.resource_admission_state SET policy_version='synthetic-mail-v1' WHERE resource_kind='smtp'",
    );
  }
});

test('a delayed authorization acknowledgement cannot start SMTP outside its two-second window', async () => {
  const data = await fixture.create('late-start'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]),
    service = fixture.service(fake.transport),
    original = fixture.workerDb.transaction.bind(fixture.workerDb);
  const delayed = async <T>(operation: (tx: Transaction) => Promise<T>): Promise<T> => {
    const value = await original(operation);
    if (
      typeof value === 'object' &&
      value !== null &&
      'status' in value &&
      value.status === 'authorized'
    )
      await new Promise((resolve) => setTimeout(resolve, 2100));
    return value;
  };
  const fault = vi.spyOn(fixture.workerDb, 'transaction').mockImplementation(delayed);
  try {
    expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'deferred' });
  } finally {
    fault.mockRestore();
  }
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT started_at,outcome FROM app.account_message_attempts WHERE delivery_id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({ started_at: null, outcome: 'definite_non_submission' });
});

test('the actual twenty-second watchdog and heartbeat bound a stalled transport and reject its late acceptance', async () => {
  const data = await fixture.create('deadline'),
    held = heldTransport();
  let aborted = false,
    timeout = 0;
  const original = held.transport.send.bind(held.transport);
  held.transport.send = async (body, context) => {
    timeout = context.timeoutMs;
    context.signal.addEventListener(
      'abort',
      () => {
        aborted = true;
      },
      { once: true },
    );
    return original(body, context);
  };
  const service = fixture.service(held.transport),
    started = performance.now(),
    operation = service.dispatch(data.delivery.id);
  await held.entered;
  expect(timeout).toBeGreaterThan(10000);
  expect(timeout).toBeLessThanOrEqual(20000);
  const initialHeartbeat = (
    await fixture.owner.query(
      'SELECT heartbeat_at FROM app.account_message_deliveries WHERE id=$1',
      [data.delivery.id],
    )
  ).rows[0]?.heartbeat_at.getTime();
  await expect
    .poll(
      async () => {
        const row = (
          await fixture.owner.query(
            'SELECT heartbeat_at FROM app.account_message_deliveries WHERE id=$1',
            [data.delivery.id],
          )
        ).rows[0];
        return row?.heartbeat_at?.getTime() ?? 0;
      },
      { timeout: 15000, interval: 250 },
    )
    .toBeGreaterThan(initialHeartbeat);
  expect(await operation).toEqual({ status: 'uncertain' });
  expect(aborted).toBe(true);
  expect(performance.now() - started).toBeLessThan(30000);
  const row = (
    await fixture.owner.query(
      'SELECT state,payload_ciphertext IS NOT NULL AS retained,attempt_count FROM app.account_message_deliveries WHERE id=$1',
      [data.delivery.id],
    )
  ).rows[0];
  expect(row).toEqual({ state: 'uncertain', retained: true, attempt_count: 1 });
  const attempt = (
    await fixture.owner.query(
      'SELECT outcome,authorized_at,send_deadline,retry_not_before FROM app.account_message_attempts WHERE delivery_id=$1',
      [data.delivery.id],
    )
  ).rows[0];
  expect(attempt?.outcome).toBe('uncertain');
  expect(attempt?.send_deadline.getTime() - attempt?.authorized_at.getTime()).toBe(20000);
  expect(attempt?.retry_not_before.getTime()).toBeGreaterThanOrEqual(
    attempt?.send_deadline.getTime() + 5000,
  );
  held.finish();
  await Promise.resolve();
  expect(
    (
      await fixture.owner.query('SELECT state FROM app.account_message_deliveries WHERE id=$1', [
        data.delivery.id,
      ])
    ).rows[0]?.state,
  ).toBe('uncertain');
});

test('exhausted explicit route quota expires unusable work without a provider call or allowance reset', async () => {
  const data = await fixture.create('quota'),
    fake = ledger([{ outcome: 'provider_accepted', reason: 'smtp_accepted' }]);
  const resource = (
    await fixture.owner.query(
      "SELECT id FROM app.resource_admission_state WHERE resource_kind='smtp'",
    )
  ).rows[0]?.id;
  // Synthetic spent units, not evidence of real provider use. No reservation is refunded.
  await fixture.owner.query(
    "INSERT INTO app.quota_reservations(id,resource_state_id,operation_id,attempt_id,request_index,units,reserved_at,counts_until,transmission_deadline) VALUES(gen_random_uuid(),$1,gen_random_uuid(),gen_random_uuid(),1,100,clock_timestamp(),clock_timestamp()+interval '1 hour',clock_timestamp()+interval '20 seconds')",
    [resource],
  );
  expect(await fixture.service(fake.transport).dispatch(data.delivery.id)).toEqual({
    status: 'expired',
  });
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT attempt_count,payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0],
  ).toEqual({ attempt_count: 0, payload_ciphertext: null });
  expect(
    (
      await fixture.owner.query(
        'SELECT sum(units)::text AS units FROM app.quota_reservations WHERE resource_state_id=$1',
        [resource],
      )
    ).rows[0]?.units,
  ).not.toBe('0');
});
