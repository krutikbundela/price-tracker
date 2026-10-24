import { defineConfig } from '@playwright/test';
import foundation from './playwright.config.js';
const port = process.env.FOUNDATION_WEB_PORT;
if (!port) throw Error('Run-owned gallery port required');
export default defineConfig({
  ...foundation,
  testDir: './tests/e2e/components',
  outputDir: '.local/gallery-test-results',
  testIgnore: [],
  webServer: {
    command:
      '"' + process.execPath + '" --import tsx tests/e2e/support/serve-web.ts ' + port + ' gallery',
    url: 'http://127.0.0.1:' + port + '/gallery.html',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
