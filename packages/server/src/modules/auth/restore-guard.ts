import { Client } from 'pg';
import { Id } from '@price-tracker/contracts';
import { assertOutsideTransaction } from '../../database/connection.js';
import { validateTarget, verifyTarget } from '../../database/target.js';
import type { DeploymentConfig, Credentials } from '../../configuration.js';

/** Quarantine only. Current target validation deliberately supports isolated
 * local test runs; target-specific recovery/activation remains P12/P13. */
export async function quarantineRestoredAuth(
  config: DeploymentConfig,
  credentials: Credentials,
  input: {
    expectedRunId: string;
    expectedDeploymentId: string;
    confirm: 'quarantine_restored_auth';
  },
) {
  assertOutsideTransaction();
  validateTarget(config, credentials);
  Id.parse(input.expectedRunId);
  if (
    config.role !== 'application_migrator' ||
    input.confirm !== 'quarantine_restored_auth' ||
    input.expectedRunId !== config.database.runId ||
    input.expectedDeploymentId !== config.deploymentId
  )
    throw Error('Restore quarantine target refused');
  const client = new Client({
    host: config.database.host,
    port: config.database.port,
    database: config.database.name,
    user: credentials.user,
    password: credentials.password,
    connectionTimeoutMillis: config.resources.acquireMs,
    statement_timeout: config.resources.queryMs,
    query_timeout: config.resources.queryMs,
    application_name: 'pt-auth-restore-guard',
  });
  const started = performance.now();
  let locked = false;
  async function isolated() {
    await verifyTarget(client, config, credentials);
    const other = (
      await client.query<{ count: number }>(
        "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname=current_database() AND backend_type='client backend' AND pid<>pg_backend_pid()",
      )
    ).rows[0]?.count;
    if (other !== 0) throw Error('Restore guard requires an isolated, stopped target');
    if (performance.now() - started > 30000)
      throw Error('Restore quarantine incomplete; keep target closed');
  }
  async function batch(sql: string) {
    for (let iteration = 0; iteration < 10000; iteration++) {
      await isolated();
      const result = await client.query(sql);
      if (result.rowCount === null || result.rowCount < 0 || result.rowCount > 100)
        throw Error('Invalid quarantine batch');
      if (result.rowCount < 100) return;
    }
    throw Error('Restore quarantine incomplete; keep target closed');
  }
  try {
    await client.connect();
    await isolated();
    await client.query('SELECT pg_advisory_lock(71001)');
    locked = true;
    const schema = (
      await client.query<{ supported: boolean }>(
        'SELECT app.auth_cleanup_schema_supported() AS supported',
      )
    ).rows[0]?.supported;
    if (schema !== true) throw Error('Unregistered recovery schema; keep target closed');
    // First durable step. A failed/interrupted later batch never reopens writers.
    await client.query(
      "UPDATE app.key_rotation_controls SET state='blocked',revision=revision+1,updated_at=clock_timestamp() WHERE state<>'blocked'",
    );
    await batch(
      "WITH due AS(SELECT id FROM app.users WHERE status IN ('active','pending_verification') OR external_effects_enabled ORDER BY id LIMIT 100 FOR UPDATE) UPDATE app.users u SET status=CASE WHEN status IN ('active','pending_verification') THEN 'suspended' ELSE status END,external_effects_enabled=false,security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=clock_timestamp() FROM due WHERE u.id=due.id",
    );
    await batch(
      "WITH due AS(SELECT id FROM app.browser_auth_contexts WHERE proof_erased_at IS NULL ORDER BY id LIMIT 100 FOR UPDATE), tick AS(SELECT date_trunc('milliseconds',clock_timestamp()) AS at) UPDATE app.browser_auth_contexts c SET digest_key_id=NULL,context_digest=NULL,proof_erased_at=tick.at,current_user_id=NULL,current_session_id=NULL,operation_revision=operation_revision+1,last_operation='logout',last_operation_at=tick.at,updated_at=tick.at,revision=revision+1 FROM due,tick WHERE c.id=due.id",
    );
    await batch(
      'WITH due AS(SELECT id FROM app.preauth_contexts WHERE consumed_at IS NULL ORDER BY id LIMIT 100 FOR UPDATE) UPDATE app.preauth_contexts c SET consumed_at=clock_timestamp() FROM due WHERE c.id=due.id',
    );
    await batch(
      "WITH due AS(SELECT id FROM app.sessions WHERE state='active' ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.sessions s SET state='revoked',revoked_at=clock_timestamp(),revocation_reason='restore_quarantine',updated_at=clock_timestamp(),revision=revision+1 FROM due WHERE s.id=due.id",
    );
    await batch(
      "WITH due AS(SELECT id FROM app.session_tokens WHERE state='current' ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.session_tokens t SET state='revoked',revoked_at=clock_timestamp() FROM due WHERE t.id=due.id",
    );
    await batch(
      'WITH due AS(SELECT id FROM app.session_rotation_replays WHERE payload_ciphertext IS NOT NULL ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.session_rotation_replays r SET payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL FROM due WHERE r.id=due.id',
    );
    await batch(
      'WITH due AS(SELECT id FROM app.reauth_grants WHERE consumed_at IS NULL AND invalidated_at IS NULL ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.reauth_grants g SET invalidated_at=clock_timestamp() FROM due WHERE g.id=due.id',
    );
    await batch(
      "WITH due AS(SELECT id FROM app.auth_challenges WHERE state='issued' OR code_digest IS NOT NULL OR candidate_password_phc IS NOT NULL ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.auth_challenges c SET state=CASE WHEN state='issued' THEN 'cancelled' ELSE state END,code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,updated_at=clock_timestamp(),revision=revision+1 FROM due WHERE c.id=due.id",
    );
    await batch(
      "WITH due AS(SELECT id FROM app.account_message_deliveries WHERE state IN ('pending','deferred','in_progress','uncertain') OR payload_ciphertext IS NOT NULL ORDER BY user_id,id LIMIT 100 FOR UPDATE) UPDATE app.account_message_deliveries d SET state=CASE WHEN state IN ('pending','deferred','in_progress','uncertain') THEN 'cancelled' ELSE state END,terminal_at=COALESCE(terminal_at,clock_timestamp()),last_reason='restore_quarantine',payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,claim_generation=claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,updated_at=clock_timestamp(),revision=revision+1 FROM due WHERE d.id=due.id",
    );
    await batch(
      "WITH due AS(SELECT id FROM app.api_idempotency_records WHERE operation<>'requestAccountDeletion' ORDER BY user_id,id LIMIT 100 FOR UPDATE) DELETE FROM app.api_idempotency_records r USING due WHERE r.id=due.id",
    );
    await isolated();
    return Object.freeze({
      state: 'quarantined' as const,
      ready: false as const,
      writersBlocked: true as const,
      reconciliationVerified: false as const,
      requiredBeforeActivation: Object.freeze([
        'independent_reconciliation',
        'fresh_write_keys_and_namespaces',
        'operator_verification',
      ]),
    });
  } finally {
    if (locked) await client.query('SELECT pg_advisory_unlock(71001)').catch(() => undefined);
    await client.end();
  }
}
