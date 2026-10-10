import { jest, afterEach } from '@jest/globals';
const blocked = jest.fn<typeof fetch>(async () => {
  throw new Error('Native test egress denied');
});
globalThis.fetch = blocked;
afterEach(() => {
  blocked.mockClear();
});
