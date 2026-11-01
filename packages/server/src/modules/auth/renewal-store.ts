import type { Database, Transaction } from '../../database/connection.js';
import { AuthServiceError } from './auth-error.js';
import type { AuthCrypto, EncryptedEnvelope } from './crypto.js';
import type { Transport } from './session-transport.js';
import { sessionFingerprints } from './session-tokens.js';
import { constantDigestEqual, type DigestBinding } from './keyring.js';
import { webLookupBinding } from './web-proof.js';
export interface RenewalHint {
  id: string;
  user_id: string;
  session_id: string;
}
export interface RenewalToken extends RenewalHint {
  kind: string;
  transport: Transport;
  digest_key_id: string;
  token_digest: Buffer;
  state: string;
  rotation_version: string;
  issued_at: Date;
  expires_at: Date;
  consumed_operation_digest: Buffer | null;
}
export interface RenewalFamily {
  id: string;
  user_id: string;
  revision: string;
  state: string;
  transport: Transport;
  security_epoch: string;
  rotation_version: string;
  csrf_revision: string;
  last_used_at: Date;
  idle_expires_at: Date;
  absolute_expires_at: Date;
  settling_until: Date | null;
  browser_context_id: string | null;
}
export interface RenewalReplay {
  id: string;
  user_id: string;
  session_id: string;
  rotation_version: string;
  operation_digest: Buffer;
  operation_key_id: string;
  old_renewal_token_id: string;
  replacement_access_token_id: string;
  replacement_renewal_token_id: string;
  committed_at: Date;
  replay_expires_at: Date;
  payload_crypto_version: number | null;
  payload_key_id: string | null;
  payload_nonce: Buffer | null;
  payload_ciphertext: Buffer | null;
  payload_tag: Buffer | null;
  payload_envelope_revision: string | null;
}
export async function renewalClock(tx: Transaction): Promise<Date> {
  const at = (
    await tx.client.query<{ at: Date }>("SELECT date_trunc('milliseconds',clock_timestamp()) AS at")
  ).rows[0]?.at;
  if (!(at instanceof Date) || !Number.isFinite(at.getTime()))
    throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return at;
}
export async function findRenewal(
  db: Database,
  crypto: AuthCrypto,
  transport: Transport,
  secret: string,
): Promise<RenewalHint | null> {
  const prints = sessionFingerprints(crypto, 'renewal', transport, secret);
  const result = await db.connection((client) =>
    client.query<RenewalHint>(
      `SELECT t.id,t.user_id,t.session_id FROM app.session_tokens t JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
     ON t.digest_key_id=d.key_id AND t.token_digest=d.digest WHERE t.kind='renewal' AND t.transport=$3`,
      [prints.map((p) => p.keyId), prints.map((p) => p.digest), transport],
    ),
  );
  if (result.rows.length > 1) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return result.rows[0] ?? null;
}
export async function findBrowserRecord(
  db: Database,
  crypto: AuthCrypto,
  kind: 'context' | 'preauth',
  secret: string | undefined,
): Promise<string | null> {
  if (!secret) return null;
  const prints = crypto.fingerprints(
    kind === 'context' ? 'browser_context' : 'preauth_context',
    webLookupBinding(kind),
    secret,
  );
  const table = kind === 'context' ? 'browser_auth_contexts' : 'preauth_contexts';
  const rows = (
    await db.connection((client) =>
      client.query<{ id: string }>(
        `SELECT c.id FROM app.${table} c JOIN unnest($1::text[],$2::bytea[]) d(key_id,digest)
      ON c.digest_key_id=d.key_id AND c.context_digest=d.digest WHERE c.expires_at>clock_timestamp()
      ${kind === 'context' ? 'AND c.proof_erased_at IS NULL' : 'AND c.consumed_at IS NULL'}`,
        [prints.map((p) => p.keyId), prints.map((p) => p.digest)],
      ),
    )
  ).rows;
  if (rows.length > 1) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return rows[0]?.id ?? null;
}
export function operationBinding(
  ownerId: string,
  sessionId: string,
  epoch: string,
  transport: Transport,
): DigestBinding {
  return {
    ownerId,
    recordId: sessionId,
    securityEpoch: epoch,
    revision: null,
    transport,
    context: 'renewal_operation_v1',
  };
}
export async function loadFamily(
  tx: Transaction,
  hint: RenewalHint,
): Promise<RenewalFamily | null> {
  return (
    (
      await tx.client.query<RenewalFamily>(
        `SELECT id,user_id,revision::text,state,transport,security_epoch::text,
    rotation_version::text,csrf_revision::text,last_used_at,idle_expires_at,absolute_expires_at,settling_until,browser_context_id
    FROM app.sessions WHERE id=$1 AND user_id=$2 FOR UPDATE`,
        [hint.session_id, hint.user_id],
      )
    ).rows[0] ?? null
  );
}
export async function loadRenewal(
  tx: Transaction,
  hint: RenewalHint,
): Promise<RenewalToken | null> {
  return (
    (
      await tx.client.query<RenewalToken>(
        `SELECT id,user_id,session_id,kind,transport,digest_key_id,token_digest,
    state,rotation_version::text,issued_at,expires_at,consumed_operation_digest FROM app.session_tokens
    WHERE id=$1 AND session_id=$2 AND user_id=$3 FOR UPDATE`,
        [hint.id, hint.session_id, hint.user_id],
      )
    ).rows[0] ?? null
  );
}
export function tokenProves(crypto: AuthCrypto, token: RenewalToken, secret: string): boolean {
  return sessionFingerprints(crypto, 'renewal', token.transport, secret).some(
    (p) => p.keyId === token.digest_key_id && constantDigestEqual(p.digest, token.token_digest),
  );
}
export const replayProjection =
  'id,user_id,session_id,rotation_version::text,operation_digest,operation_key_id,old_renewal_token_id,replacement_access_token_id,replacement_renewal_token_id,committed_at,replay_expires_at,payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision::text';
export async function eraseReplay(tx: Transaction, id: string): Promise<void> {
  await tx.client.query(
    `UPDATE app.session_rotation_replays SET payload_crypto_version=NULL,payload_key_id=NULL,
    payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL WHERE id=$1`,
    [id],
  );
}
export function replayEnvelope(row: RenewalReplay): EncryptedEnvelope | null {
  return row.payload_crypto_version === 1 &&
    row.payload_key_id &&
    row.payload_nonce &&
    row.payload_ciphertext &&
    row.payload_tag &&
    row.payload_envelope_revision
    ? {
        cryptoVersion: 1,
        keyId: row.payload_key_id,
        nonce: row.payload_nonce,
        ciphertext: row.payload_ciphertext,
        tag: row.payload_tag,
        envelopeRevision: row.payload_envelope_revision,
      }
    : null;
}
