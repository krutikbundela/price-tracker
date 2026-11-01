import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  VerifyEmailInput,
  ProofStatusInput,
  Secret,
  Acknowledgement,
  MutationReceipt,
  ResetPasswordInput,
} from '@price-tracker/contracts';
import { Database, assertOutsideTransaction } from '../../database/connection.js';
import { AuthCrypto } from './crypto.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { RegistrationPolicy } from './registration-policy.js';
import { canonicalEmail, IdentityInputError } from './identity.js';
import { constantDigestEqual } from './keyring.js';
import {
  assertCandidateVerifier,
  passwordPolicyVersion,
  blocklistVersion,
  type PasswordService,
} from './passwords.js';
import { lockAccountFamilies, revokeAccountAuthority } from './account-revocation.js';
import { findFlow, lockChallenge, sameFlow, type ChallengeRow } from './challenge-lookup.js';
import { cancelChallengeMail } from './challenge-publication.js';
import {
  findReceipt,
  receiptBinding,
  proofOperation,
  proofMetadata,
  expireProofWork,
  type ReceiptRow,
  type ProofTransport,
} from './proof-persistence.js';

const contextSchema = z.strictObject({ transport: z.enum(['web', 'native']), receiptKey: Secret });
interface Account {
  id: string;
  email_address: string | null;
  status: string;
  revision: string;
  security_epoch: string;
  pending_expires_at: Date | null;
  verified?: boolean;
  effects_enabled?: boolean;
  credential_revision?: string | null;
}
const accountProjection = `id,email_address,status,revision::text,security_epoch::text,pending_expires_at,
  email_verified_at IS NOT NULL AS verified,external_effects_enabled AS effects_enabled,
  (SELECT c.revision::text FROM app.password_credentials c WHERE c.user_id=app.users.id) AS credential_revision`;
interface Attempt {
  id: string;
  challenge_id: string;
  reservation_state: string;
  account_revision: string;
  security_epoch: string;
  credential_revision: string | null;
  expires_at: Date;
}
export interface ProofPermit {
  readonly proofAdmission: true;
  toJSON(): never;
}
interface Reserved {
  ticket: RequestAdmission;
  challenge: ChallengeRow;
  owner: string;
  attemptId: string;
  receiptId: string;
  operation: string;
  key: { keyId: string; digest: Buffer };
  fingerprint: { keyId: string; digest: Buffer };
  newPassword: string | null;
  email: string;
}
type Failure =
  | Exclude<AdmissionOutcome, { status: 'admitted' }>
  | { status: 'invalid' }
  | { status: 'disabled' }
  | { status: 'conflict' }
  | { status: 'already_committed' }
  | { status: 'in_progress'; retryAfterSeconds: number };
export type ProofReservation = { status: 'reserved'; permit: ProofPermit } | Failure;
export type ProofResult = { status: 'verified'; acknowledgement: Acknowledgement } | Failure;
export type ProofStatusResult =
  { status: 'ok'; receipt: MutationReceipt } | { status: 'unavailable' };
const time = (date: Date): number => {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime()))
    throw new Error('Proof clock unavailable');
  return date.getTime();
};
export function usableProof(
  row: ChallengeRow,
  account: Account | null,
  now: Date,
  purpose: 'registration' | 'password_recovery' = 'registration',
): boolean {
  return (
    account !== null &&
    row.user_id === account.id &&
    row.purpose === purpose &&
    row.state === 'issued' &&
    row.superseded_by_id === null &&
    (purpose === 'registration'
      ? account.status === 'pending_verification' &&
        account.pending_expires_at !== null &&
        time(account.pending_expires_at) > time(now)
      : account.status === 'active' &&
        account.verified === true &&
        account.effects_enabled === true &&
        account.credential_revision !== null &&
        account.credential_revision !== undefined &&
        row.credential_revision === account.credential_revision) &&
    row.security_epoch === account.security_epoch &&
    row.account_revision === account.revision &&
    time(row.issued_at) <= time(now) &&
    time(row.expires_at) > time(now) &&
    row.code_key_id !== null &&
    row.code_digest !== null &&
    (purpose === 'registration'
      ? row.candidate_password_phc !== null &&
        row.password_policy_version !== null &&
        row.blocklist_version !== null
      : row.candidate_password_phc === null &&
        row.password_policy_version === null &&
        row.blocklist_version === null)
  );
}
const unavailable = (): { status: 'unavailable' } => ({ status: 'unavailable' });
const missingReceipt = (operation = 'proof'): MutationReceipt =>
  MutationReceipt.parse({
    operation,
    resourceId: null,
    resourceRevision: null,
    state: 'unavailable',
    originalStatus: null,
    expiresAt: null,
  });

export class EmailProofService {
  #db: Database;
  #crypto: AuthCrypto;
  #admission: AbuseAdmission;
  #policy: RegistrationPolicy | null;
  #purpose: 'registration' | 'password_recovery';
  #passwords: Pick<PasswordService, 'validateNew' | 'hashNew'> | null;
  #permits = new WeakMap<ProofPermit, Reserved>();
  constructor(input: {
    db: Database;
    crypto: AuthCrypto;
    admission: AbuseAdmission;
    policy?: RegistrationPolicy;
    purpose?: 'registration' | 'password_recovery';
    passwords?: Pick<PasswordService, 'validateNew' | 'hashNew'>;
  }) {
    this.#purpose = input.purpose ?? 'registration';
    if (
      input.db.config.role !== 'api' ||
      (this.#purpose === 'registration'
        ? !input.policy?.matches(input.db.config)
        : !input.passwords || input.policy !== undefined)
    )
      throw new Error('Proof composition unavailable');
    this.#db = input.db;
    this.#crypto = input.crypto;
    this.#admission = input.admission;
    this.#policy = input.policy ?? null;
    this.#passwords = input.passwords ?? null;
  }
  async reserve(
    ticket: RequestAdmission,
    input: unknown,
    rawContext: unknown,
  ): Promise<ProofReservation> {
    assertOutsideTransaction();
    if (this.#purpose === 'registration' && !this.#policy?.enabled) return { status: 'disabled' };
    const value =
        this.#purpose === 'registration'
          ? VerifyEmailInput.parse(input)
          : ResetPasswordInput.parse(input),
      context = contextSchema.parse(rawContext);
    let preparedFound: Awaited<ReturnType<typeof findFlow>> | null = null,
      newPassword: string | null = null;
    if (this.#purpose === 'password_recovery') {
      try {
        preparedFound = await findFlow(this.#db, this.#crypto, value.flowHandle);
        const candidate = (
          await this.#db.connection((client) =>
            client.query<{ email_address: string | null }>(
              'SELECT email_address FROM app.users WHERE id=$1',
              [preparedFound?.row?.user_id ?? randomUUID()],
            ),
          )
        ).rows[0];
        if (!this.#passwords || !('newPassword' in value))
          throw Error('Reset composition unavailable');
        // Account-dependent policy failures use the same narrow invalid result
        // as a decoy, never an account-existence or password-strength oracle.
        newPassword = this.#passwords.validateNew(
          value.newPassword,
          candidate?.email_address ?? 'inert-identity@auth.invalid',
        );
      } catch (error) {
        return error instanceof IdentityInputError ? { status: 'invalid' } : unavailable();
      }
    }
    const admission = await this.#admission.operation(ticket, { kind: 'proof' });
    if (admission.status !== 'admitted') return admission;
    try {
      const found = preparedFound ?? (await findFlow(this.#db, this.#crypto, value.flowHandle)),
        snapshot = found.row;
      const owner = snapshot?.user_id ?? randomUUID(),
        challengeId = snapshot?.id ?? randomUUID();
      const operation = proofOperation(this.#purpose, context.transport),
        binding = receiptBinding(owner, operation, context.transport);
      const fingerprintInput = JSON.stringify({
        flowHandle: value.flowHandle,
        code: value.code,
        ...(newPassword !== null ? { newPassword } : {}),
      });
      const keys = this.#crypto.fingerprints('idempotency_key', binding, context.receiptKey),
        fingerprints = this.#crypto.fingerprints(
          'idempotency_fingerprint',
          binding,
          fingerprintInput,
        );
      const key = keys[0],
        fingerprint = fingerprints[0];
      if (!key || !fingerprint) return unavailable();
      const result = await this.#db.transaction<
        | Failure
        | {
            status: 'prepared';
            attemptId: string;
            receiptId: string;
            row: ChallengeRow;
            email: string;
          }
      >(async (tx) => {
        await this.#crypto.lockSelection(tx, [
          'email_flow',
          'email_code',
          'idempotency_key',
          'idempotency_fingerprint',
        ]);
        const account =
          (
            await tx.client.query<Account>(
              'SELECT ' + accountProjection + ' FROM app.users WHERE id=$1 FOR UPDATE',
              [owner],
            )
          ).rows[0] ?? null;
        const row = await lockChallenge(tx, challengeId),
          now = (
            await tx.client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
          ).rows[0]?.now;
        if (!now || !this.#admission.isLive(ticket)) throw new Error('Proof admission unavailable');
        const admittedAt = this.#admission.operationTime(ticket);
        if (!admittedAt || time(now) < time(admittedAt)) throw new Error('Proof clock unavailable');
        // Class S never replays a secret-bearing mutation. A matching narrow
        // receipt may acknowledge its original completed safe outcome instead.
        // Unknown/decoy attempts do the same bounded receipt lookup, using
        // their synthetic owner binding rather than skipping database work.
        const saved = await findReceipt(
          tx,
          this.#crypto,
          owner,
          operation,
          context.transport,
          context.receiptKey,
          true,
        );
        if (
          row?.user_id === owner &&
          row.purpose === this.#purpose &&
          time(row.expires_at) > time(now)
        ) {
          if (
            saved &&
            saved.resource_id === row.id &&
            time(saved.expires_at) === time(row.expires_at) &&
            time(saved.expires_at) > time(now)
          ) {
            const expected = fingerprints.find((p) => p.keyId === saved.fingerprint_key_id);
            if (!expected) throw new Error('Required fingerprint key unavailable');
            if (!constantDigestEqual(expected.digest, saved.request_fingerprint))
              return { status: 'conflict' };
            if (saved.state === 'completed' && saved.response_status === 200)
              return { status: 'already_committed' };
          }
        }
        // Unknown/ineligible flows still take bounded selection/lookup/HMAC work.
        const codes = this.#crypto.fingerprints(
          'email_code',
          {
            ownerId: row?.user_id ?? null,
            recordId: row?.id ?? challengeId,
            securityEpoch: row?.security_epoch ?? null,
            revision: row?.account_revision ?? null,
            transport: null,
            context: this.#purpose,
          },
          value.code,
        );
        if (
          !snapshot ||
          !row ||
          !sameFlow(row, snapshot) ||
          !usableProof(row, account, now, this.#purpose) ||
          !account?.email_address ||
          (this.#purpose === 'registration' &&
            !this.#policy?.allows(canonicalEmail(account.email_address).canonical))
        ) {
          if (row?.state === 'decoy' && time(row.expires_at) > time(now))
            await tx.client.query(
              'UPDATE app.auth_challenges SET attempt_count=LEAST(5,attempt_count+1),revision=revision+1,updated_at=$2 WHERE id=$1',
              [row.id, now],
            );
          return { status: 'invalid' };
        }
        if (row.attempt_count >= 5) return { status: 'invalid' };
        const code = codes.find((alias) => alias.keyId === row.code_key_id);
        if (!code) throw new Error('Required proof key unavailable');
        if (!row.code_digest) throw new Error('Required proof digest unavailable');
        const valid = constantDigestEqual(code.digest, row.code_digest),
          number = row.attempt_count + 1,
          attemptId = randomUUID();
        if (valid) {
          const existing = await findReceipt(
            tx,
            this.#crypto,
            owner,
            operation,
            context.transport,
            context.receiptKey,
            true,
          );
          if (existing) {
            const expected = fingerprints.find(
              (alias) => alias.keyId === existing.fingerprint_key_id,
            );
            if (!expected) throw new Error('Required fingerprint key unavailable');
            if (!constantDigestEqual(expected.digest, existing.request_fingerprint))
              return { status: 'conflict' };
            return existing.state === 'in_progress' && time(existing.expires_at) > time(now)
              ? { status: 'in_progress', retryAfterSeconds: 1 }
              : unavailable();
          }
        }
        await tx.client.query(
          'UPDATE app.auth_challenges SET attempt_count=$2,revision=revision+1,updated_at=$3 WHERE id=$1',
          [row.id, number, now],
        );
        await tx.client.query(
          `INSERT INTO app.auth_proof_attempts(id,challenge_id,attempt_number,reservation_state,account_revision,security_epoch,credential_revision,admitted_at,expires_at)
          VALUES($1,$2,$3,'admitted',$4,$5,$8,$6,$7)`,
          [
            attemptId,
            row.id,
            number,
            account.revision,
            account.security_epoch,
            now,
            row.expires_at,
            this.#purpose === 'password_recovery' ? account.credential_revision : null,
          ],
        );
        if (!valid) {
          await tx.client.query(
            "UPDATE app.auth_proof_attempts SET reservation_state='rejected',completed_at=$2 WHERE id=$1",
            [attemptId, now],
          );
          if (number === 5) {
            await tx.client.query(
              "UPDATE app.auth_challenges SET state='exhausted',code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,revision=revision+1,updated_at=$2 WHERE id=$1",
              [row.id, now],
            );
            await cancelChallengeMail(tx, owner, [row.id], now, 'proof_exhausted');
            await expireProofWork(tx, owner, [row.id], now);
          }
          if (!this.#admission.isLive(ticket)) throw new Error('Proof admission expired');
          return { status: 'invalid' };
        }
        const receiptId = randomUUID();
        await tx.client.query(
          "UPDATE app.auth_proof_attempts SET reservation_state='proof_valid' WHERE id=$1",
          [attemptId],
        );
        await tx.client.query(
          `INSERT INTO app.api_idempotency_records(id,user_id,operation,key_digest,key_id,request_fingerprint,fingerprint_key_id,resource_id,safe_result,expires_at,created_at,updated_at)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
          [
            receiptId,
            owner,
            operation,
            key.digest,
            key.keyId,
            fingerprint.digest,
            fingerprint.keyId,
            row.id,
            JSON.stringify(proofMetadata('in_progress', row.id, attemptId, this.#purpose)),
            row.expires_at,
            now,
          ],
        );
        if (!this.#admission.isLive(ticket)) throw new Error('Proof admission expired');
        return { status: 'prepared', attemptId, receiptId, row, email: account.email_address };
      });
      if (result.status !== 'prepared') return result;
      if (!this.#admission.isLive(ticket)) return unavailable();
      const permit: ProofPermit = Object.freeze({
        proofAdmission: true,
        toJSON(): never {
          throw new Error('Proof reservation is not serializable');
        },
      });
      this.#permits.set(permit, {
        ticket,
        challenge: result.row,
        owner,
        attemptId: result.attemptId,
        receiptId: result.receiptId,
        operation,
        key,
        fingerprint,
        newPassword,
        email: result.email,
      });
      return { status: 'reserved', permit };
    } catch {
      return unavailable();
    }
  }
  async finish(permit: ProofPermit): Promise<ProofResult> {
    assertOutsideTransaction();
    const reserved = this.#permits.get(permit);
    if (!reserved) return { status: 'invalid' };
    this.#permits.delete(permit);
    if (!this.#admission.isLive(reserved.ticket)) return unavailable();
    try {
      let replacement: string | null = null;
      if (this.#purpose === 'password_recovery') {
        if (!this.#passwords || reserved.newPassword === null)
          throw Error('Reset candidate unavailable');
        replacement = await this.#passwords.hashNew(reserved.newPassword, reserved.email);
        if (!this.#admission.isLive(reserved.ticket)) return unavailable();
      }
      const result = await this.#db.transaction<ProofResult>(async (tx) => {
        await this.#crypto.lockSelection(tx, [
          'email_flow',
          'email_code',
          'idempotency_key',
          'idempotency_fingerprint',
        ]);
        const account =
          (
            await tx.client.query<Account>(
              'SELECT ' + accountProjection + ' FROM app.users WHERE id=$1 FOR UPDATE',
              [reserved.owner],
            )
          ).rows[0] ?? null;
        const credential =
          this.#purpose === 'password_recovery'
            ? ((
                await tx.client.query<{ revision: string }>(
                  'SELECT revision::text FROM app.password_credentials WHERE user_id=$1 FOR UPDATE',
                  [reserved.owner],
                )
              ).rows[0] ?? null)
            : null;
        if (this.#purpose === 'password_recovery') await lockAccountFamilies(tx, reserved.owner);
        const row = await lockChallenge(tx, reserved.challenge.id),
          attempt = (
            await tx.client.query<Attempt>(
              'SELECT id,challenge_id,reservation_state,account_revision::text,security_epoch::text,credential_revision::text,expires_at FROM app.auth_proof_attempts WHERE id=$1 FOR UPDATE',
              [reserved.attemptId],
            )
          ).rows[0];
        const receipt = (
          await tx.client.query<ReceiptRow>(
            'SELECT * FROM app.api_idempotency_records WHERE id=$1 AND user_id=$2 FOR UPDATE',
            [reserved.receiptId, reserved.owner],
          )
        ).rows[0];
        const now = (
          await tx.client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
        ).rows[0]?.now;
        if (!now || !this.#admission.isLive(reserved.ticket))
          throw new Error('Proof completion unavailable');
        if (
          !row ||
          !sameFlow(row, reserved.challenge) ||
          !usableProof(row, account, now, this.#purpose) ||
          !account?.email_address ||
          (this.#purpose === 'registration' &&
            !this.#policy?.allows(canonicalEmail(account.email_address).canonical)) ||
          !attempt ||
          attempt.challenge_id !== row.id ||
          attempt.reservation_state !== 'proof_valid' ||
          attempt.account_revision !== account.revision ||
          attempt.security_epoch !== account.security_epoch ||
          (this.#purpose === 'password_recovery' &&
            (!credential ||
              attempt.credential_revision !== credential.revision ||
              row.credential_revision !== credential.revision)) ||
          time(attempt.expires_at) <= time(now) ||
          !receipt ||
          receipt.state !== 'in_progress' ||
          receipt.resource_id !== row.id ||
          receipt.operation !== reserved.operation ||
          receipt.key_id !== reserved.key.keyId ||
          !constantDigestEqual(receipt.key_digest, reserved.key.digest) ||
          receipt.fingerprint_key_id !== reserved.fingerprint.keyId ||
          !constantDigestEqual(receipt.request_fingerprint, reserved.fingerprint.digest) ||
          time(receipt.expires_at) !== time(row.expires_at)
        ) {
          await tx.client.query(
            "UPDATE app.auth_proof_attempts SET reservation_state='expired',completed_at=$3 WHERE id=$1 AND challenge_id=$2 AND reservation_state IN ('admitted','proof_valid')",
            [reserved.attemptId, reserved.challenge.id, now],
          );
          await tx.client.query(
            `UPDATE app.api_idempotency_records SET state='expired',updated_at=$3,revision=revision+1,
            safe_result=jsonb_set(jsonb_set(safe_result,'{reasonCode}','"proof_invalidated"'),'{status}','"expired"')
            WHERE id=$1 AND user_id=$2 AND state='in_progress'`,
            [reserved.receiptId, reserved.owner, now],
          );
          return { status: 'invalid' };
        }
        // Do not reject the fifth valid reservation because count is now five.
        if (this.#purpose === 'registration') {
          if (!row.candidate_password_phc || !row.password_policy_version || !row.blocklist_version)
            throw new Error('Candidate missing');
          assertCandidateVerifier(
            row.candidate_password_phc,
            row.password_policy_version,
            row.blocklist_version,
          );
          await tx.client.query(
            `INSERT INTO app.password_credentials(user_id,password_phc,password_policy_version,blocklist_version,changed_at,created_at,updated_at)
          VALUES($1,$2,$3,$4,$5,$5,$5)`,
            [
              account.id,
              row.candidate_password_phc,
              row.password_policy_version,
              row.blocklist_version,
              now,
            ],
          );
          await tx.client.query(
            `UPDATE app.users SET status='active',email_verified_at=$2,pending_expires_at=NULL,external_effects_enabled=true,
          security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=$2 WHERE id=$1`,
            [account.id, now],
          );
        } else {
          if (!replacement || !credential) throw Error('Reset credential unavailable');
          assertCandidateVerifier(replacement, passwordPolicyVersion, blocklistVersion);
          const installed = await tx.client.query(
            `UPDATE app.password_credentials SET password_phc=$3,password_policy_version=$4,
            blocklist_version=$5,changed_at=$6,updated_at=$6,revision=revision+1 WHERE user_id=$1 AND revision=$2 RETURNING user_id`,
            [
              account.id,
              credential.revision,
              replacement,
              passwordPolicyVersion,
              blocklistVersion,
              now,
            ],
          );
          if (installed.rowCount !== 1) throw Error('Reset credential race');
          await tx.client.query(
            'UPDATE app.users SET security_epoch=security_epoch+1,control_revision=control_revision+1,revision=revision+1,updated_at=$2 WHERE id=$1',
            [account.id, now],
          );
          await revokeAccountAuthority(tx, account.id, now, 'password_reset');
        }
        await tx.client.query(
          "UPDATE app.auth_challenges SET state='consumed',consumed_at=$2,code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,revision=revision+1,updated_at=$2 WHERE id=$1",
          [row.id, now],
        );
        const others = await tx.client.query<{ id: string }>(
          "UPDATE app.auth_challenges SET state='cancelled',code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,revision=revision+1,updated_at=$2 WHERE user_id=$1 AND state='issued' AND id<>$3 RETURNING id",
          [account.id, now, row.id],
        );
        if (others.rows.length > 1) throw new Error('Unbounded challenge cancellation');
        const challenges = [row.id, ...others.rows.map((item) => item.id)];
        await cancelChallengeMail(tx, account.id, challenges, now, 'proof_consumed');
        await expireProofWork(tx, account.id, challenges, now, attempt.id, receipt.id);
        await tx.client.query(
          "UPDATE app.auth_proof_attempts SET reservation_state='committed',completed_at=$2 WHERE id=$1",
          [attempt.id, now],
        );
        await tx.client.query(
          "UPDATE app.api_idempotency_records SET state='completed',response_status=200,safe_result=$2,updated_at=$3,revision=revision+1 WHERE id=$1",
          [
            receipt.id,
            JSON.stringify(proofMetadata('completed', row.id, attempt.id, this.#purpose)),
            now,
          ],
        );
        const completedAt = (
          await tx.client.query<{ at: Date }>(
            "SELECT date_trunc('milliseconds',clock_timestamp()) AS at",
          )
        ).rows[0]?.at;
        if (
          !completedAt ||
          time(completedAt) < time(now) ||
          time(completedAt) >= time(row.expires_at)
        )
          throw Error('Proof completion deadline expired');
        if (!this.#admission.isLive(reserved.ticket)) throw new Error('Proof completion expired');
        return {
          status: 'verified',
          acknowledgement: Acknowledgement.parse({ acknowledged: true }),
        };
      });
      return this.#admission.isLive(reserved.ticket) ? result : unavailable();
    } catch {
      return unavailable();
    }
  }
  async verify(ticket: RequestAdmission, input: unknown, context: unknown): Promise<ProofResult> {
    const reserved = await this.reserve(ticket, input, context);
    return reserved.status === 'reserved' ? this.finish(reserved.permit) : reserved;
  }
  async status(
    ticket: RequestAdmission,
    input: unknown,
    transport: ProofTransport,
  ): Promise<ProofStatusResult> {
    assertOutsideTransaction();
    const value = ProofStatusInput.parse(input);
    z.enum(['web', 'native']).parse(transport);
    if (this.#admission.consumeRead(ticket).status !== 'admitted') return unavailable();
    try {
      const found = await findFlow(this.#db, this.#crypto, value.flowHandle),
        row = found.row;
      if (!row?.user_id || time(row.expires_at) <= time(found.now))
        return { status: 'ok', receipt: missingReceipt() };
      const operation = proofOperation(row.purpose, transport);
      const owner = row.user_id;
      const receipt = await this.#db.transaction(async (tx) => {
        await this.#crypto.lockSelection(tx, ['email_flow', 'idempotency_key']);
        const saved = await findReceipt(
            tx,
            this.#crypto,
            owner,
            operation,
            transport,
            value.receiptKey,
            false,
          ),
          now = (
            await tx.client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
          ).rows[0]?.now;
        if (!now || time(now) < time(found.now) || !this.#admission.isLive(ticket))
          throw new Error('Receipt read unavailable');
        if (
          !saved ||
          saved.resource_id !== row.id ||
          time(saved.expires_at) !== time(row.expires_at) ||
          time(saved.expires_at) <= time(now)
        )
          return missingReceipt();
        if (saved.state === 'completed' && saved.response_status === 200)
          return MutationReceipt.parse({
            operation,
            resourceId: null,
            resourceRevision: null,
            state: 'completed',
            originalStatus: 200,
            expiresAt: saved.expires_at.toISOString(),
          });
        if (saved.state === 'in_progress' && row.state === 'issued')
          return MutationReceipt.parse({
            operation,
            resourceId: null,
            resourceRevision: null,
            state: 'in_progress',
            originalStatus: null,
            expiresAt: saved.expires_at.toISOString(),
          });
        return missingReceipt(operation);
      });
      return this.#admission.isLive(ticket) ? { status: 'ok', receipt } : unavailable();
    } catch {
      return unavailable();
    }
  }
  toJSON(): never {
    throw new Error('Proof service is not serializable');
  }
}
