import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { Revision, RenewInput, NativeRenewInput } from '@price-tracker/contracts';
import type { z } from 'zod';
import { Database, assertOutsideTransaction, type Transaction } from '../../database/connection.js';
import { AuthCrypto, type PreparedEncryption, type EncryptedEnvelope } from './crypto.js';
import { RenewalReplayBody } from './crypto-body.js';
import { constantDigestEqual, type CryptoPurpose } from './keyring.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { withAuthScope, type AuthScope } from './persistence.js';
import { AuthServiceError } from './auth-error.js';
import { newOpaqueSecret } from './random.js';
import { nativePresentation } from './native-auth.js';
import { WebPolicy, webHeaders, type WebCookies } from './web-policy.js';
import { webCsrfBinding } from './web-proof.js';
import { sessionFingerprints } from './session-tokens.js';
import { revokeSessionFamily } from './sessions.js';
import { replayWindowState } from './renewal-window.js';
import type { Transport, AuthHeaders } from './session-transport.js';
import {
  findRenewal,
  findBrowserRecord,
  renewalClock,
  loadFamily,
  loadRenewal,
  tokenProves,
  operationBinding,
  replayProjection,
  replayEnvelope,
  eraseReplay,
  type RenewalHint,
  type RenewalFamily,
  type RenewalToken,
  type RenewalReplay,
} from './renewal-store.js';

type ReplayBody = z.infer<typeof RenewalReplayBody>;
interface Context {
  hint: RenewalHint;
  secret: string;
  operationId: string;
  transport: Transport;
  headers: AuthHeaders;
  browserId: string | null;
  preauthId: string | null;
}
interface Plan {
  family: RenewalFamily;
  token: RenewalToken;
  epoch: string;
  controlRevision: string;
  issuedAt: Date;
  nextVersion: string;
  operation: { keyId: string; digest: Buffer };
}
interface Candidate {
  plan: Plan;
  body: ReplayBody;
  replayId: string;
  accessId: string;
  renewalId: string;
  prepared: PreparedEncryption;
  started: number;
}
type Decision =
  | { mode: 'denied' | 'unavailable' | 'conflict' }
  | { mode: 'settling'; retryAfterSeconds: number }
  | { mode: 'rotate'; plan: Plan }
  | { mode: 'replay'; row: RenewalReplay; family: RenewalFamily; verifiedBody?: ReplayBody }
  | { mode: 'issued'; body: ReplayBody };
export interface RenewalCredentials extends ReplayBody {
  readonly accountId: string;
  readonly renewalExpiresAt: string;
  readonly replayed: boolean;
  toJSON(): never;
}
const unavailable = () => new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
function admit(outcome: AdmissionOutcome): void {
  if (outcome.status !== 'admitted')
    throw outcome.status === 'limited'
      ? new AuthServiceError(429, 'RATE_LIMITED', outcome.retryAfterSeconds)
      : unavailable();
}
function answer(decision: Exclude<Decision, { mode: 'rotate' | 'replay' | 'issued' }>): never {
  if (decision.mode === 'settling')
    throw new AuthServiceError(409, 'ROTATION_SETTLING', decision.retryAfterSeconds);
  if (decision.mode === 'conflict') throw new AuthServiceError(409, 'ROTATION_CONFLICT');
  if (decision.mode === 'denied') throw new AuthServiceError(401, 'AUTH_REQUIRED');
  throw unavailable();
}
function sameOperation(
  row: RenewalReplay,
  prints: readonly { keyId: string; digest: Buffer }[],
): boolean {
  return prints.some(
    (p) => p.keyId === row.operation_key_id && constantDigestEqual(p.digest, row.operation_digest),
  );
}
function credentials(body: ReplayBody, accountId: string, replayed: boolean): RenewalCredentials {
  return Object.freeze({
    ...body,
    accountId,
    renewalExpiresAt: body.idleExpiresAt,
    replayed,
    toJSON(): never {
      throw new Error('Renewal credentials require explicit transport serialization');
    },
  });
}
/** Network-admitted ticket only: classification derives from the actual renewal
 * verifier, never an account/session body/header. HTTP composition is T007. */
export class RenewalService {
  constructor(
    private readonly db: Database,
    private readonly crypto: AuthCrypto,
    private readonly admission: AbuseAdmission,
  ) {
    if (db.config.role !== 'api') throw new Error('Renewal API role required');
  }
  async renew(
    ticket: RequestAdmission,
    input: { transport: Transport; headers: AuthHeaders; body: unknown },
  ): Promise<RenewalCredentials> {
    assertOutsideTransaction();
    let secret: string | undefined,
      operationId: string,
      cookies: WebCookies = {};
    if (input.transport === 'native') {
      nativePresentation(input.headers, 'public');
      const parsed = NativeRenewInput.safeParse(input.body);
      if (!parsed.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
      secret = parsed.data.renewalSecret;
      operationId = parsed.data.operationId;
    } else if (input.transport === 'web') {
      cookies = new WebPolicy(this.db.config.api.origin).validate(input.headers, 'unsafe');
      const parsed = RenewInput.safeParse(input.body);
      if (!parsed.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
      secret = cookies.renewal;
      operationId = parsed.data.operationId;
    } else throw new AuthServiceError(400, 'INVALID_REQUEST');
    try {
      const hint = secret ? await findRenewal(this.db, this.crypto, input.transport, secret) : null;
      admit(
        await this.admission.classify(ticket, {
          accountId: hint?.user_id ?? null,
          sessionId: hint?.session_id ?? null,
        }),
      );
      if (!hint || !secret) {
        admit(this.admission.consumeRead(ticket));
        throw new AuthServiceError(401, 'AUTH_REQUIRED');
      }
      admit(await this.admission.operation(ticket, { kind: 'renewal' }));
      const context: Context = {
        hint,
        secret,
        operationId,
        transport: input.transport,
        headers: input.headers,
        browserId:
          input.transport === 'web'
            ? await findBrowserRecord(this.db, this.crypto, 'context', cookies.context)
            : null,
        preauthId:
          input.transport === 'web'
            ? await findBrowserRecord(this.db, this.crypto, 'preauth', cookies.preauth)
            : null,
      };
      const initial = await this.#inspect(context, ticket);
      if (initial.mode === 'replay') return await this.#recover(context, ticket, initial);
      if (initial.mode === 'issued') throw unavailable();
      if (initial.mode !== 'rotate') return answer(initial);
      const plan = initial.plan,
        started = performance.now(),
        replayId = randomUUID(),
        accessId = randomUUID(),
        renewalId = randomUUID();
      const lastUse = Math.max(plan.family.last_used_at.getTime(), plan.issuedAt.getTime());
      const idle = new Date(
        Math.min(plan.family.absolute_expires_at.getTime(), lastUse + 7 * 86400000),
      );
      const expiry = new Date(
        Math.min(
          plan.issuedAt.getTime() + 900000,
          idle.getTime(),
          plan.family.absolute_expires_at.getTime(),
        ),
      );
      const body = Object.freeze(
        RenewalReplayBody.parse({
          schemaVersion: 1,
          sessionId: plan.family.id,
          rotationVersion: plan.nextVersion,
          transport: context.transport,
          accessSecret: newOpaqueSecret(),
          renewalSecret: newOpaqueSecret(),
          accessExpiresAt: expiry.toISOString(),
          absoluteExpiresAt: plan.family.absolute_expires_at.toISOString(),
          idleExpiresAt: idle.toISOString(),
        }),
      );
      const prepared = await this.crypto.prepare(
        {
          purpose: 'renewal_replay',
          ownerId: hint.user_id,
          recordId: replayId,
          envelopeRevision: '1',
        },
        body,
      );
      const result = await this.#inspect(context, ticket, {
        plan,
        body,
        replayId,
        accessId,
        renewalId,
        prepared,
        started,
      });
      if (result.mode === 'issued') return credentials(result.body, hint.user_id, false);
      if (result.mode === 'replay') return await this.#recover(context, ticket, result);
      if (result.mode === 'rotate') throw unavailable();
      return answer(result);
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw unavailable();
    }
  }
  async #inspect(
    context: Context,
    ticket: RequestAdmission,
    candidate?: Candidate,
    verify?: { id: string; body: ReplayBody },
  ): Promise<Decision> {
    let preauth: {
      id: string;
      csrf_revision: string;
      expires_at: Date;
      consumed_at: Date | null;
    } | null = null;
    let envelope: EncryptedEnvelope | null = null;
    const purposes: CryptoPurpose[] = [
      'session_access',
      'session_renewal',
      'renewal_operation',
      'renewal_replay',
      ...(context.transport === 'web'
        ? (['browser_context', 'preauth_context', 'csrf'] as const)
        : []),
    ];
    return withAuthScope(
      this.db,
      {
        browserContextId: context.browserId,
        accountIds: [context.hint.user_id],
        lockCrypto: async (tx) => {
          if (context.preauthId)
            preauth =
              (
                await tx.client.query<typeof preauth & object>(
                  'SELECT id,csrf_revision::text,expires_at,consumed_at FROM app.preauth_contexts WHERE id=$1 FOR UPDATE',
                  [context.preauthId],
                )
              ).rows[0] ?? null;
          await this.crypto.lockSelection(tx, purposes);
          if (candidate) envelope = await candidate.prepared.fieldsForWrite(tx);
        },
      },
      async (scope) => {
        const tx = scope.transaction,
          account = scope.accounts.find((a) => a.id === context.hint.user_id);
        const family = await loadFamily(tx, context.hint),
          token = await loadRenewal(tx, context.hint),
          now = await renewalClock(tx);
        if (!this.admission.isLive(ticket)) return { mode: 'unavailable' };
        if (
          !account ||
          account.status !== 'active' ||
          !family ||
          family.state !== 'active' ||
          family.transport !== context.transport ||
          family.security_epoch !== account.securityEpoch ||
          family.absolute_expires_at <= now ||
          family.idle_expires_at <= now ||
          !token ||
          token.kind !== 'renewal' ||
          token.transport !== context.transport ||
          !tokenProves(this.crypto, token, context.secret)
        )
          return { mode: 'denied' };
        if (context.transport === 'native' && family.browser_context_id !== null)
          return { mode: 'denied' };
        if (
          context.transport === 'web' &&
          !(await this.#webProof(scope, context, family, preauth, now))
        )
          return { mode: 'denied' };
        const prints = this.crypto.fingerprints(
          'renewal_operation',
          operationBinding(account.id, family.id, account.securityEpoch, context.transport),
          context.operationId,
        );
        if (token.state === 'consumed') {
          const rows = (
            await tx.client.query<RenewalReplay>(
              `SELECT ${replayProjection} FROM app.session_rotation_replays
          WHERE session_id=$1 AND user_id=$2 AND old_renewal_token_id=$3 FOR UPDATE`,
              [family.id, account.id, token.id],
            )
          ).rows;
          if (
            rows.length !== 1 ||
            !rows[0] ||
            !token.consumed_operation_digest ||
            !constantDigestEqual(token.consumed_operation_digest, rows[0].operation_digest)
          )
            return { mode: 'unavailable' };
          const row = rows[0];
          const window = replayWindowState(row, now);
          if (window === 'invalid') return { mode: 'unavailable' };
          if (window === 'expired') {
            // Return after COMMIT, so the rejection cannot roll back revocation.
            await revokeSessionFamily(tx, family.id, 'renewal_reuse', now);
            return { mode: 'denied' };
          }
          if (row.rotation_version !== family.rotation_version || !sameOperation(row, prints))
            return { mode: 'conflict' };
          if (!replayEnvelope(row)) return { mode: 'unavailable' };
          return this.#verifiedReplay(scope, context, family, token, row, preauth, verify);
        }
        if (
          token.state !== 'current' ||
          token.rotation_version !== family.rotation_version ||
          token.issued_at > now ||
          token.expires_at <= now
        )
          return { mode: 'denied' };
        const existing = (
          await tx.client.query<RenewalReplay>(
            `SELECT ${replayProjection} FROM app.session_rotation_replays
        WHERE session_id=$1 AND user_id=$2 AND (operation_key_id,operation_digest) IN
          (SELECT * FROM unnest($3::text[],$4::bytea[])) FOR UPDATE`,
            [family.id, account.id, prints.map((p) => p.keyId), prints.map((p) => p.digest)],
          )
        ).rows;
        if (existing.length > 1) return { mode: 'unavailable' };
        if (existing[0]) {
          const row = existing[0];
          const window = replayWindowState(row, now);
          if (window === 'invalid') return { mode: 'unavailable' };
          if (window === 'expired') {
            await eraseReplay(tx, row.id);
            return { mode: 'conflict' };
          }
          if (
            row.replacement_renewal_token_id !== token.id ||
            row.rotation_version !== family.rotation_version
          )
            return { mode: 'conflict' };
          if (!replayEnvelope(row)) return { mode: 'unavailable' };
          return this.#verifiedReplay(scope, context, family, token, row, preauth, verify);
        }
        if (family.settling_until && family.settling_until > now)
          return {
            mode: 'settling',
            retryAfterSeconds: Math.max(
              1,
              Math.min(60, Math.ceil((family.settling_until.getTime() - now.getTime()) / 1000)),
            ),
          };
        if (family.last_used_at > now) return { mode: 'unavailable' };
        // Removing expired ciphertext is privacy cleanup, never new authority.
        await tx.client.query(
          `UPDATE app.session_rotation_replays SET payload_crypto_version=NULL,payload_key_id=NULL,
        payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL
        WHERE session_id=$1 AND replay_expires_at<=$2 AND payload_ciphertext IS NOT NULL`,
          [family.id, now],
        );
        const operation = prints[0];
        if (!operation) return { mode: 'unavailable' };
        const plan: Plan = {
          family,
          token,
          epoch: account.securityEpoch,
          controlRevision: account.controlRevision,
          issuedAt: now,
          nextVersion: Revision.parse((BigInt(family.rotation_version) + 1n).toString()),
          operation,
        };
        if (!candidate) return { mode: 'rotate', plan };
        const expected = candidate.plan,
          elapsed = now.getTime() - expected.issuedAt.getTime();
        if (
          !envelope ||
          expected.family.revision !== family.revision ||
          expected.family.rotation_version !== family.rotation_version ||
          expected.epoch !== account.securityEpoch ||
          expected.controlRevision !== account.controlRevision ||
          expected.token.id !== token.id ||
          expected.operation.keyId !== operation.keyId ||
          !constantDigestEqual(expected.operation.digest, operation.digest) ||
          elapsed < 0 ||
          elapsed > 2000 ||
          performance.now() - candidate.started > 2000 ||
          Date.parse(candidate.body.accessExpiresAt) <= now.getTime()
        )
          return { mode: 'unavailable' };
        await this.#publish(tx, context, candidate, envelope, now);
        if (
          context.transport === 'web' &&
          !(await this.#webProof(scope, context, family, preauth, await renewalClock(tx)))
        )
          throw new AuthServiceError(401, 'AUTH_REQUIRED');
        return { mode: 'issued', body: candidate.body };
      },
    );
  }
  async #webProof(
    scope: AuthScope,
    context: Context,
    family: RenewalFamily,
    preauth: {
      id: string;
      csrf_revision: string;
      expires_at: Date;
      consumed_at: Date | null;
    } | null,
    now: Date,
  ): Promise<boolean> {
    if (
      !scope.browser ||
      family.browser_context_id !== scope.browser.id ||
      scope.browser.currentSessionId !== family.id ||
      scope.browser.currentUserId !== family.user_id
    )
      return false;
    const live = await scope.transaction.client.query(
      'SELECT id FROM app.browser_auth_contexts WHERE id=$1 AND proof_erased_at IS NULL AND expires_at>$2',
      [scope.browser.id, now],
    );
    if (!live.rowCount) return false;
    const csrf = webHeaders(context.headers).get('x-csrf-token');
    if (!csrf) return false;
    const bytes = Buffer.from(csrf, 'base64url');
    const current = this.crypto.fingerprints(
      'csrf',
      webCsrfBinding({
        kind: 'session',
        id: family.id,
        ownerId: family.user_id,
        epoch: family.security_epoch,
        revision: family.csrf_revision,
      }),
      'synchronizer_v1',
    );
    if (current.some((p) => constantDigestEqual(p.digest, bytes))) return true;
    const anonymous =
      !!preauth &&
      preauth.consumed_at === null &&
      preauth.expires_at > now &&
      this.crypto
        .fingerprints(
          'csrf',
          webCsrfBinding({ kind: 'preauth', id: preauth.id, revision: preauth.csrf_revision }),
          'synchronizer_v1',
        )
        .some((p) => constantDigestEqual(p.digest, bytes));
    if (!anonymous) throw new AuthServiceError(403, 'CSRF_FAILED');
    return true;
  }
  async #publish(
    tx: Transaction,
    context: Context,
    c: Candidate,
    envelope: EncryptedEnvelope,
    committedAt: Date,
  ): Promise<void> {
    const body = c.body,
      version = body.rotationVersion,
      replayExpiry = new Date(committedAt.getTime() + 60000);
    const consumed = await tx.client.query(
      `UPDATE app.session_tokens SET state='consumed',consumed_at=$2,
      consumed_operation_digest=$3 WHERE id=$1 AND state='current' RETURNING id`,
      [context.hint.id, committedAt, c.plan.operation.digest],
    );
    if (consumed.rowCount !== 1) throw unavailable();
    await tx.client.query(
      `UPDATE app.session_tokens SET state='revoked',revoked_at=$2
      WHERE session_id=$1 AND kind='access' AND state='current'`,
      [context.hint.session_id, committedAt],
    );
    for (const [id, kind, secret, expiresAt] of [
      [c.accessId, 'access', body.accessSecret, body.accessExpiresAt],
      [c.renewalId, 'renewal', body.renewalSecret, body.idleExpiresAt],
    ] as const) {
      const fp = sessionFingerprints(this.crypto, kind, context.transport, secret)[0];
      if (!fp) throw unavailable();
      await tx.client.query(
        `INSERT INTO app.session_tokens(id,user_id,session_id,kind,transport,digest_key_id,token_digest,
        rotation_version,state,issued_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'current',$9,$10)`,
        [
          id,
          context.hint.user_id,
          context.hint.session_id,
          kind,
          context.transport,
          fp.keyId,
          fp.digest,
          version,
          c.plan.issuedAt,
          new Date(expiresAt),
        ],
      );
    }
    await tx.client.query(
      `INSERT INTO app.session_rotation_replays(id,user_id,session_id,rotation_version,operation_digest,
      operation_key_id,old_renewal_token_id,replacement_access_token_id,replacement_renewal_token_id,committed_at,replay_expires_at,
      payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        c.replayId,
        context.hint.user_id,
        context.hint.session_id,
        version,
        c.plan.operation.digest,
        c.plan.operation.keyId,
        context.hint.id,
        c.accessId,
        c.renewalId,
        committedAt,
        replayExpiry,
        envelope.cryptoVersion,
        envelope.keyId,
        envelope.nonce,
        envelope.ciphertext,
        envelope.tag,
        envelope.envelopeRevision,
      ],
    );
    const advanced = await tx.client.query(
      `UPDATE app.sessions SET rotation_version=$2,settling_until=$3,
      last_used_at=$4,idle_expires_at=$5,updated_at=$6,revision=revision+1 WHERE id=$1 AND revision=$7
      AND state='active' AND idle_expires_at>clock_timestamp() AND absolute_expires_at>clock_timestamp() RETURNING id`,
      [
        context.hint.session_id,
        version,
        replayExpiry,
        c.plan.issuedAt,
        new Date(body.idleExpiresAt),
        committedAt,
        c.plan.family.revision,
      ],
    );
    if (advanced.rowCount !== 1) throw unavailable();
  }
  async #verifiedReplay(
    scope: AuthScope,
    context: Context,
    family: RenewalFamily,
    token: RenewalToken,
    row: RenewalReplay,
    preauth: {
      id: string;
      csrf_revision: string;
      expires_at: Date;
      consumed_at: Date | null;
    } | null,
    verify?: { id: string; body: ReplayBody },
  ): Promise<Decision> {
    if (!verify) return { mode: 'replay', row, family };
    const body = verify.body,
      tx = scope.transaction;
    if (
      verify.id !== row.id ||
      body.sessionId !== family.id ||
      body.transport !== context.transport ||
      body.rotationVersion !== family.rotation_version ||
      body.absoluteExpiresAt !== family.absolute_expires_at.toISOString()
    )
      return { mode: 'unavailable' };
    for (const [id, kind, secret, expiry] of [
      [row.replacement_access_token_id, 'access', body.accessSecret, body.accessExpiresAt],
      [row.replacement_renewal_token_id, 'renewal', body.renewalSecret, body.idleExpiresAt],
    ] as const) {
      const current = (
        await tx.client.query<{ digest_key_id: string; token_digest: Buffer; expires_at: Date }>(
          "SELECT digest_key_id,token_digest,expires_at FROM app.session_tokens WHERE id=$1 AND user_id=$2 AND session_id=$3 AND kind=$4 AND transport=$5 AND state='current' AND rotation_version=$6 FOR SHARE",
          [id, context.hint.user_id, family.id, kind, context.transport, body.rotationVersion],
        )
      ).rows[0];
      if (
        !current ||
        current.expires_at.toISOString() !== expiry ||
        !sessionFingerprints(this.crypto, kind, context.transport, secret).some(
          (p) =>
            p.keyId === current.digest_key_id &&
            constantDigestEqual(p.digest, current.token_digest),
        )
      )
        return { mode: 'unavailable' };
    }
    const at = await renewalClock(tx);
    if (context.transport === 'web' && !(await this.#webProof(scope, context, family, preauth, at)))
      return { mode: 'denied' };
    if (family.idle_expires_at <= at || family.absolute_expires_at <= at) return { mode: 'denied' };
    const window = replayWindowState(row, at);
    if (window === 'invalid') return { mode: 'unavailable' };
    if (window === 'expired') {
      if (token.state === 'consumed') {
        await revokeSessionFamily(tx, family.id, 'renewal_reuse', at);
        return { mode: 'denied' };
      }
      await eraseReplay(tx, row.id);
      return { mode: 'conflict' };
    }
    if (
      Date.parse(body.accessExpiresAt) <= at.getTime() ||
      Date.parse(body.idleExpiresAt) <= at.getTime()
    )
      return { mode: 'denied' };
    return { mode: 'replay', row, family, verifiedBody: body };
  }
  async #recover(
    context: Context,
    ticket: RequestAdmission,
    decision: Extract<Decision, { mode: 'replay' }>,
  ): Promise<RenewalCredentials> {
    const envelope = replayEnvelope(decision.row);
    if (!envelope) throw unavailable();
    const body = RenewalReplayBody.parse(
      await this.crypto.open(
        {
          purpose: 'renewal_replay',
          ownerId: context.hint.user_id,
          recordId: decision.row.id,
          envelopeRevision: envelope.envelopeRevision,
        },
        envelope,
      ),
    );
    // Decrypt outside locks, then verify every current authority, CSRF/window and
    // both replacement digests in the same final ordered transaction.
    const current = await this.#inspect(context, ticket, undefined, { id: decision.row.id, body });
    if (current.mode !== 'replay') {
      if (current.mode === 'rotate' || current.mode === 'issued') throw unavailable();
      return answer(current);
    }
    if (!current.verifiedBody) throw unavailable();
    return credentials(current.verifiedBody, context.hint.user_id, true);
  }
  toJSON(): never {
    throw new Error('Renewal service is not serializable');
  }
}
