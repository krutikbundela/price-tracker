import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStyles, ThemePreference } from '../theme/ThemeProvider';
import { Currency } from '@price-tracker/contracts';
import { createNativeTransport, createNativeAuthTransport } from '../transport';
import { createNativeAuthPlatform } from '../features/auth/platform';
createNativeTransport(fetch); // No request or credential-storage access at startup.
createNativeAuthTransport(fetch); // Inert fixed-origin typed auth operations; no activation.
createNativeAuthPlatform(); // Factories only; platform lifecycle ports remain required.
export default function FoundationScreen() {
  const styles = useThemeStyles();
  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          Personal Price Tracker
        </Text>
        <Text style={styles.body}>Your private shopping catalog is being built.</Text>
        <Text style={styles.body}>Foundation preview · {Currency.parse('INR')}</Text>
        <Text style={styles.meta}>Store tracking and notifications are currently unavailable.</Text>
        <ThemePreference />
      </ScrollView>
    </SafeAreaView>
  );
}
