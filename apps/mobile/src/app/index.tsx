import { View, Text, StyleSheet } from 'react-native';
import { Currency } from '@price-tracker/contracts';
import { createNativeTransport } from '../transport';
createNativeTransport(fetch); // No request or credential-storage access at startup.
export default function FoundationScreen() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Personal Price Tracker
      </Text>
      <Text>Your private shopping catalog is being built.</Text>
      <Text>Foundation preview · {Currency.parse('INR')}</Text>
      <Text>Store tracking and notifications are currently unavailable.</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '600', color: '#202124' },
});
