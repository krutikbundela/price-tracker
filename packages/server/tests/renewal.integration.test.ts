import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import {
  RenewalService,
  newOpaqueSecret,
  ClientNetwork,
  maintainRenewalReplays,
  Database,
  Queue,
  probeWorker,
  ProbeRecord,
  type RenewalCredentials,
} from '@price-tracker/server';
import { NativeSession, WebSession, WebBootstrap, success } from '@price-tracker/contracts';
import { readFile } from 'node:fs/promises';
import { runConfiguration, allowOwnedPort } from '@price-tracker/test-support/node';
import { launch, exit, processEnvironment } from '../../../tests/support/process.js';
import { browserAuthFixture, cookieJar } from '../../../tests/support/browser-auth-fixture.js';
let fixture: Awaited<ReturnType<typeof browserAuthFixture>>,
  service: RenewalService,
  sequence = 1;
beforeAll(async () => {
  fixture = await browserAuthFixture({ native: true, renewal: true });
  service = new RenewalService(fixture.db, fixture.crypto, fixture.gate);
}, 120000);
afterAll(async () => {
  vi.restoreAllMocks();
  if (fixture) await fixture.dispose();
});
async function ticket(gate = fixture.gate) {
  const result = await gate.begin(ClientNetwork.fromSocketAddress('203.0.113.' + sequence++));
  if (result.status !== 'admitted') throw Error('Renewal network admission unavailable');
  return result.ticket;
}
async function login() {
  const user = await fixture.account(),
    res = await fixture.inject({
      method: 'POST',
      url: '/api/v1/auth/native/login',
      headers: { 'x-pt-client': 'native', 'content-type': 'application/json' },
      payload: { email: user.email, password: fixture.phrase },
    });
  expect(res.statusCode).toBe(200);
  return success(NativeSession).parse(res.json()).data;
}
async function renew(
  secret: string,
  operationId = newOpaqueSecret(),
  target = service,
  gate = fixture.gate,
) {
  return target.renew(await ticket(gate), {
    transport: 'native',
    headers: { 'x-pt-client': 'native' },
    body: { renewalSecret: secret, operationId },
  });
}
function exact(a: RenewalCredentials, b: RenewalCredentials) {
  return (
    a.accessSecret === b.accessSecret &&
    a.renewalSecret === b.renewalSecret &&
    a.accessExpiresAt === b.accessExpiresAt &&
    a.idleExpiresAt === b.idleExpiresAt &&
    a.absoluteExpiresAt === b.absoluteExpiresAt &&
    a.rotationVersion === b.rotationVersion
  );
}
async function rows(sessionId: string) {
  return (
    await fixture.owner.query(
      'SELECT kind,state,rotation_version::text FROM app.session_tokens WHERE session_id=$1 ORDER BY rotation_version,kind',
      [sessionId],
    )
  ).rows;
}
async function expireWindow(sessionId: string) {
  await fixture.owner.query(
    "UPDATE app.session_rotation_replays SET committed_at=committed_at-interval '61 seconds',replay_expires_at=replay_expires_at-interval '61 seconds' WHERE session_id=$1",
    [sessionId],
  );
  await fixture.owner.query(
    "UPDATE app.sessions SET settling_until=settling_until-interval '61 seconds' WHERE id=$1",
    [sessionId],
  );
}
test('atomic native rotation stores only verifiers plus protected replay and preserves original family absolute lifetime', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    rotated = await renew(original.renewalSecret, op);
  expect(rotated.rotationVersion).toBe('2');
  expect(rotated.replayed).toBe(false);
  expect(rotated.absoluteExpiresAt).toBe(original.session.absoluteExpiresAt);
  expect(() => JSON.stringify(rotated)).toThrow('explicit transport');
  expect(await rows(original.session.id)).toEqual([
    { kind: 'access', state: 'revoked', rotation_version: '1' },
    { kind: 'renewal', state: 'consumed', rotation_version: '1' },
    { kind: 'access', state: 'current', rotation_version: '2' },
    { kind: 'renewal', state: 'current', rotation_version: '2' },
  ]);
  const record = (
    await fixture.owner.query(
      'SELECT payload_ciphertext,committed_at,replay_expires_at FROM app.session_rotation_replays WHERE session_id=$1',
      [original.session.id],
    )
  ).rows[0];
  expect(Buffer.isBuffer(record?.payload_ciphertext)).toBe(true);
  expect(record?.payload_ciphertext.includes(Buffer.from(rotated.renewalSecret))).toBe(false);
  expect(record?.replay_expires_at.getTime() - record?.committed_at.getTime()).toBe(60000);
  expect(
    (
      await fixture.sessions.authorize(
        {
          'x-pt-client': 'native',
          authorization: 'Bearer ' + original.accessSecret,
          'x-pt-account-id': original.user.id,
        },
        { scope: 'private', activity: 'none' },
      )
    ).status,
  ).toBe('required');
  expect(
    (
      await fixture.sessions.authorize(
        {
          'x-pt-client': 'native',
          authorization: 'Bearer ' + rotated.accessSecret,
          'x-pt-account-id': original.user.id,
        },
        { scope: 'private', activity: 'none' },
      )
    ).status,
  ).toBe('authorized');
});
test('same operation with consumed or current replacement recovers exact pair/deadlines without another rotation', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    first = await renew(original.renewalSecret, op);
  const consumed = await renew(original.renewalSecret, op),
    current = await renew(first.renewalSecret, op);
  expect(consumed.replayed && current.replayed).toBe(true);
  expect(exact(first, consumed) && exact(first, current)).toBe(true);
  expect(await rows(original.session.id)).toHaveLength(4);
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.session_rotation_replays WHERE session_id=$1',
        [original.session.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});
test('different old-secret operation conflicts without revocation; current replacement settles with bounded retry', async () => {
  const original = await login(),
    first = await renew(original.renewalSecret);
  await expect(renew(original.renewalSecret)).rejects.toMatchObject({
    status: 409,
    code: 'ROTATION_CONFLICT',
  });
  await expect(renew(first.renewalSecret)).rejects.toMatchObject({
    status: 409,
    code: 'ROTATION_SETTLING',
  });
  expect(
    (await fixture.owner.query('SELECT state FROM app.sessions WHERE id=$1', [original.session.id]))
      .rows[0]?.state,
  ).toBe('active');
});
test('late consumed reuse commits revocation and payload erasure, while expired current same-op recovery stays a benign conflict', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    first = await renew(original.renewalSecret, op);
  await expireWindow(original.session.id);
  await expect(renew(first.renewalSecret, op)).rejects.toMatchObject({
    status: 409,
    code: 'ROTATION_CONFLICT',
  });
  expect(
    (await fixture.owner.query('SELECT state FROM app.sessions WHERE id=$1', [original.session.id]))
      .rows[0]?.state,
  ).toBe('active');
  await expect(renew(original.renewalSecret, op)).rejects.toMatchObject({
    status: 401,
    code: 'AUTH_REQUIRED',
  });
  expect(
    (
      await fixture.owner.query('SELECT state,revocation_reason FROM app.sessions WHERE id=$1', [
        original.session.id,
      ])
    ).rows[0],
  ).toEqual({ state: 'revoked', revocation_reason: 'renewal_reuse' });
  expect(
    (
      await fixture.owner.query(
        'SELECT payload_ciphertext FROM app.session_rotation_replays WHERE session_id=$1',
        [original.session.id],
      )
    ).rows[0]?.payload_ciphertext,
  ).toBeNull();
});
test('new operation after settling rotates once; an older replay never reinstalls a previous version', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    first = await renew(original.renewalSecret, op);
  await expireWindow(original.session.id);
  const second = await renew(first.renewalSecret);
  expect(second.rotationVersion).toBe('3');
  expect(second.absoluteExpiresAt).toBe(first.absoluteExpiresAt);
  await expect(renew(original.renewalSecret, op)).rejects.toMatchObject({
    status: 401,
    code: 'AUTH_REQUIRED',
  });
});
test('two actual API replicas racing the same persisted operation return one pair and one replay', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    replica = await fixture.replica(),
    other = new RenewalService(replica.db, replica.crypto, replica.gate);
  let count = 0,
    release = () => {};
  const barrier = new Promise<void>((r) => (release = r));
  const a = fixture.crypto.prepare.bind(fixture.crypto),
    b = replica.crypto.prepare.bind(replica.crypto);
  const hold = async (result: Awaited<ReturnType<typeof a>>) => {
    if (++count === 2) release();
    await barrier;
    return result;
  };
  const sa = vi
      .spyOn(fixture.crypto, 'prepare')
      .mockImplementation(async (...args) => hold(await a(...args))),
    sb = vi
      .spyOn(replica.crypto, 'prepare')
      .mockImplementation(async (...args) => hold(await b(...args)));
  try {
    const result = await Promise.all([
      renew(original.renewalSecret, op),
      renew(original.renewalSecret, op, other, replica.gate),
    ]);
    const [first, second] = result;
    if (!first || !second) throw Error('Both replica outcomes are required');
    expect(exact(first, second)).toBe(true);
    expect(result.map((r) => r.replayed).sort()).toEqual([false, true]);
    expect(await rows(original.session.id)).toHaveLength(4);
  } finally {
    release();
    sa.mockRestore();
    sb.mockRestore();
    await replica.db.close();
  }
});
test('post-commit acknowledgement loss recovers through the same operation with no implicit new rotation', async () => {
  const original = await login(),
    op = newOpaqueSecret(),
    transaction = fixture.db.transaction.bind(fixture.db);
  let lost = false;
  const spy = vi.spyOn(fixture.db, 'transaction').mockImplementation(async (operation) => {
    const value = await transaction(operation);
    if (
      !lost &&
      typeof value === 'object' &&
      value !== null &&
      'mode' in value &&
      value.mode === 'issued'
    ) {
      lost = true;
      throw Error('Synthetic committed acknowledgement loss');
    }
    return value;
  });
  try {
    await expect(renew(original.renewalSecret, op)).rejects.toMatchObject({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
    });
  } finally {
    spy.mockRestore();
  }
  const recovered = await renew(original.renewalSecret, op);
  expect(recovered.replayed).toBe(true);
  expect(recovered.rotationVersion).toBe('2');
  expect(await rows(original.session.id)).toHaveLength(4);
});

test('different concurrent operations yield one rotation and a benign conflict on a second API replica', async () => {
  const original = await login(),
    replica = await fixture.replica(),
    other = new RenewalService(replica.db, replica.crypto, replica.gate);
  try {
    const results = await Promise.allSettled([
      renew(original.renewalSecret),
      renew(original.renewalSecret, newOpaqueSecret(), other, replica.gate),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.status === 'rejected' && rejected.reason).toMatchObject({
      status: 409,
      code: 'ROTATION_CONFLICT',
    });
    expect(await rows(original.session.id)).toHaveLength(4);
    expect(
      (
        await fixture.owner.query('SELECT state FROM app.sessions WHERE id=$1', [
          original.session.id,
        ])
      ).rows[0]?.state,
    ).toBe('active');
  } finally {
    await replica.db.close();
  }
});

test('corrupt ciphertext cannot recover; current epoch/lifecycle after decryption wins over a previously valid replay', async () => {
  const original = await login(),
    op = newOpaqueSecret();
  await renew(original.renewalSecret, op);
  await fixture.owner.query(
    "UPDATE app.session_rotation_replays SET payload_tag=decode(repeat('00',16),'hex') WHERE session_id=$1",
    [original.session.id],
  );
  await expect(renew(original.renewalSecret, op)).rejects.toMatchObject({
    status: 503,
    code: 'SERVICE_UNAVAILABLE',
  });
  expect(await rows(original.session.id)).toHaveLength(4);
  const another = await login(),
    saved = newOpaqueSecret();
  await renew(another.renewalSecret, saved);
  const open = fixture.crypto.open.bind(fixture.crypto),
    spy = vi.spyOn(fixture.crypto, 'open').mockImplementation(async (...args) => {
      const body = await open(...args);
      await fixture.owner.query(
        "UPDATE app.users SET status='suspended',control_revision=control_revision+1 WHERE id=$1",
        [another.user.id],
      );
      return body;
    });
  try {
    await expect(renew(another.renewalSecret, saved)).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_REQUIRED',
    });
  } finally {
    spy.mockRestore();
  }
  expect(await rows(another.session.id)).toHaveLength(4);
});

test('unrecognized secrets, cross-transport presentation and malformed operation cannot rotate or revoke a valid family', async () => {
  const original = await login();
  await expect(renew(newOpaqueSecret())).rejects.toMatchObject({
    status: 401,
    code: 'AUTH_REQUIRED',
  });
  await expect(renew(original.accessSecret)).rejects.toMatchObject({
    status: 401,
    code: 'AUTH_REQUIRED',
  });
  await expect(renew(original.renewalSecret, 'short')).rejects.toMatchObject({
    status: 400,
    code: 'INVALID_REQUEST',
  });
  await expect(
    service.renew(await ticket(), {
      transport: 'native',
      headers: { 'x-pt-client': 'native', origin: fixture.origin },
      body: { operationId: newOpaqueSecret(), renewalSecret: original.renewalSecret },
    }),
  ).rejects.toMatchObject({ status: 400, code: 'AMBIGUOUS_AUTH' });
  await expect(
    service.renew(await ticket(), {
      transport: 'web',
      headers: {
        origin: fixture.origin,
        'content-type': 'application/json',
        'x-csrf-token': newOpaqueSecret(),
        cookie: '__Host-pt-renewal=' + original.renewalSecret,
      },
      body: { operationId: newOpaqueSecret() },
    }),
  ).rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
  expect(await rows(original.session.id)).toHaveLength(2);
});

test('same-operation replay consumes the actual family budget and cannot evade it by changing network or API instance', async () => {
  const original = await login(),
    op = newOpaqueSecret();
  await renew(original.renewalSecret, op);
  for (let i = 0; i < 9; i++) expect((await renew(original.renewalSecret, op)).replayed).toBe(true);
  const replica = await fixture.replica(),
    other = new RenewalService(replica.db, replica.crypto, replica.gate);
  try {
    await expect(renew(original.renewalSecret, op, other, replica.gate)).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
    });
  } finally {
    await replica.db.close();
  }
  expect(await rows(original.session.id)).toHaveLength(4);
});
test('epoch changed after encryption and an expired preparation cannot publish a pair or refund the burned nonce', async () => {
  const nonceCount = async () =>
    (
      await fixture.owner.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM app.crypto_nonce_reservations WHERE purpose='renewal_replay'",
      )
    ).rows[0]?.n;
  const before = await nonceCount();
  if (typeof before !== 'number') throw Error('Missing independent nonce count');
  const original = await login(),
    prepare = fixture.crypto.prepare.bind(fixture.crypto);
  const spy = vi.spyOn(fixture.crypto, 'prepare').mockImplementation(async (...args) => {
    const result = await prepare(...args);
    await fixture.owner.query('UPDATE app.users SET security_epoch=security_epoch+1 WHERE id=$1', [
      original.user.id,
    ]);
    return result;
  });
  try {
    await expect(renew(original.renewalSecret)).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_REQUIRED',
    });
  } finally {
    spy.mockRestore();
  }
  expect(await rows(original.session.id)).toHaveLength(2);
  const another = await login(),
    slow = vi.spyOn(fixture.crypto, 'prepare').mockImplementation(async (...args) => {
      const result = await prepare(...args);
      await new Promise((r) => setTimeout(r, 2100));
      return result;
    });
  try {
    await expect(renew(another.renewalSecret)).rejects.toMatchObject({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
    });
  } finally {
    slow.mockRestore();
  }
  expect(await rows(another.session.id)).toHaveLength(2);
  expect(await nonceCount()).toBe(before + 2);
});
test('web renewal after access expiry requires its bound context and current anonymous CSRF and never resets login/logout revision', async () => {
  const user = await fixture.account(),
    initial = await fixture.inject({
      method: 'GET',
      url: '/api/v1/auth/web/bootstrap',
      headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' },
    }),
    pre = success(WebBootstrap).parse(initial.json()).data;
  const firstJar = cookieJar(initial.headers['set-cookie']),
    response = await fixture.inject({
      method: 'POST',
      url: '/api/v1/auth/web/login',
      headers: {
        origin: fixture.origin,
        'content-type': 'application/json',
        cookie: firstJar,
        'x-csrf-token': pre.csrfToken,
      },
      payload: {
        email: user.email,
        password: fixture.phrase,
        expectedContextRevision: pre.contextRevision,
      },
    });
  expect(response.statusCode).toBe(200);
  const data = success(WebSession).parse(response.json()).data,
    jar = cookieJar(response.headers['set-cookie'], firstJar);
  await fixture.owner.query(
    "UPDATE app.session_tokens SET expires_at=clock_timestamp() WHERE session_id=$1 AND kind='access'",
    [data.session.id],
  );
  const anonymous = await fixture.inject({
      method: 'GET',
      url: '/api/v1/auth/web/bootstrap',
      headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin', cookie: jar },
    }),
    fresh = success(WebBootstrap).parse(anonymous.json()).data,
    nextJar = cookieJar(anonymous.headers['set-cookie'], jar),
    op = newOpaqueSecret();
  const headers = {
    origin: fixture.origin,
    'content-type': 'application/json',
    cookie: nextJar,
    'x-csrf-token': fresh.csrfToken,
  };
  await expect(
    service.renew(await ticket(), {
      transport: 'web',
      headers: { ...headers, 'x-csrf-token': newOpaqueSecret() },
      body: { operationId: newOpaqueSecret() },
    }),
  ).rejects.toMatchObject({ status: 403, code: 'CSRF_FAILED' });
  expect(await rows(data.session.id)).toHaveLength(2);
  const rotated = await service.renew(await ticket(), {
    transport: 'web',
    headers,
    body: { operationId: op },
  });
  expect(rotated.transport).toBe('web');
  const replay = await service.renew(await ticket(), {
    transport: 'web',
    headers,
    body: { operationId: op },
  });
  expect(exact(rotated, replay)).toBe(true);
  const boot = await fixture.inject({
    method: 'GET',
    url: '/api/v1/auth/web/bootstrap',
    headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin', cookie: nextJar },
  });
  expect(success(WebBootstrap).parse(boot.json()).data.contextRevision).toBe(fresh.contextRevision);
});
test('keyless worker erases only expired replay ciphertext with bounded privileges and keeps token/operation tombstones', async () => {
  const original = await login();
  await renew(original.renewalSecret);
  const worker = await runConfiguration(fixture.run, 'worker'),
    resource = new Database(worker.config, worker.credentials);
  try {
    expect(await maintainRenewalReplays(resource, 20)).toBe(0);
    await expireWindow(original.session.id);
    expect(await maintainRenewalReplays(resource, 20)).toBeGreaterThanOrEqual(1);
    expect(
      (
        await fixture.owner.query(
          'SELECT payload_ciphertext FROM app.session_rotation_replays WHERE session_id=$1',
          [original.session.id],
        )
      ).rows[0]?.payload_ciphertext,
    ).toBeNull();
    expect(await rows(original.session.id)).toHaveLength(4);
    await expect(
      resource.connection((c) =>
        c.query('SELECT payload_ciphertext FROM app.session_rotation_replays'),
      ),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      fixture.db.connection((c) => c.query('SELECT app.auth_expire_renewal_replays(20)')),
    ).rejects.toMatchObject({ code: '42501' });
  } finally {
    await resource.close();
  }
});

test('actual production worker restarts without replay keys and erases expired payloads in a bounded cycle while staying not-ready', async () => {
  const original = await login();
  await renew(original.renewalSecret);
  const config = await runConfiguration(fixture.run, 'queue_migrator'),
    owner = new Queue(config.config, config.credentials, []);
  try {
    await owner.start();
    await owner.provision();
  } finally {
    await owner.close();
  }
  let child: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    child = await launch('apps/worker/dist/index.js', processEnvironment(fixture.run, 'worker'));
    expect(child.started.instance).toBeTruthy();
    const prior = child.started.instance;
    expect(await exit(child.child)).toBe(0);
    child = undefined;
    await expireWindow(original.session.id);
    const began = performance.now();
    child = await launch('apps/worker/dist/index.js', processEnvironment(fixture.run, 'worker'));
    expect(child.started.instance).not.toBe(prior);
    await expect
      .poll(
        async () =>
          (
            await fixture.owner.query(
              'SELECT payload_ciphertext IS NULL AS erased FROM app.session_rotation_replays WHERE session_id=$1',
              [original.session.id],
            )
          ).rows[0]?.erased,
        { timeout: 10000, interval: 100 },
      )
      .toBe(true);
    expect(performance.now() - began).toBeLessThan(15000);
    // Current probe verification is bounded by its independently owned instance/record.
    const { record, instance } = child.started;
    if (!record || !instance) throw Error('Missing current worker identity');
    allowOwnedPort(ProbeRecord.parse(JSON.parse(await readFile(record, 'utf8'))).port);
    expect(await probeWorker(record, instance, process.cwd())).toBe(false);
    expect(await rows(original.session.id)).toHaveLength(4);
  } finally {
    if (child) await exit(child.child);
  }
});
