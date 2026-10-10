import { test, expect } from 'vitest';
import { validateTarget } from '../src/database/target.js';
import { DeploymentConfig, Credentials } from '../src/configuration.js';
test('local namespace, assigned port, role and resource budgets refuse before pool construction', () => {
  const runId = '22222222-2222-4222-8222-222222222222',
    database = 'pt_test_' + runId.replaceAll('-', '');
  const config = DeploymentConfig.parse({
    schemaVersion: 1,
    environment: 'test',
    deploymentId: 'p01-test',
    releaseId: 'foundation-1',
    configRevision: 1,
    role: 'api',
    releaseManifestFile: 'C:/protected/release.json',
    database: {
      host: '127.0.0.1',
      port: 55432,
      name: database,
      clusterId: '1',
      runId,
      queueSchema: 'pgboss',
    },
    resources: { poolMax: 2, acquireMs: 1000, queryMs: 3000, shutdownMs: 3000 },
    api: { host: '127.0.0.1', port: 0, origin: 'https://api.price-tracker.invalid' },
    cryptoPurposes: [],
  });
  const credentials = Credentials.parse({
    deploymentId: 'p01-test',
    role: 'api',
    database,
    user: 'pt_22222222_api',
    password: 'synthetic-not-a-runtime-password-value',
  });
  expect(validateTarget(config, credentials).config.database.name).toBe(database);
  for (const next of [
    { ...config, environment: 'production' as const },
    { ...config, database: { ...config.database, port: 5432 } },
    { ...config, database: { ...config.database, name: 'development' } },
    { ...config, resources: { ...config.resources, poolMax: 3 } },
  ])
    expect(() => validateTarget(next, credentials)).toThrow();
  expect(() =>
    validateTarget(config, { ...credentials, user: 'pt_22222222_applicationmigrator' }),
  ).toThrow();
});
