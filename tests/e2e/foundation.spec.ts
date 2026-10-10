import { test, expect } from '@playwright/test';
test('built inert shell is accessible and emits no provider/API requests', async ({
  page,
  baseURL,
}) => {
  if (process.env.FOUNDATION_FORCE_FAILURE === '1')
    throw new Error('FOUNDATION_DELIBERATE_FAILURE');
  if (!baseURL) throw new Error('Owned origin required');
  const unexpected: string[] = [];
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/')) {
      unexpected.push(url.origin + url.pathname);
      await route.abort();
    } else await route.continue();
  });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Personal Price Tracker', level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText('Store tracking and notifications are currently unavailable.'),
  ).toBeVisible();
  await expect(page.locator('main')).toHaveCount(1);
  expect(unexpected).toEqual([]);
});
