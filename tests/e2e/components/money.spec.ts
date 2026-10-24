import { test, expect } from '@playwright/test';
test.beforeEach(async ({ context, page, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected money dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
test('money drafts remain raw until explicit commit and invalid values never become amounts', async ({
  page,
}) => {
  const input = page.getByLabel('Synthetic amount (INR) (optional)', { exact: true });
  await expect(input).toHaveAttribute('type', 'text');
  await expect(input).toHaveAttribute('inputmode', 'decimal');
  const raw = '  ₹ 1,23,456.78  ';
  await input.fill(raw);
  await expect(input).toHaveValue(raw);
  await expect(page.getByLabel('Money result')).toHaveText('No validated amount.');
  await page.getByRole('button', { name: 'Commit local amount' }).click();
  await expect(page.getByLabel('Money result')).toHaveText(
    'Validated minor units: 12345678; exact display: ₹1,23,456.78',
  );
  await expect(input).toHaveValue(raw);
  for (const invalid of ['1.001', '-1', '10000000000.01', '1e3', '1.']) {
    await input.fill(invalid);
    await page.getByRole('button', { name: 'Commit local amount' }).click();
    await expect(input).toHaveValue(invalid);
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Money result')).toHaveText('No validated amount.');
  }
  await input.fill('0');
  await page.getByRole('button', { name: 'Commit local amount' }).click();
  await expect(page.getByLabel('Money result')).toHaveText(
    'Validated minor units: 0; exact display: ₹0.00',
  );
  await input.fill('');
  await page.getByRole('button', { name: 'Commit local amount' }).click();
  await expect(page.getByLabel('Money result')).toHaveText('Blank draft; no amount.');
});
test('maximum exact display wraps within both themes at 320px', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await page
      .getByLabel('Synthetic amount (INR) (optional)', { exact: true })
      .fill('10,00,00,00,000.00');
    await page.getByRole('button', { name: 'Commit local amount' }).click();
    await expect(page.getByLabel('Money result')).toHaveText(
      'Validated minor units: 1000000000000; exact display: ₹10,00,00,00,000.00',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page
      .getByRole('region', { name: 'Synthetic exact money input', exact: true })
      .screenshot({ path: info.outputPath(theme + '.png') });
  }
});
