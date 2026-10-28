import {
  BrowserAuthCoordinator,
  type AuthBus,
  type AuthLock,
  type AuthSignal,
} from './coordinator.js';
import { createWebAuthTransport } from './transport.js';

export const coordinationKey = 'pt.web.auth-signal.v1';
const channelName = 'pt.web.auth.v1',
  lockName = 'pt.web.auth-renewal.v1';
/** Advisory delivery only; no credential, owner identity, operation secret or private data. */
type BrowserWindow = Window & { BroadcastChannel?: typeof BroadcastChannel };
export function createBrowserBus(target: BrowserWindow): AuthBus {
  let channel: BroadcastChannel | null = null;
  return {
    connect(receive) {
      try {
        const Constructor = target.BroadcastChannel;
        if (!Constructor) throw Error('BroadcastChannel unavailable');
        const active = new Constructor(channelName);
        active.onmessage = (event) => receive(event.data);
        channel = active;
      } catch {
        channel = null;
      }
      const storage = (event: StorageEvent) => {
        if (event.key !== coordinationKey || !event.newValue || event.newValue.length > 256) return;
        try {
          receive(JSON.parse(event.newValue));
        } catch {
          /* Invalid hints grant no state. */
        }
      };
      target.addEventListener('storage', storage);
      // Register this document's storage area for cross-document events. The
      // stored hint is never replayed or trusted as authentication state.
      try {
        void target.localStorage.getItem(coordinationKey);
      } catch {
        /* Optional messaging may be unavailable. */
      }
      return () => {
        target.removeEventListener('storage', storage);
        channel?.close();
        channel = null;
      };
    },
    publish(type) {
      const message: AuthSignal = { version: 1, type, eventId: target.crypto.randomUUID() };
      try {
        channel?.postMessage(message);
      } catch {
        /* Storage notification may remain available. */
      }
      try {
        target.localStorage.setItem(coordinationKey, JSON.stringify(message));
      } catch {
        /* Server mismatch checks remain mandatory. */
      }
    },
  };
}
export function createBrowserLock(target: Window): AuthLock | undefined {
  let manager: LockManager | undefined;
  try {
    manager = target.navigator.locks;
  } catch {
    return undefined;
  }
  if (!manager?.request) return undefined;
  return {
    async run(signal, operation) {
      const controller = new AbortController(),
        abort = () => controller.abort();
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
      const timer = target.setTimeout(abort, 30000);
      try {
        return await manager.request(
          lockName,
          { mode: 'exclusive', signal: controller.signal },
          operation,
        );
      } finally {
        target.clearTimeout(timer);
        signal.removeEventListener('abort', abort);
      }
    },
  };
}
/** Explicit composition; caller supplies the durable logout gate and synchronous mask. */
export function createBrowserAuthRuntime(options: {
  target: BrowserWindow;
  pendingLogout: () => boolean;
  maskPrivate: () => void;
}) {
  const { target } = options,
    lock = createBrowserLock(target);
  if (!target.isSecureContext) throw Error('Secure browser context required');
  const coordinator = new BrowserAuthCoordinator({
    environment: target.location.origin + '/api/v1',
    port: createWebAuthTransport(target.fetch.bind(target)),
    clock: { monotonic: () => target.performance.now(), wall: () => Date.now() },
    timers: {
      set: (callback, ms) => setTimeout(callback, ms),
      clear: (handle) => clearTimeout(handle),
    },
    randomId: () => target.crypto.randomUUID(),
    randomOperation: () => {
      const bytes = target.crypto.getRandomValues(new Uint8Array(32));
      return target
        .btoa(String.fromCharCode(...bytes))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replaceAll('=', '');
    },
    pendingLogout: options.pendingLogout,
    maskPrivate: options.maskPrivate,
    bus: createBrowserBus(target),
    ...(lock ? { lock } : {}),
  });
  const visibility = () => coordinator.setVisible(target.document.visibilityState === 'visible'),
    pagehide = () => coordinator.pageHide(),
    pageshow = () => coordinator.pageShow(),
    check = () => coordinator.signalVisibleCheck();
  let attached = false,
    disposed = false;
  return {
    coordinator,
    async start() {
      if (disposed) return false;
      if (!attached) {
        attached = true;
        target.document.addEventListener('visibilitychange', visibility);
        target.addEventListener('pagehide', pagehide);
        target.addEventListener('pageshow', pageshow);
        target.addEventListener('focus', check);
        target.addEventListener('online', check);
        visibility();
      }
      return coordinator.start();
    },
    close() {
      disposed = true;
      target.document.removeEventListener('visibilitychange', visibility);
      target.removeEventListener('pagehide', pagehide);
      target.removeEventListener('pageshow', pageshow);
      target.removeEventListener('focus', check);
      target.removeEventListener('online', check);
      coordinator.close();
      attached = false;
    },
  };
}
