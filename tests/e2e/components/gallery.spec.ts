import { test, expect } from '@playwright/test';
test.beforeEach(async ({ context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected gallery dispatch');
    await route.continue();
  });
});
test('isolated synthetic gallery has inert callbacks and enforcing CSP', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') violations.push(m.text());
  });
  const response = await page.goto('/gallery.html');
  expect(response?.headers()['content-security-policy']).toContain("style-src-elem 'self'");
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthetic component gallery');
  await page.getByRole('button', { name: 'Record local intent', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Local intent count' })).toHaveText(
    'Local intents: 1',
  );
  expect(violations).toEqual([]);
});
test('gallery themes reflow at 320px without calling the API', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/gallery.html');
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath(theme + '.png'), fullPage: true });
  }
});
