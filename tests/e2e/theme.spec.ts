import { test, expect } from '@playwright/test';
test.beforeEach(async ({ context, baseURL }) => {
  if (!baseURL) throw Error('Owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected dispatch: ' + url.origin + url.pathname);
    await route.continue();
  });
});
test('theme preference, OS changes, storage events, reload and portal root under CSP', async ({
  page,
}, testInfo) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') violations.push(m.text());
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  const response = await page.goto('/');
  expect(response?.headers()['content-security-policy']).toContain("style-src-elem 'self'");
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.screenshot({ path: testInfo.outputPath('dark.png'), fullPage: true });
  await page.getByLabel('Appearance').selectOption('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.getByLabel('Appearance')).toHaveValue('light');
  await page.screenshot({ path: testInfo.outputPath('light.png'), fullPage: true });
  await page.getByLabel('Appearance').selectOption('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.evaluate(() => {
    localStorage.setItem('pt.web.theme.v1', 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pt.web.theme.v1' }));
    const portal = document.createElement('div');
    portal.id = 'portal-check';
    portal.className = 'bg-surface text-content';
    portal.textContent = 'Portal surface';
    document.body.append(portal);
  });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#portal-check')).toHaveCSS('background-color', 'rgb(30, 41, 59)');
  expect(violations).toEqual([]);
});
test('an actual second tab receives the nonsecret preference update', async ({ page, context }) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.goto('/');
  await page.getByLabel('Appearance').selectOption('dark');
  await expect(other.getByLabel('Appearance')).toHaveValue('dark');
  await expect(other.locator('html')).toHaveAttribute('data-theme', 'dark');
  await other.close();
});
test('first paint uses stored preference before React with unavailable storage fallback', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('pt.web.theme.v1', 'dark');
  });
  await page.route('**/assets/*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#root')).toBeEmpty();
  await page.unroute('**/assets/*.js');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    });
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByLabel('Appearance')).toHaveValue('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
