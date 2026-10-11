export type OwnerGeneration = Readonly<{ ownerId: string; generation: string }>;
export type ScopeSnapshot = Readonly<{ identity: OwnerGeneration; serial: number }> | null;
export type ScopeLease = Readonly<{
  identity: OwnerGeneration;
  signal: AbortSignal;
  isCurrent: () => boolean;
  guard: <A extends unknown[]>(callback: (...args: A) => void) => (...args: A) => boolean;
}>;
let nextSerial = 0;

// Inert until constructed. The auth coordinator owns identities and calls replace before new work.
export function createGenerationController(initial: OwnerGeneration | null = null) {
  let transitions = 0;
  let snapshot: ScopeSnapshot = null;
  let abort: AbortController | null = null;
  const listeners = new Set<() => void>();
  const seen = new Map<string, Set<string>>();
  function replace(next: OwnerGeneration | null) {
    if (next) {
      if (
        !next.ownerId.trim() ||
        !next.generation.trim() ||
        next.ownerId.length > 256 ||
        next.generation.length > 256
      )
        throw Error('Bounded owner and generation identities required');
      if (
        snapshot?.identity.ownerId === next.ownerId &&
        snapshot.identity.generation === next.generation
      )
        return;
      if (seen.get(next.ownerId)?.has(next.generation))
        throw Error('Retired generation cannot be reused');
      if (transitions >= 4096 || nextSerial >= Number.MAX_SAFE_INTEGER) {
        replace(null);
        throw Error('Generation controller exhausted; rebuild signed-out composition');
      }
    } else if (!snapshot) return;
    const oldAbort = abort;
    // Fence callbacks before abort handlers or subscribers can run.
    snapshot = next
      ? Object.freeze({ identity: Object.freeze({ ...next }), serial: ++nextSerial })
      : null;
    abort = next ? new AbortController() : null;
    if (next) {
      transitions++;
      const generations = seen.get(next.ownerId) ?? new Set<string>();
      generations.add(next.generation);
      seen.set(next.ownerId, generations);
    }
    oldAbort?.abort();
    for (const listener of [...listeners]) listener();
  }
  replace(initial);
  return {
    replace,
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    capture(): ScopeLease {
      const captured = snapshot;
      if (!captured || !abort) throw Error('No active private generation');
      const isCurrent = () => snapshot === captured;
      return Object.freeze({
        identity: captured.identity,
        signal: abort.signal,
        isCurrent,
        guard:
          <A extends unknown[]>(callback: (...args: A) => void) =>
          (...args: A) => {
            if (!isCurrent()) return false;
            callback(...args);
            return true;
          },
      });
    },
  };
}
export type GenerationController = ReturnType<typeof createGenerationController>;
