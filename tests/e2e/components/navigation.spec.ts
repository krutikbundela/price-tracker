import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected navigation dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});

test('manual tabs preserve stable identity, relationships and hidden-panel focus exclusion', async ({
  page,
}) => {
  const facts = page.getByRole('tab', { name: 'Synthetic facts', exact: true });
  const context = page.getByRole('tab', { name: 'Synthetic context', exact: true });
  const stableId = await context.getAttribute('id');
  if (!stableId) throw Error('Missing stable tab ID');
  await facts.focus();
  await page.keyboard.press('ArrowRight');
  await expect(context).toBeFocused();
  await expect(facts).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Synthetic context draft')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(context).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel', { name: 'Synthetic context', exact: true });
  const panelId = await context.getAttribute('aria-controls');
  if (!panelId) throw Error('Missing tab/panel relationship');
  await expect(panel).toHaveAttribute('id', panelId);
  await expect(page.getByRole('button', { name: 'Switch panel locally' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reorder synthetic tabs' }).click();
  await expect(context).toHaveAttribute('id', stableId);
  await expect(page.getByLabel('Selected stable tab')).toHaveText('Selected ID: context-id');
  await facts.click();
  await page.getByRole('button', { name: 'Switch panel locally' }).click();
  await expect(context).toBeFocused();
  await page.keyboard.press('Home');
  await expect(context).toBeFocused(); // Disabled first tab is skipped after reordering.
  await page.keyboard.press('End');
  await expect(facts).toBeFocused();
});

test('menu uses keyboard intents and dismissal with a valid return target under CSP', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const trigger = page.getByRole('button', { name: 'Synthetic secondary actions' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const review = page.getByRole('menuitem', { name: 'Review synthetic context' });
  await expect(review).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(
    page.getByRole('menuitem', { name: 'Request synthetic confirmation' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('Navigation intent')).toHaveText('Intent: confirm-id');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.locator('style')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('cursor pagination exposes no totals and blocks conflicting pending intents', async ({
  page,
}) => {
  const nav = page.getByRole('navigation', { name: 'Synthetic filtered items pagination' });
  await expect(nav.getByRole('button')).toHaveCount(1);
  const next = nav.getByRole('button', { name: 'Next page' });
  await next.click();
  await expect(next).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByLabel('Navigation intent')).toHaveText('Intent: opaque-synthetic-next');
  await next.evaluate((button: HTMLButtonElement) => button.click());
  await expect(nav).toContainText('Loading page');
  await page.getByRole('button', { name: 'Finish synthetic page' }).click();
  await expect(next).toBeDisabled();
  await expect(nav).not.toContainText(/total|page \d/i);
});

test('tabs and menu reflow in both themes at 320px without injected styles', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await page.getByRole('button', { name: 'Synthetic secondary actions' }).click();
    const menu = page.getByRole('menu');
    const box = await menu.boundingBox();
    if (!box) throw Error('Menu must be rendered');
    expect(box.width).toBeLessThanOrEqual(288);
    await expect(menu).toHaveCSS('z-index', '20');
    await expect(page.locator('style')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.screenshot({ path: info.outputPath(theme + '.png') });
    await page.keyboard.press('Escape');
  }
});
