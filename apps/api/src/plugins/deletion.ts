import type { FastifyInstance } from 'fastify';
import { DeletionAccepted, DeletionStatus, success } from '@price-tracker/contracts';
import {
  clearWebCookie,
  nativePresentation,
  type DeletionService,
  type BrowserAuthService,
} from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';
export interface DeletionDependencies extends AuthRouteDependencies {
  deletion: DeletionService;
  browser: Pick<BrowserAuthService, 'authorizePublic'>;
}
export function registerDeletion(app: FastifyInstance, dependencies: DeletionDependencies) {
  const privatePath = '/api/v1/me/deletion-requests';
  const paths = [
    privatePath,
    '/api/v1/auth/web/deletion-status',
    '/api/v1/auth/native/deletion-status',
  ];
  const { ticket, meta, guarded } = authRoutes(
    app,
    dependencies,
    paths,
    [privatePath],
    ['POST /api/v1/me/deletion-requests'],
  );
  app.post('/api/v1/me/deletion-requests', async (request, reply) =>
    guarded(reply, async () => {
      const data = await dependencies.deletion.request(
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
      return reply.code(202).send(success(DeletionAccepted).parse({ data, meta: meta(request) }));
    }),
  );
  for (const transport of ['web', 'native'] as const)
    app.post(`/api/v1/auth/${transport}/deletion-status`, async (request, reply) =>
      guarded(reply, async () => {
        if (transport === 'web') await dependencies.browser.authorizePublic(request.headers);
        else nativePresentation(request.headers, 'public');
        return success(DeletionStatus).parse({
          data: await dependencies.deletion.status(ticket(request), request.body),
          meta: meta(request),
        });
      }),
    );
}
