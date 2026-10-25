import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { Failure } from '@price-tracker/contracts';
import { buildApp } from '../../../apps/api/src/build-app.js';
import {
  CredentialCheck,
  AbuseAdmission,
  PasswordService,
  PasswordBlocklist,
  ClientNetwork,
  type RequestAdmission,
} from '@price-tracker/server';
import { budgets, scopePurpose, type BudgetPolicy } from '../src/modules/auth/abuse-policy.js';
import { abuseFixture } from '../../../tests/support/abuse-fixture.js';

let fixture: Awaited<ReturnType<typeof abuseFixture>>;
const network = (suffix: number) => ClientNetwork.fromSocketAddress('198.51.100.' + suffix);
async function ticket(suffix: number, gate = fixture.gate): Promise<RequestAdmission> {
  const result = await gate.begin(network(suffix));
  if (result.status !== 'admitted') throw new Error('Request admission unavailable');
  const classified = await gate.classify(result.ticket, { accountId: null, sessionId: null });
  if (classified.status !== 'admitted') throw new Error('Request classification unavailable');
  return result.ticket;
}
beforeAll(async () => {
  fixture = await abuseFixture();
}, 120000);
afterAll(async () => {
  if (fixture) await fixture.dispose();
});

test('replica races share the same durable identity budget and denied work leaves no partial reservation', async () => {
  const replica = await fixture.replica(),
    email = 'replica@example.invalid';
  let admitted = 0;
  for (let batch = 0; batch < 5; batch++) {
    const results = await Promise.all(
      Array.from({ length: 4 }, async (_, index) => {
        const gate = index % 2 ? replica.gate : fixture.gate;
        return gate.operation(await ticket(20 + index, gate), { kind: 'login', email });
      }),
    );
    admitted += results.filter((value) => value.status === 'admitted').length;
    expect(
      results.every((value) => value.status === 'admitted' || value.status === 'limited'),
    ).toBe(true);
  }
  expect(admitted).toBe(10);
  replica.gate.close();
  const uncertain = await fixture.replica();
  const commit = uncertain.db.transaction.bind(uncertain.db);
  const lost = vi.spyOn(uncertain.db, 'transaction').mockImplementation(async (operation) => {
    await commit(operation);
    throw new Error('Synthetic acknowledgement loss after committed reservation');
  });
  try {
    expect(await uncertain.gate.begin(network(84))).toEqual({ status: 'unavailable' });
  } finally {
    lost.mockRestore();
  }
  const digest = uncertain.crypto.fingerprints(
    'abuse_network',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: null,
      context: budgets.network.key,
    },
    network(84).fingerprintInput(),
  )[0];
  if (!digest) throw new Error('Missing reviewed network alias');
  const retained = await fixture.owner.query(
    'SELECT count(*)::int AS n FROM app.auth_attempt_events e JOIN app.auth_bucket_aliases a ON e.bucket_id=a.bucket_id WHERE a.policy_key=$1 AND a.key_id=$2 AND a.fingerprint=$3',
    [budgets.network.key, digest.keyId, digest.digest],
  );
  expect(retained.rows[0]?.n).toBe(1);
  uncertain.gate.close();
});

test('issuance spacing is per purpose while the combined network ceiling is atomic', async () => {
  const email = 'spacing@example.invalid';
  expect(
    await fixture.gate.operation(await ticket(30), {
      kind: 'message',
      email,
      purpose: 'registration',
    }),
  ).toEqual({ status: 'admitted' });
  const limited = await fixture.gate.operation(await ticket(30), {
    kind: 'message',
    email,
    purpose: 'registration',
  });
  expect(limited.status).toBe('limited');
  if (limited.status === 'limited') expect(limited.retryAfterSeconds).toBeLessThanOrEqual(60);
  expect(
    await fixture.gate.operation(await ticket(30), {
      kind: 'message',
      email,
      purpose: 'password_recovery',
    }),
  ).toEqual({ status: 'admitted' });
  for (let index = 0; index < 8; index++)
    expect(
      await fixture.gate.operation(await ticket(30), {
        kind: 'message',
        email: `spacing-${index}@example.invalid`,
        purpose: 'registration',
      }),
    ).toEqual({ status: 'admitted' });
  const before = await fixture.owner.query('SELECT count(*) AS n FROM app.auth_attempt_buckets');
  expect(
    (
      await fixture.gate.operation(await ticket(30), {
        kind: 'message',
        email: 'never-reserved@example.invalid',
        purpose: 'registration',
      })
    ).status,
  ).toBe('limited');
  expect(
    (await fixture.owner.query('SELECT count(*) AS n FROM app.auth_attempt_buckets')).rows,
  ).toEqual(before.rows);
});

test('forged, consumed and cross-instance tickets fail closed; a replica restart retains the ceiling', async () => {
  expect(await fixture.gate.operation({ requestAdmission: true }, { kind: 'proof' })).toEqual({
    status: 'unavailable',
  });
  const once = await ticket(40);
  expect(await fixture.gate.operation(once, { kind: 'proof' })).toEqual({ status: 'admitted' });
  const recorded = fixture.gate.operationTime(once);
  expect(recorded).toBeInstanceOf(Date);
  if (!recorded) throw new Error('Missing confirmed admission time');
  const original = recorded.getTime();
  recorded.setUTCFullYear(2000);
  expect(fixture.gate.operationTime(once)?.getTime()).toBe(original);
  expect(fixture.gate.operationTime({ requestAdmission: true })).toBeNull();
  expect(fixture.gate.admissionId(once)).toMatch(/^[0-9a-f-]{36}$/);
  expect(fixture.gate.admissionId({ requestAdmission: true })).toBeNull();
  expect(await fixture.gate.operation(once, { kind: 'proof' })).toEqual({ status: 'unavailable' });
  const replica = await fixture.replica();
  expect(await replica.gate.operation(await ticket(40), { kind: 'proof' })).toEqual({
    status: 'unavailable',
  });
  const email = 'restart@example.invalid';
  for (let index = 0; index < 10; index++)
    expect(
      await replica.gate.operation(await ticket(41, replica.gate), { kind: 'login', email }),
    ).toEqual({ status: 'admitted' });
  replica.gate.close();
  await replica.db.close();
  await fixture.writeInput('budget-child-input.json', {
    email,
    network: '198.51.100.41',
    releaseId: fixture.env().PT_RELEASE_ID,
  });
  const child = await promisify(execFile)(
    process.execPath,
    [resolve('tests/support/abuse-process.mjs'), fixture.run.runId],
    { timeout: 60000, maxBuffer: 4096, windowsHide: true },
  );
  const output: unknown = JSON.parse(child.stdout);
  expect(output).toEqual({ decision: 'limited', pid: expect.any(Number) });
  expect((output as { pid: number }).pid).not.toBe(process.pid);
  expect(child.stderr).toBe('');
});

async function seed(
  policy: BudgetPolicy,
  value: string,
  units: number,
  options: {
    crypto?: typeof fixture.crypto;
    aliasIndex?: number;
    admission?: string;
    blocked?: boolean;
    recordId?: string;
    bucketId?: string;
  } = {},
) {
  const key = (options.crypto ?? fixture.crypto).fingerprints(
    scopePurpose[policy.scope],
    {
      ownerId: policy.scope === 'account' ? (options.recordId ?? null) : null,
      recordId: policy.scope === 'session' ? (options.recordId ?? null) : null,
      securityEpoch: null,
      revision: null,
      transport: null,
      context: policy.key,
    },
    value,
  )[options.aliasIndex ?? 0];
  if (!key) throw new Error('Missing seeded alias');
  const id = options.bucketId ?? randomUUID();
  await fixture.owner.query(
    `INSERT INTO app.auth_attempt_buckets(id,policy_key,scope_kind,scope_record_id,window_seconds,limit_count,last_activity_at,blocked_until)
    VALUES($1,$2,$3,$4,$5,$6,clock_timestamp()::timestamptz(3)-interval '1 second', CASE WHEN $7 THEN clock_timestamp()::timestamptz(3)+interval '20 seconds' ELSE NULL END)`,
    [
      id,
      policy.key,
      policy.scope,
      options.recordId ?? null,
      policy.seconds,
      policy.limit,
      options.blocked ?? false,
    ],
  );
  await fixture.owner.query(
    'INSERT INTO app.auth_bucket_aliases(policy_key,scope_kind,key_id,fingerprint,bucket_id,created_at) VALUES($1,$2,$3,$4,$5,clock_timestamp())',
    [policy.key, policy.scope, key.keyId, key.digest, id],
  );
  if (units)
    await fixture.owner.query(
      `INSERT INTO app.auth_attempt_events(id,bucket_id,admission_id,operation,admitted_at,expires_at,units)
    SELECT $1,$2,$3,'seeded_reviewed_fact',t,t+make_interval(secs=>$4),$5 FROM (SELECT clock_timestamp()::timestamptz(3)-interval '1 second' AS t) s`,
      [randomUUID(), id, options.admission ?? randomUUID(), policy.seconds, units],
    );
  return id;
}

test('global network, anonymous, account, proof, renewal and reauthentication budgets enforce the documented limits', async () => {
  await seed(budgets.network, network(50).fingerprintInput(), 300);
  expect((await fixture.gate.begin(network(50))).status).toBe('limited');
  await seed(budgets.anonymous, network(51).fingerprintInput(), 30);
  const anon = await fixture.gate.begin(network(51));
  expect(anon.status).toBe('admitted');
  if (anon.status === 'admitted')
    expect(
      (await fixture.gate.classify(anon.ticket, { accountId: null, sessionId: null })).status,
    ).toBe('limited');
  const accountId = randomUUID(),
    sessionId = randomUUID();
  await seed(budgets.account, accountId, 120, { recordId: accountId });
  const account = await fixture.gate.begin(network(52));
  if (account.status !== 'admitted') throw new Error('Missing account request');
  expect((await fixture.gate.classify(account.ticket, { accountId, sessionId })).status).toBe(
    'limited',
  );
  await seed(budgets.proofNetwork, network(53).fingerprintInput(), 30);
  expect((await fixture.gate.operation(await ticket(53), { kind: 'proof' })).status).toBe(
    'limited',
  );
  for (const [kind, policy] of [
    ['reauth', budgets.reauthSession],
    ['renewal', budgets.renewalSession],
  ] as const) {
    const id = randomUUID();
    await seed(policy, id, policy.limit, { recordId: id });
    const request = await fixture.gate.begin(network(54));
    if (request.status !== 'admitted') throw new Error('Missing session request');
    expect(await fixture.gate.classify(request.ticket, { accountId: null, sessionId: id })).toEqual(
      { status: 'admitted' },
    );
    expect((await fixture.gate.operation(request.ticket, { kind })).status).toBe('limited');
  }
});

test('absent and ineligible credentials await the same verification port as a wrong password', async () => {
  let hashCalls = 0,
    verifications = 0;
  let release: (() => void) | undefined;
  const checker = await CredentialCheck.create(fixture.gate, {
    hashNew: async () => {
      hashCalls++;
      return 'private-dummy-phc';
    },
    verifyCurrent: async (_input, phc) => {
      expect(['private-dummy-phc', 'private-real-phc']).toContain(phc);
      verifications++;
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return { valid: false, needsRehash: false };
    },
  });
  for (const state of ['eligible', 'absent', 'ineligible'] as const) {
    let settled = false;
    const result = checker
      .verify(await ticket(60), `${state}@example.invalid`, 'Wrong password phrase', async () =>
        state === 'eligible' ? { state, phc: 'private-real-phc' } : { state },
      )
      .then((value) => {
        settled = true;
        return value;
      });
    await expect
      .poll(() => verifications)
      .toBe(['eligible', 'absent', 'ineligible'].indexOf(state) + 1);
    expect(settled).toBe(false);
    release?.();
    expect(await result).toEqual({ status: 'rejected' });
  }
  expect(hashCalls).toBe(1);
  expect(() => JSON.stringify(checker)).toThrow();
});

test('long issuance windows and preauth/login network ceilings cannot be bypassed; expired facts allow recovery', async () => {
  for (const [policy, purpose, suffix] of [
    [budgets.registrationHour, 'registration', 90],
    [budgets.registrationDay, 'registration', 91],
    [budgets.recoveryHour, 'password_recovery', 92],
    [budgets.recoveryDay, 'password_recovery', 93],
  ] as const) {
    const email = `long-window-${suffix}@example.invalid`;
    await seed(policy, email, policy.limit);
    expect(
      (await fixture.gate.operation(await ticket(suffix), { kind: 'message', email, purpose }))
        .status,
    ).toBe('limited');
  }
  await seed(budgets.loginNetwork, network(94).fingerprintInput(), 50);
  expect(
    (
      await fixture.gate.operation(await ticket(94), {
        kind: 'login',
        email: 'network-ceiling@example.invalid',
      })
    ).status,
  ).toBe('limited');
  await seed(budgets.preauthNetwork, network(95).fingerprintInput(), 10);
  expect((await fixture.gate.operation(await ticket(95), { kind: 'preauth' })).status).toBe(
    'limited',
  );
  const email = 'expired-budget@example.invalid',
    id = await seed(budgets.loginIdentity, email, 10);
  await fixture.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=t,expires_at=t+interval '900 seconds' FROM (SELECT clock_timestamp()::timestamptz(3)-interval '901 seconds' AS t) s WHERE bucket_id=$1",
    [id],
  );
  expect(await fixture.gate.operation(await ticket(96), { kind: 'login', email })).toEqual({
    status: 'admitted',
  });
});

test('real native Argon2 paths have the same rejection class with attributable bounded timing samples', async () => {
  const passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  try {
    const phc = await passwords.hashNew(
      'A synthetic phrase with enough entropy 937!',
      'real@example.invalid',
    );
    const checker = await CredentialCheck.create(fixture.gate, passwords);
    const timings: Record<string, number[]> = {};
    for (const state of ['eligible', 'absent', 'ineligible'] as const) {
      timings[state] = [];
      for (let index = 0; index < 4; index++) {
        const admitted = await ticket(61),
          start = performance.now();
        expect(
          await checker.verify(
            admitted,
            `${state}-timing@example.invalid`,
            'An incorrect synthetic phrase 128!',
            async () => (state === 'eligible' ? { state, phc } : { state }),
          ),
        ).toEqual({ status: 'rejected' });
        timings[state].push(Number((performance.now() - start).toFixed(2)));
      }
    }
    console.info(
      'Synthetic rejection milliseconds (local sample, not constant network timing):',
      JSON.stringify(timings),
    );
  } finally {
    passwords.close();
  }
});

// Rotation is last: old instances must stop admitting writes after control changes.
async function rotationCheck() {
  const referenceEmail = 'reference-rotation@example.invalid',
    referenceTicket = await ticket(195);
  expect(
    await fixture.gate.operation(referenceTicket, {
      kind: 'message',
      email: referenceEmail,
      purpose: 'registration',
    }),
  ).toEqual({ status: 'admitted' });
  const reference = fixture.gate.admissionId(referenceTicket);
  if (!reference) throw new Error('Missing original issuance reference');
  await fixture.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
    [reference],
  );
  const email = 'rotated@example.invalid';
  const priorBucket = await seed(budgets.loginIdentity, email, 9);
  const rotated = await fixture.rotateEmail();
  const survivor = '00000000-0000-4000-8000-00000000000a';
  await seed(budgets.registrationSpacing, referenceEmail, 0, {
    crypto: rotated.crypto,
    aliasIndex: 0,
    bucketId: survivor,
  });
  expect(
    await rotated.gate.operation(await ticket(196, rotated.gate), {
      kind: 'message',
      email: referenceEmail,
      purpose: 'registration',
    }),
  ).toEqual({ status: 'admitted' });
  const moved = await fixture.owner.query(
    'SELECT e.bucket_id FROM app.auth_attempt_events e JOIN app.auth_attempt_buckets b ON b.id=e.bucket_id WHERE e.admission_id=$1 AND b.policy_key=$2',
    [reference, budgets.registrationSpacing.key],
  );
  expect(moved.rows[0]?.bucket_id).toBe(survivor);
  expect(
    (
      await rotated.gate.operation(await ticket(197, rotated.gate), {
        kind: 'resend',
        admissionId: reference,
        purpose: 'registration',
      })
    ).status,
  ).toBe('limited');
  await expect(
    fixture.db.transaction((tx) => fixture.crypto.lockSelection(tx, ['abuse_email'])),
  ).rejects.toThrow('unavailable');
  expect(
    await fixture.gate.operation(await ticket(70, rotated.gate), { kind: 'login', email }),
  ).toEqual({ status: 'unavailable' });
  expect(
    await rotated.gate.operation(await ticket(70, rotated.gate), { kind: 'login', email }),
  ).toEqual({ status: 'admitted' });
  expect(
    (await rotated.gate.operation(await ticket(70, rotated.gate), { kind: 'login', email })).status,
  ).toBe('limited');
  const aliases = await fixture.owner.query(
    'SELECT count(DISTINCT key_id)::int AS n FROM app.auth_bucket_aliases WHERE bucket_id=$1',
    [priorBucket],
  );
  expect(aliases.rows[0]?.n).toBe(2);
  const legacy = 'legacy@example.invalid';
  const first = await seed(budgets.loginIdentity, legacy, 2, {
    crypto: rotated.crypto,
    aliasIndex: 0,
  });
  const second = await seed(budgets.loginIdentity, legacy, 3, {
    crypto: rotated.crypto,
    aliasIndex: 1,
  });
  const duplicate = randomUUID();
  await fixture.owner.query(
    `INSERT INTO app.auth_attempt_events(id,bucket_id,admission_id,operation,admitted_at,expires_at)
    SELECT gen_random_uuid(), b, $2, 'duplicate_legacy_fact', t, t+interval '900 seconds'
    FROM unnest($1::uuid[]) b CROSS JOIN (SELECT clock_timestamp()::timestamptz(3)-interval '1 second' AS t) s`,
    [[first, second], duplicate],
  );
  expect(
    await rotated.gate.operation(await ticket(71, rotated.gate), { kind: 'login', email: legacy }),
  ).toEqual({ status: 'admitted' });
  const merged = await fixture.owner.query(
    'SELECT count(DISTINCT bucket_id)::int AS n FROM app.auth_bucket_aliases WHERE bucket_id=ANY($1::uuid[])',
    [[first, second]],
  );
  expect(merged.rows[0]?.n).toBe(1);
  const total = await fixture.owner.query(
    'SELECT sum(units)::int AS n FROM app.auth_attempt_events WHERE bucket_id=ANY($1::uuid[])',
    [[first, second]],
  );
  expect(total.rows[0]?.n).toBe(7); // 2+3+one duplicate fact+this admission.
  const conflicting = 'conflicting-legacy@example.invalid',
    admission = randomUUID();
  const left = await seed(budgets.loginIdentity, conflicting, 1, {
    crypto: rotated.crypto,
    aliasIndex: 0,
    admission,
  });
  const right = await seed(budgets.loginIdentity, conflicting, 2, {
    crypto: rotated.crypto,
    aliasIndex: 1,
    admission,
  });
  expect(
    await rotated.gate.operation(await ticket(73, rotated.gate), {
      kind: 'login',
      email: conflicting,
    }),
  ).toEqual({ status: 'unavailable' });
  expect(
    (
      await fixture.owner.query(
        'SELECT count(DISTINCT bucket_id)::int AS n FROM app.auth_bucket_aliases WHERE bucket_id=ANY($1::uuid[])',
        [[left, right]],
      )
    ).rows[0]?.n,
  ).toBe(2);
  const blocked = 'blocked-rotation@example.invalid';
  await seed(budgets.loginIdentity, blocked, 0, {
    crypto: rotated.crypto,
    aliasIndex: 1,
    blocked: true,
  });
  expect(
    (
      await rotated.gate.operation(await ticket(72, rotated.gate), {
        kind: 'login',
        email: blocked,
      })
    ).status,
  ).toBe('limited');
  rotated.gate.close();
}
test('all login budgets commit together and duplicate intent/identity cases do not exceed their rolling ceiling', async () => {
  const email = 'bounded@example.invalid';
  const starting = await fixture.owner.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM app.auth_attempt_events WHERE operation=$1',
    ['login'],
  );
  for (let index = 0; index < 10; index++)
    expect(
      await fixture.gate.operation(await ticket(10), {
        kind: 'login',
        email: index % 2 ? 'Bounded@EXAMPLE.invalid' : email,
      }),
    ).toEqual({ status: 'admitted' });
  const before = await fixture.owner.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM app.auth_attempt_events WHERE operation=$1',
    ['login'],
  );
  const rejected = await fixture.gate.operation(await ticket(10), { kind: 'login', email });
  expect(rejected.status).toBe('limited');
  if (rejected.status === 'limited') expect(rejected.retryAfterSeconds).toBeGreaterThan(0);
  const after = await fixture.owner.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM app.auth_attempt_events WHERE operation=$1',
    ['login'],
  );
  expect(before.rows[0]?.n).toBe((starting.rows[0]?.n ?? 0) + 20);
  expect(after.rows[0]?.n).toBe(before.rows[0]?.n);
  const all = await fixture.owner.query(
    'SELECT to_jsonb(t) AS row FROM app.auth_attempt_buckets t UNION ALL SELECT to_jsonb(t) FROM app.auth_bucket_aliases t UNION ALL SELECT to_jsonb(t) FROM app.auth_attempt_events t',
  );
  const serialized = JSON.stringify(all.rows);
  expect(serialized.includes(email) || serialized.includes('198.51.100.10')).toBe(false);
  expect(
    JSON.stringify(fixture.telemetry).includes(email) ||
      JSON.stringify(fixture.telemetry).includes('198.51.100.10'),
  ).toBe(false);
});

test('closed stores and expired tickets deny work without credential lookup; diagnostic failure cannot change admission', async () => {
  const replica = await fixture.replica();
  const owned = await ticket(80, replica.gate);
  const future = performance.now() + 16000;
  const clock = vi.spyOn(performance, 'now').mockReturnValue(future);
  try {
    expect(await replica.gate.operation(owned, { kind: 'proof' })).toEqual({
      status: 'unavailable',
    });
  } finally {
    clock.mockRestore();
  }
  await replica.db.close();
  expect(await replica.gate.begin(network(80))).toEqual({ status: 'unavailable' });
  let lookedUp = false,
    verified = false;
  const checker = await CredentialCheck.create(replica.gate, {
    hashNew: async () => 'inert-dummy',
    verifyCurrent: async () => {
      verified = true;
      return { valid: false, needsRehash: false };
    },
  });
  expect(
    await checker.verify(
      { requestAdmission: true },
      'closed@example.invalid',
      'an incorrect phrase',
      async () => {
        lookedUp = true;
        return { state: 'absent' };
      },
    ),
  ).toEqual({ status: 'unavailable' });
  expect(lookedUp || verified).toBe(false);
  replica.gate.close();
  const diagnostic = new AbuseAdmission(fixture.db, fixture.crypto, () => {
    throw new Error('Optional sink failed');
  });
  expect(await diagnostic.operation(await ticket(81, diagnostic), { kind: 'proof' })).toEqual({
    status: 'admitted',
  });
  diagnostic.close();
});

test('guessed recovery admission cannot revoke an existing victim or change its lifecycle/credential epoch', async () => {
  const id = randomUUID(),
    email = 'victim@example.invalid';
  await fixture.owner.query(
    'INSERT INTO app.users(id,email_address,canonical_email,created_at) VALUES($1,$2,$2,clock_timestamp())',
    [id, email],
  );
  const before = await fixture.owner.query(
    'SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1',
    [id],
  );
  expect(
    await fixture.gate.operation(await ticket(82), {
      kind: 'message',
      email,
      purpose: 'password_recovery',
    }),
  ).toEqual({ status: 'admitted' });
  for (let index = 0; index < 3; index++)
    expect(
      (
        await fixture.gate.operation(await ticket(82), {
          kind: 'message',
          email,
          purpose: 'password_recovery',
        })
      ).status,
    ).toBe('limited');
  expect(
    (await fixture.owner.query('SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1', [id]))
      .rows,
  ).toEqual(before.rows);
});

test('protected issuance references reuse the original identity windows and never allocate a missing or wrong-purpose budget', async () => {
  const original = await ticket(185);
  expect(
    await fixture.gate.operation(original, {
      kind: 'message',
      email: 'reference@example.invalid',
      purpose: 'registration',
    }),
  ).toEqual({ status: 'admitted' });
  const id = fixture.gate.admissionId(original);
  if (!id) throw new Error('Missing admitted reference');
  expect(
    (
      await fixture.gate.operation(await ticket(186), {
        kind: 'resend',
        admissionId: id,
        purpose: 'registration',
      })
    ).status,
  ).toBe('limited');
  expect(
    await fixture.gate.operation(await ticket(187), {
      kind: 'resend',
      admissionId: id,
      purpose: 'password_recovery',
    }),
  ).toEqual({ status: 'unavailable' });
  expect(
    await fixture.gate.operation(await ticket(188), {
      kind: 'resend',
      admissionId: randomUUID(),
      purpose: 'registration',
    }),
  ).toEqual({ status: 'unavailable' });
  await fixture.owner.query(
    "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
    [id],
  );
  const next = await ticket(189);
  expect(
    await fixture.gate.operation(next, {
      kind: 'resend',
      admissionId: id,
      purpose: 'registration',
    }),
  ).toEqual({ status: 'admitted' });
  const current = fixture.gate.admissionId(next);
  if (!current) throw new Error('Missing next reference');
  expect(
    (
      await fixture.gate.operation(await ticket(190), {
        kind: 'resend',
        admissionId: current,
        purpose: 'registration',
      })
    ).status,
  ).toBe('limited');
  const index = await fixture.owner.query(
    "SELECT indexdef FROM pg_indexes WHERE schemaname='app' AND indexname='ix_auth_attempt_events_admission'",
  );
  expect(index.rows[0]?.indexdef).toContain('(admission_id, bucket_id)');
});

test('injected public rejection envelopes contain the same class for wrong, missing and ineligible credentials', async () => {
  const checker = await CredentialCheck.create(fixture.gate, {
    hashNew: async () => 'inert-dummy',
    verifyCurrent: async () => ({ valid: false, needsRehash: false }),
  });
  const { app } = buildApp({
    clock: () => new Date('2026-10-25T00:00:00.000Z'),
    ready: async () => false,
  });
  let eligible = false;
  app.post('/api/v1/harness-credential', async (_request, reply) => {
    const result = await checker.verify(
      await ticket(83),
      'envelope@example.invalid',
      'wrong synthetic input',
      async () => (eligible ? { state: 'eligible', phc: 'inert-real' } : { state: 'ineligible' }),
    );
    if (result.status !== 'rejected') throw new Error('Unexpected bounded response');
    return reply.code(401).send(
      Failure.parse({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'The credentials could not be verified.',
          details: [],
          retryAfterSeconds: null,
        },
        meta: {
          requestId: '00000000-0000-4000-8000-000000000001',
          serverTime: '2026-10-25T00:00:00.000Z',
          apiVersion: 'v1',
          replayed: false,
        },
      }),
    );
  });
  try {
    const bodies: string[] = [];
    for (const state of ['wrong', 'absent', 'pending', 'disallowed', 'suspended', 'deleted']) {
      eligible = state === 'wrong';
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/harness-credential',
        payload: {},
      });
      expect(response.statusCode).toBe(401);
      expect(Failure.parse(response.json()).error.code).toBe('INVALID_CREDENTIALS');
      expect(response.headers['cache-control']).toBe('no-store');
      bodies.push(response.body);
    }
    expect(new Set(bodies).size).toBe(1);
  } finally {
    await app.close();
  }
});

test(
  'dual-key lookup preserves the prior ceiling, fences old instances and merges only identical legacy facts',
  rotationCheck,
);
