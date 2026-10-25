import { Failure, Meta, parseJson, type Meta as Metadata } from '@price-tracker/contracts';

export interface HttpResponse {
  status: number;
  headers: { get(name: string): string | null };
  arrayBuffer(): Promise<ArrayBuffer>;
  redirected?: boolean;
}
export type FetchTransport = (url: string, init: RequestInit) => Promise<HttpResponse>;
export interface Decoder<T> {
  parse(value: unknown): T;
}
export type Result<T> =
  | { kind: 'success'; data: T; meta: Metadata }
  | { kind: 'empty' }
  | { kind: 'api'; status: number; failure: Failure; uncertain: boolean }
  | { kind: 'protocol'; uncertain: boolean }
  | { kind: 'network'; reason: 'network' | 'timeout'; uncertain: false }
  | { kind: 'cancelled'; uncertain: false }
  | { kind: 'uncertain'; reason: 'network' | 'timeout' | 'cancelled' };
export interface Request<T> {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  query?: Readonly<Record<string, string>>;
  body?: unknown;
  decoder: Decoder<T>;
  signal?: AbortSignal;
  expectedStatus?: 200 | 201 | 202 | 204;
}
const permittedHeaders = new Set([
  'authorization',
  'x-pt-client',
  'x-pt-account-id',
  'x-pt-web-request',
  'x-csrf-token',
  'idempotency-key',
]);
export function createClient(options: {
  fetch: FetchTransport;
  base: string;
  credentials: 'same-origin' | 'omit';
  headers: () => Promise<Readonly<Record<string, string>>>;
  timeoutMs?: number;
}) {
  const timeoutMs = options.timeoutMs ?? 5000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 50 || timeoutMs > 30000)
    throw new Error('Invalid transport deadline');
  if (!['same-origin', 'omit'].includes(options.credentials))
    throw new Error('Invalid credential mode');
  if (options.base !== '/api/v1') {
    const url = new URL(options.base);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/api/v1' ||
      url.port
    )
      throw new Error('Invalid fixed API base');
  }
  return {
    async request<T>(input: Request<T>): Promise<Result<T>> {
      const mutation = input.method !== 'GET';
      let attempted = false,
        timedOut = false;
      if (input.signal?.aborted) return { kind: 'cancelled', uncertain: false };
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined,
        abort: () => void = () => undefined;
      try {
        if (
          (input.expectedStatus !== undefined &&
            ![200, 201, 202, 204].includes(input.expectedStatus)) ||
          !['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(input.method) ||
          !/^\/[a-zA-Z0-9/_~.-]*$/.test(input.path) ||
          input.path.includes('//') ||
          input.path.split('/').some((p) => p === '.' || p === '..') ||
          input.path.length > 2048
        )
          return { kind: 'protocol', uncertain: false };
        const query = Object.entries(input.query ?? {})
          .map(([key, value]) => {
            if (key.length > 80 || value.length > 2048) throw new Error('Query bound');
            return encodeURIComponent(key) + '=' + encodeURIComponent(value);
          })
          .join('&');
        let body: string | undefined;
        if (input.body !== undefined) {
          if (input.method === 'GET') return { kind: 'protocol', uncertain: false };
          body = JSON.stringify(input.body, (_key, value: unknown) => {
            if (typeof value === 'bigint' || (typeof value === 'number' && !Number.isFinite(value)))
              throw new Error('Invalid JSON');
            return value;
          });
          if (body === undefined) return { kind: 'protocol', uncertain: false };
          parseJson(body);
        }
        const interrupted = new Promise<never>((_ok, bad) => {
          abort = () => {
            controller.abort();
            bad(new Error('Cancelled'));
          };
          input.signal?.addEventListener('abort', abort, { once: true });
          timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
            bad(new Error('Deadline'));
          }, timeoutMs);
        });
        const operation = (async (): Promise<Result<T>> => {
          const hooks = await options.headers();
          const headers: Record<string, string> = { Accept: 'application/json' };
          const seen = new Set<string>();
          for (const [key, value] of Object.entries(hooks)) {
            if (
              seen.has(key.toLowerCase()) ||
              !permittedHeaders.has(key.toLowerCase()) ||
              value.length > 4096 ||
              /[\r\n]/.test(value)
            )
              throw new Error('Invalid credential hook');
            seen.add(key.toLowerCase());
            headers[key] = value;
          }
          if (body !== undefined) headers['Content-Type'] = 'application/json';
          if (controller.signal.aborted) throw new Error('Cancelled');
          attempted = true;
          const response = await options.fetch(
            options.base + input.path + (query ? '?' + query : ''),
            {
              method: input.method,
              headers,
              credentials: options.credentials,
              redirect: 'error',
              cache: 'no-store',
              signal: controller.signal,
              ...(body === undefined ? {} : { body }),
            },
          );
          if (response.redirected) return { kind: 'protocol', uncertain: mutation };
          const raw = new Uint8Array(await response.arrayBuffer());
          if (
            response.status >= 200 &&
            response.status < 300 &&
            input.expectedStatus !== undefined &&
            response.status !== input.expectedStatus
          )
            return { kind: 'protocol', uncertain: mutation };
          if (response.status === 204)
            return raw.length === 0 ? { kind: 'empty' } : { kind: 'protocol', uncertain: mutation };
          const media = response.headers.get('content-type');
          if (!media || !/^application\/json(?:\s*;|\s*$)/i.test(media))
            return { kind: 'protocol', uncertain: mutation };
          try {
            const value = parseJson(raw, 1048576);
            if ([200, 201, 202].includes(response.status)) {
              if (
                typeof value !== 'object' ||
                value === null ||
                Array.isArray(value) ||
                Object.keys(value).sort().join() !== 'data,meta' ||
                !('data' in value) ||
                !('meta' in value)
              )
                throw new Error('Envelope mismatch');
              return {
                kind: 'success',
                data: input.decoder.parse(value.data),
                meta: Meta.parse(value.meta),
              };
            }
            if (response.status < 400 || response.status > 599)
              throw new Error('Unsupported status');
            return {
              kind: 'api',
              status: response.status,
              failure: Failure.parse(value),
              uncertain: mutation && response.status >= 500,
            };
          } catch {
            return { kind: 'protocol', uncertain: mutation };
          }
        })();
        return await Promise.race([operation, interrupted]);
      } catch {
        const reason = timedOut ? 'timeout' : input.signal?.aborted ? 'cancelled' : 'network';
        if (mutation && attempted) return { kind: 'uncertain', reason };
        return reason === 'cancelled'
          ? { kind: 'cancelled', uncertain: false }
          : { kind: 'network', reason, uncertain: false };
      } finally {
        if (timer) clearTimeout(timer);
        input.signal?.removeEventListener('abort', abort);
      }
    },
  };
}
