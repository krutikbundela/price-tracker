import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  NativeSession,
  User,
  WebBootstrap,
  WebSession,
  MutationReceipt,
  ActionGrant,
} from '@price-tracker/contracts';
import { newOpaqueSecret, RecoveryService, ClientNetwork } from '@price-tracker/server';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';
let f: Awaited<ReturnType<typeof browserAuthFixture>>;
const nextPassword = 'A different synthetic profile password 8426!';
beforeAll(async () => {
  f = await browserAuthFixture({ flows: true, grants: true, account: true });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
async function login(email: string, password = f.phrase) {
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email, password },
  });
  return response;
}
async function actor() {
  const a = await f.account(),
    signed = await login(a.email);
  expect(signed.statusCode).toBe(200);
  const data = NativeSession.parse(signed.json().data);
  return {
    a,
    data,
    headers: {
      'content-type': 'application/json',
      'x-pt-client': 'native',
      authorization: 'Bearer ' + data.accessSecret,
      'x-pt-account-id': a.id,
    },
  };
}
type Actor = Awaited<ReturnType<typeof actor>>;
async function grant(a: Actor, action: 'password_change' | 'account_delete' = 'password_change') {
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target: { action, accountRevision: a.data.user.revision } },
  });
  expect(response.statusCode).toBe(200);
  return ActionGrant.parse(response.json().data);
}
async function change(
  a: Actor,
  secret: string,
  password = nextPassword,
  key = newOpaqueSecret(),
  expectedRevision = a.data.user.revision,
) {
  return f.inject({
    method: 'POST',
    url: '/api/v1/me/password-change',
    headers: { ...a.headers, 'idempotency-key': key },
    payload: { expectedRevision, grant: secret, newPassword: password },
  });
}
async function status(a: Actor, operation: string, key: string) {
  return f.inject({
    method: 'POST',
    url: '/api/v1/me/operation-status',
    headers: a.headers,
    payload: { operation, idempotencyKey: key },
  });
}
async function current(a: Actor) {
  return f.inject({ method: 'GET', url: '/api/v1/me', headers: a.headers });
}
async function patch(a: Actor, payload: Record<string, unknown>, key = newOpaqueSecret()) {
  return f.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: { ...a.headers, 'idempotency-key': key },
    payload,
  });
}
async function counts(owner: string) {
  return (
    await f.owner.query(
      'SELECT u.revision::text,u.security_epoch::text,u.control_revision::text,u.external_effects_enabled,c.password_phc,c.revision::text AS credential_revision FROM app.users u JOIN app.password_credentials c ON c.user_id=u.id WHERE u.id=$1',
      [owner],
    )
  ).rows[0];
}

test('getMe is a current-owner safe projection; mixed or foreign owner presentations never expose another profile', async () => {
  const a = await actor(),
    b = await actor(),
    response = await current(a);
  expect(response.statusCode).toBe(200);
  expect(User.parse(response.json().data)).toMatchObject({
    id: a.a.id,
    email: a.a.email,
    displayName: null,
    emailVerified: true,
    status: 'active',
  });
  expect(response.headers['cache-control']).toBe('no-store');
  const wrong = await f.inject({
    method: 'GET',
    url: '/api/v1/me',
    headers: { ...a.headers, 'x-pt-account-id': b.a.id },
  });
  expect(wrong.statusCode).toBe(401);
  expect(wrong.body).not.toContain(b.a.email);
  const mixed = await f.inject({
    method: 'GET',
    url: '/api/v1/me',
    headers: { ...a.headers, cookie: '__Host-pt-access=' + b.data.accessSecret },
  });
  expect(mixed.statusCode).toBe(400);
  expect(response.body).not.toContain(a.data.accessSecret);
  expect(response.body).not.toContain(a.data.renewalSecret);
});
test('profile R replay reconstructs the latest safe User rather than retaining the original private DTO', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    payload = { expectedRevision: '1', displayName: 'Cafe\u0301' };
  const first = await patch(a, payload, key);
  expect(first.statusCode).toBe(200);
  expect(first.json().meta.replayed).toBe(false);
  expect(User.parse(first.json().data)).toMatchObject({ revision: '2', displayName: 'Café' });
  const later = await patch(
    a,
    { expectedRevision: '2', displayName: 'Later synthetic name' },
    newOpaqueSecret(),
  );
  expect(later.statusCode).toBe(200);
  const replay = await patch(a, payload, key);
  expect(replay.statusCode).toBe(200);
  expect(replay.json().meta.replayed).toBe(true);
  expect(User.parse(replay.json().data)).toMatchObject({
    revision: '3',
    displayName: 'Later synthetic name',
  });
  const row = (
    await f.owner.query(
      "SELECT safe_result,resource_revision::text,expires_at-created_at=interval '24 hours' AS exact FROM app.api_idempotency_records WHERE user_id=$1 AND operation='updateMe' ORDER BY created_at LIMIT 1",
      [a.a.id],
    )
  ).rows[0];
  expect(row?.exact).toBe(true);
  expect(JSON.stringify(row?.safe_result)).not.toContain('Café');
  expect(JSON.stringify(row?.safe_result)).not.toContain(a.a.email);
  const outcome = await status(a, 'updateMe', key);
  expect(MutationReceipt.parse(outcome.json().data)).toMatchObject({
    state: 'completed',
    originalStatus: 200,
    resourceId: a.a.id,
    resourceRevision: '2',
  });
});
test('profile rejects stale/changed-key bodies and unassigned fields; null alone clears the optional name', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    payload = { expectedRevision: '1', displayName: 'Assigned' };
  expect((await patch(a, payload, key)).statusCode).toBe(200);
  expect((await patch(a, { ...payload, displayName: 'Different' }, key)).json().error.code).toBe(
    'IDEMPOTENCY_CONFLICT',
  );
  expect((await patch(a, { expectedRevision: '1', displayName: 'Stale' })).json().error.code).toBe(
    'REVISION_CONFLICT',
  );
  for (const extra of [
    { email: 'forbidden@example.invalid' },
    { role: 'operator' },
    { emailVerified: true },
    { userId: randomUUID() },
  ]) {
    const response = await patch(a, { expectedRevision: '2', displayName: 'Unchanged', ...extra });
    expect(response.statusCode).toBe(400);
  }
  expect((await patch(a, { expectedRevision: '2' })).statusCode).toBe(400);
  expect((await patch(a, { expectedRevision: '2', displayName: 'A'.repeat(81) })).statusCode).toBe(
    400,
  );
  const cleared = await patch(a, { expectedRevision: '2', displayName: null });
  expect(User.parse(cleared.json().data)).toMatchObject({ displayName: null, revision: '3' });
  expect((await current(a)).json().data.email).toBe(a.a.email);
});
test('profile same-intent and competing-revision races commit one owned effect', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    payload = { expectedRevision: '1', displayName: 'One intent' };
  const same = await Promise.all([patch(a, payload, key), patch(a, payload, key)]);
  expect(same.map((response) => response.statusCode)).toEqual([200, 200]);
  expect(same.filter((response) => response.json().meta.replayed)).toHaveLength(1);
  const competing = await Promise.all([
    patch(a, { expectedRevision: '2', displayName: 'Left' }),
    patch(a, { expectedRevision: '2', displayName: 'Right' }),
  ]);
  expect(competing.map((response) => response.statusCode).sort()).toEqual([200, 409]);
  expect((await counts(a.a.id))?.revision).toBe('3');
});
test('profile/status key policies, JSON and owner scopes are enforced at the actual routes', async () => {
  const a = await actor(),
    b = await actor();
  expect(
    (
      await f.inject({
        method: 'GET',
        url: '/api/v1/me',
        headers: { ...a.headers, 'idempotency-key': newOpaqueSecret() },
      })
    ).statusCode,
  ).toBe(400);
  expect(
    (
      await f.inject({
        method: 'PATCH',
        url: '/api/v1/me',
        headers: a.headers,
        payload: { expectedRevision: '1', displayName: 'Missing key' },
      })
    ).statusCode,
  ).toBe(400);
  expect(
    (
      await f.inject({
        method: 'PATCH',
        url: '/api/v1/me',
        headers: {
          ...a.headers,
          'content-type': 'text/plain',
          'idempotency-key': newOpaqueSecret(),
        },
        payload: 'text',
      })
    ).statusCode,
  ).toBe(415);
  const key = newOpaqueSecret();
  expect(
    (await patch(a, { expectedRevision: '1', displayName: 'Owned receipt' }, key)).statusCode,
  ).toBe(200);
  const foreign = await status(b, 'updateMe', key);
  expect(MutationReceipt.parse(foreign.json().data)).toMatchObject({
    state: 'unavailable',
    resourceId: null,
    resourceRevision: null,
    expiresAt: null,
    originalStatus: null,
  });
  expect((await status(a, 'futureOperation', key)).statusCode).toBe(400);
  expect(
    (
      await f.inject({
        method: 'POST',
        url: '/api/v1/me/operation-status',
        headers: { ...a.headers, 'idempotency-key': key },
        payload: { operation: 'updateMe', idempotencyKey: key },
      })
    ).statusCode,
  ).toBe(400);
});
test('password replacement consumes its exact grant, revokes all families/proofs and preserves alert preferences', async () => {
  const a = await actor(),
    proof = await grant(a),
    key = newOpaqueSecret();
  expect((await login(a.a.email)).statusCode).toBe(200);
  await f.owner.query('UPDATE app.users SET external_effects_enabled=true WHERE id=$1', [a.a.id]);
  await f.owner.query(
    "INSERT INTO app.user_preferences(user_id,timezone,global_alerts_paused,telegram_alerts_enabled,quiet_hours_enabled,quiet_start_minute,quiet_end_minute) VALUES($1,'Asia/Kolkata',false,true,true,1320,420)",
    [a.a.id],
  );
  const prefs = (
    await f.owner.query('SELECT * FROM app.user_preferences WHERE user_id=$1', [a.a.id])
  ).rows[0];
  const recovery = new RecoveryService({ ...f, admission: f.gate });
  const request = await f.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.220'));
  if (request.status !== 'admitted') throw Error('Owned recovery ingress missing');
  expect(await f.gate.classify(request.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  expect((await recovery.request(request.ticket, { email: a.a.email })).status).toBe('accepted');
  const before = await counts(a.a.id),
    response = await change(a, proof.grant, nextPassword, key);
  expect(response.statusCode).toBe(200);
  expect(response.json().data).toEqual({ acknowledged: true });
  expect(response.headers['set-cookie']).toBeUndefined();
  expect(response.body).not.toContain(proof.grant);
  expect(response.body).not.toContain(nextPassword);
  expect((await current(a)).statusCode).toBe(401);
  const after = await counts(a.a.id);
  expect(after?.credential_revision).toBe('2');
  expect(after?.security_epoch).toBe((BigInt(before?.security_epoch ?? '0') + 1n).toString());
  expect(after?.external_effects_enabled).toBe(true);
  expect(
    (await f.owner.query('SELECT * FROM app.user_preferences WHERE user_id=$1', [a.a.id])).rows[0],
  ).toEqual(prefs);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='active'",
        [a.a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.auth_challenges WHERE user_id=$1 AND state='issued'",
        [a.a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query(
        'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE user_id=$1 AND payload_ciphertext IS NOT NULL',
        [a.a.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect((await login(a.a.email)).statusCode).toBe(401);
  const fresh = await login(a.a.email, nextPassword);
  expect(fresh.statusCode).toBe(200);
  const data = NativeSession.parse(fresh.json().data),
    renewed = {
      ...a,
      data,
      headers: { ...a.headers, authorization: 'Bearer ' + data.accessSecret },
    };
  expect(
    MutationReceipt.parse((await status(renewed, 'changePassword', key)).json().data),
  ).toMatchObject({
    state: 'completed',
    resourceId: null,
    resourceRevision: null,
    originalStatus: 200,
  });
  expect(
    (await change(renewed, proof.grant, nextPassword, key, a.data.user.revision)).json().error.code,
  ).toBe('OPERATION_ALREADY_COMMITTED');
  expect((await counts(a.a.id))?.credential_revision).toBe('2');
});
test('same-password, wrong-action and guessed grants never replace a credential or consume the valid proof', async () => {
  const a = await actor(),
    proof = await grant(a),
    wrong = await grant(a, 'account_delete'),
    before = await counts(a.a.id);
  expect((await change(a, wrong.grant)).statusCode).toBe(403);
  expect((await change(a, newOpaqueSecret())).statusCode).toBe(403);
  const key = newOpaqueSecret(),
    same = await change(a, proof.grant, f.phrase, key);
  expect(same.statusCode).toBe(400);
  expect((await counts(a.a.id))?.password_phc).toBe(before?.password_phc);
  expect(MutationReceipt.parse((await status(a, 'changePassword', key)).json().data).state).toBe(
    'unavailable',
  );
  expect(
    (
      await f.owner.query(
        "SELECT consumed_at FROM app.reauth_grants WHERE session_id=$1 AND action='password_change'",
        [a.data.session.id],
      )
    ).rows[0]?.consumed_at,
  ).toBeNull();
  expect((await change(a, proof.grant)).statusCode).toBe(200);
});
test('password hash work is outside SQL, and a credential revision race prevents stale installation', async () => {
  const a = await actor(),
    proof = await grant(a),
    before = await counts(a.a.id),
    original = f.passwords.hashNew.bind(f.passwords);
  let unlocked = false;
  const hook = vi.spyOn(f.passwords, 'hashNew').mockImplementationOnce(async (...args) => {
    const hash = await original(...args);
    await f.owner.query('BEGIN');
    try {
      await f.owner.query('SELECT id FROM app.users WHERE id=$1 FOR UPDATE NOWAIT', [a.a.id]);
      unlocked = true;
      await f.owner.query(
        'UPDATE app.password_credentials SET revision=revision+1 WHERE user_id=$1',
        [a.a.id],
      );
      await f.owner.query('COMMIT');
    } catch (error) {
      await f.owner.query('ROLLBACK');
      throw error;
    }
    return hash;
  });
  try {
    expect((await change(a, proof.grant)).statusCode).toBe(409);
  } finally {
    hook.mockRestore();
  }
  expect(unlocked).toBe(true);
  expect((await counts(a.a.id))?.password_phc).toBe(before?.password_phc);
  expect((await current(a)).statusCode).toBe(200);
});
test('web current-owner reads and password change enforce family CSRF and clear only credential cookies', async () => {
  const a = await f.account(),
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
    headers: {
      origin: f.origin,
      cookie: initial,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
    },
    payload: { email: a.email, password: f.phrase, expectedContextRevision: pre.contextRevision },
  });
  const data = WebSession.parse(signed.json().data),
    cookies = cookieJar(signed.headers['set-cookie'], initial),
    headers = {
      origin: f.origin,
      cookie: cookies,
      'content-type': 'application/json',
      'x-csrf-token': data.csrfToken,
      'x-pt-account-id': a.id,
    };
  expect((await f.wire('/api/v1/me', headers)).status).toBe(200);
  expect(
    (await f.wire('/api/v1/me', { ...headers, origin: 'https://foreign.example.invalid' })).status,
  ).toBe(403);
  const issued = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/reauth',
    headers,
    payload: {
      password: f.phrase,
      target: { action: 'password_change', accountRevision: data.user.revision },
    },
  });
  expect(issued.statusCode).toBe(200);
  const secret = ActionGrant.parse(issued.json().data).grant,
    key = newOpaqueSecret(),
    payload = { expectedRevision: data.user.revision, grant: secret, newPassword: nextPassword };
  const denied = await f.wire(
    '/api/v1/me/password-change',
    { ...headers, 'x-csrf-token': pre.csrfToken, 'idempotency-key': key },
    JSON.stringify(payload),
  );
  expect(denied.status).toBe(403);
  const changed = await f.wire(
    '/api/v1/me/password-change',
    { ...headers, 'idempotency-key': key },
    JSON.stringify(payload),
  );
  expect(changed.status).toBe(200);
  const clears = changed.headers['set-cookie'];
  expect(clears).toHaveLength(3);
  expect(JSON.stringify(clears)).not.toContain('__Host-pt-auth-context=');
  expect(JSON.stringify(clears)).toContain('Max-Age=0');
  expect((await f.wire('/api/v1/me', headers)).status).toBe(401);
});

test('nested private guards charge one actual-owner admission and cannot rebind an anonymous, different or expired ticket', async () => {
  const a = await actor(),
    b = await actor(),
    bound = { accountId: a.a.id, sessionId: a.data.session.id };
  const count = async () =>
    (
      await f.owner.query(
        "SELECT count(*)::int AS n FROM app.auth_attempt_events e JOIN app.auth_attempt_buckets b ON b.id=e.bucket_id WHERE b.policy_key='api_account_minute_v1' AND b.scope_record_id=$1",
        [a.a.id],
      )
    ).rows[0]?.n;
  const before = await count(),
    start = await f.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.210'));
  if (start.status !== 'admitted') throw Error('Owned ingress missing');
  expect(await f.gate.admitPrivate(start.ticket, bound)).toEqual({ status: 'admitted' });
  expect(await f.gate.admitPrivate(start.ticket, bound)).toEqual({ status: 'admitted' });
  expect(await count()).toBe(Number(before) + 1);
  expect(
    await f.gate.admitPrivate(start.ticket, { accountId: b.a.id, sessionId: b.data.session.id }),
  ).toEqual({ status: 'unavailable' });
  expect(f.gate.consumeRead(start.ticket)).toEqual({ status: 'unavailable' });
  const anonymous = await f.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.211'));
  if (anonymous.status !== 'admitted') throw Error('Owned anonymous ingress missing');
  expect(await f.gate.classify(anonymous.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  expect(await f.gate.admitPrivate(anonymous.ticket, bound)).toEqual({ status: 'unavailable' });
  const clock = vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 600000);
  try {
    expect(await f.gate.admitPrivate(start.ticket, bound)).toEqual({ status: 'unavailable' });
  } finally {
    clock.mockRestore();
  }
});

test.each(['before', 'after'] as const)(
  'R replay recovers an actual %s-commit fault without duplicating the profile effect',
  async (point) => {
    const a = await actor(),
      key = newOpaqueSecret(),
      name = 'Owned fault ' + randomUUID(),
      payload = { expectedRevision: '1', displayName: name };
    const original = f.db.transaction.bind(f.db);
    let injected = false;
    const hook = vi.spyOn(f.db, 'transaction').mockImplementation(async (operation) => {
      if (point === 'before')
        return original(async (tx) => {
          const value = await operation(tx),
            row = (
              await tx.client.query<{ display_name: string | null }>(
                'SELECT display_name FROM app.users WHERE id=$1',
                [a.a.id],
              )
            ).rows[0];
          if (!injected && row?.display_name === name) {
            injected = true;
            throw Error('Owned pre-commit profile fault');
          }
          return value;
        });
      const value = await original(operation),
        row = (await f.owner.query('SELECT display_name FROM app.users WHERE id=$1', [a.a.id]))
          .rows[0];
      if (!injected && row?.display_name === name) {
        injected = true;
        throw Error('Owned profile commit acknowledgement loss');
      }
      return value;
    });
    try {
      expect((await patch(a, payload, key)).statusCode).toBe(503);
    } finally {
      hook.mockRestore();
    }
    expect(injected).toBe(true);
    expect((await counts(a.a.id))?.revision).toBe(point === 'before' ? '1' : '2');
    const retry = await patch(a, payload, key);
    expect(retry.statusCode).toBe(200);
    expect(retry.json().meta.replayed).toBe(point === 'after');
    expect(User.parse(retry.json().data)).toMatchObject({ revision: '2', displayName: name });
  },
);

test('S unknown commit acknowledgement is reconciled after fresh login without repeating the password effect', async () => {
  const a = await actor(),
    proof = await grant(a),
    key = newOpaqueSecret(),
    original = f.db.transaction.bind(f.db);
  let injected = false;
  const hook = vi.spyOn(f.db, 'transaction').mockImplementation(async (operation) => {
    const value = await original(operation),
      row = (
        await f.owner.query(
          'SELECT revision::text FROM app.password_credentials WHERE user_id=$1',
          [a.a.id],
        )
      ).rows[0];
    if (!injected && row?.revision === '2') {
      injected = true;
      throw Error('Owned password commit acknowledgement loss');
    }
    return value;
  });
  try {
    expect((await change(a, proof.grant, nextPassword, key)).statusCode).toBe(503);
  } finally {
    hook.mockRestore();
  }
  expect(injected).toBe(true);
  expect((await current(a)).statusCode).toBe(401);
  const signed = await login(a.a.email, nextPassword);
  expect(signed.statusCode).toBe(200);
  const data = NativeSession.parse(signed.json().data),
    fresh = { ...a, data, headers: { ...a.headers, authorization: 'Bearer ' + data.accessSecret } };
  expect(
    MutationReceipt.parse((await status(fresh, 'changePassword', key)).json().data),
  ).toMatchObject({ state: 'completed', resourceId: null, resourceRevision: null });
  expect((await counts(a.a.id))?.credential_revision).toBe('2');
});

test('expired R outcomes cannot be reused as fresh effects or claim current availability', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    payload = { expectedRevision: '1', displayName: 'Original expiry intent' };
  expect((await patch(a, payload, key)).statusCode).toBe(200);
  await f.owner.query(
    "UPDATE app.api_idempotency_records SET created_at=created_at-interval '25 hours',updated_at=updated_at-interval '25 hours',expires_at=expires_at-interval '25 hours' WHERE user_id=$1 AND operation='updateMe'",
    [a.a.id],
  );
  expect(MutationReceipt.parse((await status(a, 'updateMe', key)).json().data)).toMatchObject({
    state: 'unavailable',
    expiresAt: null,
    originalStatus: null,
  });
  const repeated = await patch(a, payload, key);
  expect(repeated.statusCode).toBe(409);
  expect(repeated.json().error.code).toBe('REPLAY_RESULT_UNAVAILABLE');
  expect((await counts(a.a.id))?.revision).toBe('2');
});

test('two granted password changes race through real hashing but can install only one credential', async () => {
  const a = await actor(),
    left = await grant(a),
    right = await grant(a),
    other = 'Another granted synthetic password 9028!';
  const original = f.passwords.hashNew.bind(f.passwords);
  let entered = 0,
    release: () => void = () => undefined;
  const barrier = new Promise<void>((resolve) => {
    release = resolve;
  });
  const hook = vi.spyOn(f.passwords, 'hashNew').mockImplementation(async (...args) => {
    const value = await original(...args);
    if (++entered === 2) release();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        barrier,
        new Promise<never>((_ok, reject) => {
          timer = setTimeout(() => reject(Error('Owned hash race deadline')), 5000);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
    return value;
  });
  let statuses: number[];
  try {
    statuses = (
      await Promise.all([change(a, left.grant, nextPassword), change(a, right.grant, other)])
    ).map((response) => response.statusCode);
  } finally {
    release();
    hook.mockRestore();
  }
  expect(entered).toBe(2);
  expect(statuses.filter((code) => code === 200)).toHaveLength(1);
  expect(statuses.filter((code) => code === 401 || code === 403 || code === 409)).toHaveLength(1);
  const value = await counts(a.a.id);
  expect(value?.credential_revision).toBe('2');
  expect(
    [
      (await f.passwords.verifyCurrent(nextPassword, value?.password_phc)).valid,
      (await f.passwords.verifyCurrent(other, value?.password_phc)).valid,
    ].filter(Boolean),
  ).toHaveLength(1);
});

test('a guessed grant is refused before any expensive password verification or hashing', async () => {
  const a = await actor(),
    verify = vi.spyOn(f.passwords, 'verifyCurrent'),
    hash = vi.spyOn(f.passwords, 'hashNew');
  try {
    expect((await change(a, newOpaqueSecret())).statusCode).toBe(403);
    expect(verify).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
  } finally {
    verify.mockRestore();
    hash.mockRestore();
  }
});

test('a definite pre-final hash failure abandons its receipt without consuming the grant or credential', async () => {
  const a = await actor(),
    proof = await grant(a),
    key = newOpaqueSecret(),
    before = await counts(a.a.id);
  const hash = vi
    .spyOn(f.passwords, 'hashNew')
    .mockRejectedValueOnce(Error('Owned hash resource unavailable'));
  try {
    expect((await change(a, proof.grant, nextPassword, key)).statusCode).toBe(503);
  } finally {
    hash.mockRestore();
  }
  expect((await counts(a.a.id))?.password_phc).toBe(before?.password_phc);
  expect(MutationReceipt.parse((await status(a, 'changePassword', key)).json().data).state).toBe(
    'unavailable',
  );
  expect(
    (
      await f.owner.query(
        "SELECT consumed_at FROM app.reauth_grants WHERE session_id=$1 AND action='password_change'",
        [a.data.session.id],
      )
    ).rows[0]?.consumed_at,
  ).toBeNull();
});

test('grant expiry during real hashing prevents the effect even after successful nonconsuming inspection', async () => {
  const a = await actor(),
    proof = await grant(a),
    key = newOpaqueSecret(),
    before = await counts(a.a.id);
  // Run-owned synthetic deadline snapshot: preserve exact family/token/grant
  // lifetimes and place the grant after its issuing family's original issue.
  await f.owner.query(
    "UPDATE app.users SET created_at=clock_timestamp()-interval '1 day',updated_at=clock_timestamp()-interval '1 day',email_verified_at=clock_timestamp()-interval '1 day' WHERE id=$1",
    [a.a.id],
  );
  await f.owner.query(
    "UPDATE app.password_credentials SET created_at=clock_timestamp()-interval '1 day',updated_at=clock_timestamp()-interval '1 day',changed_at=clock_timestamp()-interval '1 day' WHERE user_id=$1",
    [a.a.id],
  );
  await f.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '300 seconds',absolute_expires_at=absolute_expires_at-interval '300 seconds',idle_expires_at=idle_expires_at-interval '300 seconds',last_used_at=last_used_at-interval '300 seconds',created_at=created_at-interval '300 seconds',updated_at=updated_at-interval '300 seconds' WHERE id=$1",
    [a.data.session.id],
  );
  await f.owner.query(
    "UPDATE app.session_tokens SET issued_at=issued_at-interval '300 seconds',expires_at=expires_at-interval '300 seconds',created_at=created_at-interval '300 seconds' WHERE session_id=$1",
    [a.data.session.id],
  );
  await f.owner.query(
    "WITH c AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.reauth_grants SET issued_at=c.at-interval '298 seconds',expires_at=c.at+interval '2 seconds',created_at=c.at-interval '298 seconds' FROM c WHERE session_id=$1",
    [a.data.session.id],
  );
  const original = f.passwords.hashNew.bind(f.passwords);
  let entered = false;
  const hash = vi.spyOn(f.passwords, 'hashNew').mockImplementationOnce(async (...args) => {
    entered = true;
    const value = await original(...args);
    await f.owner.query('SELECT pg_sleep(2.2)');
    return value;
  });
  try {
    expect((await change(a, proof.grant, nextPassword, key)).statusCode).toBe(403);
  } finally {
    hash.mockRestore();
  }
  expect(entered).toBe(true);
  expect((await counts(a.a.id))?.password_phc).toBe(before?.password_phc);
  expect((await current(a)).statusCode).toBe(200);
  expect(MutationReceipt.parse((await status(a, 'changePassword', key)).json().data).state).toBe(
    'unavailable',
  );
});

test('the same owned R intent is shared across web/native transports without transferring authority', async () => {
  const a = await actor(),
    key = newOpaqueSecret(),
    payload = { expectedRevision: '1', displayName: 'Cross-client owned intent' };
  expect((await patch(a, payload, key)).statusCode).toBe(200);
  const boot = await f.inject({
      method: 'GET',
      url: '/api/v1/auth/web/bootstrap',
      headers: { origin: f.origin, 'x-pt-web-request': '1' },
    }),
    pre = WebBootstrap.parse(boot.json().data),
    initial = cookieJar(boot.headers['set-cookie']);
  const signed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: f.origin,
      cookie: initial,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
    },
    payload: { email: a.a.email, password: f.phrase, expectedContextRevision: pre.contextRevision },
  });
  expect(signed.statusCode).toBe(200);
  const data = WebSession.parse(signed.json().data),
    headers = {
      origin: f.origin,
      cookie: cookieJar(signed.headers['set-cookie'], initial),
      'content-type': 'application/json',
      'x-csrf-token': data.csrfToken,
      'x-pt-account-id': a.a.id,
    };
  const replay = await f.inject({
    method: 'PATCH',
    url: '/api/v1/me',
    headers: { ...headers, 'idempotency-key': key },
    payload,
  });
  expect(replay.statusCode).toBe(200);
  expect(replay.json().meta.replayed).toBe(true);
  expect(User.parse(replay.json().data)).toMatchObject({
    revision: '2',
    displayName: payload.displayName,
  });
  const read = await f.inject({
    method: 'POST',
    url: '/api/v1/me/operation-status',
    headers,
    payload: { operation: 'updateMe', idempotencyKey: key },
  });
  expect(MutationReceipt.parse(read.json().data)).toMatchObject({
    state: 'completed',
    resourceId: a.a.id,
  });
  expect((await counts(a.a.id))?.revision).toBe('2');
});
