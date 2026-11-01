import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  ActionGrant,
  NativeSession,
  WebBootstrap,
  WebSession,
  type GrantTarget,
} from '@price-tracker/contracts';
import {
  ClientNetwork,
  AuthServiceError,
  newOpaqueSecret,
  GrantService,
} from '@price-tracker/server';
import { connectRun, runConfiguration } from '@price-tracker/test-support/node';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';

let f: Awaited<ReturnType<typeof browserAuthFixture>>;
let sequence = 1;
beforeAll(async () => {
  f = await browserAuthFixture({ grants: true, flows: true });
  const provisioner = await connectRun(f.run, 'provisioner');
  try {
    const api = await runConfiguration(f.run, 'api'),
      migrator = await runConfiguration(f.run, 'application_migrator'),
      quoted = '"' + api.credentials.user.replaceAll('"', '""') + '"',
      reader = '"' + migrator.credentials.user.replaceAll('"', '""') + '"';
    await provisioner.query(
      'CREATE SCHEMA harness;CREATE TABLE harness.grant_effects(id uuid PRIMARY KEY,label text NOT NULL)',
    );
    await provisioner.query(
      `GRANT USAGE ON SCHEMA harness TO ${quoted};GRANT SELECT,INSERT ON harness.grant_effects TO ${quoted}`,
    );
    await provisioner.query(
      `GRANT USAGE ON SCHEMA harness TO ${reader};GRANT SELECT ON harness.grant_effects TO ${reader}`,
    );
  } finally {
    await provisioner.end();
  }
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
function service(): GrantService {
  if (!f.grants) throw Error('Owned grant service missing');
  return f.grants;
}
async function ticket() {
  const result = await f.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.' + sequence++));
  if (result.status !== 'admitted') throw Error('Owned request admission failed');
  return result.ticket;
}
async function actor() {
  const user = await f.account();
  return nativeLogin(user.email);
}
async function nativeLogin(email: string) {
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: { 'x-pt-client': 'native' },
    payload: { email, password: f.phrase },
  });
  expect(response.statusCode).toBe(200);
  const data = NativeSession.parse(response.json().data);
  return {
    data,
    headers: {
      'x-pt-client': 'native',
      authorization: 'Bearer ' + data.accessSecret,
      'x-pt-account-id': data.user.id,
      'content-type': 'application/json',
    },
  };
}
const target = (a: Awaited<ReturnType<typeof actor>>): GrantTarget => ({
  action: 'password_change',
  accountRevision: a.data.user.revision,
});
async function issue(a: Awaited<ReturnType<typeof actor>>, requested: GrantTarget = target(a)) {
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target: requested },
  });
  expect(response.statusCode).toBe(200);
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.headers.pragma).toBe('no-cache');
  expect(response.headers['set-cookie']).toBeUndefined();
  expect(response.body).not.toContain(f.phrase);
  expect(response.body).not.toContain(a.data.accessSecret);
  return ActionGrant.parse(response.json().data);
}
async function use(
  a: Awaited<ReturnType<typeof actor>>,
  grant: ActionGrant,
  requested = grant.target,
) {
  return service().prepareUse(await ticket(), 'native', a.headers, grant.grant, requested);
}
async function effect(permit: Awaited<ReturnType<typeof use>>, label = randomUUID()) {
  return service().withGrant(permit, async (scope) => {
    await scope.transaction.client.query(
      'INSERT INTO harness.grant_effects(id,label) VALUES($1,$2)',
      [randomUUID(), label],
    );
    return label;
  });
}

test('native grant persists only a protected verifier with exact five-minute owner/family/action/target binding', async () => {
  const a = await actor(),
    grant = await issue(a);
  const row = (
    await f.owner.query(
      'SELECT *,security_epoch::text,bound_revision::text FROM app.reauth_grants WHERE session_id=$1',
      [a.data.session.id],
    )
  ).rows[0];
  expect(row.user_id).toBe(a.data.user.id);
  expect(row.session_id).toBe(a.data.session.id);
  expect(row.action).toBe('password_change');
  expect(row.bound_record_id).toBe(a.data.user.id);
  expect(row.bound_revision).toBe(a.data.user.revision);
  expect(row.expires_at.getTime() - row.issued_at.getTime()).toBe(300000);
  expect(row.expires_at.toISOString()).toBe(grant.expiresAt);
  expect(Buffer.isBuffer(row.grant_digest)).toBe(true);
  expect(row.grant_digest.length).toBe(32);
  expect(row.grant_digest.equals(Buffer.from(grant.grant, 'base64url'))).toBe(false);
  expect(JSON.stringify(row)).not.toContain(grant.grant);
  expect(JSON.stringify(row)).not.toContain(f.phrase);
  const permit = await use(a, grant);
  expect(() => JSON.stringify(permit)).toThrow('not serializable');
  expect(() => JSON.stringify(service())).toThrow('not serializable');
});

test('current password failure is action-proof failure and cannot create a grant or revoke ordinary access', async () => {
  const a = await actor();
  const mixed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: { ...a.headers, origin: f.origin },
    payload: { password: f.phrase, target: target(a) },
  });
  expect(mixed.statusCode).toBe(400);
  expect(mixed.json().error.code).toBe('AMBIGUOUS_AUTH');
  const malformed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: 'control\u0000input', target: target(a) },
  });
  expect(malformed.statusCode).toBe(400);
  expect(malformed.json().error.code).toBe('INVALID_REQUEST');
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: 'Definitely incorrect synthetic input', target: target(a) },
  });
  expect(response.statusCode).toBe(403);
  expect(response.json().error.code).toBe('ACTION_PROOF_INVALID');
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await f.sessions.authorize(a.headers, { scope: 'private', activity: 'none' })).status,
  ).toBe('authorized');
});

test('concurrent grant consumption commits exactly one actual SQL effect', async () => {
  const a = await actor(),
    grant = await issue(a),
    first = await use(a, grant),
    second = await use(a, grant),
    label = randomUUID();
  const results = await Promise.allSettled([effect(first, label), effect(second, label)]);
  expect(results.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
  const failure = results.find((row) => row.status === 'rejected');
  expect(failure?.status === 'rejected' ? failure.reason : null).toMatchObject({
    status: 403,
    code: 'ACTION_PROOF_INVALID',
  });
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM harness.grant_effects WHERE label=$1', [
        label,
      ])
    ).rows[0]?.n,
  ).toBe(1);
  await expect(effect(first, label)).rejects.toMatchObject({
    status: 403,
    code: 'ACTION_PROOF_INVALID',
  });
});

test('effect failure rolls back both grant consumption and the test-owned SQL effect', async () => {
  const a = await actor(),
    grant = await issue(a),
    permit = await use(a, grant),
    label = randomUUID();
  await expect(
    service().withGrant(permit, async (scope) => {
      await scope.transaction.client.query(
        'INSERT INTO harness.grant_effects(id,label) VALUES($1,$2)',
        [randomUUID(), label],
      );
      throw new AuthServiceError(409, 'RESOURCE_STATE_CONFLICT');
    }),
  ).rejects.toMatchObject({ status: 409, code: 'RESOURCE_STATE_CONFLICT' });
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM harness.grant_effects WHERE label=$1', [
        label,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query('SELECT consumed_at FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.consumed_at,
  ).toBeNull();
  await effect(await use(a, grant), label);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM harness.grant_effects WHERE label=$1', [
        label,
      ])
    ).rows[0]?.n,
  ).toBe(1);
});

test('wrong action, target revision, other family and other owner all refuse without consuming the original grant', async () => {
  const a = await actor(),
    grant = await issue(a),
    sameOwner = await nativeLogin(a.data.user.email),
    other = await actor();
  const attempts = [
    () => use(a, grant, { action: 'account_delete', accountRevision: a.data.user.revision }),
    () =>
      use(a, grant, {
        action: 'password_change',
        accountRevision: (BigInt(a.data.user.revision) + 1n).toString(),
      }),
    () => use(sameOwner, grant),
    () => use(other, grant),
  ];
  for (const attempt of attempts)
    await expect(attempt().then(effect)).rejects.toMatchObject({
      status: 403,
      code: 'ACTION_PROOF_INVALID',
    });
  await effect(await use(a, grant));
});

test('a changed current account revision invalidates the stored action proof', async () => {
  const a = await actor(),
    grant = await issue(a);
  await f.owner.query('UPDATE app.users SET revision=revision+1 WHERE id=$1', [a.data.user.id]);
  await expect(effect(await use(a, grant))).rejects.toMatchObject({
    status: 403,
    code: 'ACTION_PROOF_INVALID',
  });
});

test('expired and future-issued grants fail using actual SQL deadlines without a five-minute sleep', async () => {
  for (const placement of ['expired', 'future']) {
    const a = await actor(),
      grant = await issue(a);
    await f.owner.query(
      placement === 'expired'
        ? "WITH c AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.reauth_grants SET issued_at=c.at-interval '301 seconds',expires_at=c.at-interval '1 second' FROM c WHERE session_id=$1"
        : "WITH c AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.reauth_grants SET issued_at=c.at+interval '1 minute',expires_at=c.at+interval '6 minutes' FROM c WHERE session_id=$1",
      [a.data.session.id],
    );
    await expect(effect(await use(a, grant))).rejects.toMatchObject({
      status: 403,
      code: 'ACTION_PROOF_INVALID',
    });
  }
});

test('security epoch change and revoked ordinary access win before grant parsing/consumption', async () => {
  const a = await actor(),
    grant = await issue(a);
  await f.owner.query('UPDATE app.users SET security_epoch=security_epoch+1 WHERE id=$1', [
    a.data.user.id,
  ]);
  await expect(use(a, grant)).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
  await expect(
    service().prepareUse(await ticket(), 'native', a.headers, 'invalid', target(a)),
  ).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
});

test('password-proof races revalidate the captured credential and target before grant issuance', async () => {
  const a = await actor();
  f.hookAfterVerification(async () => {
    await f.owner.query(
      'UPDATE app.password_credentials SET revision=revision+1 WHERE user_id=$1',
      [a.data.user.id],
    );
  });
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target: target(a) },
  });
  expect(response.statusCode).toBe(403);
  expect(response.json().error.code).toBe('ACTION_PROOF_INVALID');
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});

test('owned noncurrent session target is bound to that exact record/revision; foreign/current targets cannot obtain it', async () => {
  const a = await actor(),
    second = await nativeLogin(a.data.user.email),
    foreign = await actor();
  const requested: GrantTarget = {
    action: 'session_revoke',
    sessionId: second.data.session.id,
    sessionRevision: second.data.session.revision,
  };
  const grant = await issue(a, requested);
  await expect(
    effect(await use(a, grant, { ...requested, sessionId: foreign.data.session.id })),
  ).rejects.toMatchObject({ status: 403, code: 'ACTION_PROOF_INVALID' });
  await effect(await use(a, grant));
  for (const [sessionId, revision, expected] of [
    [a.data.session.id, a.data.session.revision, 409],
    [foreign.data.session.id, foreign.data.session.revision, 404],
  ] as const) {
    const response = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/reauth',
      headers: a.headers,
      payload: {
        password: f.phrase,
        target: { action: 'session_revoke', sessionId, sessionRevision: revision },
      },
    });
    expect(response.statusCode).toBe(expected);
  }
});

test('grant survives legitimate same-family renewal but never serves as an access credential', async () => {
  const a = await actor(),
    grant = await issue(a);
  const forbidden = await f.sessions.authorize(
    { ...a.headers, authorization: 'Bearer ' + grant.grant },
    { scope: 'private', activity: 'none' },
  );
  expect(forbidden.status).toBe('required');
  const renewed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/renew',
    headers: { 'x-pt-client': 'native' },
    payload: { renewalSecret: a.data.renewalSecret, operationId: newOpaqueSecret() },
  });
  expect(renewed.statusCode).toBe(200);
  const current = NativeSession.parse(renewed.json().data);
  await effect(
    await use(
      {
        ...a,
        data: current,
        headers: { ...a.headers, authorization: 'Bearer ' + current.accessSecret },
      },
      grant,
    ),
  );
});

test('web reauthentication requires current family CSRF and an owned scope, with no new cookies', async () => {
  const user = await f.account();
  const boot = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { origin: f.origin, 'x-pt-web-request': '1' },
  });
  const pre = WebBootstrap.parse(boot.json().data),
    original = cookieJar(boot.headers['set-cookie']);
  const login = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: {
      origin: f.origin,
      cookie: original,
      'content-type': 'application/json',
      'x-csrf-token': pre.csrfToken,
    },
    payload: {
      email: user.email,
      password: f.phrase,
      expectedContextRevision: pre.contextRevision,
    },
  });
  expect(login.statusCode).toBe(200);
  const current = WebSession.parse(login.json().data),
    jar = cookieJar(login.headers['set-cookie'], original);
  const headers = {
    origin: f.origin,
    cookie: jar,
    'content-type': 'application/json',
    'x-csrf-token': current.csrfToken,
    'x-pt-account-id': user.id,
  };
  const payload = {
    password: f.phrase,
    target: { action: 'logout_all', accountRevision: current.user.revision },
  };
  const foreignOrigin = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/reauth',
    headers: { ...headers, origin: 'https://foreign.example.invalid' },
    payload,
  });
  expect(foreignOrigin.statusCode).toBe(403);
  expect(foreignOrigin.json().error.code).toBe('ORIGIN_REJECTED');
  await expect(
    service().prepareUse(
      await ticket(),
      'web',
      { ...headers, origin: 'https://foreign.example.invalid' },
      newOpaqueSecret(),
      payload.target,
    ),
  ).rejects.toMatchObject({ status: 403, code: 'ORIGIN_REJECTED' });
  const anonymousCsrf = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/reauth',
    headers: { ...headers, 'x-csrf-token': pre.csrfToken },
    payload,
  });
  expect(anonymousCsrf.statusCode).toBe(403);
  const response = await f.wire('/api/v1/auth/web/reauth', headers, JSON.stringify(payload));
  expect(response.status).toBe(200);
  expect(response.headers['set-cookie']).toBeUndefined();
  const grant = ActionGrant.parse(JSON.parse(response.body).data);
  const permit = await service().prepareUse(
    await ticket(),
    'web',
    headers,
    grant.grant,
    grant.target,
  );
  await effect(permit);
  // The context can expire before access: preserve its original bound even
  // when the sensitive effect intentionally changes authority rows itself.
  const secondResponse = await f.wire('/api/v1/auth/web/reauth', headers, JSON.stringify(payload));
  expect(secondResponse.status).toBe(200);
  const secondGrant = ActionGrant.parse(JSON.parse(secondResponse.body).data);
  await f.owner.query(
    "WITH c AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.browser_auth_contexts SET created_at=c.at-interval '30 days'+interval '1 second',expires_at=c.at+interval '1 second' FROM c WHERE current_session_id=$1",
    [current.session.id],
  );
  const expiringPermit = await service().prepareUse(
    await ticket(),
    'web',
    headers,
    secondGrant.grant,
    secondGrant.target,
  );
  let entered = false;
  await expect(
    service().withGrant(expiringPermit, async (scope) => {
      entered = true;
      await scope.transaction.client.query('SELECT pg_sleep(1.2)');
    }),
  ).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
  expect(entered).toBe(true);
});

test('future Telegram target modules refuse capability rather than minting fictional grants', async () => {
  const a = await actor();
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: {
      password: f.phrase,
      target: { action: 'telegram_confirm', challengeId: randomUUID(), challengeRevision: '1' },
    },
  });
  expect(response.statusCode).toBe(503);
  expect(response.json().error.code).toBe('CAPABILITY_UNAVAILABLE');
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});

test('revocation during password verification cannot issue a grant from stale authority', async () => {
  const a = await actor();
  f.hookAfterVerification(async () => {
    await f.owner.query(
      "UPDATE app.sessions SET state='revoked',revoked_at=clock_timestamp(),revocation_reason='security_review',revision=revision+1 WHERE id=$1",
      [a.data.session.id],
    );
  });
  const response = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/reauth',
    headers: a.headers,
    payload: { password: f.phrase, target: target(a) },
  });
  expect(response.statusCode).toBe(401);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
});

test('grant expiry during a bounded SQL effect rolls back the effect and consumption', async () => {
  const a = await actor(),
    grant = await issue(a),
    permit = await use(a, grant),
    label = randomUUID();
  await f.owner.query(
    "WITH c AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.reauth_grants SET issued_at=c.at-interval '299 seconds',expires_at=c.at+interval '1 second' FROM c WHERE session_id=$1",
    [a.data.session.id],
  );
  let entered = false;
  await expect(
    service().withGrant(permit, async (scope) => {
      entered = true;
      await scope.transaction.client.query(
        'INSERT INTO harness.grant_effects(id,label) VALUES($1,$2)',
        [randomUUID(), label],
      );
      await scope.transaction.client.query('SELECT pg_sleep(1.2)');
    }),
  ).rejects.toMatchObject({ status: 403, code: 'ACTION_PROOF_INVALID' });
  expect(entered).toBe(true);
  expect(
    (
      await f.owner.query('SELECT count(*)::int AS n FROM harness.grant_effects WHERE label=$1', [
        label,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await f.owner.query('SELECT consumed_at FROM app.reauth_grants WHERE session_id=$1', [
        a.data.session.id,
      ])
    ).rows[0]?.consumed_at,
  ).toBeNull();
});

test('the dedicated durable five-per-family reauthentication budget survives a service replica', async () => {
  const a = await actor();
  for (let i = 0; i < 5; i++) await issue(a);
  const replica = await f.replica();
  try {
    const other = new GrantService({
      db: replica.db,
      crypto: replica.crypto,
      sessions: f.sessions,
      browser: f.browser,
      admission: replica.gate,
      passwords: f.passwords,
    });
    const ingress = await replica.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.88'));
    expect(ingress.status).toBe('admitted');
    if (ingress.status !== 'admitted') throw Error('Owned ingress not admitted');
    await expect(
      other.issue(ingress.ticket, 'native', a.headers, { password: f.phrase, target: target(a) }),
    ).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED' });
    expect(
      (
        await f.owner.query(
          'SELECT count(*)::int AS n FROM app.reauth_grants WHERE session_id=$1',
          [a.data.session.id],
        )
      ).rows[0]?.n,
    ).toBe(5);
  } finally {
    replica.gate.close();
  }
});

test('unavailable verifier/storage fail as unavailable rather than a fabricated bad password', async () => {
  const a = await actor();
  const failedVerifier = new GrantService({
    db: f.db,
    crypto: f.crypto,
    sessions: f.sessions,
    browser: f.browser,
    admission: f.gate,
    passwords: {
      verifyCurrent: async () => {
        throw Error('Synthetic verifier unavailable');
      },
    },
  });
  await expect(
    failedVerifier.issue(await ticket(), 'native', a.headers, {
      password: f.phrase,
      target: target(a),
    }),
  ).rejects.toMatchObject({ status: 503, code: 'SERVICE_UNAVAILABLE' });
  const replica = await f.replica();
  const closed = new GrantService({
    db: replica.db,
    crypto: replica.crypto,
    sessions: f.sessions,
    browser: f.browser,
    admission: replica.gate,
    passwords: f.passwords,
  });
  await replica.db.close();
  const request = await replica.gate.begin(ClientNetwork.fromSocketAddress('192.0.2.99'));
  // A closed replica may refuse ingress itself; both refusal points are unavailable.
  if (request.status === 'admitted')
    await expect(
      closed.issue(request.ticket, 'native', a.headers, { password: f.phrase, target: target(a) }),
    ).rejects.toMatchObject({ status: 503, code: 'SERVICE_UNAVAILABLE' });
  else expect(request.status).toBe('unavailable');
  replica.gate.close();
  expect(
    (await f.sessions.authorize(a.headers, { scope: 'private', activity: 'none' })).status,
  ).toBe('authorized');
});
