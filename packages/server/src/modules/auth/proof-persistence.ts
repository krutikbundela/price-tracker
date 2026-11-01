import type { Transaction } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { DigestBinding } from './keyring.js';
import { SafeMetadataV1 } from './safe-metadata.js';

export type ProofTransport = 'web' | 'native';
export const proofOperation = (
  purpose: 'registration' | 'password_recovery',
  transport: ProofTransport,
) =>
  (purpose === 'registration' ? 'verifyEmail' : 'resetPassword') +
  (transport === 'web' ? 'Web' : 'Native');
export function receiptBinding(
  owner: string,
  operation: string,
  transport: ProofTransport | null,
): DigestBinding {
  return {
    ownerId: owner,
    recordId: null,
    securityEpoch: null,
    revision: null,
    transport,
    context: operation,
  };
}
export interface ReceiptRow {
  id: string;
  user_id: string;
  operation: string;
  key_id: string;
  key_digest: Buffer;
  request_fingerprint: Buffer;
  fingerprint_key_id: string;
  state: string;
  resource_id: string | null;
  resource_revision: string | null;
  response_status: number | null;
  expires_at: Date;
  created_at: Date;
  safe_result: unknown;
}
export async function findReceipt(
  tx: Transaction,
  crypto: AuthCrypto,
  owner: string,
  operation: string,
  transport: ProofTransport | null,
  key: string,
  lock: boolean,
): Promise<ReceiptRow | null> {
  const aliases = crypto.fingerprints(
    'idempotency_key',
    receiptBinding(owner, operation, transport),
    key,
  );
  const clauses = aliases
    .map((_, index) => `(key_id=$${index * 2 + 3} AND key_digest=$${index * 2 + 4})`)
    .join(' OR ');
  const rows = await tx.client.query<ReceiptRow>(
    `SELECT id,user_id,operation,key_id,key_digest,request_fingerprint,fingerprint_key_id,state,resource_id,resource_revision::text,response_status,expires_at,created_at,safe_result
    FROM app.api_idempotency_records WHERE user_id=$1 AND operation=$2 AND (${clauses}) ORDER BY id LIMIT 3${lock ? ' FOR UPDATE' : ''}`,
    [owner, operation, ...aliases.flatMap((alias) => [alias.keyId, alias.digest])],
  );
  if (rows.rows.length > 1) throw new Error('Proof receipt namespace unavailable');
  return rows.rows[0] ?? null;
}
export const proofMetadata = (
  state: 'in_progress' | 'completed' | 'expired',
  challenge: string,
  attempt: string | null,
  purpose: 'registration' | 'password_recovery' = 'registration',
) =>
  SafeMetadataV1.parse({
    schemaVersion: 1,
    reasonCode:
      state === 'completed'
        ? purpose === 'registration'
          ? 'email_verified'
          : 'password_reset'
        : state === 'expired'
          ? 'proof_invalidated'
          : 'proof_pending',
    status: state,
    version: purpose === 'registration' ? 'email_proof_v1' : 'password_reset_v1',
    reference: challenge,
    correlationId: attempt,
    outcome: state === 'completed' ? 'completed' : null,
    diagnosticCodes: [],
    httpStatus: state === 'completed' ? 200 : null,
  });
export async function expireProofWork(
  tx: Transaction,
  owner: string,
  challenges: readonly string[],
  now: Date,
  keepAttempt: string | null = null,
  keepReceipt: string | null = null,
): Promise<void> {
  if (challenges.length > 2) throw new Error('Unbounded proof cleanup');
  if (!challenges.length) return;
  await tx.client.query(
    `UPDATE app.auth_proof_attempts p SET reservation_state='expired',completed_at=$3 FROM app.auth_challenges c
    WHERE p.challenge_id=c.id AND c.user_id=$1 AND c.id=ANY($2::uuid[]) AND p.reservation_state IN ('admitted','proof_valid') AND p.id IS DISTINCT FROM $4::uuid`,
    [owner, challenges, now, keepAttempt],
  );
  await tx.client.query(
    `UPDATE app.api_idempotency_records SET state='expired',updated_at=$3,revision=revision+1,
    safe_result=jsonb_set(jsonb_set(safe_result,'{reasonCode}','"proof_invalidated"'),'{status}','"expired"')
    WHERE user_id=$1 AND resource_id=ANY($2::uuid[]) AND operation IN ('verifyEmailWeb','verifyEmailNative','resetPasswordWeb','resetPasswordNative') AND state='in_progress' AND id IS DISTINCT FROM $4::uuid`,
    [owner, challenges, now, keepReceipt],
  );
}
