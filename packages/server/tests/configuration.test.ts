import { describe, it, expect } from 'vitest';
import assert from 'node:assert/strict';
import {
  validateEnvironment,
  DeploymentConfig,
  publicConfiguration,
  loadConfiguration,
  readProtectedJson,
} from '../src/configuration.js';
import { parseJson } from '@price-tracker/contracts';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
describe('D29 foundation configuration', () => {
  const input = {
    PT_ENVIRONMENT: 'test',
    PT_DEPLOYMENT_ID: 'p01-test',
    PT_RELEASE_ID: 'foundation-1',
    PT_PROCESS_ROLE: 'api',
    PT_CONFIG_FILE: 'C:/protected/config.json',
    PT_DATABASE_CREDENTIALS_FILE: 'C:/protected/api.json',
  };
  it('defaults effects off and refuses unsafe values, ambient database and new secrets', () => {
    expect(validateEnvironment(input).PT_COLLECTION_ENABLED).toBe('false');
    for (const patch of [
      { PT_COLLECTION_ENABLED: 'true' },
      { PT_COLLECTION_ENABLED: '0' },
      { PT_DATABASE_URL: 'secret-sentinel' },
      { PT_PROCESS_ROLE: 'admin' },
      { PT_ENVIRONMENT: undefined },
      { PT_CONFIG_FILE: 'relative.json' },
      { PT_CONFIG_FILE: '\\\\server\\share\\credentials.json' },
      { PT_PROCESS_ROLE: 'application_migrator', PT_KEYRING_FILE: 'C:/protected/key.json' },
    ])
      expect(() => validateEnvironment({ ...input, ...patch })).toThrow();
    expect(validateEnvironment({ ...input, NODE_ENV: 'production' }).PT_ENVIRONMENT).toBe('test');
  });
  it('rejects duplicates and incomplete configs before constructing any service', () => {
    expect(() => parseJson('{"role":"api","role":"worker"}')).toThrow();
    expect(DeploymentConfig.safeParse({ role: 'api' }).success).toBe(false);
  });
  it('exposes only reviewed public settings', () => {
    expect(publicConfiguration({ VITE_PT_API_BASE_PATH: '/api/v1' }, 'web')).toEqual({
      VITE_PT_API_BASE_PATH: '/api/v1',
    });
    expect(() =>
      publicConfiguration(
        { VITE_PT_API_BASE_PATH: '/api/v1', VITE_DATABASE_PASSWORD: 'sentinel' },
        'web',
      ),
    ).toThrow();
    expect(() =>
      publicConfiguration({ EXPO_PUBLIC_PT_API_ORIGIN: 'http://localhost' }, 'native'),
    ).toThrow();
    expect(
      publicConfiguration(
        { EXPO_PUBLIC_PT_API_ORIGIN: 'https://api.price-tracker.invalid' },
        'native',
      ),
    ).toEqual({ EXPO_PUBLIC_PT_API_ORIGIN: 'https://api.price-tracker.invalid' });
  });
  it('loads protected files and redacts malformed/role/release/credential failures', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'pt-config-'));
    try {
      if (process.platform === 'win32') {
        const sid = execFileSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], {
          encoding: 'utf8',
        }).match(/S-1-[0-9-]+/)?.[0];
        if (!sid) throw new Error('Missing owner SID');
        execFileSync(
          'icacls.exe',
          [
            dir,
            '/inheritance:r',
            '/grant:r',
            '*' + sid + ':(OI)(CI)F',
            '*S-1-5-18:(OI)(CI)F',
            '*S-1-5-32-544:(OI)(CI)F',
          ],
          { stdio: 'pipe' },
        );
      }
      const configFile = join(dir, 'config.json'),
        credentialsFile = join(dir, 'credentials.json'),
        releaseFile = join(dir, 'release.json');
      const write = (file: string, value: unknown) =>
        writeFile(file, JSON.stringify(value), { mode: 0o600 });
      const config = {
        schemaVersion: 1,
        environment: 'test',
        deploymentId: 'p01-test',
        releaseId: 'foundation-1',
        configRevision: 1,
        role: 'api',
        releaseManifestFile: releaseFile,
        database: {
          host: '127.0.0.1',
          port: 55432,
          name: 'pt_test_config',
          clusterId: '1',
          runId: '00000000-0000-4000-8000-000000000001',
          queueSchema: 'pgboss',
        },
        resources: { poolMax: 2, acquireMs: 1000, queryMs: 1000, shutdownMs: 1000 },
        api: { host: '127.0.0.1', port: 0, origin: 'https://api.price-tracker.invalid' },
        cryptoPurposes: [],
      };
      await write(configFile, config);
      await write(releaseFile, { schemaVersion: 1, releaseId: 'foundation-1', configRevision: 1 });
      await write(credentialsFile, {
        deploymentId: 'p01-test',
        role: 'api',
        database: 'pt_test_config',
        user: 'pt_api',
        password: 'secret-sentinel-'.repeat(4),
      });
      const env = {
        ...input,
        PT_CONFIG_FILE: configFile,
        PT_DATABASE_CREDENTIALS_FILE: credentialsFile,
      };
      DeploymentConfig.parse(await readProtectedJson(configFile, process.cwd()));
      expect((await loadConfiguration(env, process.cwd())).config.role).toBe('api');
      await expect(
        loadConfiguration(
          { ...env, PT_KEYRING_FILE: join(dir, 'unused-keyring.json') },
          process.cwd(),
        ),
      ).rejects.toThrow(/^Invalid foundation configuration$/);
      await write(configFile, { ...config, cryptoPurposes: ['account_mail'] });
      await expect(loadConfiguration(env, process.cwd())).rejects.toThrow(
        /^Invalid foundation configuration$/,
      );
      await write(configFile, config);
      for (const patch of [{ PT_PROCESS_ROLE: 'worker' }, { PT_RELEASE_ID: 'wrong' }])
        await expect(loadConfiguration({ ...env, ...patch }, process.cwd())).rejects.toThrow(
          /^Invalid foundation configuration$/,
        );
      await writeFile(credentialsFile, '{"password":"secret-sentinel","password":"again"}', {
        mode: 0o600,
      });
      await expect(loadConfiguration(env, process.cwd())).rejects.toThrow(
        /^Invalid foundation configuration$/,
      );
      await expect(
        loadConfiguration({ ...env, PT_CONFIG_FILE: join(dir, 'missing') }, process.cwd()),
      ).rejects.toThrow(/^Invalid foundation configuration$/);
    } finally {
      const path = relative(resolve(tmpdir()), resolve(dir));
      assert.ok(
        !isAbsolute(path) && path.startsWith('pt-config-') && !path.includes('..'),
        'Unsafe cleanup target',
      );
      await rm(dir, { recursive: true, force: true });
    }
  }, 30000);
});
