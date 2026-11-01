import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  ClientNetwork,
  EmailProofService,
  RecoveryService,
  SessionService,
  BrowserAuthService,
  NativeAuthService,
  GrantService,
  DeletionService,
  newOpaqueSecret,
  type MailTransport,
  type MailOutcome,
} from '@price-tracker/server';
import { mailFixture } from './support/mail-fixture.js';
let f: Awaited<ReturnType<typeof mailFixture>>,
  native: NativeAuthService,
  grants: GrantService,
  deletion: DeletionService,
  sequence = 1;
const password = 'A synthetic mail candidate phrase 5907!';
beforeAll(async () => {
  f = await mailFixture(
    ['delete-before', 'delete-after'],
    [
      'session_access',
      'session_renewal',
      'preauth_context',
      'browser_context',
      'csrf',
      'reauth_grant',
      'idempotency_key',
      'idempotency_fingerprint',
    ],
  );
  const sessions = await SessionService.create({
      db: f.db,
      crypto: f.crypto,
      admission: f.gate,
      passwords: f.passwords,
    }),
    browser = new BrowserAuthService(f.db, f.crypto, f.gate, sessions);
  native = new NativeAuthService(f.db, f.crypto, f.gate, sessions);
  grants = new GrantService({
    db: f.db,
    crypto: f.crypto,
    sessions,
    browser,
    admission: f.gate,
    passwords: f.passwords,
  });
  deletion = new DeletionService({
    db: f.db,
    crypto: f.crypto,
    sessions,
    browser,
    grants,
    admission: f.gate,
  });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function ticket(privateScope = false) {
  const result = await f.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.' + sequence++));
  if (result.status !== 'admitted') throw Error('Owned mail/deletion ingress missing');
  if (!privateScope)
    expect(
      (await f.gate.classify(result.ticket, { accountId: null, sessionId: null })).status,
    ).toBe('admitted');
  return result.ticket;
}
async function actor(label: string) {
  const signup = await f.create(label),
    proof = new EmailProofService({
      db: f.db,
      crypto: f.crypto,
      admission: f.gate,
      policy: f.registrationPolicy,
    });
  expect(
    (
      await proof.verify(
        await ticket(),
        { flowHandle: signup.flow.flowHandle, code: signup.body.code },
        { transport: 'native', receiptKey: newOpaqueSecret() },
      )
    ).status,
  ).toBe('verified');
  const session = await native.login(
    await ticket(),
    { 'x-pt-client': 'native' },
    { email: signup.body.email, password },
  );
  const headers = {
    'x-pt-client': 'native',
    'x-pt-account-id': session.user.id,
    authorization: 'Bearer ' + session.accessSecret,
  };
  const grant = await grants.issue(await ticket(true), 'native', headers, {
    password,
    target: { action: 'account_delete', accountRevision: session.user.revision },
  });
  const recovery = new RecoveryService({ db: f.db, crypto: f.crypto, admission: f.gate });
  expect((await recovery.request(await ticket(), { email: signup.body.email })).status).toBe(
    'accepted',
  );
  const delivery = (
    await f.owner.query(
      "SELECT id FROM app.account_message_deliveries WHERE user_id=$1 AND purpose='password_recovery' AND state='pending'",
      [session.user.id],
    )
  ).rows[0];
  if (!delivery) throw Error('Actual recovery delivery missing');
  return { session, headers, delivery, grant };
}
async function remove(a: Awaited<ReturnType<typeof actor>>) {
  return deletion.request(
    await ticket(true),
    a.headers,
    {
      operationId: randomUUID(),
      expectedRevision: a.session.user.revision,
      grant: a.grant.data.grant,
      confirm: 'delete_my_account',
    },
    newOpaqueSecret(),
  );
}
test('deletion committed before actual worker authorization prevents any fake-provider submission', async () => {
  const a = await actor('delete-before'),
    send = vi.fn<MailTransport['send']>(async () => ({
      outcome: 'provider_accepted',
      reason: 'smtp_accepted',
    }));
  expect((await remove(a)).state).toBe('requested');
  expect(await f.service({ kind: 'synthetic', send }).dispatch(a.delivery.id)).toEqual({
    status: 'skipped',
  });
  expect(send).not.toHaveBeenCalled();
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.account_message_attempts WHERE delivery_id=$1',
        [a.delivery.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
});
test('a previously authorized fake send may finish after deletion; its actual outcome remains and no new send occurs', async () => {
  const a = await actor('delete-after');
  let release: ((result: MailOutcome) => void) | undefined;
  const held = new Promise<MailOutcome>((resolve) => {
      release = resolve;
    }),
    send = vi.fn<MailTransport['send']>(() => held),
    service = f.service({ kind: 'synthetic', send });
  const running = service.dispatch(a.delivery.id);
  try {
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1), { timeout: 5000 });
    expect(
      (
        await f.owner.query(
          'SELECT outcome FROM app.account_message_attempts WHERE delivery_id=$1',
          [a.delivery.id],
        )
      ).rows[0]?.outcome,
    ).toBe('authorized');
    expect((await remove(a)).state).toBe('requested');
  } finally {
    if (release) release({ outcome: 'provider_accepted', reason: 'smtp_accepted' });
  }
  expect(await running).toEqual({ status: 'skipped' });
  expect(
    (
      await f.owner.query(
        'SELECT outcome,finished_at IS NOT NULL AS finished FROM app.account_message_attempts WHERE delivery_id=$1',
        [a.delivery.id],
      )
    ).rows[0],
  ).toMatchObject({ outcome: 'provider_accepted', finished: true });
  expect(
    (
      await f.owner.query(
        'SELECT state,payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [a.delivery.id],
      )
    ).rows[0],
  ).toMatchObject({ state: 'cancelled', payload_ciphertext: null });
  expect(await service.dispatch(a.delivery.id)).toEqual({ status: 'skipped' });
  expect(send).toHaveBeenCalledTimes(1);
});
