import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { browserThemeEnvironment, createThemeStore } from './store.js';
type Store = ReturnType<typeof createThemeStore>;
const ThemeContext = createContext<Store | null>(null);
export function ThemeProvider({ children, store }: PropsWithChildren<{ store?: Store }>) {
  const [value] = useState(() => store ?? createThemeStore(browserThemeEnvironment(window)));
  useEffect(() => value.start(), [value]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
  const store = useContext(ThemeContext);
  if (!store) throw Error('ThemeProvider required');
  return { ...useSyncExternalStore(store.subscribe, store.getSnapshot), setMode: store.setMode };
}
export function ThemePreference() {
  const { mode, setMode } = useTheme();
  return (
    <div className="theme-preference">
      <label htmlFor="theme-mode">Appearance</label>
      <select
        id="theme-mode"
        value={mode}
        onChange={(event) =>
          setMode(
            event.target.value === 'light'
              ? 'light'
              : event.target.value === 'dark'
                ? 'dark'
                : 'system',
          )
        }
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </div>
  );
}
