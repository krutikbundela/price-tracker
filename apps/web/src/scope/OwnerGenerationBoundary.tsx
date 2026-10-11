import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { GenerationController, ScopeLease } from './generation.js';
const ScopeContext = createContext<ScopeLease | null>(null);

export function OwnerGenerationBoundary({
  controller,
  children,
  fallback = null,
}: {
  controller: GenerationController;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const lease = useMemo(() => (snapshot ? controller.capture() : null), [controller, snapshot]);
  if (!snapshot || !lease) return fallback;
  return (
    <ScopeContext.Provider key={snapshot.serial} value={lease}>
      {children}
    </ScopeContext.Provider>
  );
}
export function useOwnerGeneration(): ScopeLease {
  const scope = useContext(ScopeContext);
  if (!scope) throw Error('Private presentation requires an active generation boundary');
  return scope;
}
