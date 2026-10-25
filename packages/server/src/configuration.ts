import { lstat, open, realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import { parseJson } from '@price-tracker/contracts';
import { CryptoPurpose, Keyring } from './modules/auth/keyring.js';

const execute = promisify(execFile);
export const Environment = z.enum(['development', 'test', 'staging', 'production', 'recovery']);
export const Role = z.enum([
  'api',
  'worker',
  'application_migrator',
  'queue_migrator',
  'browser_worker',
]);
const localAbsolute = (value: string) =>
  isAbsolute(value) && !value.startsWith('\\\\') && !value.startsWith('//');
const absolutePath = z.string().refine(localAbsolute);
const booleans = [
  'PT_COLLECTION_ENABLED',
  'PT_TELEGRAM_SEND_ENABLED',
  'PT_TELEGRAM_RECEIVE_ENABLED',
  'PT_AUTH_MAIL_ENABLED',
  'PT_RENDERER_ENABLED',
  'PT_PRIVATE_ACCESS_ENABLED',
] as const;
const base = {
  PT_ENVIRONMENT: Environment,
  PT_DEPLOYMENT_ID: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  PT_RELEASE_ID: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,79}$/),
  PT_PROCESS_ROLE: Role,
  PT_CONFIG_FILE: absolutePath,
  PT_DATABASE_CREDENTIALS_FILE: absolutePath,
  PT_KEYRING_FILE: absolutePath.optional(),
  PT_SMTP_CREDENTIALS_FILE: absolutePath.optional(),
  PT_TELEGRAM_TOKEN_FILE: absolutePath.optional(),
  PT_COLLECTION_ENABLED: z.enum(['true', 'false']).default('false'),
  PT_TELEGRAM_SEND_ENABLED: z.enum(['true', 'false']).default('false'),
  PT_TELEGRAM_RECEIVE_ENABLED: z.enum(['true', 'false']).default('false'),
  PT_AUTH_MAIL_ENABLED: z.enum(['true', 'false']).default('false'),
  PT_RENDERER_ENABLED: z.enum(['true', 'false']).default('false'),
  PT_PRIVATE_ACCESS_ENABLED: z.enum(['true', 'false']).default('false'),
};
export const EnvironmentSchema = z.strictObject(base);
export const DeploymentConfig = z
  .strictObject({
    schemaVersion: z.literal(1),
    environment: Environment,
    deploymentId: base.PT_DEPLOYMENT_ID,
    releaseId: base.PT_RELEASE_ID,
    configRevision: z.int().positive(),
    role: Role,
    releaseManifestFile: absolutePath,
    database: z.strictObject({
      host: z.literal('127.0.0.1'),
      port: z.int().min(1024).max(65535),
      name: z.string().regex(/^[a-z][a-z0-9_]{0,62}$/),
      clusterId: z.string().regex(/^[1-9][0-9]*$/),
      runId: z.uuid(),
      queueSchema: z.literal('pgboss'),
    }),
    resources: z.strictObject({
      poolMax: z.int().min(1).max(2),
      acquireMs: z.int().min(100).max(15000),
      queryMs: z.int().min(100).max(15000),
      shutdownMs: z.int().min(100).max(60000),
    }),
    api: z.strictObject({
      host: z.literal('127.0.0.1'),
      port: z.int().min(0).max(65535),
      origin: z.url().refine((v) => new URL(v).protocol === 'https:'),
    }),
    cryptoPurposes: z
      .array(CryptoPurpose)
      .max(18)
      .refine((values) => new Set(values).size === values.length),
  })
  .superRefine((config, context) => {
    if (
      config.cryptoPurposes.length &&
      (!['api', 'worker'].includes(config.role) ||
        (config.role === 'worker' &&
          config.cryptoPurposes.some((purpose) => purpose !== 'account_mail')))
    )
      context.addIssue({ code: 'custom', message: 'Unneeded role crypto purposes' });
  });
export const Credentials = z.strictObject({
  deploymentId: base.PT_DEPLOYMENT_ID,
  role: Role,
  database: z.string(),
  user: z.string().regex(/^[a-z][a-z0-9_]{0,62}$/),
  password: z.string().min(32).max(256),
});
export type DeploymentConfig = z.infer<typeof DeploymentConfig>;
export type Credentials = z.infer<typeof Credentials>;
export interface LoadedConfiguration {
  config: DeploymentConfig;
  credentials: Credentials;
  flags: z.infer<typeof EnvironmentSchema>;
  keyring: Keyring | null;
}

export function validateEnvironment(env: Record<string, string | undefined>) {
  const selected = Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith('PT_')));
  const result = EnvironmentSchema.parse(selected);
  if (booleans.some((key) => result[key] === 'true'))
    throw new Error('Foundation effects are unavailable');
  if (
    result.PT_SMTP_CREDENTIALS_FILE ||
    result.PT_TELEGRAM_TOKEN_FILE ||
    (result.PT_KEYRING_FILE && !['api', 'worker'].includes(result.PT_PROCESS_ROLE))
  )
    throw new Error('Unneeded secret material for foundation role');
  return result;
}
export async function readProtectedJson(file: string, repositoryRoot: string): Promise<unknown> {
  if (!localAbsolute(file)) throw new Error('Protected file requires local absolute path');
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('Unsafe protected file');
  const actual = await realpath(file);
  const under = relative(resolve(repositoryRoot), actual);
  if (under !== '..' && !under.startsWith('..' + sep) && !isAbsolute(under))
    throw new Error('Protected state must stay outside repository');
  if (process.platform === 'win32') {
    const escaped = actual.replaceAll("'", "''");
    const command =
      "$ErrorActionPreference='Stop'; $current=[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value; $allowed=@($current,'S-1-5-18','S-1-5-32-544'); $acl=[System.IO.File]::GetAccessControl('" +
      escaped +
      "'); foreach($entry in $acl.Access) { if($entry.AccessControlType -eq 'Allow' -and $allowed -notcontains $entry.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value) { throw 'Unsafe ACL' } }; [Console]::WriteLine('protected')";
    await execute('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
      timeout: 5000,
    });
  } else if ((info.mode & 0o077) !== 0) throw new Error('Protected file has broad permissions');
  const handle = await open(actual, 'r');
  try {
    const bytes = Buffer.alloc(65537);
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
    if (bytesRead > 65536) throw new Error('Protected file bound');
    return parseJson(bytes.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}
export async function loadConfiguration(
  env: Record<string, string | undefined>,
  repositoryRoot: string,
): Promise<LoadedConfiguration> {
  try {
    const flags = validateEnvironment(env);
    const config = DeploymentConfig.parse(
      await readProtectedJson(flags.PT_CONFIG_FILE, repositoryRoot),
    );
    const release = z
      .strictObject({
        schemaVersion: z.literal(1),
        releaseId: base.PT_RELEASE_ID,
        configRevision: z.int().positive(),
      })
      .parse(await readProtectedJson(config.releaseManifestFile, repositoryRoot));
    const credentials = Credentials.parse(
      await readProtectedJson(flags.PT_DATABASE_CREDENTIALS_FILE, repositoryRoot),
    );
    if (
      config.environment !== flags.PT_ENVIRONMENT ||
      config.deploymentId !== flags.PT_DEPLOYMENT_ID ||
      config.releaseId !== flags.PT_RELEASE_ID ||
      config.role !== flags.PT_PROCESS_ROLE ||
      credentials.deploymentId !== config.deploymentId ||
      credentials.role !== config.role ||
      credentials.database !== config.database.name ||
      release.releaseId !== config.releaseId ||
      release.configRevision !== config.configRevision
    )
      throw new Error('Role or target mismatch');
    if (config.role === 'browser_worker') throw new Error('Renderer unavailable');
    let keyring: Keyring | null = null;
    if (config.cryptoPurposes.length) {
      if (!flags.PT_KEYRING_FILE || (config.role !== 'api' && config.role !== 'worker'))
        throw new Error('Missing required keyring');
      keyring = Keyring.parse(await readProtectedJson(flags.PT_KEYRING_FILE, repositoryRoot), {
        environment: config.environment,
        deploymentId: config.deploymentId,
        role: config.role,
        configRevision: config.configRevision,
        purposes: config.cryptoPurposes,
      });
    } else if (flags.PT_KEYRING_FILE) throw new Error('Unneeded keyring');
    return { config, credentials, flags, keyring };
  } catch {
    throw new Error('Invalid foundation configuration');
  }
}
export function publicConfiguration(
  input: Record<string, string | undefined>,
  platform: 'web' | 'native',
) {
  const permitted =
    platform === 'web'
      ? ['VITE_PT_API_BASE_PATH', 'VITE_PT_RELEASE_ID']
      : ['EXPO_PUBLIC_PT_API_ORIGIN', 'EXPO_PUBLIC_PT_RELEASE_ID'];
  for (const key of Object.keys(input))
    if ((key.startsWith('VITE_') || key.startsWith('EXPO_PUBLIC_')) && !permitted.includes(key))
      throw new Error('Unapproved public field');
  if (platform === 'web') {
    if (input.VITE_PT_API_BASE_PATH !== '/api/v1') throw new Error('Invalid web API base');
  } else {
    const origin = input.EXPO_PUBLIC_PT_API_ORIGIN;
    if (
      !origin ||
      !z.url().safeParse(origin).success ||
      new URL(origin).protocol !== 'https:' ||
      new URL(origin).origin !== origin
    )
      throw new Error('Invalid native origin');
  }
  return Object.fromEntries(
    permitted.filter((k) => input[k] !== undefined).map((k) => [k, input[k]]),
  );
}
