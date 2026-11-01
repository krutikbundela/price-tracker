import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  NativeSession,
  ActionGrant,
  DeletionAccepted,
  DeletionStatus,
  WebBootstrap,
  WebSession,
} from '@price-tracker/contracts';
import { newOpaqueSecret, RecoveryService, ClientNetwork } from '@price-tracker/server';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>,
  ip = 1;
beforeAll(async () => {
  f = await browserAuthFixture({ flows: true, grants: true, account: true, deletion: true });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function login(email: string) {
  return f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email, password: f.phrase },
  });
}
async function actor() {
  const owner = await f.account(),
    response = await login(owner.email);
  expect(response.statusCode).toBe(200);
  const s = NativeSession.parse(response.json().data),
    headers = {
      'x-pt-client': 'native',
      'x-pt-account-id': owner.id,
      authorization: 'Bearer ' + s.accessSecret,
      'content-type': 'application/json',
    };
  return { owner, s, headers };
}
type Actor = Awaited<ReturnType<typeof actor>>;
async function grant(a: Actor, action: 'account_delete' | 'logout_all' = 'account_delete') {
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target: { action, accountRevision: a.s.user.revision } },
  });
  expect(r.statusCode).toBe(200);
  return ActionGrant.parse(r.json().data).grant;
}
async function intent(a: Actor) {
  return {
    key: newOpaqueSecret(),
    body: {
      operationId: randomUUID(),
      expectedRevision: a.s.user.revision,
      grant: await grant(a),
      confirm: 'delete_my_account',
    },
  };
}
type Intent = Awaited<ReturnType<typeof intent>>;
async function remove(a: Actor, i: Intent) {
  return f.inject({
    method: 'POST',
    url: '/api/v1/me/deletion-requests',
    headers: { ...a.headers, 'idempotency-key': i.key },
    payload: i.body,
  });
}
async function status(operationId: string, receiptKey: string) {
  const r = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/deletion-status',
    headers: { 'x-pt-client': 'native' },
    payload: { operationId, receiptKey },
  });
  expect(r.statusCode).toBe(200);
  return DeletionStatus.parse(r.json().data);
}
async function snapshot(owner: string) {
  return (
    await f.owner.query(
      `SELECT u.status,u.external_effects_enabled,u.security_epoch::text,u.control_revision::text,u.revision::text,u.canonical_email,
    (SELECT count(*)::int FROM app.deletion_requests WHERE user_id=u.id) AS requests,
    (SELECT count(*)::int FROM app.outbox_events WHERE aggregate_id=u.id AND kind='delete_account') AS outbox,
    (SELECT count(*)::int FROM app.audit_events WHERE subject_user_id=u.id AND action='account_deletion_requested') AS audits,
    (SELECT count(*)::int FROM app.sessions WHERE user_id=u.id AND state='active') AS active_families,
    (SELECT count(*)::int FROM app.api_idempotency_records WHERE user_id=u.id AND operation='requestAccountDeletion') AS receipts FROM app.users u WHERE u.id=$1`,
      [owner],
    )
  ).rows[0];
}
test('deletion commits owned logical shutdown, safe audit/cleanup outbox and pre-generated locator receipt together', async () => {
  const a = await actor(),
    b = await actor(),
    sibling = await login(a.owner.email),
    i = await intent(a);
  expect(sibling.statusCode).toBe(200);
  const before = await snapshot(a.owner.id),
    r = await remove(a, i);
  expect(r.statusCode).toBe(202);
  const accepted = DeletionAccepted.parse(r.json().data);
  expect(accepted).toMatchObject({ operationId: i.body.operationId, state: 'requested' });
  expect(accepted.requestId).not.toBe(i.body.operationId);
  expect(accepted.effectsClosedAt).toBe(accepted.requestedAt);
  expect(Date.parse(accepted.receiptExpiresAt) - Date.parse(accepted.requestedAt)).toBe(86400000);
  const after = await snapshot(a.owner.id);
  expect(after).toMatchObject({
    status: 'deletion_requested',
    external_effects_enabled: false,
    requests: 1,
    outbox: 1,
    audits: 1,
    receipts: 1,
    active_families: 0,
    canonical_email: a.owner.email,
  });
  expect(BigInt(after.security_epoch)).toBe(BigInt(before.security_epoch) + 1n);
  expect(
    (await f.inject({ method: 'GET', url: '/api/v1/me', headers: a.headers })).statusCode,
  ).toBe(401);
  expect((await login(a.owner.email)).statusCode).toBe(401);
  expect((await snapshot(a.owner.id)).status).toBe('deletion_requested');
  expect(
    (await f.inject({ method: 'GET', url: '/api/v1/me', headers: b.headers })).statusCode,
  ).toBe(200);
  expect(await status(i.body.operationId, i.key)).toEqual({
    state: 'requested',
    requestedAt: accepted.requestedAt,
    effectsClosedAt: accepted.effectsClosedAt,
    completedAt: null,
    receiptExpiresAt: accepted.receiptExpiresAt,
  });
  expect(JSON.stringify(await status(i.body.operationId, i.key))).not.toMatch(
    /email|userId|requestId|reason|count|grant|receiptKey/,
  );
  const outbox = (
    await f.owner.query(
      "SELECT payload FROM app.outbox_events WHERE aggregate_id=$1 AND kind='delete_account'",
      [a.owner.id],
    )
  ).rows[0]?.payload;
  expect(outbox).toEqual({
    schemaVersion: 1,
    workKind: 'delete_account',
    recordId: accepted.requestId,
    revision: '1',
    generation: null,
    continuationReference: null,
  });
  expect(JSON.stringify(r.json())).not.toContain(i.key);
  expect(r.headers['cache-control']).toBe('no-store');
});
test('wrong locator/key, unknown and original24-hour expiry disclose only unavailable with null times', async () => {
  const a = await actor(),
    i = await intent(a);
  expect((await remove(a, i)).statusCode).toBe(202);
  const unavailable = {
    state: 'unavailable',
    requestedAt: null,
    effectsClosedAt: null,
    completedAt: null,
    receiptExpiresAt: null,
  };
  expect(await status(i.body.operationId, newOpaqueSecret())).toEqual(unavailable);
  expect(await status(randomUUID(), i.key)).toEqual(unavailable);
  await f.owner.query(
    "UPDATE app.deletion_requests SET state='processing',cleanup_stage='auth_pending',revision=revision+1 WHERE user_id=$1",
    [a.owner.id],
  );
  expect((await status(i.body.operationId, i.key)).state).toBe('processing');
  await f.owner.query(
    "UPDATE app.deletion_requests SET state='blocked',last_reason='synthetic_stage_pending',revision=revision+1 WHERE user_id=$1",
    [a.owner.id],
  );
  expect(await status(i.body.operationId, i.key)).toMatchObject({
    state: 'blocked',
    completedAt: null,
  });
  await f.owner.query(
    "UPDATE app.api_idempotency_records SET created_at=created_at-interval '25 hours',expires_at=expires_at-interval '25 hours' WHERE user_id=$1 AND operation='requestAccountDeletion'",
    [a.owner.id],
  );
  expect(await status(i.body.operationId, i.key)).toEqual(unavailable);
  expect((await snapshot(a.owner.id)).canonical_email).toBe(a.owner.email);
});
test('current owner, explicit confirmation, UUIDv4, current revision and delete-specific proof are mandatory', async () => {
  const a = await actor(),
    b = await actor(),
    i = await intent(a);
  for (const body of [
    { ...i.body, confirm: 'yes' },
    { ...i.body, operationId: '123e4567-e89b-12d3-a456-426614174000' },
    { ...i.body, userId: b.owner.id },
  ]) {
    const r = await f.inject({
      method: 'POST',
      url: '/api/v1/me/deletion-requests',
      headers: { ...a.headers, 'idempotency-key': i.key },
      payload: body,
    });
    expect(r.statusCode).toBe(400);
  }
  const stale = await remove(a, { ...i, body: { ...i.body, expectedRevision: '99' } });
  expect(stale.json().error.code).toBe('REVISION_CONFLICT');
  const wrong = await grant(a, 'logout_all');
  expect((await remove(a, { ...i, body: { ...i.body, grant: wrong } })).statusCode).toBe(403);
  const foreign = await f.inject({
    method: 'POST',
    url: '/api/v1/me/deletion-requests',
    headers: { ...a.headers, 'x-pt-account-id': b.owner.id, 'idempotency-key': i.key },
    payload: i.body,
  });
  expect(foreign.statusCode).toBe(401);
  expect(await snapshot(a.owner.id)).toMatchObject({
    status: 'active',
    requests: 0,
    outbox: 0,
    receipts: 0,
    audits: 0,
  });
  expect((await remove(a, i)).statusCode).toBe(202);
});
test('global locator conflict never closes another account, and competing same-owner requests admit once', async () => {
  const a = await actor(),
    b = await actor(),
    i = await intent(a),
    j = await intent(b);
  const results = await Promise.all([remove(a, i), remove(a, { ...i, key: newOpaqueSecret() })]);
  expect(results.filter((r) => r.statusCode === 202)).toHaveLength(1);
  expect(results.every((r) => [202, 401, 403, 409].includes(r.statusCode))).toBe(true);
  expect(await snapshot(a.owner.id)).toMatchObject({
    requests: 1,
    outbox: 1,
    audits: 1,
    receipts: 1,
  });
  const foreign = await remove(b, { ...j, body: { ...j.body, operationId: i.body.operationId } });
  expect(foreign.statusCode).toBe(409);
  expect(foreign.json().error.code).toBe('IDEMPOTENCY_CONFLICT');
  expect(await snapshot(b.owner.id)).toMatchObject({ status: 'active', requests: 0, outbox: 0 });
  expect((await remove(b, j)).statusCode).toBe(202);
});
test('simultaneous different owners with one locator admit exactly one and roll back the losing grant/effects', async () => {
  const a = await actor(),
    b = await actor(),
    i = await intent(a),
    j = await intent(b);
  const pair = await Promise.all([
    remove(a, i),
    remove(b, { ...j, body: { ...j.body, operationId: i.body.operationId } }),
  ]);
  expect(pair.filter((r) => r.statusCode === 202)).toHaveLength(1);
  expect(pair.filter((r) => r.statusCode === 409)).toHaveLength(1);
  const loser = pair[0]?.statusCode === 409 ? a : b,
    original = pair[0]?.statusCode === 409 ? i : j;
  expect(await snapshot(loser.owner.id)).toMatchObject({
    status: 'active',
    requests: 0,
    outbox: 0,
    receipts: 0,
  });
  expect(
    (await remove(loser, { ...original, body: { ...original.body, operationId: randomUUID() } }))
      .statusCode,
  ).toBe(202);
});
test.each(['before', 'after'] as const)(
  'actual %s-commit fault preserves atomic shutdown and safe receipt after lost202',
  async (point) => {
    const a = await actor(),
      i = await intent(a),
      original = f.db.transaction.bind(f.db);
    let injected = false;
    const hook = vi.spyOn(f.db, 'transaction').mockImplementation(async (work) => {
      if (point === 'before')
        return original(async (tx) => {
          const result = await work(tx);
          if (
            !injected &&
            (
              await tx.client.query('SELECT id FROM app.deletion_requests WHERE user_id=$1', [
                a.owner.id,
              ])
            ).rowCount === 1
          ) {
            injected = true;
            throw Error('Owned pre-commit deletion fault');
          }
          return result;
        });
      const result = await original(work);
      if (
        !injected &&
        (await f.owner.query('SELECT id FROM app.deletion_requests WHERE user_id=$1', [a.owner.id]))
          .rowCount === 1
      ) {
        injected = true;
        throw Error('Owned lost deletion acknowledgement');
      }
      return result;
    });
    try {
      expect((await remove(a, i)).statusCode).toBe(503);
      expect(injected).toBe(true);
    } finally {
      hook.mockRestore();
    }
    if (point === 'before') {
      expect(await snapshot(a.owner.id)).toMatchObject({
        status: 'active',
        requests: 0,
        outbox: 0,
        audits: 0,
        receipts: 0,
      });
      expect((await status(i.body.operationId, i.key)).state).toBe('unavailable');
      expect((await remove(a, i)).statusCode).toBe(202);
    }
    expect(await snapshot(a.owner.id)).toMatchObject({
      status: 'deletion_requested',
      requests: 1,
      outbox: 1,
      audits: 1,
      receipts: 1,
    });
    expect((await status(i.body.operationId, i.key)).state).toBe('requested');
  },
);
test('deletion fences a password-verified login and a prepared renewal before either finalizes', async () => {
  const a = await actor(),
    i = await intent(a);
  f.hookAfterVerification(async () => {
    expect((await remove(a, i)).statusCode).toBe(202);
  });
  expect((await login(a.owner.email)).statusCode).toBe(401);
  const b = await actor(),
    j = await intent(b),
    original = f.crypto.prepare.bind(f.crypto);
  let deleted = false;
  const hook = vi.spyOn(f.crypto, 'prepare').mockImplementation(async (binding, body) => {
    const prepared = await original(binding, body);
    if (!deleted && binding.purpose === 'renewal_replay') {
      deleted = true;
      expect((await remove(b, j)).statusCode).toBe(202);
    }
    return prepared;
  });
  try {
    const r = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/renew',
      headers: { 'x-pt-client': 'native' },
      payload: { renewalSecret: b.s.renewalSecret, operationId: newOpaqueSecret() },
    });
    expect(r.statusCode).toBe(401);
    expect(deleted).toBe(true);
  } finally {
    hook.mockRestore();
  }
  expect(await snapshot(b.owner.id)).toMatchObject({
    status: 'deletion_requested',
    active_families: 0,
  });
});
test('issued recovery proof/mail is fenced and erased while private purge remains pending', async () => {
  const a = await actor();
  await f.owner.query('UPDATE app.users SET external_effects_enabled=true WHERE id=$1', [
    a.owner.id,
  ]);
  const ingress = await f.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.' + ip++));
  if (ingress.status !== 'admitted') throw Error('Owned request required');
  expect((await f.gate.classify(ingress.ticket, { accountId: null, sessionId: null })).status).toBe(
    'admitted',
  );
  const recovery = new RecoveryService({ db: f.db, crypto: f.crypto, admission: f.gate });
  expect((await recovery.request(ingress.ticket, { email: a.owner.email })).status).toBe(
    'accepted',
  );
  const i = await intent(a);
  expect((await remove(a, i)).statusCode).toBe(202);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.auth_challenges WHERE user_id=$1 AND (state='issued' OR code_digest IS NOT NULL OR candidate_password_phc IS NOT NULL)",
        [a.owner.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT state,payload_ciphertext,claim_owner FROM app.account_message_deliveries WHERE user_id=$1',
        [a.owner.id],
      )
    ).rows[0],
  ).toMatchObject({ state: 'cancelled', payload_ciphertext: null, claim_owner: null });
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [a.owner.id],
      )
    ).rows[0]?.n,
  ).toBe(1); // Admission is not erasure.
});
test('web admission enforces current CSRF and clears credentials; narrow receipt uses fresh public CSRF without identity', async () => {
  const owner = await f.account(),
    boot = await f.inject({
      method: 'GET',
      url: '/api/v1/auth/web/bootstrap',
      headers: { origin: f.origin, 'x-pt-web-request': '1' },
    });
  const pre = WebBootstrap.parse(boot.json().data),
    initial = cookieJar(boot.headers['set-cookie']);
  const signed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: { origin: f.origin, cookie: initial, 'x-csrf-token': pre.csrfToken },
    payload: {
      email: owner.email,
      password: f.phrase,
      expectedContextRevision: pre.contextRevision,
    },
  });
  expect(signed.statusCode).toBe(200);
  const s = WebSession.parse(signed.json().data),
    cookies = cookieJar(signed.headers['set-cookie'], initial),
    h = {
      origin: f.origin,
      cookie: cookies,
      'content-type': 'application/json',
      'x-csrf-token': s.csrfToken,
      'x-pt-account-id': owner.id,
    };
  const g = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/reauth',
    headers: h,
    payload: { password: f.phrase, target: { action: 'account_delete', accountRevision: '1' } },
  });
  expect(g.statusCode).toBe(200);
  const key = newOpaqueSecret(),
    body = {
      operationId: randomUUID(),
      expectedRevision: '1',
      grant: ActionGrant.parse(g.json().data).grant,
      confirm: 'delete_my_account',
    };
  const denied = await f.wire(
    '/api/v1/me/deletion-requests',
    { ...h, 'x-csrf-token': pre.csrfToken, 'idempotency-key': key },
    JSON.stringify(body),
  );
  expect(denied.status).toBe(403);
  const r = await f.wire(
    '/api/v1/me/deletion-requests',
    { ...h, 'idempotency-key': key },
    JSON.stringify(body),
  );
  expect(r.status).toBe(202);
  expect(r.headers['set-cookie']).toHaveLength(3);
  const cleared = cookieJar(r.headers['set-cookie'], cookies),
    next = await f.wire('/api/v1/auth/web/bootstrap', {
      origin: f.origin,
      'x-pt-web-request': '1',
      cookie: cleared,
    }),
    b = WebBootstrap.parse(JSON.parse(next.body).data);
  expect(b.mode).toBe('anonymous');
  const receipt = await f.wire(
    '/api/v1/auth/web/deletion-status',
    {
      origin: f.origin,
      cookie: cookieJar(next.headers['set-cookie'], cleared),
      'content-type': 'application/json',
      'x-csrf-token': b.csrfToken,
    },
    JSON.stringify({ operationId: body.operationId, receiptKey: key }),
  );
  expect(receipt.status).toBe(200);
  expect(DeletionStatus.parse(JSON.parse(receipt.body).data).state).toBe('requested');
  const ambiguous = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/deletion-status',
    headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + newOpaqueSecret() },
    payload: { operationId: body.operationId, receiptKey: key },
  });
  expect(ambiguous.statusCode).toBe(400);
});
