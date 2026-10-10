import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { themes } from '@price-tracker/design-tokens';
function ThemedStack() {
  const { resolved } = useTheme();
  const color = themes[resolved];
  return (
    <Stack
      screenOptions={{
        title: 'Personal Price Tracker',
        headerStyle: { backgroundColor: color['color.background.surface'] },
        headerTintColor: color['color.text.primary'],
        contentStyle: { backgroundColor: color['color.background.page'] },
      }}
    />
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedStack />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
