import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected price dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});

test('exact money, fee uncertainty and conditional offers retain different meanings', async ({
  page,
}) => {
  const price = page.getByRole('region', { name: 'Synthetic price and evidence', exact: true });
  await expect(price.locator('.pt-price-amount')).toHaveText('₹1,620.00');
  await expect(
    price.getByText('Mandatory fees unknown; the listed amount is not a checkout total.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    price.getByText('Synthetic delivery (delivery): Unknown', { exact: true }),
  ).toBeVisible();
  await expect(
    price.getByText('Synthetic handling (handling): ₹0.00', { exact: true }),
  ).toBeVisible();
  await expect(
    price.getByRole('list', { name: 'Conditional offers excluded from unconditional price' }),
  ).toContainText('₹1,500.00');
  await expect(price.getByText(/Reference MRP: ₹2,000.00/)).toBeVisible();
  await price.getByLabel('Synthetic price scenario').selectOption('known_zero_fee');
  await expect(
    price.getByText('Synthetic delivery (delivery): ₹0.00', { exact: true }),
  ).toBeVisible();
  await price.getByLabel('Synthetic price scenario').selectOption('known_total');
  await expect(price.locator('.pt-price-amount')).toHaveText('₹1,621.00');
  await expect(price.getByText('Known mandatory-fee total', { exact: true })).toBeVisible();
});

test('later failure or stock evidence preserves the older price and never presents held/stale evidence as current', async ({
  page,
}) => {
  const price = page.getByRole('region', { name: 'Synthetic price and evidence', exact: true });
  for (const scenario of ['failed', 'stock', 'held', 'unknown_age']) {
    await price.getByLabel('Synthetic price scenario').selectOption(scenario);
    await expect(price.getByText('Last known amount — not current', { exact: true })).toBeVisible();
    await expect(price.getByText('Current public observed price', { exact: true })).toHaveCount(0);
    await expect(price.getByText(/^Last priced observation:/).locator('time')).toHaveAttribute(
      'datetime',
      '2026-01-01T10:00:00.000Z',
    );
    if (scenario === 'failed')
      await expect(price.getByText(/^Latest check \(failed\):/).locator('time')).toHaveAttribute(
        'datetime',
        '2026-01-01T12:00:00.000Z',
      );
    if (scenario === 'stock')
      await expect(price.getByText(/^Availability observed:/).locator('time')).toHaveAttribute(
        'datetime',
        '2026-01-01T12:00:00.000Z',
      );
    if (scenario === 'held')
      await expect(price.getByText('Observation held for review', { exact: true })).toBeVisible();
  }
});

test('absent, invalid and revoked evidence never becomes zero or retained price content', async ({
  page,
}) => {
  const price = page.getByRole('region', { name: 'Synthetic price and evidence', exact: true });
  for (const scenario of ['no_observation', 'unsupported', 'revoked', 'expired_current']) {
    await price.getByLabel('Synthetic price scenario').selectOption(scenario);
    await expect(price.locator('.pt-price-amount')).toHaveCount(0);
    await expect(price.getByText(/₹/)).toHaveCount(0);
    await expect(price.getByText(/Source evidence:/)).toHaveCount(0);
  }
});

test('buying signals honor backend readiness, evidence windows and unavailable outcomes', async ({
  page,
}) => {
  const signal = page.getByRole('region', { name: 'Synthetic buying signal', exact: true });
  await expect(
    signal.getByRole('heading', {
      name: 'At least 10% below this listing’s recorded baseline',
    }),
  ).toBeVisible();
  await expect(signal.getByText('Recorded baseline: ₹1,800.00', { exact: true })).toBeVisible();
  await expect(signal.getByText(/^Effective baseline start:/).locator('time')).toHaveAttribute(
    'datetime',
    '2025-12-02T00:00:00.000Z',
  );
  await expect(
    signal.getByText(
      'Recorded support: 30 days of 30 days in the effective window. Requested span: 30 days.',
      { exact: true },
    ),
  ).toBeVisible();
  await signal.getByText('Calculation evidence', { exact: true }).click();
  await expect(
    signal.getByText(
      'Exact recorded support: 2592000000 ms. Effective window: 2592000000 ms. Requested window: 2592000000 ms.',
      { exact: true },
    ),
  ).toBeVisible();
  await signal.getByText('Calculation evidence', { exact: true }).click();
  await signal.getByLabel('Synthetic signal scenario').selectOption('insufficient_history');
  await expect(
    signal.getByRole('heading', { name: 'Insufficient history for a recorded baseline' }),
  ).toBeVisible();
  await expect(
    signal.getByText('Recorded baseline: Not ready; no measured baseline shown', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(signal.getByText(/₹1,800/)).toHaveCount(0);
  await signal.getByLabel('Synthetic signal scenario').selectOption('no_current_price');
  await expect(
    signal.getByText('Current amount in this assessment: Unavailable', { exact: true }),
  ).toBeVisible();
  for (const scenario of ['revoked', 'contradictory']) {
    await signal.getByLabel('Synthetic signal scenario').selectOption(scenario);
    await expect(signal.getByText(/₹/)).toHaveCount(0);
    await expect(
      signal.getByText(
        'Buying signal unavailable: evidence is missing, inconsistent or no longer permitted.',
        { exact: true },
      ),
    ).toBeVisible();
  }
});

test('zero, maximum and long context reflow in both themes without provider requests', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const price = page.getByRole('region', { name: 'Synthetic price and evidence', exact: true });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await price.getByLabel('Synthetic price scenario').selectOption('zero');
    await expect(price.locator('.pt-price-amount')).toHaveText('₹0.00');
    await price.getByLabel('Synthetic price scenario').selectOption('maximum');
    await expect(price.locator('.pt-price-amount')).toHaveText('₹10,00,00,00,000.00');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await price.screenshot({ path: info.outputPath(theme + '.png') });
    await page
      .getByRole('region', { name: 'Synthetic buying signal', exact: true })
      .screenshot({ path: info.outputPath(theme + '-signal.png') });
  }
});
