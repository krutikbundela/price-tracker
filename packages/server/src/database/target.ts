import type { Client, PoolClient } from 'pg';
import { DeploymentConfig, Credentials } from '../configuration.js';

export async function verifyTarget(
  connection: Client | PoolClient,
  input: DeploymentConfig,
  secret: Credentials,
): Promise<void> {
  const { config } = validateTarget(input, secret);
  const expectedUser =
    'pt_' + config.database.runId.slice(0, 8) + '_' + config.role.replaceAll('_', '');
  const result = await connection.query<{
    database: string;
    user: string;
    marker: string;
    cluster: string;
    version: string;
    superuser: boolean;
    create_role: boolean;
    create_db: boolean;
    database_ddl: boolean;
  }>(
    `SELECT current_database() AS database,current_user AS "user",shobj_description(d.oid,'pg_database') AS marker,system_identifier::text AS cluster,current_setting('server_version') AS version,r.rolsuper AS superuser,r.rolcreaterole AS create_role,r.rolcreatedb AS create_db,has_database_privilege(current_user,current_database(),'CREATE') AS database_ddl FROM pg_database d CROSS JOIN pg_control_system() JOIN pg_roles r ON r.rolname=current_user WHERE d.datname=current_database()`,
  );
  const actual = result.rows[0];
  const marker = JSON.stringify({
    schemaVersion: 1,
    runId: config.database.runId,
    database: config.database.name,
    clusterId: config.database.clusterId,
    purpose: 'foundation-test',
    deploymentId: config.deploymentId,
  });
  if (
    !actual ||
    actual.database !== config.database.name ||
    actual.user !== expectedUser ||
    actual.marker !== marker ||
    actual.cluster !== config.database.clusterId ||
    !actual.version.startsWith('18.') ||
    actual.superuser ||
    actual.create_role ||
    actual.create_db ||
    actual.database_ddl !==
      (config.role === 'application_migrator' || config.role === 'queue_migrator')
  )
    throw new Error('Foundation target identity or privilege mismatch');
}
export function validateTarget(input: DeploymentConfig, secret: Credentials) {
  const config = DeploymentConfig.parse(input),
    credentials = Credentials.parse(secret);
  if (
    config.environment !== 'test' ||
    config.deploymentId !== 'p01-test' ||
    config.database.port !== 55432 ||
    credentials.role !== config.role ||
    credentials.deploymentId !== config.deploymentId ||
    credentials.database !== config.database.name ||
    config.database.name !== 'pt_test_' + config.database.runId.replaceAll('-', '') ||
    !['api', 'worker', 'application_migrator', 'queue_migrator'].includes(config.role) ||
    credentials.user !==
      'pt_' + config.database.runId.slice(0, 8) + '_' + config.role.replaceAll('_', '')
  )
    throw new Error('Unsupported or mismatched foundation target');
  return { config, credentials };
}
