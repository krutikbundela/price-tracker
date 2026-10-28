import { QueryClient } from '@tanstack/react-query';
import { Id } from '@price-tracker/contracts';
import type { ScopeLease } from '../scope/generation.js';
/** No singleton, persistence, focus timer, offline queue or automatic mutation retry. */
export function createPrivateQueryScope(environment: string, lease: ScopeLease) {
  if (!environment || environment.length > 256 || /\s/.test(environment))
    throw Error('Bounded API environment identity required');
  Id.parse(lease.identity.ownerId);
  const prefix = Object.freeze([
    'private',
    environment,
    lease.identity.ownerId,
    lease.identity.generation,
  ] as const);
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        gcTime: 300000,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchInterval: false,
        networkMode: 'always',
      },
      mutations: { retry: false, networkMode: 'always' },
    },
  });
  let retired = false;
  return {
    client,
    prefix,
    lease,
    isCurrent: () => !retired && lease.isCurrent(),
    suspend() {
      void client.cancelQueries().catch(() => undefined);
    },
    retire() {
      if (retired) return;
      retired = true;
      void client.cancelQueries().catch(() => undefined);
      client.clear();
    },
  };
}
export type PrivateQueryScope = ReturnType<typeof createPrivateQueryScope>;
