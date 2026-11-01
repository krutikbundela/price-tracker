import { randomBytes } from 'node:crypto';
import { writeFile, rm } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute } from 'node:path';
import assert from 'node:assert/strict';
import {
  provisionRun,
  connectRun,
  cleanupRun,
  runConfiguration,
  privateRoot,
} from '@price-tracker/test-support/node';
import {
  loadConfiguration,
  DeploymentConfig,
  Database,
  AuthCrypto,
  AbuseAdmission,
  Keyring,
  type AuthAdmissionTelemetry,
  type KeyringIdentity,
  type CryptoPurpose,
} from '@price-tracker/server';

const basePurposes: CryptoPurpose[] = [
  'abuse_network',
  'abuse_email',
  'abuse_account',
  'abuse_session',
];
export async function abuseFixture(
  additionalPurposes: readonly CryptoPurpose[] = [],
  options: { apiOrigin?: string } = {},
) {
  const purposes = [...basePurposes, ...additionalPurposes];
  if (new Set(purposes).size !== purposes.length) throw new Error('Duplicate fixture key purpose');
  const run = await provisionRun(),
    migration = await runConfiguration(run, 'application_migrator');
  const { migrate } = await import('@price-tracker/server');
  await migrate(migration.config, migration.credentials, resolve('packages/server/migrations'));
  const owner = await connectRun(run, 'application_migrator'),
    api = await runConfiguration(run, 'api');
  const directory = join(privateRoot(), 'runs', run.runId),
    files: string[] = [];
  const keyringFile = join(directory, 'budget-keyring.json'),
    configFile = join(directory, 'budget-config.json'),
    releaseFile = join(directory, 'budget-release.json');
  files.push(keyringFile, configFile, releaseFile);
  let revision = 2;
  const document = {
    schemaVersion: 1,
    environment: 'test',
    deploymentId: 'p01-test',
    role: 'api',
    configRevision: revision,
    selections: purposes.map((purpose) => ({
      purpose,
      currentKeyId: 'budget-' + purpose + '-1',
      previousKeyId: null as string | null,
    })),
    keys: purposes.map((purpose) => ({
      purpose,
      keyId: 'budget-' + purpose + '-1',
      algorithm:
        purpose === 'account_mail' || purpose === 'renewal_replay' ? 'aes_256_gcm' : 'hmac_sha256',
      state: 'write',
      material: randomBytes(32).toString('base64url'),
    })),
  };
  let config = DeploymentConfig.parse({
    ...api.config,
    api: { ...api.config.api, ...(options.apiOrigin ? { origin: options.apiOrigin } : {}) },
    configRevision: revision,
    releaseId: 'p03-budget-2',
    releaseManifestFile: releaseFile,
    cryptoPurposes: purposes,
  });
  const expected = (): KeyringIdentity => ({
    environment: 'test',
    deploymentId: 'p01-test',
    role: 'api',
    configRevision: revision,
    purposes,
  });
  const env = () => ({
    PT_ENVIRONMENT: 'test',
    PT_DEPLOYMENT_ID: 'p01-test',
    PT_RELEASE_ID: config.releaseId,
    PT_PROCESS_ROLE: 'api',
    PT_CONFIG_FILE: configFile,
    PT_DATABASE_CREDENTIALS_FILE: join(directory, 'api-credentials.json'),
    PT_KEYRING_FILE: keyringFile,
  });
  async function save(first = false) {
    const options = { mode: 0o600, ...(first ? { flag: 'wx' as const } : {}) };
    await writeFile(keyringFile, JSON.stringify(document), options);
    await writeFile(configFile, JSON.stringify(config), options);
    await writeFile(
      releaseFile,
      JSON.stringify({ schemaVersion: 1, releaseId: config.releaseId, configRevision: revision }),
      options,
    );
  }
  await save(true);
  const loaded = await loadConfiguration(env(), process.cwd());
  if (!loaded.keyring) throw new Error('Missing budget key material');
  for (const meta of loaded.keyring.metadata()) {
    await owner.query(
      `INSERT INTO app.crypto_key_versions(key_id,purpose,algorithm,material_fingerprint,state,environment_scope)
      VALUES($1,$2,$4,$3,'write','test')`,
      [meta.keyId, meta.purpose, Buffer.from(meta.fingerprint, 'hex'), meta.algorithm],
    );
    await owner.query(
      'INSERT INTO app.key_rotation_controls(purpose,current_key_id) VALUES($1,$2)',
      [meta.purpose, meta.keyId],
    );
  }
  const db = new Database(loaded.config, loaded.credentials),
    crypto = await AuthCrypto.create(db, loaded.keyring);
  const telemetry: AuthAdmissionTelemetry[] = [],
    gate = new AbuseAdmission(db, crypto, (event) => telemetry.push(event));
  const extra: Database[] = [];
  let connectionsClosed = false;
  async function closeConnections() {
    if (connectionsClosed) return;
    gate.close();
    for (const resource of extra) await resource.close();
    await db.close();
    await owner.end();
    connectionsClosed = true;
  }
  return {
    run,
    owner,
    db,
    crypto,
    gate,
    telemetry,
    directory,
    env,
    closeConnections,
    async replica() {
      if (connectionsClosed) throw Error('Owned fixture connections closed');
      const loaded = await loadConfiguration(env(), process.cwd());
      if (!loaded.keyring) throw new Error('Missing replica material');
      const resource = new Database(loaded.config, loaded.credentials);
      extra.push(resource);
      const keys = await AuthCrypto.create(resource, loaded.keyring);
      return { db: resource, crypto: keys, gate: new AbuseAdmission(resource, keys) };
    },
    async rotateEmail() {
      if (connectionsClosed) throw Error('Owned fixture connections closed');
      const selected = document.selections.find((value) => value.purpose === 'abuse_email');
      const old = document.keys.find((value) => value.purpose === 'abuse_email');
      if (!selected || !old) throw new Error('Missing old lookup key');
      const previous = selected.currentKeyId,
        current = 'budget-abuse_email-2';
      selected.previousKeyId = previous;
      selected.currentKeyId = current;
      old.state = 'read_only';
      document.keys.push({
        purpose: 'abuse_email',
        keyId: current,
        algorithm: 'hmac_sha256',
        state: 'write',
        material: randomBytes(32).toString('base64url'),
      });
      revision++;
      document.configRevision = revision;
      config = DeploymentConfig.parse({
        ...config,
        configRevision: revision,
        releaseId: 'p03-budget-' + revision,
      });
      const ring = Keyring.parse(document, expected()),
        meta = ring.metadata().find((value) => value.keyId === current);
      if (!meta) throw new Error('Missing new lookup metadata');
      await owner.query('BEGIN');
      try {
        await owner.query(
          "INSERT INTO app.crypto_key_versions(key_id,purpose,algorithm,material_fingerprint,state,environment_scope) VALUES($1,'abuse_email','hmac_sha256',$2,'prepared','test')",
          [current, Buffer.from(meta.fingerprint, 'hex')],
        );
        await owner.query("UPDATE app.crypto_key_versions SET state='read_only' WHERE key_id=$1", [
          previous,
        ]);
        await owner.query("UPDATE app.crypto_key_versions SET state='write' WHERE key_id=$1", [
          current,
        ]);
        await owner.query(
          "UPDATE app.key_rotation_controls SET current_key_id=$1,previous_key_id=$2,revision=revision+1,updated_at=clock_timestamp() WHERE purpose='abuse_email'",
          [current, previous],
        );
        await owner.query('COMMIT');
      } catch (error) {
        await owner.query('ROLLBACK');
        throw error;
      }
      await save();
      const currentConfig = await loadConfiguration(env(), process.cwd());
      if (!currentConfig.keyring) throw new Error('Missing rotated material');
      const nextDb = new Database(currentConfig.config, currentConfig.credentials);
      extra.push(nextDb);
      const nextCrypto = await AuthCrypto.create(nextDb, currentConfig.keyring);
      return {
        db: nextDb,
        crypto: nextCrypto,
        gate: new AbuseAdmission(nextDb, nextCrypto, (event) => telemetry.push(event)),
      };
    },
    async writeInput(name: string, value: unknown) {
      if (!/^budget-[a-z-]+\.json$/.test(name)) throw new Error('Invalid owned input name');
      const file = join(directory, name);
      files.push(file);
      await writeFile(file, JSON.stringify(value), { flag: 'wx', mode: 0o600 });
      return file;
    },
    async dispose() {
      await closeConnections();
      await cleanupRun(run);
      for (const file of files) {
        const path = relative(resolve(directory), resolve(file));
        assert.ok(
          path &&
            !isAbsolute(path) &&
            !path.startsWith('..') &&
            !path.includes('/') &&
            !path.includes('\\'),
        );
        await rm(file, { force: true });
      }
    },
  };
}
