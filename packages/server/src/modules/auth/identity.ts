import { isIP } from 'node:net';
import { domainToASCII, domainToUnicode } from 'node:url';

export class IdentityInputError extends Error {
  constructor(readonly reason: 'email_invalid' | 'password_invalid' | 'password_weak') {
    super(reason);
  }
}
export function canonicalEmail(input: unknown): {
  address: string;
  canonical: string;
  version: 'email-ascii-v1';
} {
  if (typeof input !== 'string' || input.length > 1024)
    throw new IdentityInputError('email_invalid');
  const asciiSpace = (code: number) => code === 32 || (code >= 9 && code <= 13);
  let start = 0,
    end = input.length;
  while (start < end && asciiSpace(input.charCodeAt(start))) start++;
  while (end > start && asciiSpace(input.charCodeAt(end - 1))) end--;
  const address = input.slice(start, end);
  if (address.length > 254 || !/^[\x21-\x7e]+$/.test(address))
    throw new IdentityInputError('email_invalid');
  const parts = address.split('@');
  if (parts.length !== 2) throw new IdentityInputError('email_invalid');
  const [local, domain] = parts;
  if (!local || !domain || local.length > 64 || domain.length > 253 || isIP(domain) !== 0)
    throw new IdentityInputError('email_invalid');
  const atoms = local.split('.');
  if (atoms.some((atom) => !atom || !/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+$/.test(atom)))
    throw new IdentityInputError('email_invalid');
  const labels = domain.split('.');
  const asciiDomain = domainToASCII(domain);
  if (!asciiDomain || asciiDomain !== domain.toLowerCase() || isIP(asciiDomain) !== 0)
    throw new IdentityInputError('email_invalid');
  if (
    labels.some(
      (label) =>
        label.length < 1 || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label),
    )
  )
    throw new IdentityInputError('email_invalid');
  for (const label of labels) {
    if (!label.toLowerCase().startsWith('xn--')) continue;
    const unicode = domainToUnicode(label);
    if (
      !unicode ||
      unicode === label.toLowerCase() ||
      /[\p{C}\p{Z}]/u.test(unicode) ||
      domainToASCII(unicode) !== label.toLowerCase()
    )
      throw new IdentityInputError('email_invalid');
  }
  return { address, canonical: address.toLowerCase(), version: 'email-ascii-v1' };
}

export function normalizePassword(input: unknown, mode: 'new' | 'current'): string {
  // Bound the raw allocation too; valid normalized input never needs a huge
  // request. No password substring, trim, case fold or truncation is performed.
  if (typeof input !== 'string' || input.length > 2048)
    throw new IdentityInputError('password_invalid');
  for (const scalar of input) {
    const code = scalar.codePointAt(0);
    if (code !== undefined && code >= 0xd800 && code <= 0xdfff)
      throw new IdentityInputError('password_invalid');
  }
  const normalized = input.normalize('NFC');
  if (/[\p{C}\p{Zl}\p{Zp}]/u.test(normalized)) throw new IdentityInputError('password_invalid');
  const length = [...normalized].length;
  if (
    length < (mode === 'new' ? 15 : 1) ||
    length > 128 ||
    Buffer.byteLength(normalized, 'utf8') > 512
  )
    throw new IdentityInputError('password_invalid');
  return normalized;
}
