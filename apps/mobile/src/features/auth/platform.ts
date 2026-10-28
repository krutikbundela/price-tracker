import * as SecureStore from 'expo-secure-store';
import { getRandomBytesAsync } from 'expo-crypto';
import { Id, Secret } from '@price-tracker/contracts';
import { AppState } from 'react-native';
import { createNativeCredentialController, type CredentialVault } from './controller';
import { decodeEnvelope } from './envelope';
import { attachNativeAuthLifecycle, type LifecycleController } from './lifecycle';

export function createSecureVault(namespace: string): CredentialVault {
  if (!/^[a-zA-Z0-9.-]{1,128}$/.test(namespace)) throw Error('Invalid credential namespace');
  const key = namespace + '.renewal.v1';
  const options: SecureStore.SecureStoreOptions = Object.freeze({
    keychainService: namespace + '.credentials.v1',
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    requireAuthentication: false,
  });
  // Constructing the adapter performs no native reads, writes or probes.
  return {
    async read() {
      try {
        return await SecureStore.getItemAsync(key, options);
      } catch {
        throw Error('Protected storage unavailable');
      }
    },
    async write(value) {
      decodeEnvelope(value);
      try {
        await SecureStore.setItemAsync(key, value, options);
      } catch {
        throw Error('Protected storage unavailable');
      }
    },
    async remove() {
      try {
        await SecureStore.deleteItemAsync(key, options);
      } catch {
        throw Error('Protected storage unavailable');
      }
    },
  };
}
export async function nativeOperationSecret(): Promise<string> {
  // The synchronous Expo helper has a development Math.random fallback.
  // This async API has no weak fallback in the pinned 57.0.4 implementation.
  const bytes = await getRandomBytesAsync(32),
    alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  if (bytes.length !== 32) throw Error('Native randomness unavailable');
  let result = '',
    bits = 0,
    accumulator = 0;
  for (const byte of bytes) {
    accumulator = (accumulator << 8) | byte;
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      result += alphabet[(accumulator >>> bits) & 63];
    }
  }
  if (bits) result += alphabet[(accumulator << (6 - bits)) & 63];
  return Secret.parse(result);
}
export async function nativeRecordId(): Promise<string> {
  const bytes = await getRandomBytesAsync(16);
  if (bytes.length !== 16) throw Error('Native randomness unavailable');
  bytes[6] = ((bytes[6] ?? 0) & 15) | 64;
  bytes[8] = ((bytes[8] ?? 0) & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return Id.parse(
    `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`,
  );
}
export function createNativeAuthPlatform() {
  // There is deliberately no default journal or trusted clock-continuity epoch.
  // P11 must supply their pinned-build implementation before activation.
  return Object.freeze({
    createController: createNativeCredentialController,
    createVault: createSecureVault,
    randomSecret: nativeOperationSecret,
    randomId: nativeRecordId,
    schedule(delayMs: number, callback: () => void) {
      const timer = setTimeout(callback, delayMs);
      return () => clearTimeout(timer);
    },
    attachLifecycle(controller: LifecycleController) {
      return attachNativeAuthLifecycle(controller, {
        current: () => AppState.currentState,
        subscribe(event, listener) {
          const subscription = AppState.addEventListener(event, listener);
          return () => subscription.remove();
        },
      });
    },
  });
}
