import { parseThemeMode, type ThemeMode } from '@price-tracker/design-tokens';
export interface PreferenceStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
export interface ThemePreferenceAdapter {
  load(): Promise<ThemeMode>;
  save(mode: ThemeMode): Promise<void>;
}
export function createThemePreference(
  storage: PreferenceStorage,
  namespace: 'foundation' | 'development' | 'production',
): ThemePreferenceAdapter {
  const key = 'pt.mobile.' + namespace + '.theme.v1';
  let queue: Promise<void> = Promise.resolve();
  return {
    async load() {
      try {
        return parseThemeMode(await storage.getItem(key));
      } catch {
        return 'system';
      }
    },
    save(mode) {
      if (!['system', 'light', 'dark'].includes(mode))
        return Promise.reject(Error('Theme enum required'));
      const write = queue.then(() => storage.setItem(key, mode));
      queue = write.catch(() => {});
      return write;
    },
  };
}
