import { beforeAll, afterAll, test, expect } from 'vitest';
import {
  ClientNetwork,
  EmailProofService,
  RecoveryService,
  PasswordResetService,
  newOpaqueSecret,
  type AccountMailBody,
  type MailTransport,
} from '@price-tracker/server';
import { mailFixture } from './support/mail-fixture.js';
let f: Awaited<ReturnType<typeof mailFixture>>;
let sequence = 1;
beforeAll(async () => {
  f = await mailFixture(
    ['recovery-dispatch', 'recovery-consumed', 'recovery-stale'],
    ['idempotency_key', 'idempotency_fingerprint'],
  );
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function ticket() {
  const result = await f.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.' + sequence++));
  if (result.status !== 'admitted') throw Error('Owned mail recovery ingress missing');
  expect(await f.gate.classify(result.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  return result.ticket;
}
async function recovery(label: string) {
  const signup = await f.create(label),
    proof = new EmailProofService({ ...f, admission: f.gate, policy: f.registrationPolicy });
  expect(
    (
      await proof.verify(
        await ticket(),
        { flowHandle: signup.flow.flowHandle, code: signup.body.code },
        { transport: 'native', receiptKey: newOpaqueSecret() },
      )
    ).status,
  ).toBe('verified');
  const service = new RecoveryService({ ...f, admission: f.gate }),
    result = await service.request(await ticket(), { email: signup.body.email });
  if (result.status !== 'accepted') throw Error('Owned recovery mail issuance missing');
  const delivery = (
    await f.owner.query(
      "SELECT d.* FROM app.account_message_deliveries d JOIN app.auth_challenges c ON c.id=d.challenge_id WHERE d.user_id=$1 AND c.purpose='password_recovery' AND c.state='issued'",
      [signup.delivery.user_id],
    )
  ).rows[0];
  if (!delivery) throw Error('Owned recovery delivery missing');
  return { signup, flow: result.flow, delivery };
}
function ledger() {
  const messages: AccountMailBody[] = [];
  const transport: MailTransport = {
    kind: 'synthetic',
    async send(body) {
      messages.push({ ...body });
      return { outcome: 'provider_accepted', reason: 'smtp_accepted' };
    },
  };
  return { messages, transport };
}
test('actual worker submits the recovery intent only through the injected fake transport, without changing account proof', async () => {
  const data = await recovery('recovery-dispatch'),
    fake = ledger(),
    service = f.service(fake.transport);
  const before = (
    await f.owner.query('SELECT security_epoch,revision FROM app.users WHERE id=$1', [
      data.delivery.user_id,
    ])
  ).rows[0];
  expect(await service.dispatch(data.delivery.id)).toEqual({ status: 'provider_accepted' });
  expect(fake.messages).toHaveLength(1);
  const message = fake.messages[0];
  if (!message) throw Error('Missing fake transport observation');
  expect(message).toMatchObject({
    purpose: 'password_recovery',
    email: data.signup.body.email,
    expiresAt: data.flow.expiresAt,
  });
  expect(message.code).toMatch(/^[0-9]{8}$/);
  expect(
    (
      await f.owner.query('SELECT security_epoch,revision FROM app.users WHERE id=$1', [
        data.delivery.user_id,
      ])
    ).rows[0],
  ).toEqual(before);
  const reset = new PasswordResetService({ ...f, admission: f.gate, passwords: f.passwords });
  expect(
    (
      await reset.verify(
        await ticket(),
        {
          flowHandle: data.flow.flowHandle,
          code: message.code,
          newPassword: 'Fresh received synthetic reset phrase 9624!',
        },
        { transport: 'native', receiptKey: newOpaqueSecret() },
      )
    ).status,
  ).toBe('verified');
  expect(fake.messages).toHaveLength(1);
});
test('reset consumption cancels the original pending delivery before any fake external submission', async () => {
  const data = await recovery('recovery-consumed'),
    fake = ledger();
  const d = data.delivery;
  const decoded = await f.crypto.open(
    {
      purpose: 'account_mail',
      ownerId: d.user_id,
      recordId: d.id,
      envelopeRevision: d.payload_envelope_revision,
    },
    {
      cryptoVersion: d.payload_crypto_version,
      keyId: d.payload_key_id,
      nonce: d.payload_nonce,
      ciphertext: d.payload_ciphertext,
      tag: d.payload_tag,
      envelopeRevision: d.payload_envelope_revision,
    },
  );
  if (!('code' in decoded)) throw Error('Owned recovery body missing');
  const reset = new PasswordResetService({ ...f, admission: f.gate, passwords: f.passwords });
  expect(
    (
      await reset.verify(
        await ticket(),
        {
          flowHandle: data.flow.flowHandle,
          code: decoded.code,
          newPassword: 'Consumed synthetic reset phrase 8625!',
        },
        { transport: 'web', receiptKey: newOpaqueSecret() },
      )
    ).status,
  ).toBe('verified');
  expect(await f.service(fake.transport).dispatch(d.id)).toEqual({ status: 'skipped' });
  expect(fake.messages).toHaveLength(0);
  expect(
    (
      await f.owner.query(
        'SELECT payload_ciphertext,state FROM app.account_message_deliveries WHERE id=$1',
        [d.id],
      )
    ).rows[0],
  ).toMatchObject({ state: 'cancelled', payload_ciphertext: null });
});
test('a changed credential revision invalidates queued recovery mail before its fake send authorization', async () => {
  const data = await recovery('recovery-stale'),
    fake = ledger();
  await f.owner.query('UPDATE app.password_credentials SET revision=revision+1 WHERE user_id=$1', [
    data.delivery.user_id,
  ]);
  expect(await f.service(fake.transport).dispatch(data.delivery.id)).toEqual({ status: 'skipped' });
  expect(fake.messages).toHaveLength(0);
});
