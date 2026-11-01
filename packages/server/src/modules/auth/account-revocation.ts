import type { Transaction } from '../../database/connection.js';
/** Caller holds the account control lock. Stream locks inside PG, not an
 * unbounded JavaScript array. Query deadlines bound historical-family work. */
export async function lockAccountFamilies(tx: Transaction, owner: string): Promise<void> {
  await tx.client.query(
    `WITH locked AS MATERIALIZED (
    SELECT id FROM app.sessions WHERE user_id=$1 ORDER BY id FOR UPDATE
  ) SELECT count(*) FROM locked`,
    [owner],
  );
}
/** Caller owns account/credential/family locks and commits the epoch transition.
 * Never follows a family to an earlier browser context lock. */
export async function revokeAccountAuthority(
  tx: Transaction,
  owner: string,
  at: Date,
  reason: string,
): Promise<void> {
  await tx.client.query(
    `UPDATE app.sessions SET state='revoked',revoked_at=$2,revocation_reason=$3,
    revision=revision+1,updated_at=$2 WHERE user_id=$1 AND state='active'`,
    [owner, at, reason],
  );
  await tx.client.query(
    "UPDATE app.session_tokens SET state='revoked',revoked_at=$2 WHERE user_id=$1 AND state='current'",
    [owner, at],
  );
  await tx.client.query(
    `UPDATE app.session_rotation_replays SET payload_crypto_version=NULL,payload_key_id=NULL,
    payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL WHERE user_id=$1 AND payload_ciphertext IS NOT NULL`,
    [owner],
  );
  await tx.client.query(
    'UPDATE app.reauth_grants SET invalidated_at=$2 WHERE user_id=$1 AND consumed_at IS NULL AND invalidated_at IS NULL',
    [owner, at],
  );
}
