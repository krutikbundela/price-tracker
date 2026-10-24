import {
  parseThemeMode,
  resolveMode,
  type ThemeMode,
  type ThemeName,
} from '@price-tracker/design-tokens';
export const THEME_KEY = 'pt.web.theme.v1';
export interface ThemeSnapshot {
  readonly mode: ThemeMode;
  readonly resolved: ThemeName;
}
export interface ThemeEnvironment {
  read(): unknown;
  write(mode: ThemeMode): void;
  system(): ThemeName | null;
  apply(theme: ThemeName): void;
  subscribeSystem(listener: () => void): () => void;
  subscribeStorage(listener: () => void): () => void;
}
export function createThemeStore(env: ThemeEnvironment) {
  const read = (): ThemeMode => {
    try {
      return parseThemeMode(env.read());
    } catch {
      return 'system';
    }
  };
  const system = (): ThemeName | null => {
    try {
      return env.system();
    } catch {
      return null;
    }
  };
  let snapshot: ThemeSnapshot = { mode: read(), resolved: 'light' };
  snapshot = { ...snapshot, resolved: resolveMode(snapshot.mode, system()) };
  const listeners = new Set<() => void>();
  let cleanup: (() => void) | undefined;
  let owners = 0;
  const publish = (mode: ThemeMode) => {
    const resolved = resolveMode(mode, system());
    env.apply(resolved);
    if (snapshot.mode === mode && snapshot.resolved === resolved) return;
    snapshot = { mode, resolved };
    for (const listener of listeners) listener();
  };
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setMode(mode: ThemeMode) {
      const safe = parseThemeMode(mode);
      try {
        env.write(safe);
      } catch {
        /* Memory choice remains usable. */
      }
      publish(safe);
    },
    start() {
      owners++;
      if (owners === 1) {
        const os = env.subscribeSystem(() => publish(snapshot.mode));
        const storage = env.subscribeStorage(() => publish(read()));
        cleanup = () => {
          os();
          storage();
        };
        publish(snapshot.mode);
      }
      let stopped = false;
      return () => {
        if (stopped) return;
        stopped = true;
        if (--owners === 0) {
          cleanup?.();
          cleanup = undefined;
        }
      };
    },
  };
}
export function browserThemeEnvironment(browser: Window): ThemeEnvironment {
  const media = () => {
    try {
      return browser.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return null;
    }
  };
  return {
    read: () => browser.localStorage.getItem(THEME_KEY),
    write: (mode) => browser.localStorage.setItem(THEME_KEY, mode),
    system: () => (media()?.matches ? 'dark' : 'light'),
    apply: (theme) => browser.document.documentElement.setAttribute('data-theme', theme),
    subscribeSystem(listener) {
      const query = media();
      query?.addEventListener('change', listener);
      return () => query?.removeEventListener('change', listener);
    },
    subscribeStorage(listener) {
      const handler = (event: StorageEvent) => {
        if (event.key === null || event.key === THEME_KEY) listener();
      };
      browser.addEventListener('storage', handler);
      return () => browser.removeEventListener('storage', handler);
    },
  };
}
