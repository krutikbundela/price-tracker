import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected history dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
test('history controls prepare explicit UTC raw/aggregate intents and guard pending activation', async ({
  page,
}) => {
  const gallery = page.getByRole('region', {
    name: 'Synthetic history models and controls',
    exact: true,
  });
  await gallery.getByLabel('Range start (UTC)').fill('2026-01-01T00:00:00.001');
  await gallery.getByRole('button', { name: 'Apply history range', exact: true }).click();
  await expect(gallery.getByLabel('Prepared history reads', { exact: true })).toHaveText(
    'Prepared history reads: 1',
  );
  await expect(gallery.getByLabel('Prepared history request', { exact: true })).toContainText(
    '"start":"2026-01-01T00:00:00.001Z"',
  );
  await expect(gallery.getByLabel('Prepared history request', { exact: true })).toContainText(
    '"limit":100',
  );
  await gallery.getByLabel('History mode').selectOption('aggregated');
  await gallery.getByLabel('Aggregation interval').selectOption('6h');
  await gallery.getByRole('button', { name: 'Apply history range', exact: true }).click();
  await expect(gallery.getByLabel('Prepared history reads', { exact: true })).toHaveText(
    'Prepared history reads: 2',
  );
  const request = await gallery.getByLabel('Prepared history request', { exact: true }).innerText();
  expect(request).toContain('"bucket":"6h"');
  expect(request).not.toContain('"cursor"');
  expect(request).not.toContain('"limit"');
  await gallery.getByRole('button', { name: 'Toggle synthetic history pending' }).click();
  await expect(gallery.getByLabel('Range start (UTC)')).toBeDisabled();
  await gallery
    .getByRole('button', { name: /^Apply history range/ })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(gallery.getByLabel('Prepared history reads', { exact: true })).toHaveText(
    'Prepared history reads: 2',
  );
});
test('invalid ranges and empty scopes expose focusable errors; pagination preserves dirty drafts', async ({
  page,
}) => {
  const gallery = page.getByRole('region', {
    name: 'Synthetic history models and controls',
    exact: true,
  });
  await gallery.getByLabel('Range end (UTC)').fill('2026-01-01T00:00');
  await gallery.getByRole('button', { name: 'Apply history range', exact: true }).click();
  await expect(gallery.getByRole('region', { name: 'Review these fields' })).toBeFocused();
  await gallery.getByRole('link', { name: /Range end:/ }).click();
  await expect(gallery.getByLabel('Range end (UTC)')).toBeFocused();
  await gallery.getByLabel('Range end (UTC)').fill('2026-01-02T00:00');
  await gallery.getByLabel('History mode').selectOption('');
  await gallery.getByRole('button', { name: 'Apply history range', exact: true }).click();
  await expect(
    gallery.getByText('Choose a supported history mode.', { exact: true }),
  ).toBeVisible();
  await gallery.getByLabel('History mode').selectOption('raw');
  for (let index = 1; index <= 8; index++)
    await gallery
      .getByRole('checkbox', { name: 'Synthetic source ' + index + ' (optional)', exact: true })
      .uncheck();
  await gallery.getByRole('button', { name: 'Apply history range', exact: true }).click();
  await expect(
    gallery.getByText('Choose one to eight distinct available history sources.', { exact: true }),
  ).toBeVisible();
  await expect(gallery.getByLabel('Prepared history reads', { exact: true })).toHaveText(
    'Prepared history reads: 0',
  );
  await gallery
    .getByRole('checkbox', { name: 'Synthetic source 1 (optional)', exact: true })
    .check();
  await gallery.getByLabel('Range start (UTC)').fill('2026-01-01T00:30');
  await gallery
    .getByRole('navigation', {
      name: 'Synthetic observations for the displayed fixture range pagination',
    })
    .getByRole('button', { name: 'Next page', exact: true })
    .click();
  await expect(gallery.getByLabel('Range start (UTC)')).toHaveValue('2026-01-01T00:30');
  await expect(gallery.getByLabel('Prepared history pages', { exact: true })).toHaveText(
    'Prepared history pages: 1',
  );
});
test('coincident identities keep slots and valid selection through refresh/aggregation, never through empty or carried-only data', async ({
  page,
}) => {
  const gallery = page.getByRole('region', {
    name: 'Synthetic history models and controls',
    exact: true,
  });
  const slots = gallery.getByRole('list', { name: 'Synthetic stable history slots' }).locator('li');
  const before = (await slots.allTextContents()).sort();
  await expect(slots).toHaveCount(8);
  await gallery
    .getByRole('button', { name: 'Inspect Synthetic source 1 observation', exact: true })
    .click();
  await gallery.getByRole('button', { name: 'Refresh synthetic history order' }).click();
  expect((await slots.allTextContents()).sort()).toEqual(before);
  await expect(gallery.getByLabel('Synthetic history selection', { exact: true })).toHaveText(
    'Selection: Synthetic source 1',
  );
  await gallery.getByRole('button', { name: 'Load synthetic aggregate history' }).click();
  await expect(gallery.getByLabel('Synthetic history selection', { exact: true })).toHaveText(
    'Selection: Synthetic source 1',
  );
  await expect(gallery.getByText(/Returned facts: 8\. Series: 8\. Mode: aggregated/)).toBeVisible();
  await gallery.getByRole('button', { name: 'Load synthetic empty history' }).click();
  await expect(gallery.getByLabel('Synthetic history selection', { exact: true })).toHaveText(
    'Selection: none',
  );
  await gallery.getByRole('button', { name: 'Load synthetic boundary support' }).click();
  await expect(gallery.getByRole('button', { name: /^Inspect Synthetic source/ })).toHaveCount(0);
  await expect(
    gallery.getByText(
      'No synthetic selectable observations. Boundary support never creates an observation.',
      { exact: true },
    ),
  ).toBeVisible();
});
for (const replacement of ['owner', 'generation', 'item round trip'])
  test('late selection is fenced after ' + replacement, async ({ page }) => {
    const gallery = page.getByRole('region', {
      name: 'Synthetic history models and controls',
      exact: true,
    });
    await gallery
      .getByRole('button', { name: 'Inspect Synthetic source 1 observation', exact: true })
      .click();
    await gallery
      .getByRole('button', { name: 'Queue delayed synthetic history selection' })
      .click();
    if (replacement === 'owner')
      await gallery
        .getByRole('button', { name: 'Replace synthetic history owner', exact: true })
        .click();
    else if (replacement === 'generation')
      await gallery
        .getByRole('button', { name: 'Replace synthetic history A generation', exact: true })
        .click();
    else {
      await gallery.getByRole('button', { name: 'Switch synthetic history item' }).click();
      await gallery.getByRole('button', { name: 'Switch synthetic history item' }).click();
    }
    await expect(gallery.getByLabel('Synthetic history selection', { exact: true })).toHaveText(
      'Selection: none',
    );
    await gallery
      .getByRole('button', { name: 'Deliver delayed synthetic history selection' })
      .click();
    await expect(gallery.getByLabel('Delayed history selection', { exact: true })).toHaveText(
      'Delayed history selection: discarded',
    );
    await expect(gallery.getByLabel('Synthetic history selection', { exact: true })).toHaveText(
      'Selection: none',
    );
  });
test('history form and long scope labels reflow in both themes', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const form = page.getByRole('form', { name: 'History range and sources', exact: true });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await form.screenshot({ path: info.outputPath(theme + '.png') });
  }
});
