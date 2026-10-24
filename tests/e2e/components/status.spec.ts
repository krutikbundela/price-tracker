import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected status dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});

test('independent states are named and stable badges never announce or imply receipt', async ({
  page,
}) => {
  const gallery = page.getByRole('region', {
    name: 'Synthetic status and time evidence',
    exact: true,
  });
  for (const name of ['tracking', 'access', 'quality', 'availability', 'freshness', 'delivery']) {
    const dimension = gallery.getByRole('region', { name: name + ' states', exact: true });
    await expect(
      dimension.getByText('Status unavailable (' + name + ')', { exact: true }),
    ).toBeVisible();
    await expect(dimension.locator('[aria-live], [role=status], [role=alert], button')).toHaveCount(
      0,
    );
  }
  await expect(gallery.getByText('Observation held for review', { exact: true })).toBeVisible();
  await expect(gallery.getByText('Data use unsupported', { exact: true })).toBeVisible();
  await expect(
    gallery.getByText('Synthetic provider accepted submission; receipt and reading unconfirmed', {
      exact: true,
    }),
  ).toBeVisible();
});

test('a later failed check never updates the last priced observation or age', async ({ page }) => {
  const gallery = page.getByRole('region', {
    name: 'Synthetic status and time evidence',
    exact: true,
  });
  const price = gallery.getByText(/^Last priced observation:/);
  const before = await price.innerText();
  await expect(price.locator('time')).toHaveAttribute('datetime', '2026-01-01T10:00:00.000Z');
  await page.getByRole('button', { name: 'Record later failed synthetic check' }).click();
  await expect(price).toHaveText(before);
  await expect(gallery.getByText('2 hours before reference time', { exact: true })).toBeVisible();
  await expect(gallery.getByText(/^Latest check \(failed\):/).locator('time')).toHaveAttribute(
    'datetime',
    '2026-01-01T12:00:00.000Z',
  );
  await expect(
    gallery.getByText('Unreported observation: Time unknown', { exact: true }),
  ).toBeVisible();
  await expect(gallery.getByText('Observation outdated', { exact: true }).last()).toHaveAttribute(
    'aria-describedby',
    'synthetic-stale-explanation',
  );
});

test('long status meanings reflow in both themes at 320 CSS pixels', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const gallery = page.getByRole('region', {
    name: 'Synthetic status and time evidence',
    exact: true,
  });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await gallery.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await gallery.screenshot({ path: info.outputPath(theme + '.png') });
  }
});
