import { beforeEach, expect, jest, test } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { getRandomBytesAsync } from 'expo-crypto';
import {
  createNativeAuthPlatform,
  createSecureVault,
  nativeOperationSecret,
  nativeRecordId,
} from '../src/features/auth/platform';
import { encodeEnvelope } from '../src/features/auth/envelope';

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-crypto', () => ({ getRandomBytesAsync: jest.fn() }));
beforeEach(() => {
  jest.clearAllMocks();
});
const namespace = 'local.pricetracker.foundation.development';
const id = '123e4567-e89b-42d3-a456-426614174001';

test('native platform factories are inert and supply no default lifecycle journal', () => {
  const platform = createNativeAuthPlatform();
  expect(Object.keys(platform).sort()).toEqual([
    'attachLifecycle',
    'createController',
    'createVault',
    'randomId',
    'randomSecret',
    'schedule',
  ]);
  platform.createVault(namespace);
  expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  expect(getRandomBytesAsync).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test('one namespaced key uses device-only unlocked protection without biometrics or sharing', async () => {
  const vault = createSecureVault(namespace);
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
  jest.mocked(SecureStore.setItemAsync).mockResolvedValue(undefined);
  jest.mocked(SecureStore.deleteItemAsync).mockResolvedValue(undefined);
  const encoded = encodeEnvelope({
    version: 1,
    namespace,
    origin: 'https://api.price-tracker.invalid',
    installation: id,
    intent: id,
    owner: id,
    family: id,
    rotation: '1',
    renewal: 'A'.repeat(43),
    absolute: '2026-11-29T00:00:00.000Z',
    recovery: null,
  });
  await vault.read();
  await vault.write(encoded);
  await vault.remove();
  const key = namespace + '.renewal.v1',
    options = {
      keychainService: namespace + '.credentials.v1',
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      requireAuthentication: false,
    };
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith(key, options);
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith(key, encoded, options);
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(key, options);
  expect(() => createSecureVault('wrong/path')).toThrow('namespace');
});

test('native storage errors never expose native error payloads; malformed writes are refused', async () => {
  const vault = createSecureVault(namespace);
  jest.mocked(SecureStore.getItemAsync).mockRejectedValueOnce(Error('sensitive-native-error'));
  await expect(vault.read()).rejects.toThrow('Protected storage unavailable');
  await expect(vault.write('{')).rejects.toThrow();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});

test('operation IDs use exactly 32 native random bytes; native failure has no weak fallback', async () => {
  jest.mocked(getRandomBytesAsync).mockResolvedValueOnce(new Uint8Array(32));
  await expect(nativeOperationSecret()).resolves.toBe('A'.repeat(43));
  expect(getRandomBytesAsync).toHaveBeenCalledWith(32);
  jest
    .mocked(getRandomBytesAsync)
    .mockResolvedValueOnce(Uint8Array.from({ length: 32 }, (_, i) => i));
  await expect(nativeOperationSecret()).resolves.toBe(
    'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8',
  );
  jest.mocked(getRandomBytesAsync).mockResolvedValueOnce(new Uint8Array(16));
  await expect(nativeRecordId()).resolves.toBe('00000000-0000-4000-8000-000000000000');
  jest.mocked(getRandomBytesAsync).mockRejectedValueOnce(Error('native unavailable'));
  await expect(nativeOperationSecret()).rejects.toThrow('native unavailable');
  jest.mocked(getRandomBytesAsync).mockResolvedValueOnce(new Uint8Array(31));
  await expect(nativeOperationSecret()).rejects.toThrow('Native randomness unavailable');
});
