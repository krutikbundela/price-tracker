import {
  User,
  ProfilePatch,
  PasswordChangeInput,
  OperationStatusInput,
  Secret,
  Acknowledgement,
  type MutationReceipt,
} from '@price-tracker/contracts';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import type { SessionService } from './sessions.js';
import type { BrowserAuthService } from './browser-auth.js';
import type { GrantService } from './grants.js';
import type { AuthHeaders } from './session-transport.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { AuthServiceError } from './auth-error.js';
import { privateAuthority, withPrivateAuthority, accountError } from './private-authority.js';
import { grantTime, type GrantAuthority } from './grant-authority.js';
import type { AuthScope } from './persistence.js';
import {
  PasswordService,
  passwordPolicyVersion,
  blocklistVersion,
  assertCandidateVerifier,
} from './passwords.js';
import { normalizePassword } from './identity.js';
import { revokeAccountAuthority, cancelAccountProofs } from './account-revocation.js';
import {
  accountOperations,
  type AccountOperation,
  accountPrints,
  readAccountReceipt,
  receiptLive,
  receiptMatches,
  receiptPending,
  insertAccountReceipt,
  completeAccountReceipt,
  accountReceiptDto,
} from './account-receipt.js';
import { SafeMetadataV1 } from './safe-metadata.js';

const unavailable = () => new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
function admitted(result: AdmissionOutcome): void {
  if (result.status === 'admitted') return;
  throw result.status === 'limited'
    ? new AuthServiceError(429, 'RATE_LIMITED', result.retryAfterSeconds)
    : unavailable();
}
const parsed = <T>(
  schema: { safeParse(raw: unknown): { success: true; data: T } | { success: false } },
  raw: unknown,
): T => {
  const result = schema.safeParse(raw);
  if (!result.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
  return result.data;
};
async function user(scope: AuthScope, id: string): Promise<User> {
  const row = (
    await scope.transaction.client.query<{
      id: string;
      revision: string;
      email_address: string;
      display_name: string | null;
      status: string;
      verified: boolean;
      created_at: Date;
    }>(
      `SELECT id,revision::text,email_address,display_name,status,email_verified_at IS NOT NULL AS verified,created_at FROM app.users WHERE id=$1`,
      [id],
    )
  ).rows[0];
  if (!row || row.status !== 'active' || !row.verified)
    throw new AuthServiceError(401, 'AUTH_REQUIRED');
  return User.parse({
    id: row.id,
    revision: row.revision,
    email: row.email_address,
    displayName: row.display_name,
    status: row.status,
    emailVerified: row.verified,
    createdAt: row.created_at.toISOString(),
  });
}
/** Current owner only. No request-selected database, owner or response cache. */
export class AccountService {
  constructor(
    private readonly input: {
      db: Database;
      crypto: AuthCrypto;
      sessions: SessionService;
      browser: BrowserAuthService;
      admission: AbuseAdmission;
      grants: GrantService;
      passwords: Pick<PasswordService, 'validateNew' | 'hashNew' | 'verifyCurrent'>;
    },
  ) {
    if (input.db.config.role !== 'api') throw Error('Account API role required');
  }
  async #authority(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    unsafe: boolean,
  ): Promise<GrantAuthority> {
    const a = await privateAuthority(this.input, headers, unsafe);
    admitted(
      await this.input.admission.admitPrivate(ticket, {
        accountId: a.principal.accountId,
        sessionId: a.principal.sessionId,
      }),
    );
    return a;
  }
  async #scope<T>(
    ticket: RequestAdmission,
    a: GrantAuthority,
    receipt: boolean,
    operation: (scope: AuthScope) => Promise<T>,
  ): Promise<T> {
    const result = await withPrivateAuthority(
      this.input.db,
      this.input.crypto,
      a,
      receipt,
      async (scope) => {
        if (!this.input.admission.isLive(ticket)) throw unavailable();
        const value = await operation(scope);
        if (!this.input.admission.isLive(ticket)) throw unavailable();
        return value;
      },
    );
    if (!this.input.admission.isLive(ticket)) throw unavailable();
    return result;
  }
  async get(ticket: RequestAdmission, headers: AuthHeaders): Promise<User> {
    assertOutsideTransaction();
    try {
      const a = await this.#authority(ticket, headers, false);
      return await this.#scope(ticket, a, false, (scope) => user(scope, a.principal.accountId));
    } catch (error) {
      return accountError(error);
    }
  }
  async patch(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    raw: unknown,
    key: unknown,
  ): Promise<{ user: User; replayed: boolean }> {
    assertOutsideTransaction();
    try {
      const a = await this.#authority(ticket, headers, true),
        owner = a.principal.accountId;
      const candidate =
        raw &&
        typeof raw === 'object' &&
        !Array.isArray(raw) &&
        'displayName' in raw &&
        typeof raw.displayName === 'string'
          ? { ...raw, displayName: raw.displayName.normalize('NFC') }
          : raw;
      const value = parsed(ProfilePatch, candidate),
        receiptKey = parsed(Secret, key);
      return await this.#scope(ticket, a, true, async (scope) => {
        const tx = scope.transaction,
          at = await grantTime(scope),
          prints = accountPrints(this.input.crypto, owner, 'updateMe', receiptKey, value),
          saved = await readAccountReceipt(
            tx,
            this.input.crypto,
            owner,
            'updateMe',
            receiptKey,
            true,
          );
        if (saved) {
          if (!receiptLive(saved, at)) throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
          receiptMatches(saved, prints);
          if (
            saved.state === 'completed' &&
            saved.response_status === 200 &&
            saved.resource_id === owner
          )
            return { user: await user(scope, owner), replayed: true };
          if (await receiptPending(tx, saved, at))
            throw new AuthServiceError(409, 'OPERATION_IN_PROGRESS', 1);
          throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
        }
        const current = await user(scope, owner);
        if (current.revision !== value.expectedRevision)
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
        const id = await insertAccountReceipt(tx, owner, 'updateMe', prints, at, null);
        const updated = await tx.client.query(
          'UPDATE app.users SET display_name=$3,revision=revision+1,updated_at=$4 WHERE id=$1 AND revision=$2 RETURNING revision::text',
          [owner, value.expectedRevision, value.displayName, at],
        );
        if (updated.rowCount !== 1) throw new AuthServiceError(409, 'REVISION_CONFLICT');
        const result = await user(scope, owner);
        await completeAccountReceipt(
          tx,
          id,
          owner,
          'updateMe',
          result.revision,
          await grantTime(scope),
          null,
        );
        return { user: result, replayed: false };
      });
    } catch (error) {
      return accountError(error);
    }
  }
  async status(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    raw: unknown,
  ): Promise<MutationReceipt> {
    assertOutsideTransaction();
    try {
      const a = await this.#authority(ticket, headers, true),
        value = parsed(OperationStatusInput, raw);
      if (!accountOperations.includes(value.operation))
        throw new AuthServiceError(400, 'INVALID_REQUEST');
      const operation = value.operation as AccountOperation;
      return await this.#scope(ticket, a, true, async (scope) =>
        accountReceiptDto(
          scope.transaction,
          await readAccountReceipt(
            scope.transaction,
            this.input.crypto,
            a.principal.accountId,
            operation,
            value.idempotencyKey,
            false,
          ),
          operation,
          await grantTime(scope),
        ),
      );
    } catch (error) {
      return accountError(error);
    }
  }
  async changePassword(
    ticket: RequestAdmission,
    headers: AuthHeaders,
    raw: unknown,
    key: unknown,
  ): Promise<Acknowledgement> {
    assertOutsideTransaction();
    let pending: { authority: GrantAuthority; receipt: string; finalStarted: boolean } | null =
      null;
    try {
      const a = await this.#authority(ticket, headers, true),
        owner = a.principal.accountId,
        input = parsed(PasswordChangeInput, raw),
        receiptKey = parsed(Secret, key);
      const value = { ...input, newPassword: normalizePassword(input.newPassword, 'new') };
      const original = await this.#scope(ticket, a, true, async (scope) => {
        const at = await grantTime(scope),
          prints = accountPrints(this.input.crypto, owner, 'changePassword', receiptKey, value),
          saved = await readAccountReceipt(
            scope.transaction,
            this.input.crypto,
            owner,
            'changePassword',
            receiptKey,
            true,
          );
        if (saved) {
          if (!receiptLive(saved, at)) throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
          receiptMatches(saved, prints);
          if (saved.state === 'completed' && saved.response_status === 200)
            throw new AuthServiceError(409, 'OPERATION_ALREADY_COMMITTED');
          if (await receiptPending(scope.transaction, saved, at))
            throw new AuthServiceError(409, 'OPERATION_IN_PROGRESS', 1);
          throw new AuthServiceError(409, 'REPLAY_RESULT_UNAVAILABLE');
        }
        const current = await user(scope, owner);
        if (current.revision !== value.expectedRevision)
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
        return current;
      });
      this.input.passwords.validateNew(value.newPassword, original.email);
      const permit = await this.input.grants.prepareUse(
        ticket,
        a.principal.transport,
        headers,
        value.grant,
        { action: 'password_change', accountRevision: value.expectedRevision },
        { receipt: true },
      );
      const snapshot = await this.input.grants.inspectGrant(
        permit,
        async (scope, _target, proof) => {
          const tx = scope.transaction,
            at = await grantTime(scope),
            prints = accountPrints(this.input.crypto, owner, 'changePassword', receiptKey, value),
            saved = await readAccountReceipt(
              tx,
              this.input.crypto,
              owner,
              'changePassword',
              receiptKey,
              true,
            );
          if (saved) {
            receiptMatches(saved, prints);
            if (saved.state === 'completed')
              throw new AuthServiceError(409, 'OPERATION_ALREADY_COMMITTED');
            throw new AuthServiceError(409, 'OPERATION_IN_PROGRESS', 1);
          }
          const credential = (
            await tx.client.query<{ password_phc: string; revision: string }>(
              'SELECT password_phc,revision::text FROM app.password_credentials WHERE user_id=$1',
              [owner],
            )
          ).rows[0];
          if (!credential) throw unavailable();
          const receipt = await insertAccountReceipt(
            tx,
            owner,
            'changePassword',
            prints,
            at,
            proof.id,
          );
          return { credential, receipt, grantId: proof.id };
        },
      );
      pending = { authority: a, receipt: snapshot.receipt, finalStarted: false };
      // Neither verification nor replacement hashing holds any SQL transaction.
      if (
        (
          await this.input.passwords.verifyCurrent(
            value.newPassword,
            snapshot.credential.password_phc,
          )
        ).valid
      )
        throw new AuthServiceError(400, 'INVALID_REQUEST');
      const phc = await this.input.passwords.hashNew(value.newPassword, original.email);
      if (!this.input.admission.isLive(ticket)) throw unavailable();
      pending.finalStarted = true;
      return await this.input.grants.withGrant(permit, async (scope, _target, proof) => {
        const tx = scope.transaction,
          current = await user(scope, owner),
          at = await grantTime(scope);
        if (current.revision !== value.expectedRevision)
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
        const credential = (
          await tx.client.query<{ revision: string; password_phc: string }>(
            'SELECT revision::text,password_phc FROM app.password_credentials WHERE user_id=$1',
            [owner],
          )
        ).rows[0];
        if (
          !credential ||
          credential.revision !== snapshot.credential.revision ||
          credential.password_phc !== snapshot.credential.password_phc ||
          proof.id !== snapshot.grantId
        )
          throw new AuthServiceError(409, 'REVISION_CONFLICT');
        const saved = await readAccountReceipt(
          tx,
          this.input.crypto,
          owner,
          'changePassword',
          receiptKey,
          true,
        );
        if (
          !saved ||
          saved.id !== snapshot.receipt ||
          saved.state !== 'in_progress' ||
          !receiptLive(saved, at)
        )
          throw unavailable();
        receiptMatches(
          saved,
          accountPrints(this.input.crypto, owner, 'changePassword', receiptKey, value),
        );
        const meta = SafeMetadataV1.safeParse(saved.safe_result);
        if (!meta.success || meta.data.correlationId !== proof.id) throw unavailable();
        assertCandidateVerifier(phc, passwordPolicyVersion, blocklistVersion);
        const updated = await tx.client.query(
          `UPDATE app.password_credentials SET password_phc=$3,password_policy_version=$4,blocklist_version=$5,changed_at=$6,updated_at=$6,revision=revision+1 WHERE user_id=$1 AND revision=$2 RETURNING user_id`,
          [owner, snapshot.credential.revision, phc, passwordPolicyVersion, blocklistVersion, at],
        );
        if (updated.rowCount !== 1) throw new AuthServiceError(409, 'REVISION_CONFLICT');
        const changed = await tx.client.query<{ revision: string }>(
          'UPDATE app.users SET security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=$3 WHERE id=$1 AND revision=$2 RETURNING revision::text',
          [owner, value.expectedRevision, at],
        );
        const revision = changed.rows[0]?.revision;
        if (!revision) throw new AuthServiceError(409, 'REVISION_CONFLICT');
        await revokeAccountAuthority(tx, owner, at, 'password_change');
        await cancelAccountProofs(tx, owner, at);
        await completeAccountReceipt(
          tx,
          snapshot.receipt,
          owner,
          'changePassword',
          revision,
          await grantTime(scope),
          proof.id,
        );
        return Acknowledgement.parse({ acknowledged: true });
      });
    } catch (error) {
      // Pre-final computation failure or typed pre-commit refusal is definite.
      // Unknown final commit acknowledgement must use the safe outcome read.
      if (
        pending &&
        (!pending.finalStarted ||
          (error instanceof AuthServiceError && error.status >= 400 && error.status < 500))
      ) {
        const draft = pending;
        await this.#scope(ticket, draft.authority, true, async (scope) => {
          const at = await grantTime(scope);
          await scope.transaction.client.query(
            `UPDATE app.api_idempotency_records SET state='expired',updated_at=$3,revision=revision+1,safe_result=jsonb_set(jsonb_set(safe_result,'{status}','"expired"'),'{reasonCode}','"account_mutation_abandoned"') WHERE id=$1 AND user_id=$2 AND state='in_progress'`,
            [draft.receipt, draft.authority.principal.accountId, at],
          );
        }).catch(() => undefined);
      }
      return accountError(error);
    }
  }
  toJSON(): never {
    throw Error('Account service is not serializable');
  }
}
