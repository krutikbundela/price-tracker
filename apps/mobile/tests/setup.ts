import { jest, afterEach } from '@jest/globals';
const blocked = jest.fn<typeof fetch>(async () => {
  throw new Error('Native test egress denied');
});
globalThis.fetch = blocked;
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) },
}));
afterEach(() => {
  blocked.mockClear();
});
