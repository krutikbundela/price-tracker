import type { buildApp } from '../../apps/api/src/build-app.js';
import type { SessionService } from '@price-tracker/server';
import { ProtocolError } from '../../apps/api/src/protocol-error.js';

// Test composition only: exercises actual private authorization without
// inventing a /me/catalog endpoint or harness tables in the application model.
export function registerOwnedPrincipalProbe(
  app: ReturnType<typeof buildApp>['app'],
  sessions: SessionService,
) {
  app.get('/__owned_private_principal', { exposeHeadRoute: false }, async (request) => {
    const result = await sessions.authorize(request.headers, {
      scope: 'private',
      activity: 'none',
    });
    if (result.status === 'authorized') return { ownerId: result.principal.accountId };
    const code =
      result.status === 'context_changed'
        ? 'AUTH_CONTEXT_CHANGED'
        : result.status === 'ambiguous'
          ? 'AMBIGUOUS_AUTH'
          : result.status === 'invalid'
            ? 'INVALID_REQUEST'
            : result.status === 'unavailable'
              ? 'SERVICE_UNAVAILABLE'
              : 'AUTH_REQUIRED';
    throw new ProtocolError(
      result.status === 'unavailable'
        ? 503
        : result.status === 'invalid' || result.status === 'ambiguous'
          ? 400
          : 401,
      code,
    );
  });
}
