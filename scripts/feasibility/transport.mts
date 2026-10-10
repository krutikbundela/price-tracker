import { lookup } from 'node:dns/promises';
import { request as httpsRequest } from 'node:https';
import type { IncomingMessage } from 'node:http';
import type { RequestOptions } from 'node:https';
import { Transform } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';
import { assertPublicAddress, GuardError, sameAddress } from './policy.mts';
import type { Limits, Route } from './policy.mts';

export type Address = { address: string; family: number };
export type Resolver = (hostname: string) => Promise<Address[]>;
export const systemResolver: Resolver = (hostname) => lookup(hostname, { all: true, verbatim: true });
export type BoundRequest = { url: URL; selected: Address; route: Route; signal: AbortSignal };
export type Response = { status: number; location?: string; body: Buffer; contentType: string };
export type Connector = (request: BoundRequest) => Promise<Response>;

export async function resolveDestination(url: URL, route: Route, resolver: Resolver, signal: AbortSignal): Promise<Address> {
  const answers = await abortable(resolver(url.hostname), signal);
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > 32) throw new GuardError('INVALID_DNS');
  for (const answer of answers) {
    if (!answer || (answer.family !== 4 && answer.family !== 6)) throw new GuardError('INVALID_DNS');
    assertPublicAddress(answer.address, route.blockedNetworks);
    // Preserve the canonical family supplied by the maintained resolver.
    const { isIP } = await import('node:net');
    if (isIP(answer.address) !== answer.family) throw new GuardError('INVALID_DNS');
  }
  const first = answers[0];
  if (!first) throw new GuardError('INVALID_DNS');
  return first;
}

export function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new GuardError('DEADLINE_EXCEEDED'));
  return new Promise((resolve, reject) => {
    const abort = () => reject(new GuardError('DEADLINE_EXCEEDED'));
    signal.addEventListener('abort', abort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

export function pinnedLookup(hostname: string, selected: Address) {
  // Node receives only the already-validated address: no second OS DNS lookup.
  return (requestedHost: string, options: unknown, callback: (...args: unknown[]) => void) => {
    if (requestedHost !== hostname) return callback(new GuardError('LOOKUP_HOST_MISMATCH'));
    if (options && typeof options === 'object' && 'all' in options && options.all === true) {
      callback(null, [selected]);
    } else callback(null, selected.address, selected.family);
  };
}

export function assertPeer(selected: Address, peer: string | undefined, authorized: boolean): void {
  if (!authorized || !peer || !sameAddress(selected.address, peer)) throw new GuardError('TLS_OR_PEER_MISMATCH');
}

export async function readBoundedResponse(response: IncomingMessage, limits: Limits, signal: AbortSignal): Promise<Buffer> {
  let compressed = 0;
  let decoded = 0;
  const chunks: Buffer[] = [];
  const counter = new Transform({ transform(chunk: Buffer, _encoding, next) {
    compressed += chunk.length;
    next(compressed > limits.compressedBytes ? new GuardError('COMPRESSED_LIMIT') : null, chunk);
  } });
  const encoding = (response.headers['content-encoding'] ?? 'identity').trim().toLowerCase();
  const decoder = encoding === 'gzip' ? createGunzip() : encoding === 'deflate' ? createInflate()
    : encoding === 'br' ? createBrotliDecompress() : encoding === 'identity' ? undefined : null;
  if (decoder === null) { response.destroy(); throw new GuardError('UNSUPPORTED_ENCODING'); }
  const streams = [response, counter, ...(decoder ? [decoder] : [])];
  const destroy = (error?: Error) => { for (const stream of streams) stream.destroy(error); };
  const abort = () => destroy(new GuardError('DEADLINE_EXCEEDED'));
  const propagate = (error: Error) => destroy(error);
  for (const stream of streams) stream.on('error', propagate);
  signal.addEventListener('abort', abort, { once: true });
  if (signal.aborted) abort();
  // Byte accounting occurs both before and after decompression; Content-Length
  // is never trusted. Stream errors cancel the source and every transform.
  const counted = response.pipe(counter);
  const output = decoder ? counted.pipe(decoder) : counted;
  try {
    for await (const chunk of output) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      decoded += buffer.length;
      if (decoded > limits.decodedBytes) throw new GuardError('DECODED_LIMIT');
      chunks.push(buffer);
    }
    return Buffer.concat(chunks, decoded);
  } catch (error) {
    destroy();
    throw error instanceof GuardError ? error : new GuardError('INVALID_RESPONSE');
  } finally {
    signal.removeEventListener('abort', abort);
    destroy();
  }
}

// Dependency injection is for isolated test composition, never remote input.
export function createConnector(requestFactory: typeof httpsRequest = httpsRequest): Connector {
return ({ url, selected, route, signal }) => new Promise((resolve, reject) => {
  let finished = false;
  let response: IncomingMessage | undefined;
  let headerTimer: ReturnType<typeof setTimeout> | undefined;
  let connectTimer: ReturnType<typeof setTimeout> | undefined;
  const settle = (error?: unknown, result?: Response) => {
    if (finished) return;
    finished = true;
    clearTimeout(connectTimer);
    clearTimeout(headerTimer);
    if (error) { response?.destroy(); req.destroy(); reject(error instanceof GuardError ? error : new GuardError('NETWORK_FAILED')); }
    else if (result) resolve(result);
  };
  // No pool, proxy, custom CA, cookies, user headers, SDK retry or implicit redirect.
  const req = requestFactory({
    protocol: 'https:', hostname: url.hostname, port: 443,
    path: url.pathname + url.search, method: 'GET', agent: false,
    servername: url.hostname, rejectUnauthorized: true,
    lookup: pinnedLookup(url.hostname, selected) as RequestOptions['lookup'],
    signal, maxHeaderSize: 16 * 1024,
    headers: { accept: 'application/json', 'accept-encoding': 'gzip, deflate, br',
      'user-agent': 'PersonalPriceTracker-Feasibility/0.1' },
  }, (incoming) => {
    response = incoming;
    clearTimeout(headerTimer);
    incoming.setTimeout(route.limits.idleMs, () => settle(new GuardError('BODY_IDLE_TIMEOUT')));
    const status = incoming.statusCode ?? 0;
    if ([401, 403, 429].includes(status)) return settle(new GuardError('SOURCE_BLOCKED'));
    const redirect = [301, 302, 303, 307, 308].includes(status);
    if (!redirect && status !== 200) return settle(new GuardError('SOURCE_UNAVAILABLE'));
    const contentType = (incoming.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!redirect && !route.contentTypes.includes(contentType)) return settle(new GuardError('CONTENT_TYPE_REJECTED'));
    // Do not consume or parse a redirect body; each new hop is separately admitted.
    if (redirect) { incoming.destroy(); return settle(undefined, { status, body: Buffer.alloc(0), contentType,
      ...(incoming.headers.location ? { location: incoming.headers.location } : {}) }); }
    readBoundedResponse(incoming, route.limits, signal).then(
      (body) => settle(undefined, { status, body, contentType }), (error) => settle(error));
  });
  req.on('socket', (socket) => {
    connectTimer = setTimeout(() => settle(new GuardError('CONNECT_TIMEOUT')), route.limits.connectMs);
    socket.once('secureConnect', () => {
      clearTimeout(connectTimer);
      try {
        if (finished || signal.aborted) throw new GuardError('DEADLINE_EXCEEDED');
        assertPeer(selected, socket.remoteAddress, 'authorized' in socket && socket.authorized === true);
        headerTimer = setTimeout(() => settle(new GuardError('HEADER_TIMEOUT')), route.limits.headersMs);
        // Connect/TLS establishment is bounded, but HTTP bytes are withheld
        // until the actual peer and certificate have passed validation.
        req.end();
      } catch (error) { settle(error); }
    });
  });
  req.once('error', (error) => settle(error));
});
}

export const secureConnector = createConnector();
