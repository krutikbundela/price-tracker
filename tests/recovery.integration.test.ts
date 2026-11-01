import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { Flow, NativeSession, WebBootstrap, WebSession } from '@price-tracker/contracts';
import {
  RecoveryService,
  PasswordResetService,
  ClientNetwork,
  newOpaqueSecret,
  type ProofPermit,
  type RequestAdmission,
} from '@price-tracker/server';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
import type { MailRow } from '../packages/server/src/modules/auth/mail-store.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>,
  recovery: RecoveryService,
  reset: PasswordResetService;
let ip = 1;
const nextPassword = 'Independent synthetic reset passphrase 8265!';
beforeAll(async () => {
  f = await browserAuthFixture({ flows: true, grants: true });
  recovery = new RecoveryService({ ...f, admission: f.gate });
  reset = new PasswordResetService({ ...f, admission: f.gate, passwords: f.passwords });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function ticket(): Promise<RequestAdmission> {
  const ingress = await f.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.' + ip++));
  if (ingress.status !== 'admitted') throw Error('Owned ingress missing');
  expect(await f.gate.classify(ingress.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  return ingress.ticket;
}
async function account() {
  const a = await f.account();
  // Existing synthetic account predates every subsequently aged proof.
  await f.owner.query(
    "WITH c AS(SELECT clock_timestamp()-interval '1 day' AS at) UPDATE app.users SET external_effects_enabled=true,created_at=c.at,updated_at=c.at,email_verified_at=c.at FROM c WHERE id=$1",
    [a.id],
  );
  await f.owner.query(
    'UPDATE app.password_credentials c SET created_at=u.created_at,updated_at=u.created_at,changed_at=u.created_at FROM app.users u WHERE c.user_id=u.id AND u.id=$1',
    [a.id],
  );
  return a;
}
async function login(email: string, password = f.phrase) {
  return f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email, password },
  });
}
async function webLogin(email: string) {
  const response = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { origin: f.origin, 'x-pt-web-request': '1' },
  });
  expect(response.statusCode).toBe(200);
  const bootstrap = WebBootstrap.parse(response.json().data),
    cookies = cookieJar(response.headers['set-cookie']);
  const signed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: f.origin,
      cookie: cookies,
      'content-type': 'application/json',
      'x-csrf-token': bootstrap.csrfToken,
    },
    payload: { email, password: f.phrase, expectedContextRevision: bootstrap.contextRevision },
  });
  expect(signed.statusCode).toBe(200);
  return {
    data: WebSession.parse(signed.json().data),
    cookie: cookieJar(signed.headers['set-cookie'], cookies),
  };
}
async function row(flow: Flow) {
  const print = f.crypto.fingerprints(
    'email_flow',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: null,
      context: 'auth_flow_lookup_v1',
    },
    flow.flowHandle,
  )[0];
  if (!print) throw Error('Owned flow verifier missing');
  const value = (
    await f.owner.query<{
      id: string;
      user_id: string | null;
      purpose: string;
      state: string;
      credential_revision: string | null;
      candidate_password_phc: string | null;
      attempt_count: number;
      issued_at: Date;
      expires_at: Date;
    }>('SELECT * FROM app.auth_challenges WHERE flow_key_id=$1 AND flow_digest=$2', [
      print.keyId,
      print.digest,
    ])
  ).rows[0];
  if (!value) throw Error('Owned flow missing');
  return value;
}
async function load(flow: Flow) {
  const challenge = await row(flow),
    mail = (
      await f.owner.query<MailRow>(
        'SELECT * FROM app.account_message_deliveries WHERE challenge_id=$1',
        [challenge.id],
      )
    ).rows[0];
  if (
    !mail ||
    mail.payload_crypto_version !== 1 ||
    mail.payload_key_id === null ||
    mail.payload_nonce === null ||
    mail.payload_ciphertext === null ||
    mail.payload_tag === null ||
    mail.payload_envelope_revision === null
  )
    throw Error('Owned mail envelope missing');
  const body = await f.crypto.open(
    {
      purpose: 'account_mail',
      ownerId: mail.user_id,
      recordId: mail.id,
      envelopeRevision: mail.payload_envelope_revision,
    },
    {
      cryptoVersion: mail.payload_crypto_version,
      keyId: mail.payload_key_id,
      nonce: mail.payload_nonce,
      ciphertext: mail.payload_ciphertext,
      tag: mail.payload_tag,
      envelopeRevision: mail.payload_envelope_revision,
    },
  );
  if (!('code' in body)) throw Error('Owned mail body missing');
  return { flow, challenge, mail, body };
}
async function request(email: string) {
  const result = await recovery.request(await ticket(), { email });
  if (result.status !== 'accepted') throw Error('Owned recovery not accepted: ' + result.status);
  return Flow.parse(result.flow);
}
type Data = Awaited<ReturnType<typeof load>>;
const body = (d: Data, newPassword = nextPassword, code = d.body.code) => ({
  flowHandle: d.flow.flowHandle,
  code,
  newPassword,
});
async function reserve(
  d: Data,
  password = nextPassword,
  receiptKey = newOpaqueSecret(),
  service = reset,
): Promise<ProofPermit> {
  const result = await service.reserve(await ticket(), body(d, password), {
    transport: 'native',
    receiptKey,
  });
  expect(result.status).toBe('reserved');
  if (result.status !== 'reserved') throw Error('Owned reset reservation unavailable');
  return result.permit;
}
async function state(id: string) {
  return (
    await f.owner.query<{
      revision: string;
      security_epoch: string;
      password_phc: string;
      credential_revision: string;
      verified: Date;
    }>(
      'SELECT u.revision::text,u.security_epoch::text,c.password_phc,c.revision::text AS credential_revision,u.email_verified_at AS verified FROM app.users u JOIN app.password_credentials c ON c.user_id=u.id WHERE u.id=$1',
      [id],
    )
  ).rows[0];
}
test('recovery creates a revision-bound protected intent while changing no account, password or session', async () => {
  const a = await account(),
    signed = await login(a.email);
  expect(signed.statusCode).toBe(200);
  const before = await state(a.id),
    data = await load(await request(a.email));
  expect(await state(a.id)).toEqual(before);
  expect(data.challenge).toMatchObject({
    user_id: a.id,
    purpose: 'password_recovery',
    state: 'issued',
    credential_revision: '1',
    candidate_password_phc: null,
  });
  expect(data.challenge.expires_at.getTime() - data.challenge.issued_at.getTime()).toBe(600000);
  expect(data.body).toMatchObject({
    email: a.email,
    purpose: 'password_recovery',
    expiresAt: data.flow.expiresAt,
  });
  expect(data.body.code).toMatch(/^[0-9]{8}$/);
  expect(JSON.stringify(data.mail)).not.toContain(data.body.code);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='active'",
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.outbox_events WHERE aggregate_id=$1',
        [data.mail.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});
test('unknown, pending and closed-effect identities get the same inert public flow without mail or an active credential', async () => {
  const disabled = await account();
  await f.owner.query('UPDATE app.users SET external_effects_enabled=false WHERE id=$1', [
    disabled.id,
  ]);
  const pending = randomUUID() + '@example.invalid';
  await f.owner.query(
    "INSERT INTO app.users(id,email_address,canonical_email,pending_expires_at) VALUES($1,$2,$2,clock_timestamp()+interval '2 days')",
    [randomUUID(), pending],
  );
  for (const email of [randomUUID() + '@example.invalid', pending, disabled.email]) {
    const flow = await request(email),
      c = await row(flow);
    expect(Object.keys(flow).sort()).toEqual(
      ['acknowledgement', 'expiresAt', 'flowHandle', 'purpose', 'resendAvailableAt'].sort(),
    );
    expect(c).toMatchObject({
      user_id: null,
      state: 'decoy',
      candidate_password_phc: null,
      credential_revision: null,
    });
    expect(
      (
        await f.owner.query(
          'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE challenge_id=$1',
          [c.id],
        )
      ).rows[0]?.n,
    ).toBe(0);
    expect(
      (
        await reset.verify(
          await ticket(),
          { flowHandle: flow.flowHandle, code: '00000000', newPassword: nextPassword },
          { transport: 'native', receiptKey: newOpaqueSecret() },
        )
      ).status,
    ).toBe('invalid');
  }
});
test('malformed/weak/account-derived passwords are rejected before consuming a proof attempt', async () => {
  const a = await account(),
    d = await load(await request(a.email));
  for (const password of ['short', 'A'.repeat(129), a.email]) {
    expect(
      (
        await reset.reserve(await ticket(), body(d, password), {
          transport: 'native',
          receiptKey: newOpaqueSecret(),
        })
      ).status,
    ).toBe('invalid');
    expect((await row(d.flow)).attempt_count).toBe(0);
  }
  await expect(
    reset.reserve(
      await ticket(),
      { ...body(d), extra: true },
      { transport: 'native', receiptKey: newOpaqueSecret() },
    ),
  ).rejects.toThrow();
  expect((await row(d.flow)).attempt_count).toBe(0);
});
test('a correct fifth reservation installs once, requires normal new-password login and revokes every old authority', async () => {
  const a = await account(),
    original = await login(a.email);
  expect(original.statusCode).toBe(200);
  const session = NativeSession.parse(original.json().data);
  const browser = await webLogin(a.email);
  const grantResponse = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: {
      'x-pt-client': 'native',
      authorization: 'Bearer ' + session.accessSecret,
      'x-pt-account-id': a.id,
    },
    payload: {
      password: f.phrase,
      target: { action: 'password_change', accountRevision: session.user.revision },
    },
  });
  expect(grantResponse.statusCode).toBe(200);
  const rotated = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/renew',
    headers: { 'x-pt-client': 'native' },
    payload: { renewalSecret: session.renewalSecret, operationId: newOpaqueSecret() },
  });
  expect(rotated.statusCode).toBe(200);
  expect((await login(a.email)).statusCode).toBe(200);
  const d = await load(await request(a.email)),
    receiptKey = newOpaqueSecret(),
    old = await state(a.id);
  for (let i = 0; i < 4; i++)
    expect(
      (
        await reset.verify(
          await ticket(),
          body(d, nextPassword, d.body.code === '00000000' ? '11111111' : '00000000'),
          { transport: 'native', receiptKey: newOpaqueSecret() },
        )
      ).status,
    ).toBe('invalid');
  const permit = await reserve(d, nextPassword, receiptKey);
  expect((await row(d.flow)).attempt_count).toBe(5);
  expect(await reset.finish(permit)).toEqual({
    status: 'verified',
    acknowledgement: { acknowledged: true },
  });
  expect((await reset.finish(permit)).status).toBe('invalid');
  const after = await state(a.id);
  expect(after?.verified).toEqual(old?.verified);
  expect(after?.security_epoch).toBe((BigInt(old?.security_epoch ?? '0') + 1n).toString());
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='active'",
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.session_tokens WHERE user_id=$1 AND state='current'",
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.session_rotation_replays WHERE user_id=$1 AND payload_ciphertext IS NOT NULL',
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.reauth_grants WHERE user_id=$1 AND invalidated_at IS NULL',
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [d.mail.id],
      )
    ).rows[0]?.payload_ciphertext,
  ).toBeNull();
  expect((await login(a.email)).statusCode).toBe(401);
  const bootstrap = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { origin: f.origin, cookie: browser.cookie, 'x-pt-web-request': '1' },
  });
  expect(WebBootstrap.parse(bootstrap.json().data).mode).toBe('anonymous');
  expect((await login(a.email, nextPassword)).statusCode).toBe(200);
});
test('a wrong fifth proof exhausts and erases it without changing credentials or sessions', async () => {
  const a = await account(),
    before = await state(a.id),
    d = await load(await request(a.email));
  for (let i = 0; i < 5; i++)
    expect(
      (
        await reset.verify(
          await ticket(),
          body(d, nextPassword, d.body.code === '00000000' ? '11111111' : '00000000'),
          { transport: 'native', receiptKey: newOpaqueSecret() },
        )
      ).status,
    ).toBe('invalid');
  const c = await row(d.flow);
  expect(c.state).toBe('exhausted');
  expect(
    (
      await reset.verify(await ticket(), body(d), {
        transport: 'native',
        receiptKey: newOpaqueSecret(),
      })
    ).status,
  ).toBe('invalid');
  expect(await state(a.id)).toEqual(before);
});
test('two concurrent valid resets commit one winning credential and safe outcome', async () => {
  const a = await account(),
    d = await load(await request(a.email)),
    other = 'Second independent reset candidate 6294!';
  const left = await reserve(d),
    right = await reserve(d, other),
    results = await Promise.all([reset.finish(left), reset.finish(right)]);
  expect(results.filter((r) => r.status === 'verified')).toHaveLength(1);
  expect(results.filter((r) => r.status === 'invalid')).toHaveLength(1);
  const current = await state(a.id);
  if (!current) throw Error('Owned credential missing');
  const matches = [
    (await f.passwords.verifyCurrent(nextPassword, current.password_phc)).valid,
    (await f.passwords.verifyCurrent(other, current.password_phc)).valid,
  ];
  expect(matches.filter(Boolean)).toHaveLength(1);
  expect(current.credential_revision).toBe('2');
});
test('completed reset has a narrow body-bound receipt across lost acknowledgement, with no repeat effect or session', async () => {
  const a = await account(),
    d = await load(await request(a.email)),
    key = newOpaqueSecret(),
    context = { transport: 'native', receiptKey: key };
  const permit = await reserve(d, nextPassword, key),
    original = f.db.transaction.bind(f.db);
  const lost = vi.spyOn(f.db, 'transaction').mockImplementationOnce(async (operation) => {
    await original(operation);
    throw Error('Owned commit acknowledgement loss');
  });
  try {
    expect((await reset.finish(permit)).status).toBe('unavailable');
  } finally {
    lost.mockRestore();
  }
  expect((await reset.verify(await ticket(), body(d), context)).status).toBe('already_committed');
  expect(
    (await reset.verify(await ticket(), body(d, 'Changed valid reset phrase 5093!'), context))
      .status,
  ).toBe('conflict');
  expect(
    (await reset.verify(await ticket(), body(d), { ...context, receiptKey: newOpaqueSecret() }))
      .status,
  ).toBe('invalid');
  const status = await reset.status(
    await ticket(),
    { flowHandle: d.flow.flowHandle, receiptKey: key },
    'native',
  );
  expect(status).toMatchObject({
    status: 'ok',
    receipt: {
      operation: 'resetPasswordNative',
      state: 'completed',
      resourceId: null,
      resourceRevision: null,
      originalStatus: 200,
    },
  });
  expect((await state(a.id))?.credential_revision).toBe('2');
  expect(
    (await f.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [a.id]))
      .rows[0]?.n,
  ).toBe(0);
});
test('a password reset committed during an old-password login fences issuance from its earlier hash', async () => {
  const a = await account(),
    d = await load(await request(a.email));
  f.hookAfterVerification(async () => {
    expect(
      (
        await reset.verify(await ticket(), body(d), {
          transport: 'native',
          receiptKey: newOpaqueSecret(),
        })
      ).status,
    ).toBe('verified');
  });
  expect((await login(a.email)).statusCode).toBe(401);
  expect((await login(a.email, nextPassword)).statusCode).toBe(200);
});
test('a winning reset during another hash computation cannot be overwritten by its stale reservation', async () => {
  const a = await account(),
    d = await load(await request(a.email)),
    winner = 'A winning fresh reset password 5926!';
  const winningPermit = await reserve(d, winner);
  const stale = new PasswordResetService({
    ...f,
    admission: f.gate,
    passwords: {
      validateNew: (...args) => f.passwords.validateNew(...args),
      hashNew: async (...args) => {
        const hash = await f.passwords.hashNew(...args);
        expect((await reset.finish(winningPermit)).status).toBe('verified');
        return hash;
      },
    },
  });
  const stalePermit = await reserve(d, nextPassword, newOpaqueSecret(), stale);
  expect((await stale.finish(stalePermit)).status).toBe('invalid');
  const current = await state(a.id);
  if (!current) throw Error('Owned credential missing');
  expect((await f.passwords.verifyCurrent(winner, current.password_phc)).valid).toBe(true);
  expect((await f.passwords.verifyCurrent(nextPassword, current.password_phc)).valid).toBe(false);
});
test('lifecycle and credential changes after proof reservation prevent installation', async () => {
  for (const change of ['credential', 'suspend']) {
    const a = await account(),
      d = await load(await request(a.email)),
      permit = await reserve(d),
      before = await state(a.id);
    if (change === 'credential')
      await f.owner.query(
        'UPDATE app.password_credentials SET revision=revision+1 WHERE user_id=$1',
        [a.id],
      );
    else
      await f.owner.query(
        "UPDATE app.users SET status='suspended',external_effects_enabled=false WHERE id=$1",
        [a.id],
      );
    expect((await reset.finish(permit)).status).toBe('invalid');
    expect((await state(a.id))?.password_phc).toBe(before?.password_phc);
  }
});
test('registration proof and its provisional hash never authorize a recovery reset', async () => {
  if (!f.flows) throw Error('Owned registration composition missing');
  const result = await f.flows.registration.request(await ticket(), {
    email: 'flow-one@example.invalid',
    password: f.phrase,
  });
  if (result.status !== 'accepted') throw Error('Owned registration missing');
  const d = await load(result.flow);
  expect(
    (
      await reset.verify(await ticket(), body(d), {
        transport: 'native',
        receiptKey: newOpaqueSecret(),
      })
    ).status,
  ).toBe('invalid');
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [d.challenge.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect((await row(d.flow)).state).toBe('issued');
});

// Seed a consistent earlier issuance using fresh protected ciphertext/nonce,
// never a production clock override or a real ten-minute wait.
async function age(d: Data, milliseconds: number): Promise<Data> {
  if (!Number.isInteger(milliseconds) || milliseconds < 0 || milliseconds > 599000)
    throw Error('Invalid owned age');
  const shifted = new Date(d.challenge.expires_at.getTime() - milliseconds).toISOString();
  const prepared = await f.crypto.prepare(
    {
      purpose: 'account_mail',
      ownerId: d.mail.user_id,
      recordId: d.mail.id,
      envelopeRevision: (BigInt(d.mail.payload_envelope_revision ?? '0') + 1n).toString(),
    },
    { ...d.body, expiresAt: shifted },
  );
  await f.db.transaction(async (tx) => {
    const e = await prepared.fieldsForWrite(tx);
    await tx.client.query(
      "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-$2::integer*interval '1 millisecond',expires_at=expires_at-$2::integer*interval '1 millisecond' WHERE admission_id=$1",
      [d.challenge.id, milliseconds],
    );
    await tx.client.query(
      "UPDATE app.auth_challenges SET issued_at=issued_at-$2::integer*interval '1 millisecond',expires_at=expires_at-$2::integer*interval '1 millisecond',created_at=created_at-$2::integer*interval '1 millisecond',updated_at=updated_at-$2::integer*interval '1 millisecond' WHERE id=$1",
      [d.challenge.id, milliseconds],
    );
    await tx.client.query(
      "UPDATE app.account_message_deliveries SET not_before=not_before-$2::integer*interval '1 millisecond',expires_at=expires_at-$2::integer*interval '1 millisecond',payload_crypto_version=$3,payload_key_id=$4,payload_nonce=$5,payload_ciphertext=$6,payload_tag=$7,payload_envelope_revision=$8 WHERE id=$1",
      [
        d.mail.id,
        milliseconds,
        e.cryptoVersion,
        e.keyId,
        e.nonce,
        e.ciphertext,
        e.tag,
        e.envelopeRevision,
      ],
    );
  });
  await f.owner.query(
    "UPDATE app.outbox_events SET not_before=not_before-$2::integer*interval '1 millisecond',expires_at=expires_at-$2::integer*interval '1 millisecond' WHERE aggregate_id=$1",
    [d.mail.id, milliseconds],
  );
  return load(
    Flow.parse({
      ...d.flow,
      expiresAt: shifted,
      resendAvailableAt: new Date(
        Date.parse(d.flow.resendAvailableAt) - milliseconds,
      ).toISOString(),
    }),
  );
}
test('durable resend spacing applies to real and decoy flows, superseding only the current owned recovery code', async () => {
  const a = await account(),
    before = await state(a.id),
    initial = await load(await request(a.email));
  expect(
    (await recovery.resend(await ticket(), { flowHandle: initial.flow.flowHandle })).status,
  ).toBe('limited');
  const old = await age(initial, 61000),
    next = await recovery.resend(await ticket(), { flowHandle: old.flow.flowHandle });
  if (next.status !== 'accepted') throw Error('Owned resend not accepted: ' + next.status);
  const fresh = await load(next.flow);
  expect((await row(old.flow)).state).toBe('superseded');
  expect(
    (
      await f.owner.query(
        'SELECT payload_ciphertext FROM app.account_message_deliveries WHERE id=$1',
        [old.mail.id],
      )
    ).rows[0]?.payload_ciphertext,
  ).toBeNull();
  expect(
    (
      await reset.verify(await ticket(), body(old), {
        transport: 'native',
        receiptKey: newOpaqueSecret(),
      })
    ).status,
  ).toBe('invalid');
  expect(await state(a.id)).toEqual(before);
  expect(
    (
      await reset.verify(await ticket(), body(fresh), {
        transport: 'native',
        receiptKey: newOpaqueSecret(),
      })
    ).status,
  ).toBe('verified');
  const decoy = await request(randomUUID() + '@example.invalid');
  expect((await recovery.resend(await ticket(), { flowHandle: decoy.flowHandle })).status).toBe(
    'limited',
  );
});
test('expiry during password hashing invalidates the reserved proof without changing credentials', async () => {
  const a = await account(),
    before = await state(a.id),
    d = await age(await load(await request(a.email)), 598000);
  const slow = new PasswordResetService({
    ...f,
    admission: f.gate,
    passwords: {
      validateNew: (...args) => f.passwords.validateNew(...args),
      hashNew: async (...args) => {
        const hash = await f.passwords.hashNew(...args);
        await f.owner.query('SELECT pg_sleep(2.2)');
        return hash;
      },
    },
  });
  const permit = await reserve(d, nextPassword, newOpaqueSecret(), slow);
  expect((await slow.finish(permit)).status).toBe('invalid');
  expect(await state(a.id)).toEqual(before);
});
test('actual SQL credential/revocation work rolls back when the transaction fails before commit', async () => {
  const a = await account(),
    signed = await login(a.email),
    before = await state(a.id),
    d = await load(await request(a.email)),
    permit = await reserve(d);
  expect(signed.statusCode).toBe(200);
  const original = f.db.transaction.bind(f.db),
    failed = vi.spyOn(f.db, 'transaction').mockImplementationOnce(async (operation) =>
      original(async (tx) => {
        await operation(tx);
        throw Error('Owned pre-commit failure');
      }),
    );
  try {
    expect((await reset.finish(permit)).status).toBe('unavailable');
  } finally {
    failed.mockRestore();
  }
  expect(await state(a.id)).toEqual(before);
  expect((await row(d.flow)).state).toBe('issued');
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='active'",
        [a.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});
