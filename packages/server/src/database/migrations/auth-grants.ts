import type { Client } from 'pg';

// Reviewed runtime grants; no default privileges, DDL, key administration or audit editing.
// Later cleanup services must explicitly add their narrowly required privileges.
export async function grantAuthRuntime(client: Client, prefix: string): Promise<void> {
  if (!/^pt_[0-9a-f]{8}_$/.test(prefix)) throw new Error('Invalid owned role prefix');
  const found = await client.query<{ present: boolean }>(
    "SELECT to_regclass('app.users') IS NOT NULL AS present",
  );
  if (!found.rows[0]?.present) return;
  const api = '"' + prefix + 'api"',
    worker = '"' + prefix + 'worker"';
  await client.query(`GRANT SELECT,INSERT,UPDATE ON
    app.users,app.password_credentials,app.user_preferences,app.sessions,
    app.session_tokens,app.session_rotation_replays,app.browser_auth_contexts,
    app.preauth_contexts,app.auth_challenges,app.auth_proof_attempts,app.reauth_grants,
    app.auth_attempt_buckets,app.auth_bucket_aliases,app.auth_attempt_events,
    app.account_message_deliveries,app.account_message_attempts,
    app.api_idempotency_records,app.deletion_requests TO ${api}`);
  // Only exact duplicate admitted-event facts are removed by the locked alias merge.
  await client.query(`GRANT DELETE ON app.auth_attempt_events TO ${api}`);
  // API creates/cancels intents; only a worker records SMTP attempt authority/outcomes.
  await client.query(`REVOKE INSERT,UPDATE ON app.account_message_attempts FROM ${api}`);
  await client.query(
    `GRANT SELECT ON app.crypto_key_versions,app.key_rotation_controls TO ${api},${worker}`,
  );
  await client.query(`GRANT SELECT,INSERT ON app.crypto_nonce_reservations TO ${api},${worker}`);
  await client.query(`GRANT INSERT ON app.audit_events TO ${api},${worker}`);
  await client.query(`GRANT SELECT ON app.users,app.user_preferences,app.sessions TO ${worker}`);
  await client.query(`REVOKE INSERT ON app.account_message_deliveries FROM ${worker}`);
  await client.query(`GRANT SELECT,UPDATE ON app.account_message_deliveries TO ${worker}`);
  await client.query(`GRANT SELECT,INSERT ON app.account_message_attempts TO ${worker}`);
  await client.query(
    `GRANT UPDATE(started_at,finished_at,outcome,provider_message_id,retry_not_before,reason_code) ON app.account_message_attempts TO ${worker}`,
  );
  await client.query(`GRANT SELECT,UPDATE ON app.deletion_requests TO ${worker}`);
  await client.query(`GRANT SELECT(id,user_id,purpose,state,security_epoch,account_revision,
    credential_revision,issued_at,expires_at,attempt_count) ON app.auth_challenges TO ${worker}`);
  const selection = await client.query<{ present: boolean }>(
    "SELECT to_regprocedure('app.auth_crypto_selection(text,text)') IS NOT NULL AS present",
  );
  if (selection.rows[0]?.present)
    await client.query(
      `GRANT EXECUTE ON FUNCTION app.auth_crypto_selection(text,text) TO ${api},${worker}`,
    );
  const mail = await client.query<{ present: boolean }>(
    "SELECT to_regprocedure('app.auth_mail_context(uuid)') IS NOT NULL AS present",
  );
  if (mail.rows[0]?.present) {
    await client.query(
      `GRANT EXECUTE ON FUNCTION app.auth_mail_context(uuid),app.auth_mail_expire_proof(uuid),app.auth_mail_disable_route(uuid) TO ${worker}`,
    );
    await client.query(
      `GRANT SELECT ON app.resource_admission_state,app.resource_permits,app.quota_reservations TO ${worker}`,
    );
    await client.query(
      `GRANT UPDATE(next_not_before,updated_at,revision) ON app.resource_admission_state TO ${worker}`,
    );
    await client.query(
      `GRANT UPDATE(operation_id,claim_generation,lease_expires_at,operation_deadline,recovery_not_before) ON app.resource_permits TO ${worker}`,
    );
    await client.query(`GRANT INSERT ON app.quota_reservations TO ${worker}`);
  }
  const renewal = await client.query<{ present: boolean }>(
    "SELECT to_regprocedure('app.auth_expire_renewal_replays(integer)') IS NOT NULL AS present",
  );
  if (renewal.rows[0]?.present)
    await client.query(
      `GRANT EXECUTE ON FUNCTION app.auth_expire_renewal_replays(integer) TO ${worker}`,
    );
  const cleanup = await client.query<{ present: boolean }>(
    "SELECT to_regprocedure('app.auth_cleanup_step(uuid,uuid,bigint,integer)') IS NOT NULL AS present",
  );
  if (cleanup.rows[0]?.present) {
    await client.query(`REVOKE UPDATE ON app.deletion_requests FROM ${worker}`);
    await client.query(
      `GRANT EXECUTE ON FUNCTION app.auth_cleanup_schema_supported(),app.auth_expire_pending_accounts(integer),app.auth_claim_deletions(uuid,integer),app.auth_cleanup_step(uuid,uuid,bigint,integer),app.auth_prune_expired_metadata(integer),app.auth_prune_deletion_tombstones(integer),app.auth_prune_expired_proofs(integer),app.auth_prune_expired_families(integer) TO ${worker}`,
    );
  }
  const contexts = await client.query<{ present: boolean }>(
    "SELECT to_regprocedure('app.auth_prune_browser_contexts(integer)') IS NOT NULL AS present",
  );
  if (contexts.rows[0]?.present)
    await client.query(
      `GRANT EXECUTE ON FUNCTION app.auth_prune_browser_contexts(integer) TO ${worker}`,
    );
}
