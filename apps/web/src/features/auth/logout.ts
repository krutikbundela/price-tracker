import { Id, parseJson } from '@price-tracker/contracts';
import type { WebLogoutPort } from './transport.js';

export const logoutStorageKey = 'pt.web.logout-pending.v1';
export const logoutAcknowledgementKey = 'pt.web.logout-confirmed.v1';
export interface LogoutStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
interface Intent {
  version: 1;
  pending: true;
  intentId: string;
}
function decode(raw: string): Intent {
  const value = parseJson(raw, 512);
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(',') !== 'intentId,pending,version' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('pending' in value) ||
    value.pending !== true ||
    !('intentId' in value) ||
    !Id.safeParse(value.intentId).success
  )
    throw Error('Invalid logout marker');
  return value as Intent;
}
function acknowledgement(raw: string): string {
  const value = parseJson(raw, 512);
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(',') !== 'intentId,version' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('intentId' in value)
  )
    throw Error('Invalid logout acknowledgement');
  return Id.parse(value.intentId);
}
/** Required logout storage is independent of advisory coordination/theme storage.
 * Accessors are guarded lazily; no ambient browser state or request at import. */
export function createBrowserLogoutController(input: {
  local: () => LogoutStorage;
  session: () => LogoutStorage;
  randomId: () => string;
  port: WebLogoutPort;
  coordinator: { beginLogout(): number; completeLogout(epoch: number, confirmed: boolean): void };
}) {
  let generation = 0,
    confirmedInThisDocument = false,
    memory: Intent | null = null,
    busy: AbortController | null = null;
  const stores = [input.local, input.session];
  function read() {
    const values: { store: LogoutStorage; intent: Intent }[] = [];
    let unknown = false;
    for (const accessor of stores) {
      try {
        const store = accessor(),
          raw = store.getItem(logoutStorageKey);
        if (raw !== null) {
          const intent = decode(raw),
            ack = store.getItem(logoutAcknowledgementKey);
          // localStorage has no cross-tab compare-and-delete primitive.
          if (store.getItem(logoutStorageKey) !== raw) {
            unknown = true;
            continue;
          }
          if (ack === null || acknowledgement(ack) !== intent.intentId)
            values.push({ store, intent });
        }
      } catch {
        unknown = true;
      }
    }
    return { values, unknown };
  }
  function pending() {
    const saved = read();
    return (
      memory !== null || (saved.unknown && !confirmedInThisDocument) || saved.values.length > 0
    );
  }
  function persist(intent: Intent): 'origin' | 'tab' | 'memory' {
    const value = JSON.stringify(intent);
    for (let index = 0; index < stores.length; index++) {
      try {
        const accessor = stores[index];
        if (!accessor) throw Error('Missing marker store');
        const store = accessor();
        store.setItem(logoutStorageKey, value);
        if (store.getItem(logoutStorageKey) !== value) throw Error('Unconfirmed marker write');
        return index === 0 ? 'origin' : 'tab';
      } catch {
        /* Fail closed; fallback may offer only tab durability. */
      }
    }
    return 'memory';
  }
  async function run(fresh: boolean) {
    const current = ++generation,
      epoch = input.coordinator.beginLogout();
    confirmedInThisDocument = false;
    busy?.abort();
    const controller = new AbortController();
    busy = controller;
    let durability: 'origin' | 'tab' | 'memory' = 'memory';
    try {
      const saved = read(),
        existing = memory ?? saved.values[0]?.intent;
      const intent: Intent =
        fresh || existing === undefined
          ? { version: 1, pending: true, intentId: Id.parse(input.randomId()) }
          : existing;
      memory = intent;
      durability = persist(intent);
      // Capture only nonsecret intents. A late acknowledgement never clears a newer write.
      const captured = read().values;
      for (let attempt = 0; attempt < 2; attempt++) {
        const bootstrap = await input.port.bootstrap(controller.signal);
        if (current !== generation || controller.signal.aborted || bootstrap.kind !== 'success')
          return { confirmed: false, durability };
        // CSRF/context acquisition while gated is not private-scope restoration.
        const result = await input.port.logout(
          bootstrap.data.contextRevision,
          bootstrap.data.csrfToken,
          controller.signal,
        );
        if (current !== generation || controller.signal.aborted)
          return { confirmed: false, durability };
        if (result.kind === 'api' && result.failure.error.code === 'AUTH_COORDINATION_CONFLICT')
          continue;
        if (result.kind !== 'empty') return { confirmed: false, durability };
        for (const saved of captured) {
          try {
            saved.store.setItem(
              logoutAcknowledgementKey,
              JSON.stringify({ version: 1, intentId: saved.intent.intentId }),
            );
          } catch {
            /* Storage uncertainty keeps restoration gated. */
          }
        }
        if (memory?.intentId === intent.intentId) memory = null;
        // Acknowledgement clears this context's HttpOnly credentials. Unknown
        // storage still gates a reconstructed document; no durable guarantee is inferred.
        confirmedInThisDocument = true;
        const remaining = pending();
        input.coordinator.completeLogout(epoch, !remaining);
        return { confirmed: true, durability, restorationGated: remaining };
      }
      return { confirmed: false, durability };
    } catch {
      return { confirmed: false, durability };
    } finally {
      if (current === generation) busy = null;
    }
  }
  return {
    pending,
    logout: () => run(true),
    retry: () => run(false),
    close() {
      ++generation;
      busy?.abort();
      busy = null;
    },
  };
}
