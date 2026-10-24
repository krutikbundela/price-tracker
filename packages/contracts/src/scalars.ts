import { z } from 'zod';

export const utf8Length = (value: string): number => new TextEncoder().encode(value).length;
const hasControls = (value: string, includeSpace = false): boolean =>
  Array.from(value).some((char) => {
    const code = char.charCodeAt(0);
    return code < (includeSpace ? 33 : 32) || code === 127;
  });
export const text = (characters: number) =>
  z
    .string()
    .refine(
      (value) =>
        Array.from(value).length <= characters &&
        utf8Length(value) <= characters * 4 &&
        !hasControls(value),
      'Invalid bounded text',
    );
export const Id = z.uuid().refine((value) => value === value.toLowerCase());
// Explicit absolute end of input; canonical numeric parsing never trims line breaks.
const uintPattern = /^(0|[1-9][0-9]*)(?![\s\S])/;
export const UInt = z.string().regex(uintPattern);
export const Revision = UInt.refine(
  (value) =>
    value.length <= 19 &&
    uintPattern.test(value) &&
    BigInt(value) > 0n &&
    BigInt(value) <= 9223372036854775807n,
);
export const MINOR_MAXIMUM = 1000000000000n;
// Refinements may run after a continuable regex failure. Guard conversion explicitly.
export const Minor = UInt.refine(
  (value) => value.length <= 13 && uintPattern.test(value) && BigInt(value) <= MINOR_MAXIMUM,
);
export const Quantity = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,17})(\.[0-9]{1,6})?$/)
  .refine((value) => /[1-9]/.test(value));
export const Instant = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  .refine((value) => {
    const date = new Date(value);
    return Number.isFinite(date.valueOf()) && date.toISOString() === value;
  });
export const Code = z.string().regex(/^[a-z][a-z0-9_]{0,79}$/);
export const VersionKey = z.string().regex(/^[\x21-\x7e]{1,80}$/);
export const Secret = z.string().regex(/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/);
export const Cursor = z
  .string()
  .min(1)
  .refine((value) => utf8Length(value) <= 2048);
// This portable scalar checks syntax; it grants no route, DNS or fetch authority.
export const SafeUrl = z.string().refine((value) => {
  if (utf8Length(value) > 2048 || hasControls(value, true)) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.hash &&
      (!url.port || url.port === '443') &&
      !url.hostname.includes(':') &&
      !/^\d+(\.\d+)*$/.test(url.hostname) &&
      url.hostname !== 'localhost' &&
      !/\.(localhost|local|internal)$/i.test(url.hostname)
    );
  } catch {
    return false;
  }
});
export const Currency = z.literal('INR');
export type Id = z.infer<typeof Id>;
export type Revision = z.infer<typeof Revision>;
export type Minor = z.infer<typeof Minor>;
export type Instant = z.infer<typeof Instant>;
export type UInt = z.infer<typeof UInt>;
export type Quantity = z.infer<typeof Quantity>;
export type Code = z.infer<typeof Code>;
export type VersionKey = z.infer<typeof VersionKey>;
export type Secret = z.infer<typeof Secret>;
export type Cursor = z.infer<typeof Cursor>;
export type SafeUrl = z.infer<typeof SafeUrl>;
export type Currency = z.infer<typeof Currency>;
