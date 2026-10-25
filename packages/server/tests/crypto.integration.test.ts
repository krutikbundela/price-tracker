import { beforeAll, afterAll, test, expect } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { writeFile, rm } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute } from 'node:path';
import assert from 'node:assert/strict';
import type { Client } from 'pg';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  runConfiguration,
  privateRoot,
} from '@price-tracker/test-support/node';
import { loadConfiguration, DeploymentConfig } from '../src/configuration.js';
import { Database, type Transaction } from '../src/database/connection.js';
import { migrate } from '../src/database/migrations/migrate.js';
import {
  Keyring,
  CryptoPurpose,
  algorithms,
  type KeyringIdentity,
} from '../src/modules/auth/keyring.js';
import { loadAuthPrimitives } from '../src/modules/auth/material.js';
import { AuthCrypto, type EncryptedEnvelope } from '../src/modules/auth/crypto.js';
import { PasswordBlocklist, PasswordService } from '../src/modules/auth/passwords.js';
import type { EncryptionBinding } from '../src/modules/auth/crypto-body.js';

let run: Awaited<ReturnType<typeof provisionRun>>,
  owner: Client,
  db: Database,
  crypto: AuthCrypto,
  ring: Keyring;
let config: DeploymentConfig,
  credentials: Awaited<ReturnType<typeof runConfiguration>>['credentials'];
const files: string[] = [],
  purpose: CryptoPurpose = 'account_mail';
const secret = randomBytes(32),
  key = 'mail-v1';
const body = {
  schemaVersion: 1,
  email: 'synthetic@example.invalid',
  code: '00001234',
  purpose: 'registration',
  expiresAt: '2026-10-24T00:10:00.000Z',
  messageIdentity: randomUUID(),
};
const binding = (): EncryptionBinding => ({
  purpose: 'account_mail',
  ownerId: randomUUID(),
  recordId: randomUUID(),
  envelopeRevision: '1',
});
function fileFor(id: string, material = secret) {
  return {
    schemaVersion: 1,
    environment: 'test',
    deploymentId: 'p01-test',
    role: 'api',
    configRevision: 2,
    selections: [{ purpose, currentKeyId: id, previousKeyId: null }],
    keys: [
      {
        keyId: id,
        purpose,
        algorithm: 'aes_256_gcm',
        state: 'write',
        material: material.toString('base64url'),
      },
    ],
  };
}
function expected(): KeyringIdentity {
  return {
    environment: 'test',
    deploymentId: 'p01-test',
    role: 'api',
    configRevision: 2,
    purposes: [purpose],
  };
}
beforeAll(async () => {
  run = await provisionRun();
  const migration = await runConfiguration(run, 'application_migrator');
  await migrate(migration.config, migration.credentials, resolve('packages/server/migrations'));
  owner = await connectRun(run, 'application_migrator');
  const loaded = await runConfiguration(run, 'api');
  credentials = loaded.credentials;
  const dir = join(privateRoot(), 'runs', run.runId);
  const keyringFile = join(dir, 'auth-crypto-keyring.json'),
    configFile = join(dir, 'auth-crypto-config.json'),
    releaseFile = join(dir, 'auth-crypto-release.json');
  files.push(keyringFile, configFile, releaseFile);
  config = DeploymentConfig.parse({
    ...loaded.config,
    configRevision: 2,
    cryptoPurposes: [purpose],
    releaseManifestFile: releaseFile,
    releaseId: 'p03-crypto-test-1',
  });
  await writeFile(keyringFile, JSON.stringify(fileFor(key)), { flag: 'wx', mode: 0o600 });
  await writeFile(configFile, JSON.stringify(config), { flag: 'wx', mode: 0o600 });
  await writeFile(
    releaseFile,
    JSON.stringify({ schemaVersion: 1, releaseId: config.releaseId, configRevision: 2 }),
    { flag: 'wx', mode: 0o600 },
  );
  const protectedConfig = await loadConfiguration(
    {
      PT_ENVIRONMENT: 'test',
      PT_DEPLOYMENT_ID: 'p01-test',
      PT_RELEASE_ID: config.releaseId,
      PT_PROCESS_ROLE: 'api',
      PT_CONFIG_FILE: configFile,
      PT_DATABASE_CREDENTIALS_FILE: join(dir, 'api-credentials.json'),
      PT_KEYRING_FILE: keyringFile,
    },
    process.cwd(),
  );
  if (!protectedConfig.keyring) throw new Error('Missing protected test keyring');
  ring = protectedConfig.keyring;
  const metadata = ring.metadata()[0];
  if (!metadata) throw new Error('Missing synthetic key metadata');
  await owner.query(
    `INSERT INTO app.crypto_key_versions(key_id,algorithm,purpose,material_fingerprint,state,environment_scope)
    VALUES($1,'aes_256_gcm',$2,$3,'write','test')`,
    [key, purpose, Buffer.from(metadata.fingerprint, 'hex')],
  );
  await owner.query('INSERT INTO app.key_rotation_controls(purpose,current_key_id) VALUES($1,$2)', [
    purpose,
    key,
  ]);
  db = new Database(protectedConfig.config, protectedConfig.credentials);
  crypto = await AuthCrypto.create(db, ring);
  console.info('Guarded auth crypto target', {
    runId: run.runId,
    postgres: (await owner.query("SELECT current_setting('server_version') AS version")).rows[0]
      ?.version,
    keyringRole: ring.identity.role,
    purposes: ring.identity.purposes.length,
  });
}, 120000);
afterAll(async () => {
  if (db) await db.close();
  if (owner) await owner.end();
  if (run) await cleanupRun(run);
  for (const file of files) {
    const root = resolve(privateRoot(), 'runs', run.runId),
      path = relative(root, resolve(file));
    assert.ok(
      !isAbsolute(path) &&
        path &&
        !path.startsWith('..') &&
        !path.includes('/') &&
        !path.includes('\\'),
    );
    await rm(file, { force: true });
  }
  secret.fill(0);
});
test('protected configured keys must match registry environment, algorithm, fingerprint, current selection and role', async () => {
  expect(ring.identity.configRevision).toBe(2);
  await expect(
    AuthCrypto.create(db, Keyring.parse(fileFor('not-registered'), expected())),
  ).rejects.toThrow('unavailable');
  await expect(
    AuthCrypto.create(db, Keyring.parse(fileFor(key, randomBytes(32)), expected())),
  ).rejects.toThrow('unavailable');
  await owner.query("UPDATE app.key_rotation_controls SET state='blocked' WHERE purpose=$1", [
    purpose,
  ]);
  try {
    await expect(AuthCrypto.create(db, ring)).rejects.toThrow('unavailable');
  } finally {
    await owner.query("UPDATE app.key_rotation_controls SET state='active' WHERE purpose=$1", [
      purpose,
    ]);
  }
  const worker = await connectRun(run, 'worker');
  try {
    await expect(
      worker.query("SELECT * FROM app.auth_crypto_selection('session_access','test')"),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(
      worker.query('UPDATE app.crypto_key_versions SET state=state'),
    ).rejects.toMatchObject({ code: '42501' });
  } finally {
    await worker.end();
  }
  const details = await owner.query<{
    prosecdef: boolean;
    proconfig: string[];
    public_execute: boolean;
  }>(`SELECT p.prosecdef,p.proconfig,
    EXISTS(SELECT 1 FROM aclexplode(p.proacl) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute
    FROM pg_proc p WHERE p.oid='app.auth_crypto_selection(text,text)'::regprocedure`);
  expect(details.rows[0]?.prosecdef).toBe(true);
  expect(details.rows[0]?.public_execute).toBe(false);
  expect(details.rows[0]?.proconfig).toEqual(['search_path=pg_catalog, pg_temp']);
});
test('nonce allocation commits independently, survives business rollback and cannot be reused under collisions', async () => {
  const nonce = randomBytes(12),
    scope = binding();
  const controlled = await AuthCrypto.create(db, ring, () => nonce);
  const prepared = await controlled.prepare(scope, body);
  let envelope: EncryptedEnvelope | undefined;
  await expect(
    db.transaction(async (transaction) => {
      envelope = await prepared.fieldsForWrite(transaction);
      throw new Error('injected business rollback');
    }),
  ).rejects.toThrow('injected business rollback');
  const reservation = await owner.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM app.crypto_nonce_reservations WHERE key_id=$1 AND nonce=$2',
    [key, nonce],
  );
  expect(reservation.rows[0]?.n).toBe(1);
  if (!envelope) throw new Error('Missing authenticated envelope');
  const opened = await crypto.open(scope, envelope);
  expect('code' in opened && opened.code === '00001234').toBe(true);
  await expect(
    db.transaction((transaction) => prepared.fieldsForWrite(transaction)),
  ).rejects.toThrow('unavailable');
  let draws = 0;
  const colliding = await AuthCrypto.create(db, ring, () => {
    draws++;
    return nonce;
  });
  await expect(colliding.prepare(binding(), body)).rejects.toThrow('unavailable');
  expect(draws).toBe(3);
  const invalid = await AuthCrypto.create(db, ring, () => Buffer.alloc(11));
  await expect(invalid.prepare(binding(), body)).rejects.toThrow('unavailable');
});
test('parallel independent allocations are unique and complete tag, record, owner, revision and key checks fail closed', async () => {
  const scopes = [binding(), binding()];
  const prepared = await Promise.all(scopes.map((scope) => crypto.prepare(scope, body)));
  const encrypted: EncryptedEnvelope[] = [];
  for (const value of prepared)
    encrypted.push(await db.transaction((transaction) => value.fieldsForWrite(transaction)));
  const scope = scopes[0],
    envelope = encrypted[0];
  if (!scope || !envelope) throw new Error('Missing bounded fixture');
  expect(encrypted[0]?.nonce.equals(encrypted[1]?.nonce ?? Buffer.alloc(0))).toBe(false);
  expect((await crypto.open(scope, envelope)).schemaVersion).toBe(1);
  for (const changed of [
    { ...scope, ownerId: randomUUID() },
    { ...scope, recordId: randomUUID() },
    { ...scope, envelopeRevision: '2' },
    { ...scope, purpose: 'renewal_replay' as const },
  ])
    await expect(crypto.open(changed, envelope)).rejects.toThrow('unavailable');
  const tag = Buffer.from(envelope.tag);
  tag[0] = (tag[0] ?? 0) ^ 1;
  await expect(crypto.open(scope, { ...envelope, tag })).rejects.toThrow('unavailable');
  const ciphertext = Buffer.from(envelope.ciphertext);
  ciphertext[0] = (ciphertext[0] ?? 0) ^ 1;
  await expect(crypto.open(scope, { ...envelope, ciphertext })).rejects.toThrow('unavailable');
  await expect(crypto.open(scope, { ...envelope, keyId: 'absent' })).rejects.toThrow('unavailable');
  const fresh = new Database(config, credentials);
  try {
    expect((await (await AuthCrypto.create(fresh, ring)).open(scope, envelope)).schemaVersion).toBe(
      1,
    );
  } finally {
    await fresh.close();
  }
});
test('selection locks fence rotation through publication and a changed control blocks an already sealed write', async () => {
  await owner.query("SET lock_timeout='100ms'");
  try {
    await db.transaction(async (transaction) => {
      await crypto.lockSelection(transaction, [purpose]);
      await expect(
        owner.query("UPDATE app.key_rotation_controls SET state='blocked' WHERE purpose=$1", [
          purpose,
        ]),
      ).rejects.toMatchObject({ code: '55P03' });
    });
  } finally {
    await owner.query('RESET lock_timeout');
  }
  const prepared = await crypto.prepare(binding(), body);
  await owner.query("UPDATE app.key_rotation_controls SET state='blocked' WHERE purpose=$1", [
    purpose,
  ]);
  try {
    await expect(
      db.transaction((transaction) => prepared.fieldsForWrite(transaction)),
    ).rejects.toThrow('unavailable');
  } finally {
    await owner.query("UPDATE app.key_rotation_controls SET state='active' WHERE purpose=$1", [
      purpose,
    ]);
  }
});
test('native hashing and allocation reject SQL-transaction scope before expensive or independent work', async () => {
  const passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  try {
    await db.transaction(async () => {
      await expect(
        passwords.hashNew('synthetic public violet lantern', 'owner@example.invalid'),
      ).rejects.toThrow('Independent operation required');
      await expect(crypto.prepare(binding(), body)).rejects.toThrow(
        'Independent operation required',
      );
    });
  } finally {
    passwords.close();
  }
  let closed: Transaction | undefined;
  await db.transaction(async (transaction) => {
    closed = transaction;
  });
  if (!closed) throw new Error('Missing closed transaction');
  await expect(crypto.lockSelection(closed, [purpose])).rejects.toThrow('closed transaction');
});
test('uncertain commit acknowledgement produces no ciphertext and leaves its committed reservation burned', async () => {
  class LostAcknowledgement extends Database {
    failNext = false;
    override async transaction<T>(operation: (transaction: Transaction) => Promise<T>): Promise<T> {
      const value = await super.transaction(operation);
      if (this.failNext) {
        this.failNext = false;
        throw new Error('Injected lost commit acknowledgement');
      }
      return value;
    }
  }
  const isolated = new LostAcknowledgement(config, credentials),
    nonce = randomBytes(12);
  try {
    const service = await AuthCrypto.create(isolated, ring, () => nonce);
    isolated.failNext = true;
    await expect(service.prepare(binding(), body)).rejects.toThrow(
      /^Cryptographic capability unavailable$/,
    );
    expect(
      (
        await owner.query<{ n: number }>(
          'SELECT count(*)::int AS n FROM app.crypto_nonce_reservations WHERE key_id=$1 AND nonce=$2',
          [key, nonce],
        )
      ).rows[0]?.n,
    ).toBe(1);
    await expect(service.prepare(binding(), body)).rejects.toThrow('unavailable');
  } finally {
    await isolated.close();
  }
});

test('one prepared encryption cannot authorize two overlapping publication attempts', async () => {
  const prepared = await crypto.prepare(binding(), body);
  const results = await Promise.allSettled(
    [0, 1].map(() => db.transaction((transaction) => prepared.fieldsForWrite(transaction))),
  );
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
});

test('complete API material requires its approved blocklist and every configured protected purpose', async () => {
  const corpus = resolve('packages/server/resources/password-blocklist/seclists-10k.txt');
  await expect(loadAuthPrimitives(db, null, corpus)).rejects.toThrow('unavailable');
  await expect(loadAuthPrimitives(db, ring, corpus)).rejects.toThrow('unavailable');
  const selected = CryptoPurpose.options.map((value) => ({
    purpose: value,
    currentKeyId: value === purpose ? key : 'auth-' + value + '-v1',
    previousKeyId: null,
  }));
  const allKeys = selected.map((value) => ({
    keyId: value.currentKeyId,
    purpose: value.purpose,
    algorithm: algorithms[value.purpose],
    state: 'write',
    material: (value.purpose === purpose ? secret : randomBytes(32)).toString('base64url'),
  }));
  const dir = join(privateRoot(), 'runs', run.runId),
    keyringFile = join(dir, 'auth-full-keyring.json'),
    configFile = join(dir, 'auth-full-config.json'),
    releaseFile = join(dir, 'auth-full-release.json');
  files.push(keyringFile, configFile, releaseFile);
  const full = DeploymentConfig.parse({
    ...config,
    configRevision: 3,
    cryptoPurposes: CryptoPurpose.options,
    releaseManifestFile: releaseFile,
    releaseId: 'p03-crypto-test-2',
  });
  await writeFile(
    keyringFile,
    JSON.stringify({
      schemaVersion: 1,
      environment: 'test',
      deploymentId: 'p01-test',
      role: 'api',
      configRevision: 3,
      selections: selected,
      keys: allKeys,
    }),
    { flag: 'wx', mode: 0o600 },
  );
  await writeFile(configFile, JSON.stringify(full), { flag: 'wx', mode: 0o600 });
  await writeFile(
    releaseFile,
    JSON.stringify({ schemaVersion: 1, releaseId: full.releaseId, configRevision: 3 }),
    { flag: 'wx', mode: 0o600 },
  );
  const loaded = await loadConfiguration(
    {
      PT_ENVIRONMENT: 'test',
      PT_DEPLOYMENT_ID: 'p01-test',
      PT_RELEASE_ID: full.releaseId,
      PT_PROCESS_ROLE: 'api',
      PT_CONFIG_FILE: configFile,
      PT_DATABASE_CREDENTIALS_FILE: join(dir, 'api-credentials.json'),
      PT_KEYRING_FILE: keyringFile,
    },
    process.cwd(),
  );
  if (!loaded.keyring) throw new Error('Missing complete protected material');
  for (const metadata of loaded.keyring.metadata().filter((value) => value.purpose !== purpose)) {
    await owner.query(
      `INSERT INTO app.crypto_key_versions(key_id,algorithm,purpose,material_fingerprint,state,environment_scope)
      VALUES($1,$2,$3,$4,'write','test')`,
      [
        metadata.keyId,
        metadata.algorithm,
        metadata.purpose,
        Buffer.from(metadata.fingerprint, 'hex'),
      ],
    );
    await owner.query(
      'INSERT INTO app.key_rotation_controls(purpose,current_key_id) VALUES($1,$2)',
      [metadata.purpose, metadata.keyId],
    );
  }
  const complete = new Database(loaded.config, loaded.credentials);
  try {
    await expect(
      loadAuthPrimitives(complete, loaded.keyring, join(dir, 'absent-blocklist.txt')),
    ).rejects.toThrow('unavailable');
    const material = await loadAuthPrimitives(complete, loaded.keyring, corpus);
    try {
      const phc = await material.passwords.hashNew(
        'synthetic public violet lantern',
        'owner@example.invalid',
      );
      expect(
        (await material.passwords.verifyCurrent('synthetic public violet lantern', phc)).valid,
      ).toBe(true);
      expect(material.keys.metadata().length).toBe(18);
    } finally {
      material.passwords.close();
    }
  } finally {
    await complete.close();
  }
});
