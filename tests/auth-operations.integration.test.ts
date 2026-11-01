import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID, randomBytes } from 'node:crypto';
import {
  Flow,
  Acknowledgement,
  MutationReceipt,
  WebBootstrap,
  WebSession,
  NativeSession,
} from '@price-tracker/contracts';
import { createNativeAuthClient, type Result } from '@price-tracker/api-client';
import { createNativeCredentialController } from '../apps/mobile/src/features/auth/controller.js';
import type { InstallationMarker } from '../apps/mobile/src/features/auth/envelope.js';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';

let f: Awaited<ReturnType<typeof browserAuthFixture>>;
const password = 'A synthetic account route candidate phrase 7309!';
const secret = () => randomBytes(32).toString('base64url');
const json = { 'content-type': 'application/json' },
  native = { ...json, 'x-pt-client': 'native' };
beforeAll(async () => {
  f = await browserAuthFixture({ flows: true, grants: true });
}, 120000);
afterAll(async () => {
  await f?.dispose();
}, 120000);
function envelope<T>(schema: { parse(input: unknown): T }, body: string): T {
  return schema.parse(JSON.parse(body).data);
}

test('N/T/L/Read auth operations reject an unexpected idempotency key before any account/proof effect', async () => {
  const counts = async () =>
    (
      await f.owner.query(
        'SELECT (SELECT count(*) FROM app.users)::text AS users,(SELECT count(*) FROM app.sessions)::text AS sessions,(SELECT count(*) FROM app.auth_challenges)::text AS challenges,(SELECT count(*) FROM app.auth_proof_attempts)::text AS attempts',
      )
    ).rows[0];
  const before = await counts();
  for (const transport of ['web', 'native']) {
    for (const operation of ['login', 'signup', 'resend', 'proof-status', 'renew', 'reauth']) {
      const response = await f.inject({
        method: 'POST',
        url: `/api/v1/auth/${transport}/${operation}`,
        headers: { 'content-type': 'application/json', 'idempotency-key': secret() },
        payload: {},
      });
      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe('INVALID_REQUEST');
    }
  }
  for (const [method, path] of [
    ['GET', '/api/v1/auth/web/bootstrap'],
    ['GET', '/api/v1/auth/native/session'],
    ['POST', '/api/v1/auth/web/logout'],
  ] as const) {
    const response = await f.inject({
      method,
      url: path,
      headers: { 'content-type': 'application/json', 'idempotency-key': secret() },
      ...(method === 'POST' ? { payload: {} } : {}),
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('INVALID_REQUEST');
  }
  for (const transport of ['web', 'native']) {
    const missing = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/verify-email`,
      headers: { 'content-type': 'application/json' },
      payload: {},
    });
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.code).toBe('INVALID_REQUEST');
  }
  expect(await counts()).toEqual(before);
});
async function bootstrap() {
  const response = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { 'x-pt-web-request': '1', origin: f.origin },
  });
  expect(response.statusCode).toBe(200);
  return {
    data: envelope(WebBootstrap, response.body),
    cookies: cookieJar(response.headers['set-cookie']),
  };
}
function web(context: Awaited<ReturnType<typeof bootstrap>>) {
  return {
    ...json,
    origin: f.origin,
    cookie: context.cookies,
    'x-csrf-token': context.data.csrfToken,
  };
}
async function code(email: string) {
  // Only verified run-owned synthetic records; never an app route or provider.
  const row = (
    await f.owner.query(
      `SELECT m.* FROM app.account_message_deliveries m JOIN app.users u ON u.id=m.user_id
      WHERE u.canonical_email=$1 ORDER BY m.created_at DESC,m.id DESC LIMIT 1`,
      [email],
    )
  ).rows[0];
  if (!row) throw Error('Synthetic protected mail intent missing');
  const body = await f.crypto.open(
    {
      purpose: 'account_mail',
      ownerId: row.user_id,
      recordId: row.id,
      envelopeRevision: row.payload_envelope_revision,
    },
    {
      cryptoVersion: row.payload_crypto_version,
      keyId: row.payload_key_id,
      nonce: row.payload_nonce,
      ciphertext: row.payload_ciphertext,
      tag: row.payload_tag,
      envelopeRevision: row.payload_envelope_revision,
    },
  );
  if (!('code' in body)) throw Error('Unexpected protected intent kind');
  return body.code;
}
function noStore(headers: Record<string, unknown>) {
  expect(headers['cache-control']).toBe('no-store');
  expect(headers.pragma).toBe('no-cache');
  expect(headers['x-request-id']).toBeTruthy();
}
let nativeFlow: Flow,
  webFlow: Flow,
  webContext: Awaited<ReturnType<typeof bootstrap>>,
  nativeSession: NativeSession;

test('actual native signup is enumeration safe and admits only synthetic mail intent, never delivery', async () => {
  const allowed = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/signup',
    headers: native,
    payload: { email: 'flow-one@example.invalid', password },
  });
  const decoy = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/signup',
    headers: native,
    payload: { email: 'not-allowed@example.invalid', password },
  });
  expect(allowed.statusCode).toBe(202);
  expect(decoy.statusCode).toBe(202);
  nativeFlow = envelope(Flow, allowed.body);
  const other = envelope(Flow, decoy.body);
  expect(Object.keys(nativeFlow)).toEqual(Object.keys(other));
  expect(nativeFlow.flowHandle).not.toBe(other.flowHandle);
  noStore(allowed.headers);
  noStore(decoy.headers);
  expect(allowed.headers['set-cookie']).toBeUndefined();
  const rows = await f.owner.query(`SELECT canonical_email FROM app.users
    WHERE canonical_email IN ('flow-one@example.invalid','not-allowed@example.invalid')`);
  expect(rows.rows.map((r) => r.canonical_email)).toEqual(['flow-one@example.invalid']);
  expect(
    (
      await f.owner.query(
        `SELECT coalesce(sum(attempt_count),0)::int AS n FROM app.account_message_deliveries`,
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('web public operations require actual origin/current CSRF and preserve normal signup/proof flow', async () => {
  webContext = await bootstrap();
  const rejected = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/signup',
    headers: { ...web(webContext), 'x-csrf-token': secret() },
    payload: { email: 'flow-two@example.invalid', password },
  });
  expect(rejected.statusCode).toBe(403);
  expect(rejected.json().error.code).toBe('CSRF_FAILED');
  const wrongOrigin = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/signup',
    headers: { ...web(webContext), origin: 'https://foreign.invalid' },
    payload: { email: 'flow-two@example.invalid', password },
  });
  expect(wrongOrigin.statusCode).toBe(403);
  const accepted = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/signup',
    headers: web(webContext),
    payload: { email: 'flow-two@example.invalid', password },
  });
  expect(accepted.statusCode).toBe(202);
  webFlow = envelope(Flow, accepted.body);
  expect(accepted.headers['set-cookie']).toBeUndefined();
  noStore(accepted.headers);
});

test.each(['native', 'web'] as const)(
  '%s resend preserves generic Flow shape and bounded admission',
  async (transport) => {
    const headers = transport === 'native' ? native : web(webContext);
    const initial = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/signup`,
      headers,
      payload: { email: `decoy-resend-${transport}@example.invalid`, password },
    });
    expect(initial.statusCode).toBe(202);
    const flow = envelope(Flow, initial.body);
    const limited = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/resend`,
      headers,
      payload: { flowHandle: flow.flowHandle },
    });
    expect(limited.statusCode).toBe(429);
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
    if (!print) throw Error('Synthetic flow fingerprint missing');
    const row = (
      await f.owner.query<{ id: string; user_id: string | null }>(
        'SELECT id,user_id FROM app.auth_challenges WHERE flow_key_id=$1 AND flow_digest=$2',
        [print.keyId, print.digest],
      )
    ).rows[0];
    if (!row || row.user_id !== null)
      throw Error('Only a run-owned ownerless decoy can be aged here');
    await f.owner.query(
      "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
      [row.id],
    );
    await f.owner.query(
      "UPDATE app.auth_challenges SET issued_at=issued_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds',created_at=created_at-interval '61 seconds',updated_at=updated_at-interval '61 seconds' WHERE id=$1",
      [row.id],
    );
    const resent = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/resend`,
      headers,
      payload: { flowHandle: flow.flowHandle },
    });
    expect(resent.statusCode).toBe(202);
    expect(envelope(Flow, resent.body).flowHandle).not.toBe(flow.flowHandle);
    noStore(resent.headers);
  },
);

test.each(['native', 'web'] as const)(
  'single-use %s proof has safe narrow recovery and no implicit session',
  async (transport) => {
    const flow = transport === 'native' ? nativeFlow : webFlow,
      email = transport === 'native' ? 'flow-one@example.invalid' : 'flow-two@example.invalid',
      receiptKey = secret(),
      body = { flowHandle: flow.flowHandle, code: await code(email) },
      headers = {
        ...(transport === 'native' ? native : web(webContext)),
        'idempotency-key': receiptKey,
      };
    const verified = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/verify-email`,
      headers,
      payload: body,
    });
    expect(verified.statusCode).toBe(200);
    expect(envelope(Acknowledgement, verified.body)).toEqual({ acknowledged: true });
    expect(verified.headers['set-cookie']).toBeUndefined();
    expect(
      (
        await f.owner.query(
          `SELECT count(*)::int AS n FROM app.sessions s JOIN app.users u ON u.id=s.user_id WHERE u.canonical_email=$1`,
          [email],
        )
      ).rows[0]?.n,
    ).toBe(0);
    const repeated = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/verify-email`,
      headers,
      payload: body,
    });
    expect(repeated.statusCode).toBe(409);
    expect(repeated.json().error.code).toBe('OPERATION_ALREADY_COMMITTED');
    const changed = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/verify-email`,
      headers,
      payload: { ...body, code: body.code === '00000000' ? '11111111' : '00000000' },
    });
    expect(changed.statusCode).toBe(409);
    expect(changed.json().error.code).toBe('IDEMPOTENCY_CONFLICT');
    const wrong = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/verify-email`,
      headers: { ...headers, 'idempotency-key': secret() },
      payload: body,
    });
    expect(wrong.statusCode).toBe(400);
    expect(wrong.json().error.code).toBe('PROOF_INVALID');
    const status = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/proof-status`,
      headers: transport === 'native' ? native : web(webContext),
      payload: { flowHandle: flow.flowHandle, receiptKey },
    });
    expect(status.statusCode).toBe(200);
    expect(envelope(MutationReceipt, status.body)).toMatchObject({
      state: 'completed',
      originalStatus: 200,
      resourceId: null,
      resourceRevision: null,
    });
    const unknown = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${transport}/proof-status`,
      headers: transport === 'native' ? native : web(webContext),
      payload: { flowHandle: flow.flowHandle, receiptKey: secret() },
    });
    expect(envelope(MutationReceipt, unknown.body).state).toBe('unavailable');
    const other = transport === 'web' ? 'native' : 'web';
    const foreignReceipt = await f.inject({
      method: 'POST',
      url: `/api/v1/auth/${other}/proof-status`,
      headers: other === 'native' ? native : web(webContext),
      payload: { flowHandle: flow.flowHandle, receiptKey },
    });
    expect(foreignReceipt.statusCode).toBe(200);
    expect(envelope(MutationReceipt, foreignReceipt.body).state).toBe('unavailable');
    noStore(status.headers);
    noStore(repeated.headers);
  },
);

test('actual native renewal replay restores exact pair/deadlines with current safe metadata and no cookies', async () => {
  const login = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/native/login',
    headers: native,
    payload: { email: 'flow-one@example.invalid', password },
  });
  expect(login.statusCode).toBe(200);
  nativeSession = envelope(NativeSession, login.body);
  const operationId = secret(),
    payload = { operationId, renewalSecret: nativeSession.renewalSecret };
  const first = await f.wire('/api/v1/auth/native/renew', native, JSON.stringify(payload));
  expect(first.status).toBe(200);
  noStore(first.headers);
  const rotated = envelope(NativeSession, first.body);
  expect(rotated.rotationVersion).toBe('2');
  expect(rotated.session.id).toBe(nativeSession.session.id);
  expect(rotated.accessSecret).not.toBe(nativeSession.accessSecret);
  expect(first.headers['set-cookie']).toBeUndefined();
  await f.owner.query(
    `UPDATE app.users SET display_name='Synthetic current metadata',revision=revision+1 WHERE id=$1`,
    [rotated.user.id],
  );
  const replay = await f.wire('/api/v1/auth/native/renew', native, JSON.stringify(payload));
  expect(replay.status).toBe(200);
  const recovered = envelope(NativeSession, replay.body);
  expect(recovered.user.displayName).toBe('Synthetic current metadata');
  for (const key of [
    'accessSecret',
    'renewalSecret',
    'accessExpiresAt',
    'rotationVersion',
  ] as const)
    expect(recovered[key]).toBe(rotated[key]);
  expect(JSON.parse(replay.body).meta.replayed).toBe(true);
  const currentReplay = await f.wire(
    '/api/v1/auth/native/renew',
    native,
    JSON.stringify({ operationId, renewalSecret: rotated.renewalSecret }),
  );
  expect(currentReplay.status).toBe(200);
  const conflict = await f.wire(
    '/api/v1/auth/native/renew',
    native,
    JSON.stringify({ ...payload, operationId: secret() }),
  );
  expect(conflict.status).toBe(409);
  expect(JSON.parse(conflict.body).error.code).toBe('ROTATION_CONFLICT');
  const settling = await f.wire(
    '/api/v1/auth/native/renew',
    native,
    JSON.stringify({ operationId: secret(), renewalSecret: rotated.renewalSecret }),
  );
  expect(settling.status).toBe(409);
  expect(JSON.parse(settling.body).error.code).toBe('ROTATION_SETTLING');
  expect(Number(settling.headers['retry-after'])).toBeGreaterThanOrEqual(1);
  expect(Number(settling.headers['retry-after'])).toBeLessThanOrEqual(60);
  const oldAccess = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/native/session',
    headers: { 'x-pt-client': 'native', authorization: 'Bearer ' + nativeSession.accessSecret },
  });
  expect(oldAccess.statusCode).toBe(401);
});

test('web renewal restores cookie pair with no JSON secrets and validates current owner after replay', async () => {
  const login = await f.inject({
    method: 'POST',
    url: '/api/v1/auth/web/login',
    headers: web(webContext),
    payload: {
      email: 'flow-two@example.invalid',
      password,
      expectedContextRevision: webContext.data.contextRevision,
    },
  });
  expect(login.statusCode).toBe(200);
  const original = envelope(WebSession, login.body),
    cookies = cookieJar(login.headers['set-cookie'], webContext.cookies);
  const headers = {
      ...json,
      origin: f.origin,
      cookie: cookies,
      'x-csrf-token': original.csrfToken,
    },
    operationId = secret();
  const first = await f.wire('/api/v1/auth/web/renew', headers, JSON.stringify({ operationId }));
  expect(first.status).toBe(200);
  noStore(first.headers);
  const rotated = envelope(WebSession, first.body),
    newCookies = cookieJar(first.headers['set-cookie'], cookies);
  expect(rotated.rotationVersion).toBe('2');
  expect(first.body).not.toContain('accessSecret');
  expect(first.body).not.toContain('renewalSecret');
  expect(newCookies).not.toBe(cookies);
  for (const value of first.headers['set-cookie'] ?? []) {
    expect(value).toContain('; Secure; HttpOnly; SameSite=Strict;');
    expect(value).not.toContain('Domain=');
    expect(first.body).not.toContain(value.split(';')[0]?.split('=')[1] ?? 'missing-secret');
  }
  const replay = await f.wire('/api/v1/auth/web/renew', headers, JSON.stringify({ operationId }));
  expect(replay.status).toBe(200);
  expect(cookieJar(replay.headers['set-cookie'], cookies)).toBe(newCookies);
  expect(envelope(WebSession, replay.body).accessExpiresAt).toBe(rotated.accessExpiresAt);
  expect(JSON.parse(replay.body).meta.replayed).toBe(true);
  const checked = await f.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { 'x-pt-web-request': '1', origin: f.origin, cookie: newCookies },
  });
  expect(envelope(WebBootstrap, checked.body)).toMatchObject({
    mode: 'signed_in',
    accountId: rotated.user.id,
  });
});

test('raw TLS parser rejects duplicate keys, invalid UTF-8, unknown fields, encoding and body overflow', async () => {
  for (const [headers, body, expected] of [
    [native, '{"email":"a@example.invalid","email":"b@example.invalid","password":"test"}', 400],
    [native, Buffer.from([0x7b, 0x22, 0x78, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d]), 400],
    [
      native,
      JSON.stringify({ email: 'flow-resend@example.invalid', password, ownerId: randomUUID() }),
      400,
    ],
    [{ ...native, 'content-type': 'text/plain' }, '{}', 415],
    [{ ...native, 'content-encoding': 'gzip' }, '{}', 415],
    [native, JSON.stringify({ email: 'a@example.invalid', password: 'x'.repeat(65536) }), 413],
  ] as const) {
    const response = await f.wire('/api/v1/auth/native/signup', headers, body);
    expect(response.status).toBe(expected);
    noStore(response.headers);
    expect(response.body).not.toContain(password);
  }
});

test('typed native client and restarted injected storage controller recover one actual PG commit after lost response', async () => {
  const client = createNativeAuthClient({
    base: 'https://api.price-tracker.invalid/api/v1',
    fetch: async (url, init) => {
      const response = await f.wire(
        new URL(url).pathname,
        Object.fromEntries(new Headers(init.headers).entries()),
        typeof init.body === 'string' ? init.body : undefined,
      );
      return {
        status: response.status,
        headers: new Headers(response.headers as Record<string, string>),
        async arrayBuffer() {
          return new TextEncoder().encode(response.body).buffer;
        },
      };
    },
    timeoutMs: 20000,
  });
  let stored: string | null = null,
    marker: InstallationMarker | null = null,
    lose = true;
  const ports = {
    namespace: 'local.pricetracker.test',
    origin: 'https://api.price-tracker.invalid',
    clock: {
      wall: () => Date.now(),
      monotonic: () => performance.now(),
      epoch: () => 'injected-same-runtime',
    },
    randomSecret: async () => secret(),
    randomId: async () => randomUUID(),
    vault: {
      read: async () => stored,
      write: async (value: string) => {
        stored = value;
      },
      remove: async () => {
        stored = null;
      },
    },
    journal: {
      read: async () => marker,
      write: async (value: InstallationMarker) => {
        marker = value;
      },
    },
    login: client.login,
    async renew(input: {
      operationId: string;
      renewalSecret: string;
    }): Promise<Result<NativeSession>> {
      const result = await client.renew(input);
      if (lose && result.kind === 'success') {
        lose = false;
        return { kind: 'uncertain', reason: 'network' };
      }
      return result;
    },
    revokeIssued: async () => {},
    clearPrivate: () => {},
    schedule: () => () => {},
  };
  const first = createNativeCredentialController(ports);
  await first.login({ email: 'flow-one@example.invalid', password });
  expect(first.state).toBe('signed-in');
  await first.resume();
  expect(first.state).toBe('retry');
  const pending = JSON.parse(stored ?? '{}');
  expect(pending.recovery?.phase).toBe('pending');
  const second = createNativeCredentialController(ports);
  expect(second.state).toBe('gated');
  await second.resume();
  expect(second.state).toBe('signed-in');
  expect(JSON.parse(stored ?? '{}').rotation).toBe('2');
  expect(JSON.parse(stored ?? '{}').recovery.operationId).toBe(pending.recovery.operationId);
  expect(
    (
      await f.owner.query(
        `SELECT count(*)::int AS n FROM app.session_rotation_replays r JOIN app.sessions s ON s.id=r.session_id WHERE s.id=$1`,
        [JSON.parse(stored ?? '{}').family],
      )
    ).rows[0]?.n,
  ).toBe(1);
});
