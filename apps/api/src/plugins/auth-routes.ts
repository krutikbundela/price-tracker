import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  AuthServiceError,
  WebBoundaryError,
  IdentityInputError,
  type AbuseAdmission,
  type TrustedProxyPolicy,
  type RequestAdmission,
} from '@price-tracker/server';
import { requestClientNetwork } from './client-address.js';
import { ProtocolError } from '../protocol-error.js';
import { Secret } from '@price-tracker/contracts';
export interface AuthRouteDependencies {
  admission: AbuseAdmission;
  proxies: TrustedProxyPolicy;
  clock: () => Date;
}
export function authRoutes(
  app: FastifyInstance,
  dependencies: AuthRouteDependencies,
  paths: readonly string[],
  networkOnly: readonly string[] = [],
  keyed: readonly string[] = [],
  queries: Readonly<Record<string, readonly string[]>> = {},
) {
  const tickets = new WeakMap<FastifyRequest, RequestAdmission>(),
    routes = new Set(paths);
  if (
    new Set(keyed).size !== keyed.length ||
    keyed.some(
      (value) =>
        !/^(POST|PATCH|PUT|DELETE) /.test(value) ||
        !routes.has(value.slice(value.indexOf(' ') + 1)),
    )
  )
    throw Error('Invalid route idempotency assignment');
  const route = (request: FastifyRequest) =>
    request.routeOptions.url ?? request.url.split('?')[0] ?? '';
  const owns = (request: FastifyRequest) => routes.has(route(request));
  app.addHook('onRoute', (options) => {
    if (routes.has(options.url)) options.bodyLimit = 8192;
  });
  app.addHook('onRequest', async (request) => {
    if (!owns(request)) return;
    let network;
    try {
      network = requestClientNetwork(request, dependencies.proxies);
    } catch {
      throw new ProtocolError(400, 'INVALID_REQUEST');
    }
    const result = await dependencies.admission.begin(network);
    if (result.status !== 'admitted')
      throw new ProtocolError(
        result.status === 'limited' ? 429 : 503,
        result.status === 'limited' ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE',
        result.status === 'limited' ? result.retryAfterSeconds : null,
      );
    const classified = networkOnly.includes(route(request))
      ? { status: 'admitted' as const }
      : await dependencies.admission.classify(result.ticket, {
          accountId: null,
          sessionId: null,
        });
    if (classified.status !== 'admitted')
      throw new ProtocolError(
        classified.status === 'limited' ? 429 : 503,
        classified.status === 'limited' ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE',
        classified.status === 'limited' ? classified.retryAfterSeconds : null,
      );
    tickets.set(request, result.ticket);
    if (
      ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method) &&
      !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers['content-type'] ?? '')
    )
      throw new ProtocolError(415, 'UNSUPPORTED_MEDIA_TYPE');
  });
  app.addHook('preValidation', async (request) => {
    if (owns(request)) {
      const raw = request.headers['idempotency-key'];
      const required = keyed.includes(request.method + ' ' + route(request));
      if (required ? !Secret.safeParse(raw).success : raw !== undefined)
        throw new ProtocolError(400, 'INVALID_REQUEST');
    }
    if (
      owns(request) &&
      Object.keys(request.query ?? {}).some(
        (key) => request.method !== 'GET' || !queries[route(request)]?.includes(key),
      )
    )
      throw new ProtocolError(400, 'INVALID_REQUEST');
    if (
      owns(request) &&
      request.method === 'GET' &&
      (request.body !== undefined ||
        Number(request.headers['content-length'] ?? 0) > 0 ||
        request.headers['transfer-encoding'] !== undefined)
    )
      throw new ProtocolError(400, 'INVALID_REQUEST');
  });
  return {
    ticket(request: FastifyRequest): RequestAdmission {
      const value = tickets.get(request);
      tickets.delete(request);
      if (!value) throw new ProtocolError(503, 'SERVICE_UNAVAILABLE');
      return value;
    },
    meta(request: FastifyRequest, replayed = false) {
      return {
        requestId: request.id,
        serverTime: dependencies.clock().toISOString(),
        apiVersion: 'v1' as const,
        replayed,
      };
    },
    async guarded<T>(reply: FastifyReply, run: () => Promise<T>): Promise<T> {
      try {
        return await run();
      } catch (error) {
        if (error instanceof IdentityInputError) throw new ProtocolError(400, 'INVALID_REQUEST');
        if (error instanceof AuthServiceError || error instanceof WebBoundaryError) {
          const retry = error instanceof AuthServiceError ? error.retryAfterSeconds : null;
          if (retry !== null) reply.header('Retry-After', String(retry));
          throw new ProtocolError(error.status, error.code, retry);
        }
        throw new ProtocolError(503, 'SERVICE_UNAVAILABLE');
      }
    },
  };
}
