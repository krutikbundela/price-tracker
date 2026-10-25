import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { hash, argon2id } from 'argon2';
import {
  SessionService,
  PasswordService,
  PasswordBlocklist,
  ClientNetwork,
  newOpaqueSecret,
  Database,
  type IssuedCredentials,
  type BrowserLoginPermit,
} from '@price-tracker/server';
import { abuseFixture } from '../../../tests/support/abuse-fixture.js';
import { runConfiguration } from '@price-tracker/test-support/node';
let fixture: Awaited<ReturnType<typeof abuseFixture>>,
  passwords: PasswordService,
  service: SessionService,
  phc: string,
  sequence = 1,
  afterVerification: (() => Promise<void>) | null = null;
const phrase = 'Synthetic session foundation candidate 8241!';
beforeAll(async () => {
  fixture = await abuseFixture(['session_access', 'session_renewal', 'browser_context']);
  passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  phc = await passwords.hashNew(phrase, 'foundation@example.invalid');
  service = await SessionService.create({
    db: fixture.db,
    crypto: fixture.crypto,
    admission: fixture.gate,
    passwords: {
      hashNew: (...args) => passwords.hashNew(...args),
      rehashCurrent: (input) => passwords.rehashCurrent(input),
      async verifyCurrent(...args) {
        const result = await passwords.verifyCurrent(...args),
          hook = afterVerification;
        afterVerification = null;
        if (hook) await hook();
        return result;
      },
    },
  });
}, 120000);
afterAll(async () => {
  passwords?.close();
  if (fixture) await fixture.dispose();
});
async function account(status = 'active', verifier = phc) {
  const id = randomUUID(),
    email = 'session-' + id + '@example.invalid';
  await fixture.owner.query(
    `INSERT INTO app.users(id,email_address,canonical_email,status,email_verified_at)
    VALUES($1,$2,$2,$3,CASE WHEN $3='pending_verification' THEN NULL ELSE clock_timestamp() END)`,
    [id, email, status],
  );
  await fixture.owner.query(
    `INSERT INTO app.password_credentials(user_id,password_phc,password_policy_version,blocklist_version,changed_at)
    VALUES($1,$2,'argon2id-v1','synthetic-test-policy',clock_timestamp())`,
    [id, verifier],
  );
  return { id, email };
}
async function ticket() {
  const result = await fixture.gate.begin(
    ClientNetwork.fromSocketAddress('198.51.100.' + sequence++),
  );
  if (result.status !== 'admitted') throw Error('Session ingress unavailable');
  expect(await fixture.gate.classify(result.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  return result.ticket;
}
async function login(
  user: Awaited<ReturnType<typeof account>>,
  permit?: BrowserLoginPermit,
  password = phrase,
) {
  return service.login(
    await ticket(),
    { email: user.email, password },
    permit ? 'web' : 'native',
    permit,
  );
}
async function issued(user: Awaited<ReturnType<typeof account>>, permit?: BrowserLoginPermit) {
  const result = await login(user, permit);
  if (result.status !== 'issued')
    throw Error('Synthetic session issuance failed: ' + result.status);
  return result.credentials;
}
function headers(c: IssuedCredentials, expected = c.accountId) {
  return c.transport === 'native'
    ? {
        'x-pt-client': 'native',
        authorization: 'Bearer ' + c.accessSecret,
        'x-pt-account-id': expected,
      }
    : { cookie: '__Host-pt-access=' + c.accessSecret, 'x-pt-account-id': expected };
}
async function context() {
  const id = randomUUID(),
    secret = newOpaqueSecret(),
    fp = fixture.crypto.fingerprints(
      'browser_context',
      {
        ownerId: null,
        recordId: null,
        securityEpoch: null,
        revision: null,
        transport: 'web',
        context: 'synthetic_context_fixture_v1',
      },
      secret,
    )[0];
  if (!fp) throw Error('Fixture context key unavailable');
  await fixture.owner.query(
    `INSERT INTO app.browser_auth_contexts(id,digest_key_id,context_digest,expires_at)
    VALUES($1,$2,$3,clock_timestamp()+interval '30 days')`,
    [id, fp.keyId, fp.digest],
  );
  return id;
}
async function permit(id: string, revision: string) {
  const result = await service.admitBrowserLogin(id, revision);
  if (result.status !== 'admitted') throw Error('Synthetic browser admission failed');
  return result.permit;
}
async function familyCount(id: string) {
  return (
    await fixture.owner.query(
      "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='active'",
      [id],
    )
  ).rows[0]?.n;
}

test('actual Argon2 sign-in creates independent digests and fixed deadlines; access never accepts renewal or other transport', async () => {
  const user = await account(),
    c = await issued(user);
  expect(c.accountId).toBe(user.id);
  expect(c.accessSecret).not.toBe(c.renewalSecret);
  expect(Date.parse(c.absoluteExpiresAt) - Date.parse(c.accessExpiresAt)).toBe(
    30 * 86400000 - 900000,
  );
  expect(Date.parse(c.renewalExpiresAt) - Date.parse(c.accessExpiresAt)).toBe(
    7 * 86400000 - 900000,
  );
  expect(() => JSON.stringify(c)).toThrow('explicit transport');
  const rows = (
    await fixture.owner.query(
      'SELECT kind,octet_length(token_digest) AS bytes,rotation_version::text,state FROM app.session_tokens WHERE session_id=$1 ORDER BY kind',
      [c.sessionId],
    )
  ).rows;
  expect(rows).toEqual([
    { kind: 'access', bytes: 32, rotation_version: '1', state: 'current' },
    { kind: 'renewal', bytes: 32, rotation_version: '1', state: 'current' },
  ]);
  expect(
    await service.authorize(headers(c), { scope: 'private', activity: 'foreground' }),
  ).toMatchObject({
    status: 'authorized',
    principal: { accountId: user.id, sessionId: c.sessionId },
  });
  expect(
    await service.authorize(
      { ...headers(c), authorization: 'Bearer ' + c.renewalSecret },
      { scope: 'private', activity: 'none' },
    ),
  ).toEqual({ status: 'required' });
  expect(
    await service.authorize(
      { cookie: '__Host-pt-access=' + c.accessSecret, 'x-pt-account-id': user.id },
      { scope: 'private', activity: 'none' },
    ),
  ).toEqual({ status: 'required' });
});
test('requires scoped account headers and permits only the correct transport discovery exception', async () => {
  const user = await account(),
    c = await issued(user),
    native = { 'x-pt-client': 'native', authorization: 'Bearer ' + c.accessSecret };
  expect(await service.authorize(native, { scope: 'private', activity: 'none' })).toEqual({
    status: 'invalid',
  });
  expect(
    await service.authorize(headers(c, randomUUID()), { scope: 'private', activity: 'none' }),
  ).toEqual({ status: 'context_changed' });
  expect(
    await service.authorize(native, { scope: 'native_discovery', activity: 'none' }),
  ).toMatchObject({ status: 'authorized', principal: { accountId: user.id } });
  expect(await service.authorize(native, { scope: 'web_bootstrap', activity: 'none' })).toEqual({
    status: 'invalid',
  });
});
test.each(['pending_verification', 'suspended', 'deletion_requested', 'deleting', 'deleted'])(
  'does not issue private access for %s',
  async (status) => {
    // Deleted tombstones have no email and cannot be resolved at all.
    const user = await account(status === 'deleted' ? 'active' : status);
    if (status === 'deleted')
      await fixture.owner.query(
        "UPDATE app.users SET status='deleted',email_address=NULL,canonical_email=NULL,deleted_at=clock_timestamp() WHERE id=$1",
        [user.id],
      );
    expect(await login(user)).toEqual({ status: 'rejected' });
    expect(await familyCount(user.id)).toBe(0);
  },
);
test.each(['revision', 'security_epoch', 'credential', 'suspension'])(
  'fences %s changed after actual password verification before issuance',
  async (change) => {
    const user = await account();
    afterVerification = async () => {
      if (change === 'credential')
        await fixture.owner.query(
          'UPDATE app.password_credentials SET revision=revision+1 WHERE user_id=$1',
          [user.id],
        );
      else if (change === 'suspension')
        await fixture.owner.query(
          "UPDATE app.users SET status='suspended',revision=revision+1 WHERE id=$1",
          [user.id],
        );
      else
        await fixture.owner.query(`UPDATE app.users SET ${change}=${change}+1 WHERE id=$1`, [
          user.id,
        ]);
    };
    expect(await login(user)).toEqual({ status: 'rejected' });
    expect(await familyCount(user.id)).toBe(0);
  },
);
async function seedFamilies(userId: string, n: number) {
  const ids = Array.from({ length: n }, () => randomUUID()).sort();
  for (const id of ids)
    await fixture.owner.query(
      `WITH stamp AS MATERIALIZED (SELECT date_trunc('milliseconds',clock_timestamp()) AS at)
       INSERT INTO app.sessions(id,user_id,transport,security_epoch,issued_at,absolute_expires_at,idle_expires_at,last_used_at)
       SELECT $1,$2,'native',security_epoch,at-interval '1 hour',
         at-interval '1 hour'+interval '30 days',at+interval '6 days',at-interval '1 minute'
       FROM app.users CROSS JOIN stamp WHERE id=$2`,
      [id, userId],
    );
  return ids;
}
test('at ten valid families, deterministically revokes exactly the oldest and its current credentials', async () => {
  const user = await account(),
    first = await issued(user);
  await seedFamilies(user.id, 9);
  // Use one earlier issued family to make credential revocation deterministic.
  await fixture.owner.query(
    `UPDATE app.sessions SET issued_at='2026-10-24T00:00:00Z',absolute_expires_at='2026-11-23T00:00:00Z',last_used_at='2026-10-24T00:00:00Z' WHERE user_id=$1`,
    [user.id],
  );
  await fixture.owner.query(
    `UPDATE app.sessions SET issued_at=issued_at-interval '1 second',
    absolute_expires_at=absolute_expires_at-interval '1 second' WHERE id=$1`,
    [first.sessionId],
  );
  const oldest = first.sessionId;
  const c = await issued(user);
  expect(await familyCount(user.id)).toBe(10);
  expect(
    (
      await fixture.owner.query(
        "SELECT id,revocation_reason FROM app.sessions WHERE user_id=$1 AND state='revoked'",
        [user.id],
      )
    ).rows,
  ).toEqual([{ id: oldest, revocation_reason: 'session_limit' }]);
  expect(c.sessionId).not.toBe(oldest);
  expect(await service.authorize(headers(first), { scope: 'private', activity: 'none' })).toEqual({
    status: 'required',
  });
  expect(
    (
      await fixture.owner.query('SELECT state FROM app.session_tokens WHERE session_id=$1', [
        first.sessionId,
      ])
    ).rows,
  ).toEqual([{ state: 'revoked' }, { state: 'revoked' }]);
});
test('over-cap invariant and failed password leave every existing family untouched', async () => {
  const user = await account();
  await seedFamilies(user.id, 11);
  expect(await login(user)).toEqual({ status: 'unavailable' });
  expect(await familyCount(user.id)).toBe(11);
  expect(await login(user, undefined, 'Incorrect synthetic credential phrase')).toEqual({
    status: 'rejected',
  });
  expect(await familyCount(user.id)).toBe(11);
});
test('equal issuance times use ascending ID and stale-epoch families do not count', async () => {
  const user = await account(),
    ids = await seedFamilies(user.id, 10);
  await fixture.owner.query(
    `UPDATE app.sessions SET issued_at='2026-10-24T00:00:00Z',
    absolute_expires_at='2026-11-23T00:00:00Z',last_used_at='2026-10-24T00:00:00Z' WHERE user_id=$1`,
    [user.id],
  );
  await issued(user);
  expect(
    (
      await fixture.owner.query(
        "SELECT id FROM app.sessions WHERE user_id=$1 AND state='revoked'",
        [user.id],
      )
    ).rows,
  ).toEqual([{ id: ids[0] }]);
  const another = await account();
  await seedFamilies(another.id, 10);
  await fixture.owner.query(
    'UPDATE app.sessions SET security_epoch=security_epoch+1 WHERE user_id=$1',
    [another.id],
  );
  await issued(another);
  expect(await familyCount(another.id)).toBe(11);
  // All ten invalid families remain evidence; only the new current-epoch one counts.
  expect(
    (
      await fixture.owner.query(
        `SELECT count(*)::int AS n FROM app.sessions s JOIN app.users u ON u.id=s.user_id
    WHERE s.user_id=$1 AND s.state='active' AND s.security_epoch=u.security_epoch`,
        [another.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
});
test('concurrent replicas serialize cap admission and never exceed ten valid families', async () => {
  const user = await account();
  await seedFamilies(user.id, 9);
  const replica = await fixture.replica(),
    other = await SessionService.create({ ...replica, admission: replica.gate, passwords });
  const a = await ticket(),
    start = await replica.gate.begin(ClientNetwork.fromSocketAddress('203.0.113.9'));
  if (start.status !== 'admitted') throw Error('Replica ingress unavailable');
  expect(await replica.gate.classify(start.ticket, { accountId: null, sessionId: null })).toEqual({
    status: 'admitted',
  });
  const results = await Promise.all([
    service.login(a, { email: user.email, password: phrase }, 'native'),
    other.login(start.ticket, { email: user.email, password: phrase }, 'native'),
  ]);
  expect(results.map((r) => r.status)).toEqual(['issued', 'issued']);
  expect(await familyCount(user.id)).toBe(10);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND revocation_reason='session_limit'",
        [user.id],
      )
    ).rows[0]?.n,
  ).toBe(1);
  await replica.db.close();
});
test('a statement failure after cap eviction rolls back revocation and issuance together', async () => {
  const user = await account(),
    current = await issued(user);
  await seedFamilies(user.id, 9);
  const name = 'session_insert_gate';
  // Temporary harness function/trigger exists only on this verified isolated run.
  await fixture.owner.query(`CREATE FUNCTION pg_temp.${name}() RETURNS trigger LANGUAGE plpgsql AS
    $$ BEGIN IF NEW.user_id='${user.id}'::uuid THEN RAISE EXCEPTION 'synthetic issuance interruption'; END IF; RETURN NEW; END $$`);
  await fixture.owner.query(
    `CREATE TRIGGER ${name} BEFORE INSERT ON app.sessions FOR EACH ROW EXECUTE FUNCTION pg_temp.${name}()`,
  );
  try {
    expect(await login(user)).toEqual({ status: 'unavailable' });
  } finally {
    await fixture.owner.query(`DROP TRIGGER ${name} ON app.sessions`);
    await fixture.owner.query(`DROP FUNCTION pg_temp.${name}()`);
  }
  expect(await familyCount(user.id)).toBe(10);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1 AND state='revoked'",
        [user.id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (await service.authorize(headers(current), { scope: 'private', activity: 'none' })).status,
  ).toBe('authorized');
});
test('browser replacement frees its own slot first; stale and forged operation permits cannot issue', async () => {
  const user = await account(),
    id = await context(),
    first = await issued(user, await permit(id, '1'));
  await seedFamilies(user.id, 9);
  const stale = await permit(id, '2'),
    current = await permit(id, '3');
  expect(await login(user, stale)).toEqual({ status: 'coordination_conflict' });
  const second = await issued(user, current);
  expect(await familyCount(user.id)).toBe(10);
  expect(
    (
      await fixture.owner.query(
        "SELECT id,revocation_reason FROM app.sessions WHERE user_id=$1 AND state='revoked'",
        [user.id],
      )
    ).rows,
  ).toEqual([{ id: first.sessionId, revocation_reason: 'browser_replaced' }]);
  expect(await service.authorize(headers(first), { scope: 'private', activity: 'none' })).toEqual({
    status: 'required',
  });
  expect(
    await service.authorize(headers(second), { scope: 'web_bootstrap', activity: 'none' }),
  ).toMatchObject({ status: 'authorized' });
  expect(await login(user, current)).toEqual({ status: 'invalid' });
  expect(await login(user, { browserLogin: true })).toEqual({ status: 'invalid' });
});
test('cross-account browser replacement locks the previous/new accounts and revokes lost-response family', async () => {
  const a = await account(),
    b = await account(),
    id = await context(),
    old = await issued(a, await permit(id, '1'));
  const next = await issued(b, await permit(id, '2'));
  expect(await familyCount(a.id)).toBe(0);
  expect(await familyCount(b.id)).toBe(1);
  expect(await service.authorize(headers(old), { scope: 'private', activity: 'none' })).toEqual({
    status: 'required',
  });
  expect(
    await service.authorize(headers(next, a.id), { scope: 'private', activity: 'none' }),
  ).toEqual({ status: 'context_changed' });
});
test('foreground activity coalesces per minute, background validation does not touch it, expiry cannot revive', async () => {
  const user = await account(),
    c = await issued(user);
  await fixture.owner.query(
    "UPDATE app.sessions SET issued_at=issued_at-interval '2 hours',absolute_expires_at=absolute_expires_at-interval '2 hours',last_used_at=last_used_at-interval '90 seconds' WHERE id=$1",
    [c.sessionId],
  );
  const before = (
    await fixture.owner.query(
      'SELECT revision::text,last_used_at,idle_expires_at FROM app.sessions WHERE id=$1',
      [c.sessionId],
    )
  ).rows[0];
  await service.authorize(headers(c), { scope: 'private', activity: 'none' });
  expect(
    (
      await fixture.owner.query(
        'SELECT revision::text,last_used_at,idle_expires_at FROM app.sessions WHERE id=$1',
        [c.sessionId],
      )
    ).rows[0],
  ).toEqual(before);
  const first = await service.authorize(headers(c), { scope: 'private', activity: 'foreground' });
  expect(first).toMatchObject({ status: 'authorized' });
  const second = await service.authorize(headers(c), { scope: 'private', activity: 'foreground' });
  expect(second).toEqual(first);
  await fixture.owner.query(
    'UPDATE app.sessions SET idle_expires_at=clock_timestamp() WHERE id=$1',
    [c.sessionId],
  );
  expect(await service.authorize(headers(c), { scope: 'private', activity: 'foreground' })).toEqual(
    { status: 'required' },
  );
});
test.each(['token', 'absolute', 'epoch', 'revoked', 'rotation', 'suspension'])(
  'rejects %s invalidation with no cached positive authorization',
  async (mode) => {
    const user = await account(),
      c = await issued(user);
    expect(
      (await service.authorize(headers(c), { scope: 'private', activity: 'none' })).status,
    ).toBe('authorized');
    if (mode === 'token')
      await fixture.owner.query(
        "UPDATE app.session_tokens SET expires_at=clock_timestamp() WHERE session_id=$1 AND kind='access'",
        [c.sessionId],
      );
    if (mode === 'absolute')
      await fixture.owner.query(
        "WITH stamp AS MATERIALIZED (SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.sessions SET issued_at=at-interval '30 days',absolute_expires_at=at FROM stamp WHERE id=$1",
        [c.sessionId],
      );
    if (mode === 'epoch')
      await fixture.owner.query(
        'UPDATE app.users SET security_epoch=security_epoch+1 WHERE id=$1',
        [user.id],
      );
    if (mode === 'revoked')
      await fixture.owner.query(
        "UPDATE app.sessions SET state='revoked',revoked_at=clock_timestamp(),revocation_reason='synthetic_revocation' WHERE id=$1",
        [c.sessionId],
      );
    if (mode === 'rotation')
      await fixture.owner.query(
        'UPDATE app.sessions SET rotation_version=rotation_version+1 WHERE id=$1',
        [c.sessionId],
      );
    if (mode === 'suspension')
      await fixture.owner.query(
        "UPDATE app.users SET status='suspended',revision=revision+1 WHERE id=$1",
        [user.id],
      );
    expect(
      await service.authorize(headers(c), { scope: 'private', activity: 'foreground' }),
    ).toEqual({ status: 'required' });
  },
);
test('recognized old-cost short credential upgrades without the new-password minimum or blocklist', async () => {
  const old = await hash('short-old', {
    type: argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    hashLength: 32,
  });
  const user = await account('active', old);
  const result = await login(user, undefined, 'short-old');
  expect(result.status).toBe('issued');
  const current = (
    await fixture.owner.query(
      'SELECT password_phc,revision::text,blocklist_version,password_policy_version,changed_at FROM app.password_credentials WHERE user_id=$1',
      [user.id],
    )
  ).rows[0];
  expect(current?.revision).toBe('2');
  expect(current?.blocklist_version).toBe('synthetic-test-policy');
  expect(current?.password_policy_version).toBe('argon2id-v1');
  const parameters = Object.fromEntries(
    String(current?.password_phc)
      .split('$')[3]
      ?.split(',')
      .map((p) => p.split('=')) ?? [],
  );
  expect(parameters).toEqual({ m: '65536', t: '3', p: '1' });
  expect((await passwords.verifyCurrent('short-old', current?.password_phc)).valid).toBe(true);
});
test('runtime worker cannot issue or extend sessions, and closed validation storage fails unavailable', async () => {
  const worker = await runConfiguration(fixture.run, 'worker'),
    resource = new Database(worker.config, worker.credentials);
  try {
    await expect(
      resource.connection((client) =>
        client.query('UPDATE app.sessions SET last_used_at=clock_timestamp() WHERE false'),
      ),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      SessionService.create({
        db: resource,
        crypto: fixture.crypto,
        admission: fixture.gate,
        passwords,
      }),
    ).rejects.toThrow('role');
  } finally {
    await resource.close();
  }
  const replica = await fixture.replica(),
    separate = await SessionService.create({ ...replica, admission: replica.gate, passwords });
  const user = await account(),
    c = await issued(user);
  await replica.db.close();
  expect(await separate.authorize(headers(c), { scope: 'private', activity: 'none' })).toEqual({
    status: 'unavailable',
  });
});
test('rejects invented owner fields, corrupt stored verifiers and reused ingress without creating families', async () => {
  const user = await account(),
    ingress = await ticket();
  expect(
    await service.login(
      ingress,
      { email: user.email, password: phrase, userId: randomUUID() },
      'native',
    ),
  ).toEqual({ status: 'invalid' });
  expect(
    (await service.login(ingress, { email: user.email, password: phrase }, 'native')).status,
  ).toBe('issued');
  expect(await service.login(ingress, { email: user.email, password: phrase }, 'native')).toEqual({
    status: 'unavailable',
  });
  const bad = await account('active', '$argon2id$v=19$m=999999999,t=3,p=1$bad$bad');
  expect(await login(bad)).toEqual({ status: 'unavailable' });
  expect(await familyCount(bad.id)).toBe(0);
});
