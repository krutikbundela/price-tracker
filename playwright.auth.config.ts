import { defineConfig } from '@playwright/test';
import foundation from './playwright.config.js';
const port = process.env.FOUNDATION_WEB_PORT;
if (!port) throw Error('Missing owned auth harness port');
export default defineConfig({
  ...foundation,
  testDir: './tests/e2e/auth',
  testIgnore: [],
  outputDir: '.local/auth-browser-results',
  webServer: {
    command: '"' + process.execPath + '" --import tsx tests/e2e/support/serve-auth.ts ' + port,
    url: 'http://127.0.0.1:' + port + '/auth-harness.html',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
