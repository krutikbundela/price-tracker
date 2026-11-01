import type { Transaction } from '../../database/connection.js';
import type { EncryptedEnvelope } from './crypto.js';
import { insertOutbox } from '../../jobs/outbox.js';
import { passwordPolicyVersion, blocklistVersion } from './passwords.js';
import { expireProofWork } from './proof-persistence.js';

export interface EmailChallengePublication {
  candidateId: string;
  challengeId: string;
  deliveryId: string;
  messageIdentity: string;
  flowDigest: { keyId: string; digest: Buffer };
  codeDigest: { keyId: string; digest: Buffer };
  expectedEpoch: string;
  expectedRevision: string;
  phc?: string;
  purpose?: 'registration' | 'password_recovery';
  credentialRevision?: string;
  issued: Date;
  expiry: Date;
  now: Date;
  envelope: EncryptedEnvelope;
  expectedPriorId?: string;
}
// Caller owns selection/publication guards, account locks and current eligibility.
export async function publishEmailChallenge(
  transaction: Transaction,
  input: EmailChallengePublication,
): Promise<void> {
  const {
    candidateId,
    challengeId,
    deliveryId,
    messageIdentity,
    flowDigest,
    codeDigest,
    expectedEpoch,
    expectedRevision,
    phc,
    issued,
    expiry,
    now,
    envelope,
  } = input;
  const purpose = input.purpose ?? 'registration';
  if (
    purpose === 'registration'
      ? !phc || input.credentialRevision !== undefined
      : phc !== undefined || !input.credentialRevision
  )
    throw Error('Invalid challenge publication profile');
  const old = await transaction.client.query<{ id: string }>(
    `UPDATE app.auth_challenges SET state='superseded',code_key_id=NULL,code_digest=NULL,
          candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,updated_at=$2,revision=revision+1
          WHERE user_id=$1 AND purpose=$3 AND state='issued' RETURNING id`,
    [candidateId, now, purpose],
  );
  const previous = old.rows.map((row) => row.id);
  if (
    previous.length > 1 ||
    (input.expectedPriorId !== undefined &&
      (previous.length !== 1 || previous[0] !== input.expectedPriorId))
  )
    throw new Error('Inconsistent challenge ownership');
  await cancelChallengeMail(transaction, candidateId, previous, now);
  await expireProofWork(transaction, candidateId, previous, now);
  await transaction.client.query(
    `INSERT INTO app.auth_challenges(id,user_id,flow_key_id,flow_digest,purpose,state,security_epoch,account_revision,
          code_key_id,code_digest,candidate_password_phc,password_policy_version,blocklist_version,issued_at,expires_at,created_at,updated_at,credential_revision)
          VALUES($1,$2,$3,$4,$14,'issued',$5,$6,$7,$8,$9,$10,$11,$12,$13,$12,$12,$15)`,
    [
      challengeId,
      candidateId,
      flowDigest.keyId,
      flowDigest.digest,
      expectedEpoch,
      expectedRevision,
      codeDigest.keyId,
      codeDigest.digest,
      phc ?? null,
      purpose === 'registration' ? passwordPolicyVersion : null,
      purpose === 'registration' ? blocklistVersion : null,
      issued,
      expiry,
      purpose,
      input.credentialRevision ?? null,
    ],
  );
  if (previous.length)
    await transaction.client.query(
      'UPDATE app.auth_challenges SET superseded_by_id=$1 WHERE id=ANY($2::uuid[])',
      [challengeId, previous],
    );
  await transaction.client.query(
    `INSERT INTO app.account_message_deliveries(id,user_id,challenge_id,message_identity,purpose,not_before,expires_at,account_revision,security_epoch,
          payload_crypto_version,payload_key_id,payload_nonce,payload_ciphertext,payload_tag,payload_envelope_revision,created_at,updated_at)
          VALUES($1,$2,$3,$4,$15,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$5,$5)`,
    [
      deliveryId,
      candidateId,
      challengeId,
      messageIdentity,
      issued,
      expiry,
      expectedRevision,
      expectedEpoch,
      envelope.cryptoVersion,
      envelope.keyId,
      envelope.nonce,
      envelope.ciphertext,
      envelope.tag,
      envelope.envelopeRevision,
      purpose,
    ],
  );
  await insertOutbox(transaction, {
    kind: 'account_mail',
    aggregateId: deliveryId,
    deduplicationKey: 'account-mail:' + deliveryId + ':1',
    payload: {
      schemaVersion: 1,
      workKind: 'account_mail',
      recordId: deliveryId,
      revision: '1',
      generation: null,
      continuationReference: null,
    },
    notBefore: issued.toISOString(),
    expiresAt: expiry.toISOString(),
  });
}

// Caller already holds account then challenge locks. Attempts keep their own
// recorded outcomes; cancellation never claims an in-flight SMTP send was undone.
export async function cancelChallengeMail(
  transaction: Transaction,
  owner: string,
  challenges: readonly string[],
  now: Date,
  reason: 'proof_superseded' | 'proof_exhausted' | 'proof_consumed' = 'proof_superseded',
): Promise<void> {
  if (!challenges.length) return;
  await transaction.client.query(
    `UPDATE app.account_message_deliveries SET state='cancelled',terminal_at=$3,last_reason=$4,
    payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,
    claim_generation=claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,revision=revision+1,updated_at=$3
    WHERE user_id=$1 AND challenge_id=ANY($2::uuid[]) AND state IN ('pending','deferred','in_progress','uncertain')`,
    [owner, challenges, now, reason],
  );
  // API can insert/read the outbox, but only the worker mutates it. A queued
  // stable ID conveys no sending authority; its handler must recheck the now
  // cancelled delivery and current challenge before external authorization.
}
