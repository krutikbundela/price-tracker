import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import {
  Environment,
  readProtectedJson,
  type DeploymentConfig,
  type Credentials,
} from '../../configuration.js';
import { verifyTarget, validateTarget } from '../../database/target.js';

export const mailResourceKey = 'account-mail.primary';
const schema = z.strictObject({
  schemaVersion: z.literal(1),
  environment: Environment,
  deploymentId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  configRevision: z.int().positive(),
  policyVersion: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,79}$/),
  enabled: z.boolean(),
  windowSeconds: z.int().min(1).max(86400),
  limitUnits: z.int().min(1).max(10000),
});
export class AccountMailPolicy {
  readonly value: Readonly<z.infer<typeof schema>>;
  constructor(input: unknown) {
    try {
      this.value = Object.freeze(schema.parse(input));
      Object.freeze(this);
    } catch {
      throw new Error('Account-mail controls unavailable');
    }
  }
  matches(
    config: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision'>,
  ): boolean {
    return (
      this.value.environment === config.environment &&
      this.value.deploymentId === config.deploymentId &&
      this.value.configRevision === config.configRevision
    );
  }
  static async load(
    file: string,
    repository: string,
    expected: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision'>,
  ) {
    const policy = new AccountMailPolicy(await readProtectedJson(file, repository));
    if (!policy.matches(expected)) throw new Error('Account-mail controls unavailable');
    return policy;
  }
  toJSON(): never {
    throw new Error('Account-mail controls are not serializable');
  }
}

// Explicit provisioner command only. Runtime startup cannot install/reset a route,
// change policy, mint a second stable guard or expand its two-slot pool.
export async function provisionMailRoute(
  config: DeploymentConfig,
  credentials: Credentials,
  policy: AccountMailPolicy,
): Promise<void> {
  if (
    config.role !== 'application_migrator' ||
    credentials.role !== config.role ||
    !policy.matches(config)
  )
    throw new Error('Mail provisioning target unavailable');
  validateTarget(config, credentials);
  const client = new Client({
    host: config.database.host,
    port: config.database.port,
    database: config.database.name,
    user: credentials.user,
    password: credentials.password,
    connectionTimeoutMillis: config.resources.acquireMs,
    statement_timeout: config.resources.queryMs,
    query_timeout: config.resources.queryMs,
    application_name: 'pt-mail-provisioner',
  });
  try {
    await client.connect();
    await verifyTarget(client, config, credentials);
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(71012)');
    const rows = await client.query<{
      id: string;
      policy_version: string;
      window_kind: string;
      window_seconds: number;
      limit_units: string;
      enabled: boolean;
    }>(
      "SELECT id,policy_version,window_kind,window_seconds,limit_units::text,enabled FROM app.resource_admission_state WHERE resource_kind='smtp' AND resource_key=$1 FOR UPDATE",
      [mailResourceKey],
    );
    const row = rows.rows[0],
      p = policy.value;
    if (row) {
      if (
        row.policy_version !== p.policyVersion ||
        row.window_kind !== 'rolling' ||
        row.window_seconds !== p.windowSeconds ||
        row.limit_units !== String(p.limitUnits) ||
        row.enabled !== p.enabled
      )
        throw new Error('Mail policy update requires reviewed operational migration');
      const slots = await client.query<{ slot_number: number }>(
        'SELECT slot_number FROM app.resource_permits WHERE resource_state_id=$1 ORDER BY slot_number FOR UPDATE',
        [row.id],
      );
      if (slots.rows.map((x) => x.slot_number).join(',') !== '1,2')
        throw new Error('Mail permit pool unavailable');
    } else {
      const id = randomUUID();
      await client.query(
        "INSERT INTO app.resource_admission_state(id,resource_kind,resource_key,policy_version,window_kind,window_seconds,limit_units,enabled) VALUES($1,'smtp',$2,$3,'rolling',$4,$5,$6)",
        [id, mailResourceKey, p.policyVersion, p.windowSeconds, p.limitUnits, p.enabled],
      );
      await client.query(
        'INSERT INTO app.resource_permits(resource_state_id,slot_number) VALUES($1,1),($1,2)',
        [id],
      );
    }
    await client.query('COMMIT');
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    throw new Error('Mail provisioning unavailable');
  } finally {
    await client.end();
  }
}
