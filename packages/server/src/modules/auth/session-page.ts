import { z } from 'zod';
import { Id, Instant, Cursor, parseJson } from '@price-tracker/contracts';
import type { AuthCrypto } from './crypto.js';
import { constantDigestEqual } from './keyring.js';
import { AuthServiceError } from './auth-error.js';

const Position = z.strictObject({
  version: z.literal(1),
  operation: z.literal('listSessions'),
  limit: z.int().min(1).max(100),
  cutoff: Instant,
  expires: Instant,
  issued: Instant,
  id: Id,
});
const Envelope = z.strictObject({
  payload: Position,
  key: z.string().min(1).max(80),
  mac: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
const binding = (owner: string) => ({
  ownerId: owner,
  recordId: null,
  securityEpoch: null,
  revision: null,
  transport: null,
  context: 'listSessions:issued_desc:v1',
});
const invalid = () => new AuthServiceError(400, 'CURSOR_INVALID');
export function sessionPageInput(raw: unknown) {
  const shape = z
    .strictObject({
      limit: z
        .string()
        .regex(/^(?:[1-9][0-9]?|100)$/)
        .optional(),
      cursor: z.string().optional(),
    })
    .safeParse(raw);
  if (!shape.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
  if (shape.data.cursor !== undefined && !Cursor.safeParse(shape.data.cursor).success)
    throw invalid();
  return {
    limit: shape.data.limit === undefined ? 50 : Number(shape.data.limit),
    cursor: shape.data.cursor,
  };
}
export function readSessionCursor(
  crypto: AuthCrypto,
  owner: string,
  cursor: string,
  limit: number,
  at: Date,
) {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(cursor)) throw invalid();
    const bytes = Buffer.from(cursor, 'base64url');
    if (bytes.toString('base64url') !== cursor) throw invalid();
    const envelope = Envelope.parse(parseJson(bytes, 1536));
    const p = envelope.payload;
    const expected = crypto
      .fingerprints('api_cursor', binding(owner), JSON.stringify(p))
      .find((v) => v.keyId === envelope.key);
    if (
      !expected ||
      !constantDigestEqual(expected.digest, Buffer.from(envelope.mac, 'base64url')) ||
      p.limit !== limit ||
      Date.parse(p.expires) !== Date.parse(p.cutoff) + 900000 ||
      Date.parse(p.issued) > Date.parse(p.cutoff) ||
      Date.parse(p.cutoff) > at.getTime() ||
      Date.parse(p.expires) <= at.getTime()
    )
      throw invalid();
    return p;
  } catch {
    throw invalid();
  }
}
export function writeSessionCursor(
  crypto: AuthCrypto,
  owner: string,
  payload: z.infer<typeof Position>,
) {
  const p = Position.parse(payload),
    key = crypto.fingerprints('api_cursor', binding(owner), JSON.stringify(p))[0];
  if (!key) throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  return Cursor.parse(
    Buffer.from(
      JSON.stringify({ payload: p, key: key.keyId, mac: key.digest.toString('base64url') }),
    ).toString('base64url'),
  );
}
