// P00-only prototype. No retailer is registered or approved by these types.
import { isIP } from 'node:net';

export class GuardError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code); // Diagnostics never contain raw input, URLs or provider text.
    this.name = 'GuardError';
    this.code = code;
  }
}

export const ADDRESS_POLICY_REVISION = 'iana-2025-10-09-reviewed-2026-10-08';
export const CEILINGS = Object.freeze({
  totalMs: 30_000, connectMs: 5_000, headersMs: 10_000, idleMs: 5_000,
  redirects: 3, requests: 8, compressedBytes: 2 * 1024 * 1024,
  decodedBytes: 8 * 1024 * 1024, aggregateBytes: 16 * 1024 * 1024,
  parseMs: 2_000,
});
export type Limits = { [Key in keyof typeof CEILINGS]: number };
export type Route = {
  id: string;
  approvalRevision: string;
  permission: 'permitted';
  expiresAt: string;
  hosts: string[];
  paths: string[];
  queryKeys: string[];
  contentTypes: string[];
  blockedNetworks: string[];
  deploymentNetworksReviewed: boolean;
  providerLimitsReviewed: boolean;
  // Transport prototype supports anonymous JSON API samples only. Page/robots,
  // credentials, rendering and provider sends require separately reviewed tools.
  kind: 'anonymous-json-api';
  limits: Limits;
};
export type Scope = {
  liveEnabled: boolean;
  targetConfirmed: boolean;
  role: 'source-validation';
  action: 'source-sample';
  route: Route;
};

const v4Denied = [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8',
  '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24',
  '192.31.196.0/24', '192.52.193.0/24', '192.88.99.0/24',
  '192.168.0.0/16', '192.175.48.0/24', '198.18.0.0/15',
  '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4',
];
const v6Denied = ['2001::/23', '2001:db8::/32', '2002::/16',
  '2620:4f:8000::/48', '3fff::/20'];

// Node's maintained parser rejects malformed addresses before exact CIDR arithmetic.
function addressNumber(input: string): { family: 4 | 6; value: bigint } {
  const family = isIP(input);
  if (family === 4) {
    return { family: 4, value: input.split('.').reduce((n, octet) => (n << 8n) | BigInt(octet), 0n) };
  }
  if (family !== 6 || input.includes('%')) throw new GuardError('INVALID_ADDRESS');
  const canonical = new URL(`http://[${input}]/`).hostname.slice(1, -1);
  const halves = canonical.split('::');
  const left = (halves[0] ?? '').split(':').filter(Boolean);
  const right = (halves[1] ?? '').split(':').filter(Boolean);
  const words = halves.length === 2 ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
  const value = words.reduce((n, word) => (n << 16n) | BigInt(`0x${word}`), 0n);
  // Canonicalize mapped peers and DNS answers into the embedded IPv4 family.
  if ((value >> 32n) === 0xffffn) return { family: 4, value: value & 0xffffffffn };
  return { family: 6, value };
}

export function inNetwork(address: string, cidr: string): boolean {
  const [base, width] = cidr.split('/');
  if (!base || width === undefined || !/^\d+$/.test(width)) throw new GuardError('INVALID_NETWORK');
  const a = addressNumber(address);
  const b = addressNumber(base);
  const bits = b.family === 4 ? 32 : 128;
  const prefix = Number(width);
  if (prefix < 0 || prefix > bits) throw new GuardError('INVALID_NETWORK');
  const shift = BigInt(bits - prefix);
  return a.family === b.family && (a.value >> shift) === (b.value >> shift);
}

export function sameAddress(a: string, b: string): boolean {
  const first = addressNumber(a);
  const second = addressNumber(b);
  return first.family === second.family && first.value === second.value;
}

export function assertPublicAddress(address: string, deploymentNetworks: string[] = []): void {
  const parsed = addressNumber(address);
  const canonical = parsed.family === 4
    ? [24n, 16n, 8n, 0n].map((shift) => Number((parsed.value >> shift) & 255n)).join('.')
    : address;
  const denied = parsed.family === 4 ? v4Denied : v6Denied;
  if (parsed.family === 6 && !inNetwork(address, '2000::/3')) throw new GuardError('UNSAFE_ADDRESS');
  if ([...denied, ...deploymentNetworks].some((network) => inNetwork(canonical, network))) {
    throw new GuardError('UNSAFE_ADDRESS');
  }
}

const safeId = /^[A-Za-z0-9_-]{1,80}$/;
const hostName = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/;

export function assertScope(scope: Scope | undefined): asserts scope is Scope {
  if (!scope || scope.liveEnabled !== true) throw new GuardError('LIVE_DISABLED');
  if (scope.targetConfirmed !== true || scope.role !== 'source-validation' || scope.action !== 'source-sample') {
    throw new GuardError('SCOPE_NOT_CONFIRMED');
  }
  const route = scope.route;
  if (!route || route.permission !== 'permitted' || !safeId.test(route.id) || !safeId.test(route.approvalRevision)
    || !Number.isFinite(Date.parse(route.expiresAt)) || Date.parse(route.expiresAt) <= Date.now()
    || route.kind !== 'anonymous-json-api' || route.deploymentNetworksReviewed !== true
    || route.providerLimitsReviewed !== true) throw new GuardError('ROUTE_NOT_APPROVED');
  if (!Array.isArray(route.hosts) || route.hosts.length === 0 || route.hosts.length > 8
    || route.hosts.some((host) => typeof host !== 'string' || !hostName.test(host) || isIP(host))
    || !Array.isArray(route.paths) || route.paths.length === 0 || route.paths.length > 16
    || route.paths.some((path) => typeof path !== 'string' || !path.startsWith('/') || /[?#\\\s]/.test(path))
    || !Array.isArray(route.queryKeys) || route.queryKeys.length > 16
    || route.queryKeys.some((key) => !safeId.test(key))
    || !Array.isArray(route.contentTypes) || route.contentTypes.length === 0
    || route.contentTypes.some((type) => type !== 'application/json')
    || !Array.isArray(route.blockedNetworks) || route.blockedNetworks.length > 64) {
    throw new GuardError('INVALID_ROUTE');
  }
  for (const network of route.blockedNetworks) inNetwork('8.8.8.8', network);
  for (const [key, ceiling] of Object.entries(CEILINGS)) {
    const value = route.limits?.[key as keyof Limits];
    const minimum = key === 'redirects' ? 0 : 1;
    if (!Number.isSafeInteger(value) || value < minimum || value > ceiling) throw new GuardError('INVALID_LIMIT');
  }
}

export function validateUrl(input: string, route: Route): URL {
  if (typeof input !== 'string' || input.length > 4096 || /[\u0000-\u0020\u007f\\]/.test(input)) {
    throw new GuardError('INVALID_URL');
  }
  let url: URL;
  try { url = new URL(input); } catch { throw new GuardError('INVALID_URL'); }
  if (url.protocol !== 'https:' || (url.port && url.port !== '443') || url.username || url.password
    || isIP(url.hostname.replace(/^\[|\]$/g, '')) || !route.hosts.includes(url.hostname)
    || !route.paths.includes(url.pathname)) throw new GuardError('DESTINATION_NOT_APPROVED');
  const seen = new Set<string>();
  for (const key of url.searchParams.keys()) {
    if (!route.queryKeys.includes(key) || seen.has(key)) throw new GuardError('QUERY_NOT_APPROVED');
    seen.add(key);
  }
  url.hash = '';
  return url;
}

export function diagnosticCode(error: unknown): string {
  return error instanceof GuardError && /^[A-Z_]+$/.test(error.code) ? error.code : 'VALIDATION_FAILED';
}
