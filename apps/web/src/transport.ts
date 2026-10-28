import { createClient, type FetchTransport } from '@price-tracker/api-client';
export function createWebTransport(
  fetch: FetchTransport,
  headers: () => Promise<Readonly<Record<string, string>>> = async () => ({}),
) {
  return createClient({
    fetch,
    base: '/api/v1',
    credentials: 'same-origin',
    timeoutMs: 20000,
    headers: async () => {
      const value = await headers();
      if (
        Object.keys(value).some((key) =>
          ['authorization', 'x-pt-client'].includes(key.toLowerCase()),
        )
      )
        throw new Error('Invalid web credential transport');
      return value;
    },
  });
}
