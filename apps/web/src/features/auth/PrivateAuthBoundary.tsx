import { useSyncExternalStore, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { OwnerGenerationBoundary } from '../../scope/OwnerGenerationBoundary.js';
import type { BrowserAuthCoordinator } from './coordinator.js';
/** Mount only a verified scope. Global/portal privacy masking is an injected lifecycle port. */
export function PrivateAuthBoundary({
  coordinator,
  children,
  fallback,
}: {
  coordinator: BrowserAuthCoordinator;
  children: ReactNode;
  fallback: ReactNode;
}) {
  const state = useSyncExternalStore(
      coordinator.subscribe,
      coordinator.getSnapshot,
      coordinator.getSnapshot,
    ),
    scope = coordinator.privateScope;
  if (state.mode !== 'active' || !scope) return fallback;
  return (
    <OwnerGenerationBoundary controller={coordinator.generations} fallback={fallback}>
      <QueryClientProvider client={scope.client}>{children}</QueryClientProvider>
    </OwnerGenerationBoundary>
  );
}
