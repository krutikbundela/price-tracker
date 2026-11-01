import type { FastifyInstance } from 'fastify';
import { SessionSummary, page, success } from '@price-tracker/contracts';
import { clearWebCookie, type SessionControlService } from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';
export interface SessionControlDependencies extends AuthRouteDependencies {
  controls: SessionControlService;
}
export function registerSessionControls(
  app: FastifyInstance,
  dependencies: SessionControlDependencies,
) {
  const paths = [
    '/api/v1/me/sessions',
    '/api/v1/me/sessions/:sessionId/revoke',
    '/api/v1/me/logout-all',
  ];
  const { ticket, meta, guarded } = authRoutes(
    app,
    dependencies,
    paths,
    paths,
    ['POST /api/v1/me/sessions/:sessionId/revoke', 'POST /api/v1/me/logout-all'],
    { '/api/v1/me/sessions': ['limit', 'cursor'] },
  );
  app.get('/api/v1/me/sessions', { exposeHeadRoute: false }, async (request, reply) =>
    guarded(reply, async () =>
      success(page(SessionSummary)).parse({
        data: await dependencies.controls.list(ticket(request), request.headers, request.query),
        meta: meta(request),
      }),
    ),
  );
  app.post<{ Params: { sessionId: string } }>(
    '/api/v1/me/sessions/:sessionId/revoke',
    async (request, reply) =>
      guarded(reply, async () =>
        success(SessionSummary).parse({
          data: await dependencies.controls.mutate(
            ticket(request),
            request.headers,
            request.params.sessionId,
            request.body,
            request.headers['idempotency-key'],
          ),
          meta: meta(request),
        }),
      ),
  );
  app.post('/api/v1/me/logout-all', async (request, reply) =>
    guarded(reply, async () => {
      await dependencies.controls.mutate(
        ticket(request),
        request.headers,
        null,
        request.body,
        request.headers['idempotency-key'],
      );
      if (request.headers['x-pt-client'] !== 'native')
        reply.header('Set-Cookie', [
          clearWebCookie('access'),
          clearWebCookie('renewal'),
          clearWebCookie('preauth'),
        ]);
      return reply.code(204).send();
    }),
  );
}
