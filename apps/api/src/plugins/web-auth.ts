import type { FastifyInstance } from 'fastify';
import { success, WebBootstrap, WebSession } from '@price-tracker/contracts';
import type { BrowserAuthService } from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';

export interface WebAuthDependencies extends AuthRouteDependencies {
  browser: BrowserAuthService;
}
export function registerWebAuth(app: FastifyInstance, dependencies: WebAuthDependencies) {
  const { ticket, meta, guarded } = authRoutes(app, dependencies, [
    '/api/v1/auth/web/bootstrap',
    '/api/v1/auth/web/login',
    '/api/v1/auth/web/logout',
  ]);
  app.get('/api/v1/auth/web/bootstrap', { exposeHeadRoute: false }, async (request, reply) =>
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
