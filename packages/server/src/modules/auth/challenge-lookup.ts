import type { Database, Transaction } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import { constantDigestEqual } from './keyring.js';

const binding = Object.freeze({
  ownerId: null,
  recordId: null,
  securityEpoch: null,
  revision: null,
  transport: null,
  context: 'auth_flow_lookup_v1',
});
export function flowFingerprints(crypto: AuthCrypto, handle: string) {
  return crypto.fingerprints('email_flow', binding, handle);
}
export interface ChallengeRow {
  id: string;
  user_id: string | null;
  flow_key_id: string;
  flow_digest: Buffer;
  purpose: 'registration' | 'password_recovery';
  state: string;
  security_epoch: string | null;
  account_revision: string | null;
  credential_revision: string | null;
  code_key_id: string | null;
  code_digest: Buffer | null;
  candidate_password_phc: string | null;
  password_policy_version: string | null;
  blocklist_version: string | null;
  issued_at: Date;
  expires_at: Date;
  attempt_count: number;
  superseded_by_id: string | null;
}
const projection =
  'id,user_id,flow_key_id,flow_digest,purpose,state,security_epoch::text,account_revision::text,credential_revision::text,code_key_id,code_digest,candidate_password_phc,password_policy_version,blocklist_version,issued_at,expires_at,attempt_count,superseded_by_id';
export async function findFlow(
  db: Database,
  crypto: AuthCrypto,
  handle: string,
): Promise<{ row: ChallengeRow | null; now: Date }> {
  const aliases = flowFingerprints(crypto, handle);
  return db.connection(async (client) => {
    const clauses = aliases
      .map((_, index) => `(flow_key_id=$${index * 2 + 1} AND flow_digest=$${index * 2 + 2})`)
      .join(' OR ');
    const rows = await client.query<ChallengeRow>(
      'SELECT ' + projection + ' FROM app.auth_challenges WHERE ' + clauses + ' LIMIT 3',
      aliases.flatMap((alias) => [alias.keyId, alias.digest]),
    );
    if (rows.rows.length > 1) throw new Error('Email flow lookup unavailable');
    const now = (
      await client.query<{ now: Date }>('SELECT clock_timestamp()::timestamptz(3) AS now')
    ).rows[0]?.now;
    if (!now || !Number.isFinite(now.getTime())) throw new Error('Database clock unavailable');
    return { row: rows.rows[0] ?? null, now };
  });
}
/** Account/context locking is the caller's responsibility before this row lock. */
export async function lockChallenge(tx: Transaction, id: string): Promise<ChallengeRow | null> {
  return (
    (
      await tx.client.query<ChallengeRow>(
        'SELECT ' + projection + ' FROM app.auth_challenges WHERE id=$1 FOR UPDATE',
        [id],
      )
    ).rows[0] ?? null
  );
}
export function sameFlow(left: ChallengeRow, right: ChallengeRow): boolean {
  return (
    left.id === right.id &&
    left.user_id === right.user_id &&
    left.purpose === right.purpose &&
    left.flow_key_id === right.flow_key_id &&
    left.issued_at.getTime() === right.issued_at.getTime() &&
    left.expires_at.getTime() === right.expires_at.getTime() &&
    constantDigestEqual(left.flow_digest, right.flow_digest)
  );
}
