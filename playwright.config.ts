import { defineConfig } from '@playwright/test';
import { createServer } from 'node:net';
// Reserve a currently free loopback port; occupied ports fail in the owned server, never attach.
const port = process.env.FOUNDATION_WEB_PORT
  ? Number(process.env.FOUNDATION_WEB_PORT)
  : await new Promise<number>((ok, bad) => {
      const server = createServer();
      server.once('error', bad);
      server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Missing local port');
        server.close((error) => (error ? bad(error) : ok(address.port)));
      });
    });
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error('Invalid assigned test port');
process.env.FOUNDATION_WEB_PORT = String(port);
const origin = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '*.spec.ts',
  testIgnore: ['**/components/**'],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  use: { baseURL: origin, browserName: 'chromium', trace: 'off', screenshot: 'off', video: 'off' },
  webServer: {
    command: '"' + process.execPath + '" --import tsx tests/e2e/support/serve-web.ts ' + port,
    url: origin,
    reuseExistingServer: false,
    timeout: 30000,
  },
});
