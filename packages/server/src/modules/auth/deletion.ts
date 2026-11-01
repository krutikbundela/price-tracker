import { randomUUID } from 'node:crypto';
import {
  AccountDeleteInput,
  DeletionStatusInput,
  DeletionAccepted,
  DeletionStatus,
  Secret,
} from '@price-tracker/contracts';
import { assertOutsideTransaction, type Database } from '../../database/connection.js';
import { insertOutbox } from '../../jobs/outbox.js';
import type { AuthCrypto } from './crypto.js';
import type { SessionService } from './sessions.js';
import type { BrowserAuthService } from './browser-auth.js';
import type { GrantService } from './grants.js';
import type { AbuseAdmission, RequestAdmission } from './abuse.js';
import type { AuthHeaders } from './session-transport.js';
import type { AuthScope } from './persistence.js';
import { AuthServiceError } from './auth-error.js';
import { privateAuthority, withPrivateAuthority, accountError } from './private-authority.js';
import { grantTime } from './grant-authority.js';
import { receiptBinding, findReceipt } from './proof-persistence.js';
import { receiptLive, receiptMatches } from './account-receipt.js';
import { SafeMetadataV1 } from './safe-metadata.js';
import { revokeAccountAuthority, cancelAccountProofs } from './account-revocation.js';

const operation = 'requestAccountDeletion';
const unavailable = () => new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
const absent = (): DeletionStatus =>
  DeletionStatus.parse({
    state: 'unavailable',
    requestedAt: null,
    effectsClosedAt: null,
    completedAt: null,
    receiptExpiresAt: null,
  });
function prints(crypto: AuthCrypto, owner: string, key: string, value: AccountDeleteInput) {
  const binding = receiptBinding(owner, operation, null),
    keys = crypto.fingerprints('idempotency_key', binding, key),
    fingerprints = crypto.fingerprints('idempotency_fingerprint', binding, JSON.stringify(value));
  const first = keys[0],
    fingerprint = fingerprints[0];
  if (!first || !fingerprint) throw unavailable();
  return { key: first, fingerprint, fingerprints };
}
/** Admission closes access immediately. It never claims physical/backup purge. */
export class DeletionService {
  constructor(
    private readonly input: {
      db: Database;
      crypto: AuthCrypto;
      sessions: SessionService;
      browser: BrowserAuthService;
      grants: GrantService;
      admission: AbuseAdmission;
    },
  ) {
    if (input.db.config.role !== 'api') throw Error('Deletion API role required');
  }
  #live(ticket: RequestAdmission) {
    if (!this.input.admission.isLive(ticket)) throw unavailable();
  }
  async request(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    raw: unknown,
    receiptKey: unknown,
  ): Promise<DeletionAccepted> {
    assertOutsideTransaction();
    try {
      const a = await privateAuthority(this.input, headers, true),
        owner = a.principal.accountId;
      const admission = await this.input.admission.admitPrivate(ticket, {
        accountId: owner,
        sessionId: a.principal.sessionId,
      });
      if (admission.status !== 'admitted')
        throw new AuthServiceError(
          admission.status === 'limited' ? 429 : 503,
          admission.status === 'limited' ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE',
          admission.status === 'limited' ? admission.retryAfterSeconds : null,
        );
      const parsed = AccountDeleteInput.safeParse(raw),
        key = Secret.safeParse(receiptKey);
      if (!parsed.success || !key.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
      const value = parsed.data,
        bound = prints(this.input.crypto, owner, key.data, value);
      const check = async (scope: AuthScope) => {
        this.#live(ticket);
        const saved = await findReceipt(
          scope.transaction,
          this.input.crypto,
          owner,
          operation,
          null,
          key.data,
          true,
        );
        if (saved) {
          if (!receiptLive(saved, await grantTime(scope)))
            throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
          receiptMatches(saved, bound);
          throw new AuthServiceError(
            409,
            saved.state === 'completed' ? 'OPERATION_ALREADY_COMMITTED' : 'OPERATION_IN_PROGRESS',
          );
        }
        const locator = await scope.transaction.client.query(
          'SELECT id FROM app.deletion_requests WHERE request_operation_id=$1 OR user_id=$2 LIMIT 2',
          [value.operationId, owner],
        );
        if (locator.rowCount !== 0) throw new AuthServiceError(409, 'IDEMPOTENCY_CONFLICT');
        const account = scope.accounts.find((row) => row.id === owner);
        if (!account || account.revision !== value.expectedRevision)
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
      };
      await withPrivateAuthority(this.input.db, this.input.crypto, a, true, check);
      const permit = await this.input.grants.prepareUse(
        ticket,
        a.principal.transport,
        headers,
        value.grant,
        { action: 'account_delete', accountRevision: value.expectedRevision },
        { receipt: true },
      );
      const accepted = await this.input.grants.withGrant(permit, async (scope) => {
        await check(scope);
        const tx = scope.transaction,
          at = await grantTime(scope),
          id = randomUUID(),
          receipt = randomUUID(),
          expiry = new Date(at.getTime() + 86400000);
        const created = await tx.client.query(
          `INSERT INTO app.deletion_requests(id,user_id,request_operation_id,requested_at,effects_closed_at,cleanup_stage,created_at,updated_at) VALUES($1,$2,$3,$4,$4,'requested',$4,$4) ON CONFLICT DO NOTHING RETURNING id`,
          [id, owner, value.operationId, at],
        );
        if (created.rowCount !== 1) throw new AuthServiceError(409, 'IDEMPOTENCY_CONFLICT');
        const changed = await tx.client.query(
          `UPDATE app.users SET status='deletion_requested',external_effects_enabled=false,deletion_requested_at=$3,security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=$3 WHERE id=$1 AND revision=$2 AND status='active' RETURNING id`,
          [owner, value.expectedRevision, at],
        );
        if (changed.rowCount !== 1) throw new AuthServiceError(409, 'REVISION_CONFLICT');
        await revokeAccountAuthority(tx, owner, at, 'account_deletion');
        await cancelAccountProofs(tx, owner, at);
        // Fence every remaining account-mail intent. Attempts keep their actual
        // authorized/accepted/uncertain record; an in-flight call is not recalled.
        await tx.client.query(
          `UPDATE app.account_message_deliveries SET state='cancelled',terminal_at=$2,last_reason='account_deletion',payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,claim_generation=claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,revision=revision+1,updated_at=$2 WHERE user_id=$1 AND state IN ('pending','deferred','in_progress','uncertain')`,
          [owner, at],
        );
        const meta = SafeMetadataV1.parse({
          schemaVersion: 1,
          reasonCode: 'account_deletion_requested',
          status: 'requested',
          version: 'account_deletion_v1',
          reference: id,
          correlationId: value.operationId,
          outcome: 'accepted',
          diagnosticCodes: [],
          httpStatus: 202,
        });
        await tx.client.query(
          `INSERT INTO app.api_idempotency_records(id,user_id,operation,key_digest,key_id,request_fingerprint,fingerprint_key_id,state,resource_id,resource_revision,response_status,safe_result,expires_at,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,'completed',$8,1,202,$9,$10,$11,$11)`,
          [
            receipt,
            owner,
            operation,
            bound.key.digest,
            bound.key.keyId,
            bound.fingerprint.digest,
            bound.fingerprint.keyId,
            id,
            JSON.stringify(meta),
            expiry,
            at,
          ],
        );
        await tx.client.query(
          `INSERT INTO app.audit_events(id,actor_kind,actor_user_id,action,target_type,target_id,subject_user_id,reason_code,metadata,retain_until,created_at) VALUES($1,'user',$2,'account_deletion_requested','user',$2,$2,'owner_requested',$3,$4,$5)`,
          [randomUUID(), owner, JSON.stringify(meta), new Date(at.getTime() + 2592000000), at],
        );
        await insertOutbox(tx, {
          kind: 'delete_account',
          aggregateId: owner,
          deduplicationKey: 'delete-account:' + id,
          payload: {
            schemaVersion: 1,
            workKind: 'delete_account',
            recordId: id,
            revision: '1',
            generation: null,
            continuationReference: null,
          },
          notBefore: at.toISOString(),
          expiresAt: null,
        });
        this.#live(ticket);
        return DeletionAccepted.parse({
          requestId: id,
          operationId: value.operationId,
          state: 'requested',
          requestedAt: at.toISOString(),
          effectsClosedAt: at.toISOString(),
          receiptExpiresAt: expiry.toISOString(),
        });
      });
      this.#live(ticket);
      return accepted;
    } catch (error) {
      return accountError(error);
    }
  }
  /** Narrow locator/key only. Current active account authority is deliberately absent. */
  async status(ticket: RequestAdmission, raw: unknown): Promise<DeletionStatus> {
    assertOutsideTransaction();
    try {
      const parsed = DeletionStatusInput.safeParse(raw);
      if (!parsed.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
      if (this.input.admission.consumeRead(ticket).status !== 'admitted') throw unavailable();
      const value = parsed.data;
      const result = await this.input.db.transaction(async (tx) => {
        await this.input.crypto.lockSelection(tx, ['idempotency_key']);
        this.#live(ticket);
        const row = (
          await tx.client.query<{
            id: string;
            user_id: string;
            state: string;
            requested_at: Date;
            effects_closed_at: Date;
            completed_at: Date | null;
          }>(
            'SELECT id,user_id,state,requested_at,effects_closed_at,completed_at FROM app.deletion_requests WHERE request_operation_id=$1',
            [value.operationId],
          )
        ).rows[0];
        if (!row) return absent();
        const saved = await findReceipt(
          tx,
          this.input.crypto,
          row.user_id,
          operation,
          null,
          value.receiptKey,
          false,
        );
        const at = (
          await tx.client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (!at) throw unavailable();
        if (
          !saved ||
          !receiptLive(saved, at) ||
          saved.state !== 'completed' ||
          saved.response_status !== 202 ||
          saved.resource_id !== row.id
        )
          return absent();
        if (
          saved.created_at.getTime() !== row.requested_at.getTime() ||
          saved.expires_at.getTime() !== row.requested_at.getTime() + 86400000 ||
          row.effects_closed_at.getTime() !== row.requested_at.getTime()
        )
          throw unavailable();
        this.#live(ticket);
        return DeletionStatus.parse({
          state: row.state,
          requestedAt: row.requested_at.toISOString(),
          effectsClosedAt: row.effects_closed_at.toISOString(),
          completedAt: row.completed_at?.toISOString() ?? null,
          receiptExpiresAt: saved.expires_at.toISOString(),
        });
      });
      this.#live(ticket);
      return result;
    } catch (error) {
      return accountError(error);
    }
  }
  toJSON(): never {
    throw Error('Deletion service is not serializable');
  }
}
