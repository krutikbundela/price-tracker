import {
  createClient,
  createNativeAuthClient,
  type FetchTransport,
} from '@price-tracker/api-client';
export function createNativeAuthTransport(fetch: FetchTransport) {
  return createNativeAuthClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
    timeoutMs: 20000,
  });
}
export function createNativeTransport(
  fetch: FetchTransport,
  headers: () => Promise<Readonly<Record<string, string>>> = async () => ({}),
) {
  return createClient({
    fetch,
    base: 'https://api.price-tracker.invalid/api/v1',
    credentials: 'omit',
    headers: async () => {
      const value = await headers();
      if (Object.keys(value).some((key) => key.toLowerCase() === 'x-pt-client'))
        throw new Error('Native marker is platform-owned');
      return { ...value, 'X-PT-Client': 'native' };
    },
  });
}
