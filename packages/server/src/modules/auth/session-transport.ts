import { Id, Secret } from '@price-tracker/contracts';

export type Transport = 'web' | 'native';
export type AuthHeaders = Readonly<Record<string, string | readonly string[] | undefined>>;
export type AccessPresentation =
  | { status: 'present'; transport: Transport; secret: string }
  | { status: 'invalid' | 'ambiguous' | 'missing' };
const cookies = new Set([
  '__Host-pt-access',
  '__Host-pt-renewal',
  '__Host-pt-preauth',
  '__Host-pt-auth-context',
]);

// Credential selection only. Browser origin/CSRF and coordination admission are
// separate mandatory controls before any unsafe route may invoke a service.
export function accessPresentation(headers: AuthHeaders): AccessPresentation {
  const values = new Map<string, string>();
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    const name = key.toLowerCase();
    if (values.has(name) || typeof value !== 'string') return { status: 'invalid' };
    values.set(name, value);
  }
  const marker = values.get('x-pt-client'),
    bearer = values.get('authorization');
  const appCookies = new Map<string, string>();
  const raw = values.get('cookie');
  if (raw !== undefined) {
    if (raw.length > 8192) return { status: 'invalid' };
    for (const part of raw.split(';')) {
      const index = part.indexOf('='),
        name = part.slice(0, index).trim();
      if (index < 1 || !cookies.has(name)) continue;
      if (appCookies.has(name)) return { status: 'invalid' };
      appCookies.set(name, part.slice(index + 1).trim());
    }
  }
  if (bearer !== undefined && appCookies.size > 0) return { status: 'ambiguous' };
  const browserMetadata = [...values.keys()].some(
    (name) => name === 'origin' || name === 'referer' || name.startsWith('sec-fetch-'),
  );
  if (marker === 'native') {
    if (appCookies.size > 0 || browserMetadata) return { status: 'ambiguous' };
    if (bearer === undefined) return { status: 'missing' };
    if (!bearer.startsWith('Bearer ') || !Secret.safeParse(bearer.slice(7)).success)
      return { status: 'invalid' };
    return { status: 'present', transport: 'native', secret: bearer.slice(7) };
  }
  if (marker !== undefined || bearer !== undefined) return { status: 'ambiguous' };
  const secret = appCookies.get('__Host-pt-access');
  if (secret === undefined) return { status: 'missing' };
  return Secret.safeParse(secret).success
    ? { status: 'present', transport: 'web', secret }
    : { status: 'invalid' };
}

export type AccessScope = 'private' | 'web_bootstrap' | 'native_discovery';
export function accountScope(
  headers: AuthHeaders,
  transport: Transport,
  scope: AccessScope,
): { status: 'ok'; expectedAccountId: string | null } | { status: 'invalid' } {
  if (
    (scope === 'web_bootstrap' && transport === 'web') ||
    (scope === 'native_discovery' && transport === 'native')
  )
    return { status: 'ok', expectedAccountId: null };
  if (scope !== 'private') return { status: 'invalid' };
  const found = Object.entries(headers).filter(
    ([name]) => name.toLowerCase() === 'x-pt-account-id',
  );
  if (found.length !== 1) return { status: 'invalid' };
  const value = found[0]?.[1];
  return Id.safeParse(value).success && typeof value === 'string'
    ? { status: 'ok', expectedAccountId: value }
    : { status: 'invalid' };
}
