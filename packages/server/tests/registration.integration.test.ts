import { beforeAll, afterAll, test, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { Flow } from '@price-tracker/contracts';
import {
  RegistrationService,
  RegistrationPolicy,
  PasswordService,
  PasswordBlocklist,
  ClientNetwork,
  newOpaqueSecret,
  insertOutbox,
  passwordPolicyVersion,
  blocklistVersion,
  type RegistrationResult,
  type ResendResult,
} from '@price-tracker/server';
import { abuseFixture } from '../../../tests/support/abuse-fixture.js';

let fixture: Awaited<ReturnType<typeof abuseFixture>>,
  passwords: PasswordService,
  policy: RegistrationPolicy,
  service: RegistrationService;
const phrase = 'A synthetic signup phrase 479 with enough entropy!';
const allowlist = [
  'new',
  'active',
  'race',
  'supersede',
  'rollback',
  'late',
  'expired',
  'weak',
  'clock',
  'resend',
  'resend-day',
].map((name) => name + '@example.invalid');
let hashes = 0;
let policyFile: string;
const policyBinding = () => ({
  environment: fixture.db.config.environment,
  deploymentId: fixture.db.config.deploymentId,
  configRevision: fixture.db.config.configRevision,
});
beforeAll(async () => {
  fixture = await abuseFixture(['email_flow', 'email_code', 'account_mail']);
  passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  policyFile = await fixture.writeInput('budget-registration-policy.json', {
    ...policyBinding(),
    schemaVersion: 1,
    registrationEnabled: true,
    registrationAllowlist: allowlist,
  });
  policy = await RegistrationPolicy.load(policyFile, process.cwd(), fixture.db.config);
  service = new RegistrationService({
    db: fixture.db,
    crypto: fixture.crypto,
    admission: fixture.gate,
    policy,
    passwords: {
      async hashNew(input, email) {
        hashes++;
        return passwords.hashNew(input, email);
      },
    },
  });
}, 120000);
afterAll(async () => {
  passwords?.close();
  if (fixture) await fixture.dispose();
});
async function request(
  email: string,
  suffix: number,
  password = phrase,
  selected = service,
): Promise<RegistrationResult> {
  const admission = await fixture.gate.begin(
    ClientNetwork.fromSocketAddress('198.51.100.' + suffix),
  );
  if (admission.status !== 'admitted') throw new Error('Missing synthetic ingress admission');
  expect(
    await fixture.gate.classify(admission.ticket, { accountId: null, sessionId: null }),
  ).toEqual({ status: 'admitted' });
  return selected.request(admission.ticket, { email, password });
}
function accepted(result: RegistrationResult | ResendResult) {
  if (result.status !== 'accepted')
    throw new Error('Synthetic signup was not accepted: ' + result.status);
  return Flow.parse(result.flow);
}

async function resend(flow: Flow, suffix: number): Promise<ResendResult> {
  const admitted = await fixture.gate.begin(
    ClientNetwork.fromSocketAddress('198.51.100.' + suffix),
  );
  if (admitted.status !== 'admitted') throw new Error('Missing resend ingress');
  expect(
    await fixture.gate.classify(admitted.ticket, { accountId: null, sessionId: null }),
  ).toEqual({ status: 'admitted' });
  return service.resend(admitted.ticket, { flowHandle: flow.flowHandle });
}

// Controlled, run-owned fixture timestamps. No61-second wall-clock wait and no
// claim that synthetic timestamps demonstrate live delivery or real user history.
async function ageFlow(flow: Flow): Promise<Flow> {
  const row = await challenge(flow),
    shift = 61000;
  const mail = (
    await fixture.owner.query(
      'SELECT * FROM app.account_message_deliveries WHERE challenge_id=$1',
      [row.id],
    )
  ).rows[0];
  let replacement: Awaited<ReturnType<typeof fixture.crypto.prepare>> | null = null;
  if (mail && row.user_id) {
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
    if (!('code' in body)) throw new Error('Missing synthetic mail body');
    replacement = await fixture.crypto.prepare(
      {
        purpose: 'account_mail',
        ownerId: row.user_id,
        recordId: mail.id,
        envelopeRevision: (BigInt(mail.payload_envelope_revision) + 1n).toString(),
      },
      { ...body, expiresAt: new Date(row.expires_at.getTime() - shift).toISOString() },
    );
  }
  await fixture.db.transaction(async (tx) => {
    const envelope = replacement ? await replacement.fieldsForWrite(tx) : null;
    await tx.client.query(
      "UPDATE app.auth_attempt_events SET admitted_at=admitted_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE admission_id=$1",
      [row.id],
    );
    await tx.client.query(
      "UPDATE app.auth_challenges SET issued_at=issued_at-interval '61 seconds',expires_at=expires_at-interval '61 seconds',created_at=created_at-interval '61 seconds',updated_at=updated_at-interval '61 seconds' WHERE id=$1",
      [row.id],
    );
    if (row.user_id)
      await tx.client.query(
        `UPDATE app.users SET pending_expires_at=pending_expires_at-(created_at-$2::timestamptz),created_at=$2,updated_at=LEAST(updated_at,$2)
      WHERE id=$1 AND status='pending_verification' AND created_at>$2`,
        [row.user_id, new Date(row.issued_at.getTime() - shift)],
      );
    if (envelope && mail)
      await tx.client.query(
        `UPDATE app.account_message_deliveries SET not_before=not_before-interval '61 seconds',expires_at=expires_at-interval '61 seconds',
      payload_crypto_version=$2,payload_key_id=$3,payload_nonce=$4,payload_ciphertext=$5,payload_tag=$6,payload_envelope_revision=$7 WHERE id=$1`,
        [
          mail.id,
          envelope.cryptoVersion,
          envelope.keyId,
          envelope.nonce,
          envelope.ciphertext,
          envelope.tag,
          envelope.envelopeRevision,
        ],
      );
  });
  if (mail)
    await fixture.owner.query(
      "UPDATE app.outbox_events SET not_before=not_before-interval '61 seconds',expires_at=expires_at-interval '61 seconds' WHERE aggregate_id=$1",
      [mail.id],
    );
  return Flow.parse({
    ...flow,
    expiresAt: new Date(row.expires_at.getTime() - shift).toISOString(),
    resendAvailableAt: new Date(new Date(flow.resendAvailableAt).getTime() - shift).toISOString(),
  });
}
async function challenge(flow: Flow) {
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
  if (!digest) throw new Error('Missing flow fingerprint');
  const row = (
    await fixture.owner.query<{
      id: string;
      user_id: string | null;
      state: string;
      candidate_password_phc: string | null;
      issued_at: Date;
      expires_at: Date;
      superseded_by_id: string | null;
    }>(
      'SELECT id,user_id,state,candidate_password_phc,issued_at,expires_at,superseded_by_id FROM app.auth_challenges WHERE flow_key_id=$1 AND flow_digest=$2',
      [digest.keyId, digest.digest],
    )
  ).rows[0];
  if (!row) throw new Error('Missing persisted flow');
  return row;
}

test('permitted signup atomically binds a provisional candidate, encrypted message and secret-free outbox without activating credentials', async () => {
  const flow = accepted(await request(' New@EXAMPLE.invalid ', 110));
  const current = await challenge(flow);
  expect(current.state).toBe('issued');
  expect(current.user_id).not.toBeNull();
  expect(current.expires_at.getTime() - current.issued_at.getTime()).toBe(600000);
  const spacing = fixture.crypto.fingerprints(
    'abuse_email',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: null,
      context: 'auth_registration_identity_spacing_v1',
    },
    'new@example.invalid',
  )[0];
  if (!spacing) throw new Error('Missing issuance alias');
  const admitted = (
    await fixture.owner.query<{ admitted_at: Date; expires_at: Date; admission_id: string }>(
      `SELECT e.admitted_at,e.expires_at,e.admission_id FROM app.auth_attempt_events e
    JOIN app.auth_bucket_aliases a ON a.bucket_id=e.bucket_id WHERE a.policy_key='auth_registration_identity_spacing_v1'
    AND a.key_id=$1 AND a.fingerprint=$2 AND e.operation='message'`,
      [spacing.keyId, spacing.digest],
    )
  ).rows[0];
  if (!admitted) throw new Error('Missing durable issue admission');
  expect(current.issued_at).toEqual(admitted.admitted_at);
  expect(current.id).toBe(admitted.admission_id);
  expect(flow.resendAvailableAt).toBe(admitted.expires_at.toISOString());
  if (!current.candidate_password_phc || current.user_id === null)
    throw new Error('Missing candidate owner');
  expect(await passwords.verifyCurrent(phrase, current.candidate_password_phc)).toEqual({
    valid: true,
    needsRehash: false,
  });
  const account = (
    await fixture.owner.query(
      "SELECT status,email_verified_at,external_effects_enabled,pending_expires_at-created_at=interval '172800 seconds' AS exact FROM app.users WHERE id=$1",
      [current.user_id],
    )
  ).rows[0];
  expect(account).toEqual({
    status: 'pending_verification',
    email_verified_at: null,
    external_effects_enabled: false,
    exact: true,
  });
  expect(
    (
      await fixture.owner.query('SELECT timezone FROM app.user_preferences WHERE user_id=$1', [
        current.user_id,
      ])
    ).rows[0]?.timezone,
  ).toBe('Asia/Kolkata');
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [current.user_id],
      )
    ).rows[0]?.n,
  ).toBe(0);
  expect(
    (
      await fixture.owner.query('SELECT count(*)::int AS n FROM app.sessions WHERE user_id=$1', [
        current.user_id,
      ])
    ).rows[0]?.n,
  ).toBe(0);
  const delivery = (
    await fixture.owner.query(
      'SELECT * FROM app.account_message_deliveries WHERE challenge_id=$1',
      [current.id],
    )
  ).rows[0];
  if (!delivery) throw new Error('Missing encrypted intent');
  const body = await fixture.crypto.open(
    {
      purpose: 'account_mail',
      ownerId: current.user_id,
      recordId: delivery.id,
      envelopeRevision: '1',
    },
    {
      cryptoVersion: delivery.payload_crypto_version,
      keyId: delivery.payload_key_id,
      nonce: delivery.payload_nonce,
      ciphertext: delivery.payload_ciphertext,
      tag: delivery.payload_tag,
      envelopeRevision: delivery.payload_envelope_revision,
    },
  );
  if (!('code' in body)) throw new Error('Incorrect protected body');
  expect(body.email).toBe('New@EXAMPLE.invalid');
  expect(body.code).toMatch(/^\d{8}$/);
  expect(body.expiresAt).toBe(flow.expiresAt);
  expect(body.messageIdentity).toBe(delivery.message_identity);
  const outbox = (
    await fixture.owner.query(
      'SELECT kind,aggregate_id,payload FROM app.outbox_events WHERE aggregate_id=$1',
      [delivery.id],
    )
  ).rows[0];
  expect(outbox).toEqual({
    kind: 'account_mail',
    aggregate_id: delivery.id,
    payload: {
      schemaVersion: 1,
      workKind: 'account_mail',
      recordId: delivery.id,
      revision: '1',
      generation: null,
      continuationReference: null,
    },
  });
});

test('active and disallowed identities receive the same opaque flow and hashing path without email or credential mutation', async () => {
  const id = randomUUID(),
    phc = await passwords.hashNew(phrase, 'active@example.invalid');
  await fixture.owner.query(
    "INSERT INTO app.users(id,email_address,canonical_email,status,email_verified_at,created_at) VALUES($1,'active@example.invalid','active@example.invalid','active',clock_timestamp(),clock_timestamp())",
    [id],
  );
  await fixture.owner.query(
    "INSERT INTO app.password_credentials(user_id,password_phc,password_policy_version,blocklist_version,changed_at) VALUES($1,$2,'synthetic_fixture','synthetic_fixture',clock_timestamp())",
    [id, phc],
  );
  const before = await fixture.owner.query(
    'SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1 UNION ALL SELECT to_jsonb(p) FROM app.password_credentials p WHERE user_id=$1',
    [id],
  );
  const starting = hashes;
  for (const [email, suffix] of [
    ['active@example.invalid', 111],
    ['not-allowed@example.invalid', 112],
  ] as const) {
    const flow = accepted(await request(email, suffix)),
      row = await challenge(flow);
    expect(row.state).toBe('decoy');
    expect(row.user_id).toBeNull();
    expect(row.candidate_password_phc).toBeNull();
    expect(
      (
        await fixture.owner.query(
          'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE challenge_id=$1',
          [row.id],
        )
      ).rows[0]?.n,
    ).toBe(0);
    expect(Object.keys(flow).sort()).toEqual(
      ['acknowledgement', 'expiresAt', 'flowHandle', 'purpose', 'resendAvailableAt'].sort(),
    );
  }
  expect(hashes - starting).toBe(2);
  expect(
    (
      await fixture.owner.query(
        'SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1 UNION ALL SELECT to_jsonb(p) FROM app.password_credentials p WHERE user_id=$1',
        [id],
      )
    ).rows,
  ).toEqual(before.rows);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='not-allowed@example.invalid'",
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('global disabled controls refuse uniformly before candidate hashing and never imply a mail capability', async () => {
  const hash = vi.spyOn(passwords, 'hashNew');
  await expect(
    RegistrationPolicy.load(policyFile, process.cwd(), {
      ...policyBinding(),
      configRevision: fixture.db.config.configRevision + 1,
    }),
  ).rejects.toThrow('Registration controls unavailable');
  await expect(
    RegistrationPolicy.load(
      resolve('infra/env/registration-policy.example.json'),
      process.cwd(),
      policyBinding(),
    ),
  ).rejects.toThrow('Protected state must stay outside repository');
  const disabled = new RegistrationService({
    db: fixture.db,
    crypto: fixture.crypto,
    passwords,
    admission: fixture.gate,
    policy: new RegistrationPolicy({
      ...policyBinding(),
      schemaVersion: 1,
      registrationEnabled: false,
      registrationAllowlist: [],
    }),
  });
  try {
    expect(await request('disabled@example.invalid', 113, phrase, disabled)).toEqual({
      status: 'disabled',
    });
    expect(hash).not.toHaveBeenCalled();
  } finally {
    hash.mockRestore();
  }
});

test('fresh signup supersedes an older candidate and erases its protected message without extending the original pending lifetime', async () => {
  // Explicit synthetic fixture issued90 seconds ago, with an account created
  // three hours ago. This is not a simulated pass for real mailbox receipt.
  const id = randomUUID(),
    oldId = randomUUID(),
    oldMail = randomUUID(),
    message = randomUUID();
  const now = (
    await fixture.owner.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
  ).rows[0]?.now;
  if (!now) throw new Error('Missing fixture clock');
  const created = new Date(now.getTime() - 10800000),
    deadline = new Date(created.getTime() + 172800000),
    issued = new Date(now.getTime() - 90000),
    expiry = new Date(issued.getTime() + 600000);
  const oldPassword = 'An old synthetic candidate phrase 802!',
    oldPhc = await passwords.hashNew(oldPassword, 'supersede@example.invalid');
  const oldFlow = fixture.crypto.fingerprints(
    'email_flow',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport: null,
      context: 'auth_flow_lookup_v1',
    },
    newOpaqueSecret(),
  )[0];
  const code = fixture.crypto.fingerprints(
    'email_code',
    {
      ownerId: id,
      recordId: oldId,
      securityEpoch: '1',
      revision: '1',
      transport: null,
      context: 'registration',
    },
    '00001234',
  )[0];
  if (!oldFlow || !code) throw new Error('Missing fixture verifier');
  const prepared = await fixture.crypto.prepare(
    { purpose: 'account_mail', ownerId: id, recordId: oldMail, envelopeRevision: '1' },
    {
      schemaVersion: 1,
      email: 'supersede@example.invalid',
      code: '00001234',
      purpose: 'registration',
      expiresAt: expiry.toISOString(),
      messageIdentity: message,
    },
  );
  await fixture.db.transaction(async (tx) => {
    const encrypted = await prepared.fieldsForWrite(tx);
    await tx.client.query(
      "INSERT INTO app.users(id,email_address,canonical_email,pending_expires_at,created_at,updated_at) VALUES($1,'supersede@example.invalid','supersede@example.invalid',$2,$3,$3)",
      [id, deadline, created],
    );
    await tx.client.query('INSERT INTO app.user_preferences(user_id) VALUES($1)', [id]);
    await tx.client.query(
      `INSERT INTO app.auth_challenges(id,user_id,flow_key_id,flow_digest,purpose,state,security_epoch,account_revision,code_key_id,code_digest,candidate_password_phc,password_policy_version,blocklist_version,issued_at,expires_at)
      VALUES($1,$2,$3,$4,'registration','issued',1,1,$5,$6,$7,$8,$9,$10,$11)`,
      [
        oldId,
        id,
        oldFlow.keyId,
        oldFlow.digest,
        code.keyId,
        code.digest,
        oldPhc,
        passwordPolicyVersion,
        blocklistVersion,
        issued,
        expiry,
      ],
    );
    await tx.client.query(
      `INSERT INTO app.account_message_deliveries(id,user_id,challenge_id,message_identity,purpose,not_before,expires_at,account_revision,security_epoch,payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision)
      VALUES($1,$2,$3,$4,'registration',$5,$6,1,1,$7,$8,$9,$10,$11,$12)`,
      [
        oldMail,
        id,
        oldId,
        message,
        issued,
        expiry,
        encrypted.cryptoVersion,
        encrypted.keyId,
        encrypted.nonce,
        encrypted.ciphertext,
        encrypted.tag,
        encrypted.envelopeRevision,
      ],
    );
    await insertOutbox(tx, {
      kind: 'account_mail',
      aggregateId: oldMail,
      deduplicationKey: 'synthetic-old-mail:' + oldMail,
      payload: {
        schemaVersion: 1,
        workKind: 'account_mail',
        recordId: oldMail,
        revision: '1',
        generation: null,
        continuationReference: null,
      },
      notBefore: issued.toISOString(),
      expiresAt: expiry.toISOString(),
    });
  });
  const replacement = await challenge(accepted(await request('supersede@example.invalid', 118)));
  expect(replacement.state).toBe('issued');
  if (!replacement.candidate_password_phc) throw new Error('Missing replacement candidate');
  expect((await passwords.verifyCurrent(phrase, replacement.candidate_password_phc)).valid).toBe(
    true,
  );
  expect(
    (await passwords.verifyCurrent(oldPassword, replacement.candidate_password_phc)).valid,
  ).toBe(false);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,candidate_password_phc,code_key_id,code_digest,superseded_by_id FROM app.auth_challenges WHERE id=$1',
        [oldId],
      )
    ).rows[0],
  ).toEqual({
    state: 'superseded',
    candidate_password_phc: null,
    code_key_id: null,
    code_digest: null,
    superseded_by_id: replacement.id,
  });
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision FROM app.account_message_deliveries WHERE id=$1',
        [oldMail],
      )
    ).rows[0],
  ).toEqual({
    state: 'cancelled',
    payload_crypto_version: null,
    payload_key_id: null,
    payload_nonce: null,
    payload_ciphertext: null,
    payload_tag: null,
    payload_envelope_revision: null,
  });
  expect(
    (
      await fixture.owner.query('SELECT state FROM app.outbox_events WHERE aggregate_id=$1', [
        oldMail,
      ])
    ).rows[0]?.state,
  ).toBe('pending'); // Dispatcher ownership remains with the worker.
  await fixture.db.connection(async (client) => {
    await expect(
      client.query("UPDATE app.outbox_events SET state='cancelled' WHERE false"),
    ).rejects.toMatchObject({ code: '42501' });
  });
  expect(
    (await fixture.owner.query('SELECT pending_expires_at,status FROM app.users WHERE id=$1', [id]))
      .rows[0],
  ).toEqual({ pending_expires_at: deadline, status: 'pending_verification' });
  expect(
    (
      await fixture.owner.query(
        'SELECT count(*)::int AS n FROM app.password_credentials WHERE user_id=$1',
        [id],
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('expired pending identities cannot be refreshed or activated by a new signup', async () => {
  const id = randomUUID();
  await fixture.owner.query(
    "INSERT INTO app.users(id,email_address,canonical_email,pending_expires_at,created_at) VALUES($1,'expired@example.invalid','expired@example.invalid',clock_timestamp()-interval '1 hour',clock_timestamp()-interval '49 hours')",
    [id],
  );
  const before = await fixture.owner.query(
    'SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1',
    [id],
  );
  expect((await challenge(accepted(await request('expired@example.invalid', 119)))).state).toBe(
    'decoy',
  );
  expect(
    (await fixture.owner.query('SELECT to_jsonb(u) AS row FROM app.users u WHERE id=$1', [id]))
      .rows,
  ).toEqual(before.rows);
});

test('weak-password rejection is the same for allowed and decoy identities and creates no account', async () => {
  for (const [email, suffix] of [
    ['weak@example.invalid', 120],
    ['decoy-weak@example.invalid', 121],
  ] as const)
    await expect(request(email, suffix, 'pricetracker123!')).rejects.toMatchObject({
      reason: 'password_weak',
    });
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.users WHERE canonical_email IN ('weak@example.invalid','decoy-weak@example.invalid')",
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('clock regression behind confirmed durable admission cannot stretch a new challenge lifetime', async () => {
  const timestamp = vi
    .spyOn(fixture.gate, 'operationTime')
    .mockReturnValue(new Date(Date.now() + 60000));
  try {
    expect(await request('clock@example.invalid', 122)).toEqual({ status: 'unavailable' });
    expect(
      (
        await fixture.owner.query(
          "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='clock@example.invalid'",
        )
      ).rows[0]?.n,
    ).toBe(0);
  } finally {
    timestamp.mockRestore();
  }
});

test('duplicate canonical signup races cannot create two pending accounts/current challenges or bypass issuance admission', async () => {
  const results = await Promise.all([
    request('race@example.invalid', 114),
    request('RACE@EXAMPLE.invalid', 115),
  ]);
  expect(results.filter((result) => result.status === 'accepted')).toHaveLength(1);
  expect(results.filter((result) => result.status === 'limited')).toHaveLength(1);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='race@example.invalid'",
      )
    ).rows[0]?.n,
  ).toBe(1);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.auth_challenges c JOIN app.users u ON c.user_id=u.id WHERE u.canonical_email='race@example.invalid' AND c.state='issued'",
      )
    ).rows[0]?.n,
  ).toBe(1);
});

test('rollback at outbox insertion cannot publish a partial account/challenge/mail intent; independently reserved nonce remains burned', async () => {
  const before = (
    await fixture.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')
  ).rows[0]?.n;
  const counts =
    'SELECT (SELECT count(*)::int FROM app.users) AS users,(SELECT count(*)::int FROM app.auth_challenges) AS challenges,(SELECT count(*)::int FROM app.account_message_deliveries) AS mail,(SELECT count(*)::int FROM app.outbox_events) AS outbox';
  const previous = await fixture.owner.query(counts);
  await fixture.owner.query('CREATE SCHEMA harness');
  await fixture.owner.query(
    "CREATE FUNCTION harness.reject_outbox() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Synthetic outbox failure'; END $$",
  );
  await fixture.owner.query(
    'CREATE TRIGGER synthetic_outbox_failure BEFORE INSERT ON app.outbox_events FOR EACH ROW EXECUTE FUNCTION harness.reject_outbox()',
  );
  try {
    expect(await request('rollback@example.invalid', 116)).toEqual({ status: 'unavailable' });
    expect(
      (
        await fixture.owner.query(
          "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='rollback@example.invalid'",
        )
      ).rows[0]?.n,
    ).toBe(0);
    expect((await fixture.owner.query(counts)).rows).toEqual(previous.rows);
    expect(
      (await fixture.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations'))
        .rows[0]?.n,
    ).toBe((before as number) + 1);
  } finally {
    await fixture.owner.query('DROP TRIGGER synthetic_outbox_failure ON app.outbox_events');
    await fixture.owner.query('DROP FUNCTION harness.reject_outbox()');
    await fixture.owner.query('DROP SCHEMA harness');
  }
});

test('account lifecycle/revision changes during encryption fence stale provisional completion', async () => {
  const id = randomUUID();
  await fixture.owner.query(
    "INSERT INTO app.users(id,email_address,canonical_email,pending_expires_at,created_at) VALUES($1,'late@example.invalid','late@example.invalid',clock_timestamp()+interval '48 hours',clock_timestamp())",
    [id],
  );
  const prepare = fixture.crypto.prepare.bind(fixture.crypto);
  let release!: () => void,
    preparing = false;
  const barrier = new Promise<void>((resolve) => {
    release = resolve;
  });
  const spy = vi.spyOn(fixture.crypto, 'prepare').mockImplementation(async (binding, body) => {
    const result = await prepare(binding, body);
    preparing = true;
    await barrier;
    return result;
  });
  const pending = request('late@example.invalid', 117);
  try {
    await expect.poll(() => preparing, { timeout: 10000 }).toBe(true);
    await fixture.owner.query(
      "UPDATE app.users SET status='active',email_verified_at=clock_timestamp(),revision=revision+1,control_revision=control_revision+1 WHERE id=$1",
      [id],
    );
    release?.();
    const row = await challenge(accepted(await pending));
    expect(row.state).toBe('decoy');
    expect(row.user_id).toBeNull();
    expect(
      (
        await fixture.owner.query(
          'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE user_id=$1',
          [id],
        )
      ).rows[0]?.n,
    ).toBe(0);
  } finally {
    release?.();
    spy.mockRestore();
    await pending;
  }
});

test('resend preserves the exact candidate and pending deadline while superseding the previous code and message', async () => {
  const original = accepted(await request('resend@example.invalid', 200));
  expect((await resend(original, 201)).status).toBe('limited');
  const aged = await ageFlow(original),
    before = await challenge(aged);
  const deadline = await fixture.owner.query(
    'SELECT pending_expires_at FROM app.users WHERE id=$1',
    [before.user_id],
  );
  const count = hashes,
    next = accepted(await resend(aged, 202)),
    current = await challenge(next);
  expect(current.id).not.toBe(before.id);
  expect(current.state).toBe('issued');
  expect(current.candidate_password_phc).toBe(before.candidate_password_phc);
  expect(hashes).toBe(count);
  expect((await challenge(aged)).state).toBe('superseded');
  expect((await challenge(aged)).candidate_password_phc).toBeNull();
  expect(
    (
      await fixture.owner.query('SELECT code_digest FROM app.auth_challenges WHERE id=$1', [
        before.id,
      ])
    ).rows[0]?.code_digest,
  ).toBeNull();
  expect(
    (
      await fixture.owner.query('SELECT pending_expires_at FROM app.users WHERE id=$1', [
        before.user_id,
      ])
    ).rows,
  ).toEqual(deadline.rows);
  expect(
    (
      await fixture.owner.query(
        'SELECT state,payload_ciphertext FROM app.account_message_deliveries WHERE challenge_id=$1',
        [before.id],
      )
    ).rows[0],
  ).toEqual({ state: 'cancelled', payload_ciphertext: null });
  expect((await resend(aged, 203)).status).toBe('limited');
});

test('decoy resends stay ownerless and email-free and cannot reset per-identity hourly or spacing limits', async () => {
  let flow = accepted(await request('resend-decoy@example.invalid', 204));
  for (let index = 0; index < 4; index++) {
    flow = await ageFlow(flow);
    flow = accepted(await resend(flow, 205 + index));
    const row = await challenge(flow);
    expect(row.state).toBe('decoy');
    expect(row.user_id).toBeNull();
    expect(row.candidate_password_phc).toBeNull();
    expect(
      (
        await fixture.owner.query(
          'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE challenge_id=$1',
          [row.id],
        )
      ).rows[0]?.n,
    ).toBe(0);
  }
  expect((await resend(flow, 209)).status).toBe('limited');
  flow = await ageFlow(flow);
  const capped = await resend(flow, 210);
  expect(capped.status).toBe('limited');
  if (capped.status === 'limited') expect(capped.retryAfterSeconds).toBeGreaterThan(60);
  expect(
    (
      await fixture.owner.query(
        "SELECT count(*)::int AS n FROM app.users WHERE canonical_email='resend-decoy@example.invalid'",
      )
    ).rows[0]?.n,
  ).toBe(0);
});

test('resend cannot bypass the original daily budget or turn an unknown handle into another identity', async () => {
  const flow = await ageFlow(accepted(await request('resend-day@example.invalid', 211))),
    row = await challenge(flow);
  await fixture.owner.query(
    `UPDATE app.auth_attempt_events e SET units=10 FROM app.auth_attempt_buckets b
    WHERE e.bucket_id=b.id AND e.admission_id=$1 AND b.policy_key='auth_registration_identity_day_v1'`,
    [row.id],
  );
  const capped = await resend(flow, 212);
  expect(capped.status).toBe('limited');
  if (capped.status === 'limited') expect(capped.retryAfterSeconds).toBeGreaterThan(3600);
  expect(await resend({ ...flow, flowHandle: newOpaqueSecret() }, 213)).toEqual({
    status: 'invalid',
  });
});
