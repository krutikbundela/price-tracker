import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { resolve } from 'node:path';
import {
  RegistrationService,
  RegistrationPolicy,
  EmailProofService,
  PasswordService,
  PasswordBlocklist,
  ClientNetwork,
  newOpaqueSecret,
  type ProofPermit,
  type RequestAdmission,
} from '@price-tracker/server';
import type { Flow } from '@price-tracker/contracts';
import { abuseFixture } from '../../../tests/support/abuse-fixture.js';

let fixture: Awaited<ReturnType<typeof abuseFixture>>,
  passwords: PasswordService,
  registration: RegistrationService,
  proof: EmailProofService;
let sequence = 10;
const phrase = 'A synthetic proof candidate phrase 9042!';
const names = [
  'fifth',
  'exhaust',
  'race-proof',
  'lost-proof',
  'supersede-proof',
  'expired-proof',
  'broken-phc',
  'key-proof',
  'duplicate-proof',
  'rollback-proof',
  'native-proof',
  'unknown-reserve',
  'revision-proof',
  'draining-proof',
];
beforeAll(async () => {
  fixture = await abuseFixture([
    'email_flow',
    'email_code',
    'account_mail',
    'idempotency_key',
    'idempotency_fingerprint',
  ]);
  passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  const policy = new RegistrationPolicy({
    schemaVersion: 1,
    environment: fixture.db.config.environment,
    deploymentId: fixture.db.config.deploymentId,
    configRevision: fixture.db.config.configRevision,
    registrationEnabled: true,
    registrationAllowlist: names.map((name) => name + '@example.invalid'),
  });
  registration = new RegistrationService({
    db: fixture.db,
    crypto: fixture.crypto,
    admission: fixture.gate,
    policy,
    passwords,
  });
  proof = new EmailProofService({
    db: fixture.db,
    crypto: fixture.crypto,
    admission: fixture.gate,
    policy,
  });
}, 120000);
afterAll(async () => {
  passwords?.close();
  if (fixture) await fixture.dispose();
});
async function ticket(): Promise<RequestAdmission> {
  const result = await fixture.gate.begin(
    ClientNetwork.fromSocketAddress('198.51.100.' + sequence++),
  );
  if (result.status !== 'admitted') throw new Error('Missing proof ingress');
  expect(await fixture.gate.classify(result.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  return result.ticket;
}
async function signup(name: string) {
  const result = await registration.request(await ticket(), {
    email: name + '@example.invalid',
    password: phrase,
  });
  if (result.status !== 'accepted') throw new Error('Missing synthetic proof flow');
  return loadFlow(result.flow);
}
async function loadFlow(flow: Flow) {
  const digest = fixture.crypto.fingerprints(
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
  if (!digest) throw new Error('Missing lookup verifier');
  const row = (
    await fixture.owner.query<{
      id: string;
      user_id: string;
      candidate_password_phc: string;
      expires_at: Date;
    }>(
      'SELECT id,user_id,candidate_password_phc,expires_at FROM app.auth_challenges WHERE flow_key_id=$1 AND flow_digest=$2',
      [digest.keyId, digest.digest],
    )
  ).rows[0];
  if (!row) throw new Error('Missing current challenge');
  const mail = (
    await fixture.owner.query(
      'SELECT * FROM app.account_message_deliveries WHERE challenge_id=$1',
      [row.id],
    )
  ).rows[0];
  if (!mail) throw new Error('Missing protected test intent');
  const body = await fixture.crypto.open(
    {
      purpose: 'account_mail',
      ownerId: row.user_id,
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
  if (!('code' in body)) throw new Error('Incorrect protected intent');
  return { flow, row, code: body.code, input: { flowHandle: flow.flowHandle, code: body.code } };
}
const context = (key = newOpaqueSecret()) => ({ transport: 'web' as const, receiptKey: key });
function reserved(result: Awaited<ReturnType<typeof proof.reserve>>): ProofPermit {
  if (result.status !== 'reserved') throw new Error('Proof was not reserved: ' + result.status);
  return result.permit;
}

test('a correct fifth reserved proof installs only its candidate, activates once and grants no session', async () => {
  const data = await signup('fifth'),
    wrong = data.code === '00000000' ? '11111111' : '00000000';
  for (let index = 0; index < 4; index++)
    expect(await proof.verify(await ticket(), { ...data.input, code: wrong }, context())).toEqual({
      status: 'invalid',
    });
  const ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  expect(
    (
      await fixture.owner.query('SELECT attempt_count,state FROM app.auth_challenges WHERE id=$1', [
        data.row.id,
      ])
    ).rows[0],
  ).toEqual({ attempt_count: 5, state: 'issued' });
  expect(() => JSON.stringify(permit)).toThrow('not serializable');
  expect(await proof.finish(permit)).toEqual({
    status: 'verified',
    acknowledgement: { acknowledged: true },
  });
  expect(await proof.finish(permit)).toEqual({ status: 'invalid' });
  expect(
    (
      await fixture.owner.query(
        'SELECT status,email_verified_at IS NOT NULL AS verified,security_epoch::text AS epoch FROM app.users WHERE id=$1',
        [data.row.user_id],
      )
    ).rows[0],
  ).toEqual({ status: 'active', verified: true, epoch: '2' });
  expect(
    (
      await fixture.owner.query(
        'SELECT password_phc FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.password_phc,
  ).toBe(data.row.candidate_password_phc);
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        data.row.user_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,candidate_password_phc,code_digest FROM app.auth_challenges WHERE id=$1',
        [data.row.id],
      )
    ).rows[0],
  ).toEqual({ state: 'consumed', candidate_password_phc: null, code_digest: null });
  const attempts = await fixture.owner.query(
    'SELECT attempt_number,reservation_state FROM app.auth_proof_attempts WHERE challenge_id=$1 ORDER BY attempt_number',
    [data.row.id],
  );
  expect(attempts.rows.map((row) => row.reservation_state)).toEqual([
    'rejected',
    'rejected',
    'rejected',
    'rejected',
    'committed',
  ]);
  expect(attempts.rows.map((row) => row.attempt_number)).toEqual([1, 2, 3, 4, 5]);
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toEqual({
    status: 'ok',
    receipt: {
      operation: 'verifyEmailWeb',
      resourceId: null,
      resourceRevision: null,
      state: 'completed',
      originalStatus: 200,
      expiresAt: data.flow.expiresAt,
    },
  });
  expect(await proof.verify(await ticket(), data.input, ctx)).toEqual({
    status: 'already_committed',
  });
});

test('a wrong fifth exhausts only the challenge and erases its candidate without activating or issuing a receipt', async () => {
  const data = await signup('exhaust'),
    wrong = data.code === '00000000' ? '11111111' : '00000000',
    ctx = context();
  for (let index = 0; index < 5; index++)
    expect(await proof.verify(await ticket(), { ...data.input, code: wrong }, ctx)).toEqual({
      status: 'invalid',
    });
  expect(await proof.verify(await ticket(), data.input, context())).toEqual({ status: 'invalid' });
  expect(
    (
      await fixture.owner.query(
        'SELECT attempt_count,state,candidate_password_phc,code_digest FROM app.auth_challenges WHERE id=$1',
        [data.row.id],
      )
    ).rows[0],
  ).toEqual({
    attempt_count: 5,
    state: 'exhausted',
    candidate_password_phc: null,
    code_digest: null,
  });
  expect(
    (
      await fixture.owner.query('SELECT status,email_verified_at FROM app.users WHERE id=$1', [
        data.row.user_id,
      ])
    ).rows[0],
  ).toEqual({ status: 'pending_verification', email_verified_at: null });
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.api_idempotency_records WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('concurrent valid reservations produce at most one credential transition and safe completed receipt', async () => {
  const data = await signup('race-proof'),
    ctx1 = context(),
    ctx2 = context();
  const first = reserved(await proof.reserve(await ticket(), data.input, ctx1)),
    second = reserved(await proof.reserve(await ticket(), data.input, ctx2));
  const results = await Promise.all([proof.finish(first), proof.finish(second)]);
  expect(results.filter((row) => row.status === 'verified')).toHaveLength(1);
  expect(results.filter((row) => row.status === 'invalid')).toHaveLength(1);
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(1);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.api_idempotency_records WHERE user_id=$1 AND state='completed'",
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});

test('lost completion acknowledgement is reconciled by the exact flow/key/transport without proof replay', async () => {
  const data = await signup('lost-proof'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  const commit = fixture.db.transaction.bind(fixture.db),
    lost = vi.spyOn(fixture.db, 'transaction').mockImplementation(async (operation) => {
      await commit(operation);
      throw new Error('Synthetic lost proof acknowledgement');
    });
  try {
    expect(await proof.finish(permit)).toEqual({ status: 'unavailable' });
  } finally {
    lost.mockRestore();
  }
  const status = await proof.status(
    await ticket(),
    { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
    'web',
  );
  expect(status.status).toBe('ok');
  if (status.status === 'ok') {
    expect(status.receipt.state).toBe('completed');
    expect(status.receipt.resourceId).toBeNull();
    expect(status.receipt.expiresAt).toBe(data.flow.expiresAt);
  }
  const wrong = await proof.status(
    await ticket(),
    { flowHandle: data.flow.flowHandle, receiptKey: newOpaqueSecret() },
    'web',
  );
  expect(wrong).toEqual({
    status: 'ok',
    receipt: {
      operation: 'proof',
      resourceId: null,
      resourceRevision: null,
      state: 'unavailable',
      originalStatus: null,
      expiresAt: null,
    },
  });
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'native',
    ),
  ).toEqual(wrong);
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: newOpaqueSecret(), receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toEqual(wrong);
  expect(await proof.verify(await ticket(), data.input, ctx)).toEqual({
    status: 'already_committed',
  });
});

test('same-key reservation is in progress without another attempt and body changes conflict after resend', async () => {
  const data = await signup('duplicate-proof'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  expect(await proof.reserve(await ticket(), data.input, ctx)).toEqual({
    status: 'in_progress',
    retryAfterSeconds: 1,
  });
  expect(
    (
      await fixture.owner.query('SELECT attempt_count FROM app.auth_challenges WHERE id=$1', [
        data.row.id,
      ])
    ).rows[0]?.attempt_count,
  ).toBe(1);
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { state: 'in_progress', originalStatus: null } });
  // Move only this run's admission timestamps to exercise spacing without sleeping.
  // No challenge/code/expiry is changed and no real delivery is involved.
  await fixture.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
    [data.row.id],
  );
  const next = await registration.resend(await ticket(), { flowHandle: data.flow.flowHandle });
  if (next.status !== 'accepted') throw new Error('Resend fixture unavailable: ' + next.status);
  const replacement = await loadFlow(next.flow);
  expect(await proof.finish(permit)).toEqual({ status: 'invalid' });
  expect(await proof.verify(await ticket(), data.input, context())).toEqual({ status: 'invalid' });
  expect(await proof.reserve(await ticket(), replacement.input, ctx)).toEqual({
    status: 'conflict',
  });
  expect(
    (
      await fixture.owner.query(
        'SELECT reservation_state FROM app.auth_proof_attempts WHERE challenge_id=$1',
        [data.row.id],
      )
    ).rows[0]?.reservation_state,
  ).toBe('expired');
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { state: 'unavailable', originalStatus: null } });
  expect(await proof.verify(await ticket(), replacement.input, context())).toMatchObject({
    status: 'verified',
  });
});

test('expired original flow cannot activate or extend a previously reserved receipt', async () => {
  const data = await signup('expired-proof'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  // Independently controlled owner fixture; preserve the exact ten-minute interval.
  await fixture.owner.query(
    "UPDATE app.auth_challenges SET issued_at=issued_at-interval '601 seconds',expires_at=expires_at-interval '601 seconds' WHERE id=$1",
    [data.row.id],
  );
  expect(await proof.finish(permit)).toEqual({ status: 'invalid' });
  expect(await proof.verify(await ticket(), data.input, context())).toEqual({ status: 'invalid' });
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({
    status: 'ok',
    receipt: { operation: 'proof', state: 'unavailable', expiresAt: null },
  });
  const saved = (
    await fixture.owner.query(
      'SELECT state,expires_at FROM app.api_idempotency_records WHERE user_id=$1',
      [data.row.user_id],
    )
  ).rows[0];
  expect(saved?.state).toBe('expired');
  expect(saved?.expires_at.toISOString()).toBe(data.flow.expiresAt);
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.row.user_id]))
      .rows[0]?.status,
  ).toBe('pending_verification');
});

test('invalid candidate verifier rolls back activation and preserves the unresolved safe receipt', async () => {
  const data = await signup('broken-phc'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  await fixture.owner.query(
    "UPDATE app.auth_challenges SET candidate_password_phc='malformed synthetic verifier' WHERE id=$1",
    [data.row.id],
  );
  expect(await proof.finish(permit)).toEqual({ status: 'unavailable' });
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.row.user_id]))
      .rows[0]?.status,
  ).toBe('pending_verification');
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { state: 'in_progress' } });
});

test('pre-commit failure rolls back credential, activation, consumption and completion together', async () => {
  const data = await signup('rollback-proof'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  const original = fixture.db.transaction.bind(fixture.db),
    fault = vi.spyOn(fixture.db, 'transaction').mockImplementation((operation) =>
      original(async (tx) => {
        await operation(tx);
        throw new Error('Synthetic pre-commit proof failure');
      }),
    );
  try {
    expect(await proof.finish(permit)).toEqual({ status: 'unavailable' });
  } finally {
    fault.mockRestore();
  }
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.row.user_id]))
      .rows[0]?.status,
  ).toBe('pending_verification');
  expect(
    (await fixture.owner.query('SELECT state FROM app.auth_challenges WHERE id=$1', [data.row.id]))
      .rows[0]?.state,
  ).toBe('issued');
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { state: 'in_progress' } });
  expect(await proof.finish(permit)).toEqual({ status: 'invalid' });
});

test('missing selected proof key fails closed without consuming attempts or installing credentials', async () => {
  const data = await signup('key-proof');
  await fixture.owner.query(
    "UPDATE app.crypto_key_versions SET state='read_only' WHERE purpose='email_code'",
  );
  try {
    expect(await proof.verify(await ticket(), data.input, context())).toEqual({
      status: 'unavailable',
    });
  } finally {
    await fixture.owner.query(
      "UPDATE app.crypto_key_versions SET state='write' WHERE purpose='email_code'",
    );
  }
  expect(
    (
      await fixture.owner.query('SELECT attempt_count FROM app.auth_challenges WHERE id=$1', [
        data.row.id,
      ])
    ).rows[0]?.attempt_count,
  ).toBe(0);
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(await proof.verify(await ticket(), data.input, context())).toMatchObject({
    status: 'verified',
  });
});

test('unknown and decoy flows never issue an owner receipt or grant account authority', async () => {
  const unknown = { flowHandle: newOpaqueSecret(), code: '00001234' },
    ctx = context();
  expect(await proof.verify(await ticket(), unknown, ctx)).toEqual({ status: 'invalid' });
  const decoy = await registration.request(await ticket(), {
    email: 'not-allowed@example.invalid',
    password: phrase,
  });
  if (decoy.status !== 'accepted') throw new Error('Decoy fixture unavailable');
  expect(
    await proof.verify(
      await ticket(),
      { flowHandle: decoy.flow.flowHandle, code: '00001234' },
      ctx,
    ),
  ).toEqual({ status: 'invalid' });
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: decoy.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({
    status: 'ok',
    receipt: { operation: 'proof', state: 'unavailable', resourceId: null },
  });
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='not-allowed@example.invalid'",
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    await proof.finish(
      Object.freeze({
        proofAdmission: true as const,
        toJSON(): never {
          throw new Error('fake');
        },
      }),
    ),
  ).toEqual({ status: 'invalid' });
});

test('native proof operation has a separate narrow receipt namespace and still issues no session', async () => {
  const data = await signup('native-proof'),
    ctx = { ...context(), transport: 'native' as const };
  expect(await proof.verify(await ticket(), data.input, ctx)).toMatchObject({ status: 'verified' });
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'native',
    ),
  ).toMatchObject({
    status: 'ok',
    receipt: {
      operation: 'verifyEmailNative',
      state: 'completed',
      resourceId: null,
      resourceRevision: null,
    },
  });
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { operation: 'proof', state: 'unavailable' } });
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        data.row.user_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});

test('an uncertain reservation preserves the attempt and receipt without automatically activating or retrying', async () => {
  const data = await signup('unknown-reserve'),
    ctx = context(),
    original = fixture.db.transaction.bind(fixture.db);
  const faults: { mockRestore(): void }[] = [];
  // Gate admission also uses this DB; acquire its classified ticket before injecting
  // the endpoint-only failure so ingress remains independently attributable.
  const admitted = await ticket();
  const reserve = proof.reserve.bind(proof);
  const admission = fixture.gate.operation.bind(fixture.gate);
  const gate = vi.spyOn(fixture.gate, 'operation').mockImplementation(async (...args) => {
    const result = await admission(...args);
    faults.push(
      vi.spyOn(fixture.db, 'transaction').mockImplementation(async (operation) => {
        await original(operation);
        throw new Error('Synthetic lost reservation acknowledgement');
      }),
    );
    return result;
  });
  try {
    expect(await reserve(admitted, data.input, ctx)).toEqual({ status: 'unavailable' });
  } finally {
    for (const fault of faults) fault.mockRestore();
    gate.mockRestore();
  }
  expect(
    (
      await fixture.owner.query('SELECT attempt_count FROM app.auth_challenges WHERE id=$1', [
        data.row.id,
      ])
    ).rows[0]?.attempt_count,
  ).toBe(1);
  expect(
    await proof.status(
      await ticket(),
      { flowHandle: data.flow.flowHandle, receiptKey: ctx.receiptKey },
      'web',
    ),
  ).toMatchObject({ status: 'ok', receipt: { state: 'in_progress' } });
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.row.user_id]))
      .rows[0]?.status,
  ).toBe('pending_verification');
});

test('a changed account revision fences a reserved completion and expires only its narrow receipt', async () => {
  const data = await signup('revision-proof'),
    ctx = context(),
    permit = reserved(await proof.reserve(await ticket(), data.input, ctx));
  await fixture.owner.query('UPDATE app.users SET revision=revision+1 WHERE id=$1', [
    data.row.user_id,
  ]);
  expect(await proof.finish(permit)).toEqual({ status: 'invalid' });
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [data.row.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  const receipt = (
    await fixture.owner.query(
      'SELECT state,safe_result FROM app.api_idempotency_records WHERE user_id=$1',
      [data.row.user_id],
    )
  ).rows[0];
  expect(receipt?.state).toBe('expired');
  expect(receipt?.safe_result.status).toBe('expired');
});

test('draining request admission cannot finalize a previously reserved proof', async () => {
  const data = await signup('draining-proof'),
    replica = await fixture.replica();
  const policy = new RegistrationPolicy({
    schemaVersion: 1,
    environment: replica.db.config.environment,
    deploymentId: replica.db.config.deploymentId,
    configRevision: replica.db.config.configRevision,
    registrationEnabled: true,
    registrationAllowlist: ['draining-proof@example.invalid'],
  });
  const service = new EmailProofService({
    db: replica.db,
    crypto: replica.crypto,
    admission: replica.gate,
    policy,
  });
  const started = await replica.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.240'));
  if (started.status !== 'admitted') throw new Error('Missing replica admission');
  expect(await replica.gate.classify(started.ticket, { accountId: null, sessionId: null })).toEqual(
    { status: 'admitted' },
  );
  const permit = reserved(await service.reserve(started.ticket, data.input, context()));
  replica.gate.close();
  expect(await service.finish(permit)).toEqual({ status: 'unavailable' });
  expect(
    (await fixture.owner.query('SELECT status FROM app.users WHERE id=$1', [data.row.user_id]))
      .rows[0]?.status,
  ).toBe('pending_verification');
});
