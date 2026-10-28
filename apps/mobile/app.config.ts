import type { ExpoConfig } from 'expo/config';
for (const key of Object.keys(process.env))
  if (
    key.startsWith('EXPO_PUBLIC_') &&
    !['EXPO_PUBLIC_PT_API_ORIGIN', 'EXPO_PUBLIC_PT_RELEASE_ID'].includes(key)
  )
    throw new Error('Unapproved public build setting');
const config: ExpoConfig = {
  name: 'Personal Price Tracker',
  slug: 'personal-price-tracker',
  version: '0.1.0',
  scheme: 'price-tracker',
  plugins: [
    'expo-router',
    ['expo-secure-store', { faceIDPermission: false, configureAndroidBackup: true }],
  ],
  android: { package: 'local.pricetracker.foundation' },
  extra: { apiOrigin: 'https://api.price-tracker.invalid', foundation: true },
};
export default config;
