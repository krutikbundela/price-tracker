import type { FastifyInstance } from 'fastify';
import { User, Acknowledgement, MutationReceipt, success } from '@price-tracker/contracts';
import { clearWebCookie, type AccountService } from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';
export interface AccountDependencies extends AuthRouteDependencies {
  account: AccountService;
}
export function registerAccountRoutes(
  app: FastifyInstance,
  dependencies: AccountDependencies,
): void {
  const paths = ['/api/v1/me', '/api/v1/me/password-change', '/api/v1/me/operation-status'];
  const { ticket, meta, guarded } = authRoutes(app, dependencies, paths, paths, [
    'PATCH /api/v1/me',
    'POST /api/v1/me/password-change',
  ]);
  app.get('/api/v1/me', { exposeHeadRoute: false }, async (request, reply) =>
    guarded(reply, async () =>
      success(User).parse({
        data: await dependencies.account.get(ticket(request), request.headers),
        meta: meta(request),
      }),
    ),
  );
  app.patch('/api/v1/me', async (request, reply) =>
    guarded(reply, async () => {
      const result = await dependencies.account.patch(
        ticket(request),
        request.headers,
        request.body,
        request.headers['idempotency-key'],
      );
      return success(User).parse({ data: result.user, meta: meta(request, result.replayed) });
    }),
  );
  app.post('/api/v1/me/password-change', async (request, reply) =>
    guarded(reply, async () => {
      const result = await dependencies.account.changePassword(
        ticket(request),
        request.headers,
        request.body,
        request.headers['idempotency-key'],
      );
      if (request.headers['x-pt-client'] !== 'native')
        reply.header('Set-Cookie', [
          clearWebCookie('access'),
          clearWebCookie('renewal'),
          clearWebCookie('preauth'),
        ]);
      return success(Acknowledgement).parse({ data: result, meta: meta(request) });
    }),
  );
  app.post('/api/v1/me/operation-status', async (request, reply) =>
    guarded(reply, async () =>
      success(MutationReceipt).parse({
        data: await dependencies.account.status(ticket(request), request.headers, request.body),
        meta: meta(request),
      }),
    ),
  );
}
