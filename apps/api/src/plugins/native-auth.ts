import type { FastifyInstance } from 'fastify';
import { success, NativeSession, NativeSessionDiscovery } from '@price-tracker/contracts';
import type { NativeAuthService } from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';
export interface NativeAuthDependencies extends AuthRouteDependencies {
  native: NativeAuthService;
}
export function registerNativeAuth(app: FastifyInstance, dependencies: NativeAuthDependencies) {
  const { ticket, meta, guarded } = authRoutes(app, dependencies, [
    '/api/v1/auth/native/login',
    '/api/v1/auth/native/session',
    '/api/v1/auth/native/logout',
  ]);
  app.post('/api/v1/auth/native/login', async (request, reply) =>
    guarded(reply, async () => {
      const data = await dependencies.native.login(ticket(request), request.headers, request.body);
      return success(NativeSession).parse({ data, meta: meta(request) });
    }),
  );
  app.get('/api/v1/auth/native/session', { exposeHeadRoute: false }, async (request, reply) =>
    guarded(reply, async () => {
      const data = await dependencies.native.discover(ticket(request), request.headers);
      return success(NativeSessionDiscovery).parse({ data, meta: meta(request) });
    }),
  );
  app.post('/api/v1/auth/native/logout', async (request, reply) =>
    guarded(reply, async () => {
      await dependencies.native.logout(ticket(request), request.headers, request.body);
      return reply.code(204).send();
    }),
  );
}
