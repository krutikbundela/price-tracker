import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  type PropsWithChildren,
} from 'react';
import {
  useColorScheme,
  StatusBar,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  parseThemeMode,
  resolveMode,
  type ThemeMode,
  type ThemeName,
} from '@price-tracker/design-tokens';
import { createThemePreference, type ThemePreferenceAdapter } from './preference';
import { nativeThemeStyles } from './styles';
interface ThemeValue {
  mode: ThemeMode;
  resolved: ThemeName;
  setMode(mode: ThemeMode): void;
}
const ThemeContext = createContext<ThemeValue | null>(null);
export function ThemeProvider({
  children,
  preference,
}: PropsWithChildren<{ preference?: ThemePreferenceAdapter }>) {
  const [adapter] = useState(() => preference ?? createThemePreference(AsyncStorage, 'foundation'));
  const [mode, update] = useState<ThemeMode>('system');
  const revision = useRef(0);
  const os = useColorScheme();
  useEffect(() => {
    let mounted = true;
    const entry = revision.current;
    void adapter
      .load()
      .then((value) => {
        if (mounted && entry === revision.current) update(parseThemeMode(value));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [adapter]);
  const setMode = useCallback(
    (input: ThemeMode) => {
      const value = parseThemeMode(input);
      revision.current++;
      update(value);
      void adapter.save(value).catch(() => {});
    },
    [adapter],
  );
  const resolved = resolveMode(mode, os === 'light' || os === 'dark' ? os : null);
  const value = useMemo(() => ({ mode, resolved, setMode }), [mode, resolved, setMode]);
  return (
    <ThemeContext.Provider value={value}>
      <StatusBar barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'} />
      {children}
    </ThemeContext.Provider>
  );
}
export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw Error('Native ThemeProvider required');
  return value;
}
export function useThemeStyles() {
  const { resolved } = useTheme();
  const { width } = useWindowDimensions();
  return useMemo(() => nativeThemeStyles(resolved, width), [resolved, width]);
}
export function ThemePreference() {
  const { mode, setMode } = useTheme();
  const styles = useThemeStyles();
  return (
    <View>
      <Text style={styles.label}>Appearance</Text>
      <View style={styles.themeChoices}>
        {(['system', 'light', 'dark'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={'Appearance: ' + value}
            accessibilityState={{ checked: mode === value }}
            onPress={() => setMode(value)}
            style={[styles.choice, mode === value && styles.selected]}
          >
            <Text style={mode === value ? styles.selectedLabel : styles.label}>
              {value.charAt(0).toUpperCase() + value.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
