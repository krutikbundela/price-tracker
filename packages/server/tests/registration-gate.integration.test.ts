import { beforeAll, afterAll, test, expect } from 'vitest';
import { mailFixture } from '../../../tests/support/mail-fixture.js';
import {
  EmailProofService,
  ClientNetwork,
  newOpaqueSecret,
  type AccountMailBody,
} from '@price-tracker/server';
let fixture: Awaited<ReturnType<typeof mailFixture>>,
  proof: EmailProofService,
  sequence = 200;
beforeAll(async () => {
  fixture = await mailFixture(
    ['candidate', 'receipt-flow'],
    ['idempotency_key', 'idempotency_fingerprint'],
  );
  proof = new EmailProofService({
    db: fixture.db,
    crypto: fixture.crypto,
    admission: fixture.gate,
    policy: fixture.registrationPolicy,
  });
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});
async function ticket() {
  const result = await fixture.gate.begin(
    ClientNetwork.fromSocketAddress('203.0.113.' + sequence++),
  );
  if (result.status !== 'admitted') throw new Error('Gate ingress unavailable');
  expect(await fixture.gate.classify(result.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  return result.ticket;
}

test('new admitted owner signup replaces an earlier candidate and only its current proof can install credentials', async () => {
  const earlier = 'Earlier preregistration candidate 2861 phrase!',
    current = 'Current mailbox owner candidate 7309 phrase!';
  const first = await fixture.create('candidate', earlier);
  await fixture.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
    [first.delivery.challenge_id],
  );
  const second = await fixture.create('candidate', current);
  expect(second.delivery.user_id).toBe(first.delivery.user_id);
  expect(second.delivery.challenge_id).not.toBe(first.delivery.challenge_id);
  expect(
    await proof.verify(
      await ticket(),
      { flowHandle: first.flow.flowHandle, code: first.body.code },
      { transport: 'web', receiptKey: newOpaqueSecret() },
    ),
  ).toEqual({ status: 'invalid' });
  expect(
    await proof.verify(
      await ticket(),
      { flowHandle: second.flow.flowHandle, code: second.body.code },
      { transport: 'web', receiptKey: newOpaqueSecret() },
    ),
  ).toEqual({ status: 'verified', acknowledgement: { acknowledged: true } });
  const verifier = (
    await fixture.owner.query(
      'SELECT password_phc FROM app.password_credentials WHERE user_id=$1',
      [second.delivery.user_id],
    )
  ).rows[0]?.password_phc;
  if (typeof verifier !== 'string') throw new Error('Current verifier unavailable');
  expect((await fixture.passwords.verifyCurrent(current, verifier)).valid).toBe(true);
  expect((await fixture.passwords.verifyCurrent(earlier, verifier)).valid).toBe(false);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [first.delivery.id],
      )
    ).rows[0],
  ).toEqual({ state: 'cancelled', payload_ciphertext: null });
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        second.delivery.user_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});

test('synthetic relay acceptance and current code consumption remain distinct stages with no issued session', async () => {
  const data = await fixture.create('receipt-flow'),
    messages: Readonly<AccountMailBody>[] = [];
  const mail = fixture.service({
    kind: 'synthetic',
    async send(body) {
      messages.push({ ...body });
      return { outcome: 'provider_accepted', reason: 'smtp_accepted' };
    },
  });
  expect(await mail.dispatch(data.delivery.id)).toEqual({ status: 'provider_accepted' });
  expect(
    (
      await fixture.owner.query('SELECT status,email_verified_at FROM app.users WHERE id=$1', [
        data.delivery.user_id,
      ])
    ).rows[0],
  ).toEqual({ status: 'pending_verification', email_verified_at: null });
  expect(
    (
      await fixture.owner.query(
        'SELECT payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [data.delivery.id],
      )
    ).rows[0]?.payload_ciphertext,
  ).toBeNull();
  const received = messages[0];
  if (!received) throw new Error('Missing isolated synthetic transport receipt');
  const receiptKey = newOpaqueSecret();
  expect(
    await proof.verify(
      await ticket(),
      { flowHandle: data.flow.flowHandle, code: received.code },
      { transport: 'web', receiptKey },
    ),
  ).toEqual({ status: 'verified', acknowledgement: { acknowledged: true } });
  expect(
    await proof.status(await ticket(), { flowHandle: data.flow.flowHandle, receiptKey }, 'web'),
  ).toMatchObject({
    status: 'ok',
    receipt: {
      state: 'completed',
      operation: 'verifyEmailWeb',
      resourceId: null,
      resourceRevision: null,
      expiresAt: data.flow.expiresAt,
    },
  });
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.delivery.user_id]))
      .rows[0]?.status,
  ).toBe('active');
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        data.delivery.user_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});
