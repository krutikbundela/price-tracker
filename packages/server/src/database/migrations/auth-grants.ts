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
  await client.query(
    `GRANT SELECT ON app.crypto_key_versions,app.key_rotation_controls TO ${api},${worker}`,
  );
  await client.query(`GRANT SELECT,INSERT ON app.crypto_nonce_reservations TO ${api},${worker}`);
  await client.query(`GRANT INSERT ON app.audit_events TO ${api},${worker}`);
  await client.query(`GRANT SELECT ON app.users,app.user_preferences,app.sessions TO ${worker}`);
  await client.query(`GRANT SELECT,INSERT,UPDATE ON app.account_message_deliveries TO ${worker}`);
  await client.query(`GRANT SELECT,INSERT ON app.account_message_attempts TO ${worker}`);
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
}
