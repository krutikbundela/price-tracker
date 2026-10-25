import { readFile, writeFile, rm } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { z } from 'zod';
import { abuseFixture } from './abuse-fixture.js';
import { runConfiguration } from '@price-tracker/test-support/node';
import {
  Database,
  AuthCrypto,
  DeploymentConfig,
  loadConfiguration,
  RegistrationService,
  RegistrationPolicy,
  PasswordService,
  PasswordBlocklist,
  AccountMailPolicy,
  AccountMailService,
  provisionMailRoute,
  ClientNetwork,
  type MailTransport,
  type CryptoPurpose,
} from '@price-tracker/server';

// Protected synthetic composition; never imported by application entries/artifacts.
export async function mailFixture(
  labels: readonly string[],
  additionalPurposes: readonly CryptoPurpose[] = [],
) {
  const base = await abuseFixture([
      'email_flow',
      'email_code',
      'account_mail',
      ...additionalPurposes,
    ]),
    migration = await runConfiguration(base.run, 'application_migrator'),
    foundationWorker = await runConfiguration(base.run, 'worker');
  const files: string[] = [],
    releaseFile = join(base.directory, 'mail-release.json'),
    workerConfigFile = join(base.directory, 'mail-worker-config.json'),
    workerKeysFile = join(base.directory, 'mail-worker-keys.json'),
    migratorConfigFile = join(base.directory, 'mail-migrator-config.json');
  const document = z
    .object({
      keys: z.array(z.record(z.string(), z.unknown())),
      selections: z.array(z.record(z.string(), z.unknown())),
    })
    .passthrough()
    .parse(JSON.parse(await readFile(base.env().PT_KEYRING_FILE, 'utf8')));
  const revision = base.db.config.configRevision,
    releaseId = 'p03-mail-' + revision;
  const workerConfig = DeploymentConfig.parse({
      ...foundationWorker.config,
      configRevision: revision,
      releaseId,
      releaseManifestFile: releaseFile,
      cryptoPurposes: ['account_mail'],
    }),
    migratorConfig = DeploymentConfig.parse({
      ...migration.config,
      configRevision: revision,
      releaseId,
      releaseManifestFile: releaseFile,
    });
  for (const [file, value] of [
    [releaseFile, { schemaVersion: 1, releaseId, configRevision: revision }],
    [workerConfigFile, workerConfig],
    [migratorConfigFile, migratorConfig],
    [
      workerKeysFile,
      {
        ...document,
        role: 'worker',
        keys: document.keys.filter((k) => k['purpose'] === 'account_mail'),
        selections: document.selections.filter((s) => s['purpose'] === 'account_mail'),
      },
    ],
  ] as const) {
    await writeFile(file, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
    files.push(file);
  }
  const environment = (role: 'worker' | 'application_migrator') => ({
    PT_ENVIRONMENT: 'test',
    PT_DEPLOYMENT_ID: base.run.deploymentId,
    PT_RELEASE_ID: releaseId,
    PT_PROCESS_ROLE: role,
    PT_CONFIG_FILE: role === 'worker' ? workerConfigFile : migratorConfigFile,
    PT_DATABASE_CREDENTIALS_FILE: join(base.directory, role + '-credentials.json'),
    ...(role === 'worker' ? { PT_KEYRING_FILE: workerKeysFile } : {}),
  });
  const loaded = await loadConfiguration(environment('worker'), process.cwd());
  if (!loaded.keyring) throw new Error('Missing synthetic mail keys');
  const db = new Database(loaded.config, loaded.credentials),
    crypto = await AuthCrypto.create(db, loaded.keyring),
    policy = new AccountMailPolicy({
      schemaVersion: 1,
      environment: loaded.config.environment,
      deploymentId: loaded.config.deploymentId,
      configRevision: revision,
      policyVersion: 'synthetic-mail-v1',
      enabled: true,
      windowSeconds: 3600,
      limitUnits: 100,
    });
  const provision = await loadConfiguration(environment('application_migrator'), process.cwd());
  await provisionMailRoute(provision.config, provision.credentials, policy);
  const passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  );
  const registrationPolicy = new RegistrationPolicy({
    schemaVersion: 1,
    environment: base.db.config.environment,
    deploymentId: base.db.config.deploymentId,
    configRevision: revision,
    registrationEnabled: true,
    registrationAllowlist: labels.map((label) => 'mail-' + label + '@example.invalid'),
  });
  const registration = new RegistrationService({
    db: base.db,
    crypto: base.crypto,
    admission: base.gate,
    passwords,
    policy: registrationPolicy,
  });
  const services: AccountMailService[] = [],
    replicas: Database[] = [];
  let sequence = 100;
  return {
    ...base,
    workerDb: db,
    workerCrypto: crypto,
    policy,
    registrationPolicy,
    passwords,
    environment,
    async create(label: string, password = 'A synthetic mail candidate phrase 5907!') {
      if (!labels.includes(label)) throw new Error('Unassigned synthetic mail identity');
      const start = await base.gate.begin(
        ClientNetwork.fromSocketAddress('198.51.100.' + sequence++),
      );
      if (start.status !== 'admitted') throw new Error('Mail fixture ingress unavailable');
      if (
        (await base.gate.classify(start.ticket, { accountId: null, sessionId: null })).status !==
        'admitted'
      )
        throw new Error('Mail fixture classification unavailable');
      const result = await registration.request(start.ticket, {
        email: 'mail-' + label + '@example.invalid',
        password,
      });
      if (result.status !== 'accepted') throw new Error('Mail fixture signup unavailable');
      const delivery = (
        await base.owner.query(
          "SELECT d.* FROM app.account_message_deliveries d JOIN app.users u ON u.id=d.user_id JOIN app.auth_challenges c ON c.id=d.challenge_id WHERE u.canonical_email=$1 AND c.state='issued'",
          ['mail-' + label + '@example.invalid'],
        )
      ).rows[0];
      if (!delivery) throw new Error('Mail fixture intent unavailable');
      const body = await base.crypto.open(
        {
          purpose: 'account_mail',
          ownerId: delivery.user_id,
          recordId: delivery.id,
          envelopeRevision: delivery.payload_envelope_revision,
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
      if (!('code' in body)) throw new Error('Mail fixture body unavailable');
      return { flow: result.flow, delivery, body };
    },
    service(transport: MailTransport) {
      const service = new AccountMailService({ db, crypto, policy, transport, jitter: () => 0 });
      services.push(service);
      return service;
    },
    async replicaService(transport: MailTransport) {
      if (replicas.length >= 2) throw new Error('Synthetic replica connection budget exhausted');
      const cfg = await loadConfiguration(environment('worker'), process.cwd());
      if (!cfg.keyring) throw new Error('Missing replica keys');
      const resource = new Database(cfg.config, cfg.credentials);
      replicas.push(resource);
      const keys = await AuthCrypto.create(resource, cfg.keyring);
      const service = new AccountMailService({
        db: resource,
        crypto: keys,
        policy,
        transport,
        jitter: () => 0,
      });
      services.push(service);
      return service;
    },
    async closeReplicas() {
      for (const replica of replicas.splice(0)) await replica.close();
    },
    async dispose() {
      for (const service of services) await service.close();
      passwords.close();
      for (const replica of replicas) await replica.close();
      await db.close();
      await base.dispose();
      for (const file of files) {
        const rel = relative(resolve(base.directory), resolve(file));
        if (
          !rel ||
          isAbsolute(rel) ||
          rel.startsWith('..') ||
          rel.includes('/') ||
          rel.includes('\\')
        )
          throw new Error('Unsafe mail fixture cleanup');
        await rm(file, { force: true });
      }
    },
  };
}
