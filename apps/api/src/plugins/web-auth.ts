import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { success, WebBootstrap, WebSession } from '@price-tracker/contracts';
import {
  BrowserAuthService,
  BrowserAuthError,
  WebBoundaryError,
  AbuseAdmission,
  TrustedProxyPolicy,
  type RequestAdmission,
} from '@price-tracker/server';
import { requestClientNetwork } from './client-address.js';
import { ProtocolError } from '../protocol-error.js';

export interface WebAuthDependencies {
  browser: BrowserAuthService;
  admission: AbuseAdmission;
  proxies: TrustedProxyPolicy;
  clock: () => Date;
}
export function registerWebAuth(app: FastifyInstance, dependencies: WebAuthDependencies) {
  const tickets = new WeakMap<FastifyRequest, RequestAdmission>();
  const routes = new Set([
    '/api/v1/auth/web/bootstrap',
    '/api/v1/auth/web/login',
    '/api/v1/auth/web/logout',
  ]);
  app.addHook('onRequest', async (request) => {
    const path = request.url.split('?')[0];
    if (path && routes.has(path)) tickets.set(request, await ingress(request));
  });
  function ticket(request: FastifyRequest): RequestAdmission {
    const value = tickets.get(request);
    tickets.delete(request);
    if (!value) throw new ProtocolError(503, 'SERVICE_UNAVAILABLE');
    return value;
  }
  async function ingress(request: FastifyRequest): Promise<RequestAdmission> {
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
    const classified = await dependencies.admission.classify(result.ticket, {
      accountId: null,
      sessionId: null,
    });
    if (classified.status !== 'admitted')
      throw new ProtocolError(
        classified.status === 'limited' ? 429 : 503,
        classified.status === 'limited' ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE',
        classified.status === 'limited' ? classified.retryAfterSeconds : null,
      );
    return result.ticket;
  }
  function meta(request: FastifyRequest) {
    return {
      requestId: request.id,
      serverTime: dependencies.clock().toISOString(),
      apiVersion: 'v1' as const,
      replayed: false,
    };
  }
  async function guarded<T>(reply: FastifyReply, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof BrowserAuthError || error instanceof WebBoundaryError) {
        const retry = error instanceof BrowserAuthError ? error.retryAfterSeconds : null;
        if (retry !== null) reply.header('Retry-After', String(retry));
        throw new ProtocolError(error.status, error.code, retry);
      }
      throw new ProtocolError(503, 'SERVICE_UNAVAILABLE');
    }
  }
  app.get('/api/v1/auth/web/bootstrap', async (request, reply) =>
    guarded(reply, async () => {
      const result = await dependencies.browser.bootstrap(ticket(request), request.headers);
      if (result.cookies.length) reply.header('Set-Cookie', [...result.cookies]);
      return success(WebBootstrap).parse({ data: result.data, meta: meta(request) });
    }),
  );
  app.post('/api/v1/auth/web/login', async (request, reply) =>
    guarded(reply, async () => {
      const result = await dependencies.browser.login(
        ticket(request),
        request.headers,
        request.body,
      );
      reply.header('Set-Cookie', [...result.cookies]);
      return success(WebSession).parse({ data: result.data, meta: meta(request) });
    }),
  );
  app.post('/api/v1/auth/web/logout', async (request, reply) =>
    guarded(reply, async () => {
      const result = await dependencies.browser.logout(
        ticket(request),
        request.headers,
        request.body,
      );
      return reply
        .header('Set-Cookie', [...result.cookies])
        .code(204)
        .send();
    }),
  );
}
