import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected feedback dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
test('loading, empty, error, stale and success remain distinct with explicit notices', async ({
  page,
}) => {
  const state = page.getByLabel('Feedback state');
  await expect(page.getByRole('heading', { name: 'No synthetic records' })).toBeVisible();
  await state.selectOption('error');
  await expect(page.getByRole('heading', { name: 'Unable to load' })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Unable to load' })).toHaveAttribute(
    'aria-live',
    'polite',
  );
  await expect(page.getByRole('heading', { name: 'No synthetic records' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Loading synthetic records' })).toBeVisible();
  await expect(page.locator('.pt-skeleton')).toHaveCount(3);
  for (const bar of await page.locator('.pt-skeleton').all())
    await expect(bar).toHaveCSS('animation-name', 'none');
  await state.selectOption('stale');
  await expect(page.getByRole('heading', { name: 'Synthetic content is stale' })).toBeVisible();
  await page.getByRole('button', { name: 'Show local notice' }).click();
  await expect(page.getByText('Synthetic local notice — dismiss explicitly.')).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss notice' }).click();
  await expect(page.getByText('Synthetic local notice — dismiss explicitly.')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Required remediation remains visible' }),
  ).toBeVisible();
});
test('long content and feedback actions reflow with enlarged text in both themes', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    for (const state of ['loading', 'empty', 'error', 'stale', 'success']) {
      await page.getByLabel('Feedback state').selectOption(state);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.screenshot({ path: info.outputPath(theme + '.png'), fullPage: true });
  }
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Feedback state').selectOption('error');
  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  await retry.focus();
  await expect(retry).toBeFocused();
  await expect(retry).toBeInViewport();
});
