import type { FastifyInstance } from 'fastify';
import { success, ActionGrant } from '@price-tracker/contracts';
import type { GrantService } from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';
export interface ReauthDependencies extends AuthRouteDependencies {
  grants: GrantService;
}
export function registerReauthentication(app: FastifyInstance, dependencies: ReauthDependencies) {
  const paths = ['/api/v1/auth/web/reauth', '/api/v1/auth/native/reauth'];
  const { ticket, meta, guarded } = authRoutes(app, dependencies, paths, paths);
  for (const transport of ['web', 'native'] as const) {
    app.post(`/api/v1/auth/${transport}/reauth`, async (request, reply) =>
      guarded(reply, async () => {
        const result = await dependencies.grants.issue(
          ticket(request),
          transport,
          request.headers,
          request.body,
        );
        return success(ActionGrant).parse({ data: result.data, meta: meta(request) });
      }),
    );
  }
}
