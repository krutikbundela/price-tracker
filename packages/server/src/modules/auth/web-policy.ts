import { Secret } from '@price-tracker/contracts';
import type { AuthHeaders } from './session-transport.js';

export const webCookieNames = {
  access: '__Host-pt-access',
  renewal: '__Host-pt-renewal',
  preauth: '__Host-pt-preauth',
  context: '__Host-pt-auth-context',
} as const;
export type WebCookies = Partial<Record<keyof typeof webCookieNames, string>>;
export class WebBoundaryError extends Error {
  constructor(
    readonly status: 400 | 403 | 415,
    readonly code:
      | 'INVALID_REQUEST'
      | 'AMBIGUOUS_AUTH'
      | 'ORIGIN_REJECTED'
      | 'CSRF_FAILED'
      | 'UNSUPPORTED_MEDIA_TYPE',
  ) {
    super(code);
  }
}
export function webHeaders(input: AuthHeaders): Map<string, string> {
  const result = new Map<string, string>();
  for (const [name, value] of Object.entries(input)) {
    if (value === undefined) continue;
    const key = name.toLowerCase();
    if (typeof value !== 'string' || result.has(key))
      throw new WebBoundaryError(400, 'INVALID_REQUEST');
    result.set(key, value);
  }
  return result;
}
export function readWebCookies(input: AuthHeaders): WebCookies {
  const headers = webHeaders(input);
  if (headers.has('authorization') || headers.has('x-pt-client'))
    throw new WebBoundaryError(400, 'AMBIGUOUS_AUTH');
  const result: WebCookies = {},
    raw = headers.get('cookie');
  if (raw === undefined) return result;
  if (raw.length > 8192) throw new WebBoundaryError(400, 'INVALID_REQUEST');
  for (const part of raw.split(';')) {
    const at = part.indexOf('='),
      name = part.slice(0, at).trim();
    const entry = Object.entries(webCookieNames).find(([, value]) => value === name);
    if (at < 1 || !entry) continue;
    const key = entry[0] as keyof WebCookies,
      value = part.slice(at + 1).trim();
    if (Object.hasOwn(result, key) || !Secret.safeParse(value).success)
      throw new WebBoundaryError(400, 'INVALID_REQUEST');
    result[key] = value;
  }
  return result;
}
export class WebPolicy {
  readonly origin: string;
  constructor(origin: string) {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password)
      throw new Error('Canonical HTTPS web origin required');
    this.origin = origin;
  }
  validate(input: AuthHeaders, operation: 'bootstrap' | 'unsafe' | 'private_read'): WebCookies {
    const headers = webHeaders(input),
      cookies = readWebCookies(input),
      origin = headers.get('origin'),
      referer = headers.get('referer');
    const sameReferer = () => {
      if (referer === undefined) return false;
      try {
        const url = new URL(referer);
        return url.origin === this.origin && !url.username && !url.password;
      } catch {
        return false;
      }
    };
    if (
      (origin !== undefined && origin !== this.origin) ||
      (referer !== undefined && !sameReferer())
    )
      throw new WebBoundaryError(403, 'ORIGIN_REJECTED');
    const site = headers.get('sec-fetch-site');
    if (operation === 'bootstrap') {
      if (
        headers.get('x-pt-web-request') !== '1' ||
        (site !== undefined ? site !== 'same-origin' : origin !== this.origin && !sameReferer())
      )
        throw new WebBoundaryError(403, 'ORIGIN_REJECTED');
    } else if (operation === 'private_read') {
      // Private reads require the verified access cookie and non-simple owner
      // header at the session boundary. No credentialed CORS is granted.
      if (site !== undefined && site !== 'same-origin')
        throw new WebBoundaryError(403, 'ORIGIN_REJECTED');
    } else {
      if ((origin !== this.origin && !sameReferer()) || site === 'cross-site')
        throw new WebBoundaryError(403, 'ORIGIN_REJECTED');
      if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers.get('content-type') ?? ''))
        throw new WebBoundaryError(415, 'UNSUPPORTED_MEDIA_TYPE');
      if (!Secret.safeParse(headers.get('x-csrf-token')).success)
        throw new WebBoundaryError(403, 'CSRF_FAILED');
    }
    return cookies;
  }
}
export function webCookie(
  name: keyof typeof webCookieNames,
  secret: string,
  deadline: Date,
  serverTime: Date,
): string {
  Secret.parse(secret);
  if (!Number.isFinite(deadline.getTime()) || !Number.isFinite(serverTime.getTime()))
    throw new Error('Cookie deadline unavailable');
  const age = Math.max(0, Math.floor((deadline.getTime() - serverTime.getTime()) / 1000));
  return `${webCookieNames[name]}=${secret}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}; Expires=${deadline.toUTCString()}`;
}
export function clearWebCookie(name: keyof typeof webCookieNames): string {
  return `${webCookieNames[name]}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
