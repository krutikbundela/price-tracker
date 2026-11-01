import { randomUUID } from 'node:crypto';
import { MutationReceipt } from '@price-tracker/contracts';
import type { Transaction } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import { findReceipt, receiptBinding, type ReceiptRow } from './proof-persistence.js';
import { constantDigestEqual } from './keyring.js';
import { SafeMetadataV1 } from './safe-metadata.js';
import { AuthServiceError } from './auth-error.js';
export type AccountOperation =
  'updateMe' | 'changePassword' | 'revokeOtherSession' | 'logoutAllSessions';
export const accountOperations: readonly string[] = Object.freeze([
  'updateMe',
  'changePassword',
  'revokeOtherSession',
  'logoutAllSessions',
]);
export function accountPrints(
  crypto: AuthCrypto,
  owner: string,
  operation: AccountOperation,
  key: string,
  body: unknown,
) {
  const binding = receiptBinding(owner, operation, null);
  const keys = crypto.fingerprints('idempotency_key', binding, key),
    fingerprints = crypto.fingerprints('idempotency_fingerprint', binding, JSON.stringify(body));
  if (!keys[0] || !fingerprints[0]) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return { key: keys[0], fingerprint: fingerprints[0], fingerprints };
}
export function receiptMatches(row: ReceiptRow, prints: ReturnType<typeof accountPrints>): void {
  const expected = prints.fingerprints.find((value) => value.keyId === row.fingerprint_key_id);
  if (!expected) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  if (!constantDigestEqual(expected.digest, row.request_fingerprint))
    throw new AuthServiceError(409, 'IDEMPOTENCY_CONFLICT');
}
export function receiptLive(row: ReceiptRow, at: Date): boolean {
  if (
    !(row.created_at instanceof Date) ||
    !(row.expires_at instanceof Date) ||
    !Number.isFinite(row.created_at.getTime()) ||
    !Number.isFinite(row.expires_at.getTime()) ||
    at < row.created_at
  )
    throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return row.expires_at > at;
}
function metadata(
  owner: string,
  operation: AccountOperation,
  state: 'in_progress' | 'completed',
  grantId: string | null,
) {
  return SafeMetadataV1.parse({
    schemaVersion: 1,
    reasonCode:
      state === 'completed'
        ? operation === 'updateMe'
          ? 'profile_updated'
          : operation === 'changePassword'
            ? 'password_changed'
            : operation === 'revokeOtherSession'
              ? 'session_revoked'
              : 'sessions_revoked'
        : 'account_mutation_pending',
    status: state,
    version: 'account_mutation_v1',
    reference: owner,
    correlationId: grantId,
    outcome: state === 'completed' ? 'completed' : null,
    diagnosticCodes: [],
    httpStatus: state === 'completed' ? (operation === 'logoutAllSessions' ? 204 : 200) : null,
  });
}
export const readAccountReceipt = (
  tx: Transaction,
  crypto: AuthCrypto,
  owner: string,
  operation: AccountOperation,
  key: string,
  lock: boolean,
) => findReceipt(tx, crypto, owner, operation, null, key, lock);
export async function insertAccountReceipt(
  tx: Transaction,
  owner: string,
  operation: AccountOperation,
  prints: ReturnType<typeof accountPrints>,
  at: Date,
  grantId: string | null,
): Promise<string> {
  const id = randomUUID(),
    expiry = new Date(at.getTime() + 86400000);
  await tx.client.query(
    `INSERT INTO app.api_idempotency_records(id,user_id,operation,key_digest,key_id,request_fingerprint,fingerprint_key_id,resource_id,safe_result,expires_at,created_at,updated_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$2,$8,$9,$10,$10)`,
    [
      id,
      owner,
      operation,
      prints.key.digest,
      prints.key.keyId,
      prints.fingerprint.digest,
      prints.fingerprint.keyId,
      JSON.stringify(metadata(owner, operation, 'in_progress', grantId)),
      expiry,
      at,
    ],
  );
  return id;
}
export async function completeAccountReceipt(
  tx: Transaction,
  id: string,
  owner: string,
  operation: AccountOperation,
  revision: string,
  at: Date,
  grantId: string | null,
): Promise<void> {
  const updated = await tx.client.query(
    `UPDATE app.api_idempotency_records SET state='completed',response_status=$7,resource_revision=$4,
    safe_result=$5,updated_at=$6,revision=revision+1 WHERE id=$1 AND user_id=$2 AND operation=$3 AND state='in_progress' AND expires_at>$6 RETURNING id`,
    [
      id,
      owner,
      operation,
      revision,
      JSON.stringify(metadata(owner, operation, 'completed', grantId)),
      at,
      operation === 'logoutAllSessions' ? 204 : 200,
    ],
  );
  if (updated.rowCount !== 1) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
}
export async function receiptPending(tx: Transaction, row: ReceiptRow, at: Date): Promise<boolean> {
  if (row.state !== 'in_progress' || !receiptLive(row, at)) return false;
  if (row.operation !== 'changePassword') return true;
  const value = SafeMetadataV1.safeParse(row.safe_result);
  if (!value.success || !value.data.correlationId)
    throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  const grant = (
    await tx.client.query<{
      expires_at: Date;
      consumed_at: Date | null;
      invalidated_at: Date | null;
    }>(
      'SELECT expires_at,consumed_at,invalidated_at FROM app.reauth_grants WHERE id=$1 AND user_id=$2',
      [value.data.correlationId, row.user_id],
    )
  ).rows[0];
  return (
    !!grant && grant.expires_at > at && grant.consumed_at === null && grant.invalidated_at === null
  );
}
export async function accountReceiptDto(
  tx: Transaction,
  row: ReceiptRow | null,
  operation: AccountOperation,
  at: Date,
): Promise<MutationReceipt> {
  const missing = () =>
    MutationReceipt.parse({
      operation,
      resourceId: null,
      resourceRevision: null,
      state: 'unavailable',
      originalStatus: null,
      expiresAt: null,
    });
  if (!row || !receiptLive(row, at)) return missing();
  if (
    row.state === 'completed' &&
    row.response_status === (operation === 'logoutAllSessions' ? 204 : 200)
  )
    return MutationReceipt.parse({
      operation,
      resourceId: operation === 'updateMe' ? row.resource_id : null,
      resourceRevision: operation === 'updateMe' ? row.resource_revision : null,
      state: 'completed',
      originalStatus: row.response_status,
      expiresAt: row.expires_at.toISOString(),
    });
  if (await receiptPending(tx, row, at))
    return MutationReceipt.parse({
      operation,
      resourceId: null,
      resourceRevision: null,
      state: 'in_progress',
      originalStatus: null,
      expiresAt: row.expires_at.toISOString(),
    });
  return missing();
}
