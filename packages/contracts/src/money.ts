import { Minor, MINOR_MAXIMUM } from './scalars.js';

export type InrDraftResult =
  | { kind: 'blank' }
  | { kind: 'incomplete' }
  | { kind: 'invalid'; reason: 'format' | 'precision' | 'range' }
  | { kind: 'valid'; minor: string };

const wholeGrammar = /^(?:\d+|[1-9]\d?(?:,\d{2})*,\d{3})$/;
const groupingPrefix = /^[1-9]\d?(?:,\d{2})*,\d{0,2}$/;
const maximumDigits = MINOR_MAXIMUM.toString().length;

// A commit parser for user-entered INR, not a retailer/source extraction rule.
// Never call it to rewrite an active editing buffer on each keystroke.
export function parseInrDraft(raw: string): InrDraftResult {
  let body = raw.trim();
  if (!body) return { kind: 'blank' };
  if (body.startsWith('₹')) body = body.slice(1).trim();
  if (!body || body === '.') return { kind: 'incomplete' };
  const parts = body.split('.');
  const whole = parts[0];
  if (!whole || parts.length > 2) return { kind: 'invalid', reason: 'format' };
  if (!wholeGrammar.test(whole)) {
    return parts.length === 1 && groupingPrefix.test(whole)
      ? { kind: 'incomplete' }
      : { kind: 'invalid', reason: 'format' };
  }
  const fraction = parts[1];
  if (fraction === '') return { kind: 'incomplete' };
  if (fraction !== undefined && !/^\d+$/.test(fraction))
    return { kind: 'invalid', reason: 'format' };
  if (fraction !== undefined && fraction.length > 2)
    return { kind: 'invalid', reason: 'precision' };
  const minor = (whole.replaceAll(',', '') + (fraction ?? '').padEnd(2, '0')).replace(
    /^0+(?=\d)/,
    '',
  );
  // Reject oversized canonical text before Minor's bounded BigInt conversion.
  if (minor.length > maximumDigits || !Minor.safeParse(minor).success)
    return { kind: 'invalid', reason: 'range' };
  return { kind: 'valid', minor };
}

export function formatInrMinor(value: string): string {
  if (typeof value !== 'string' || value.length > maximumDigits)
    throw new RangeError('Invalid minor units');
  const amount = BigInt(Minor.parse(value));
  const whole = (amount / 100n).toString();
  const grouped =
    whole.length > 3
      ? whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + whole.slice(-3)
      : whole;
  return '₹' + grouped + '.' + (amount % 100n).toString().padStart(2, '0');
}
