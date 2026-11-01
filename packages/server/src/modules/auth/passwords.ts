import { createHash, randomBytes } from 'node:crypto';
import { open } from 'node:fs/promises';
import { TextDecoder } from 'node:util';
import { hash, verify, argon2id } from 'argon2';
import { HashAdmission } from './hash-admission.js';
import { assertOutsideTransaction } from '../../database/connection.js';
import { canonicalEmail, normalizePassword, IdentityInputError } from './identity.js';

export const passwordPolicyVersion = 'password-nfc-v1';
export const blocklistVersion = 'seclists-10k-c5a0b8c79469';
const blocklistHash = '68782d6a4a19a4768d5f15dd66bd534e7a33055cc755411e33f16d18c50fdcce';
const profile = {
  type: argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
  hashLength: 32,
  version: 0x13,
} as const;

export class PasswordBlocklist {
  #values: Set<string>;
  private constructor(values: readonly string[]) {
    this.#values = new Set(values.map((value) => value.normalize('NFC').toLowerCase()));
  }
  static async load(file: URL | string): Promise<PasswordBlocklist> {
    const handle = await open(file, 'r');
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size > 262144) throw new Error('Password blocklist unavailable');
      const buffer = Buffer.alloc(262145);
      let used = 0;
      while (used < buffer.length) {
        const { bytesRead } = await handle.read(buffer, used, buffer.length - used, null);
        if (!bytesRead) break;
        used += bytesRead;
      }
      const bytes = buffer.subarray(0, used);
      if (used > 262144 || createHash('sha256').update(bytes).digest('hex') !== blocklistHash)
        throw new Error('Password blocklist unavailable');
      const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split('\n');
      if (lines.pop() !== '' || lines.length !== 10001 || lines.some((line) => !line))
        throw new Error('Password blocklist unavailable');
      return new PasswordBlocklist(lines);
    } finally {
      await handle.close();
    }
  }
  rejects(normalized: string, email: string): boolean {
    const value = normalized.toLowerCase();
    if (this.#values.has(value)) return true;
    const canonical = canonicalEmail(email).canonical,
      local = canonical.split('@')[0];
    if (!local) throw new Error('Account identity unavailable');
    for (const base of [canonical, local, 'pricetracker', 'price tracker', 'price-tracker'])
      for (const candidate of [
        base,
        base + base,
        ...['1', '123', '1234', '!', '123!'].map((suffix) => base + suffix),
      ])
        if (value === candidate) return true;
    return false;
  }
}
interface Parameters {
  memory: number;
  iterations: number;
  parallelism: number;
}
function parameters(phc: string): Parameters {
  if (phc.length > 512) throw new Error('Stored password verifier unavailable');
  const match = /^\$argon2id\$v=19\$([a-z0-9=,]+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(phc);
  if (!match) throw new Error('Stored password verifier unavailable');
  const entries = (match[1] ?? '').split(',').map((value) => value.split('='));
  const costs = new Map<string, number>();
  for (const [key, value, ...extra] of entries) {
    if (
      !key ||
      !['m', 't', 'p'].includes(key) ||
      !value ||
      !/^[1-9][0-9]{0,5}$/.test(value) ||
      extra.length ||
      costs.has(key)
    )
      throw new Error('Stored password verifier unavailable');
    costs.set(key, Number(value));
  }
  if (costs.size !== 3) throw new Error('Stored password verifier unavailable');
  const memory = costs.get('m') ?? 0,
    iterations = costs.get('t') ?? 0,
    parallelism = costs.get('p') ?? 0;
  const salt = match[2] ?? '',
    digest = match[3] ?? '';
  const saltBytes = Buffer.from(salt, 'base64'),
    digestBytes = Buffer.from(digest, 'base64');
  if (
    memory < 19456 ||
    memory > 65536 ||
    iterations < 2 ||
    iterations > 3 ||
    parallelism !== 1 ||
    saltBytes.length < 16 ||
    saltBytes.length > 64 ||
    digestBytes.length !== 32 ||
    saltBytes.toString('base64').replace(/=+$/, '') !== salt ||
    digestBytes.toString('base64').replace(/=+$/, '') !== digest
  )
    throw new Error('Stored password verifier unavailable');
  return { memory, iterations, parallelism };
}
export class PasswordService {
  #admission = new HashAdmission();
  constructor(private readonly blocklist: PasswordBlocklist) {
    if (!(blocklist instanceof PasswordBlocklist))
      throw new Error('Password blocklist unavailable');
  }
  async hashNew(input: unknown, email: string): Promise<string> {
    assertOutsideTransaction();
    const normalized = this.validateNew(input, email);
    return this.#admission.run(() => hash(normalized, { ...profile, salt: randomBytes(16) }));
  }
  /** Pure policy validation before a proof attempt; no hash or database work. */
  validateNew(input: unknown, email: string): string {
    assertOutsideTransaction();
    const normalized = normalizePassword(input, 'new');
    if (this.blocklist.rejects(normalized, email)) throw new IdentityInputError('password_weak');
    return normalized;
  }
  async verifyCurrent(
    input: unknown,
    phc: string,
  ): Promise<{ valid: boolean; needsRehash: boolean }> {
    assertOutsideTransaction();
    const normalized = normalizePassword(input, 'current'),
      cost = parameters(phc);
    const valid = await this.#admission.run(() => verify(phc, normalized));
    return {
      valid,
      needsRehash:
        valid &&
        (cost.memory !== profile.memoryCost ||
          cost.iterations !== profile.timeCost ||
          cost.parallelism !== profile.parallelism),
    };
  }
  /** Upgrade a verified legacy credential without imposing new-password policy. */
  async rehashCurrent(input: unknown): Promise<string> {
    assertOutsideTransaction();
    const normalized = normalizePassword(input, 'current');
    return this.#admission.run(() => hash(normalized, { ...profile, salt: randomBytes(16) }));
  }
  close() {
    this.#admission.close();
  }
}

// Cheap PHC/profile validation only; no native hashing while SQL locks are held.
export function assertCandidateVerifier(phc: string, policy: string, corpus: string): void {
  const cost = parameters(phc);
  if (
    policy !== passwordPolicyVersion ||
    corpus !== blocklistVersion ||
    cost.memory !== profile.memoryCost ||
    cost.iterations !== profile.timeCost ||
    cost.parallelism !== profile.parallelism
  )
    throw new Error('Candidate verifier unavailable');
}
