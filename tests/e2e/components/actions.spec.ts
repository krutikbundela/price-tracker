import { test, expect } from '@playwright/test';
test.beforeEach(async ({ context, baseURL, page }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected gallery dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});

test('named action controls guard pending/disabled intents and preserve keyboard activation', async ({
  page,
}) => {
  const action = page.getByRole('button', { name: 'Keyboard intent', exact: true });
  await action.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await action.click();
  await expect(page.getByRole('status', { name: 'Action count' })).toHaveText('Action intents: 3');
  const unavailable = page.getByRole('button', { name: 'Unavailable action', exact: true });
  await expect(unavailable).toBeDisabled();
  await unavailable.evaluate((button: HTMLButtonElement) => button.click());
  const pending = page.getByRole('button', { name: 'Begin pending intent', exact: true });
  await pending.click();
  const busy = page.getByRole('button', { name: /Begin pending intent/ });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await busy.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await busy.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('status', { name: 'Action count' })).toHaveText('Action intents: 4');
  await page.getByRole('button', { name: 'Finish local operation' }).click();
  await page.getByRole('button', { name: 'Add local intent', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Action count' })).toHaveText('Action intents: 5');
});

test('submit controller owns one intent; links retain navigation and isolation semantics', async ({
  page,
}) => {
  const form = page.getByRole('form', { name: 'Synthetic submit controller' });
  await form.getByRole('button').click();
  await form.evaluate((element: HTMLFormElement) => {
    element.requestSubmit();
    element.requestSubmit();
  });
  await expect(page.getByText('Form submissions: 1', { exact: true })).toBeVisible();
  const external = page.getByRole('link', {
    name: 'Synthetic external destination (external, opens in new tab)',
  });
  await expect(external).toHaveAttribute('href', 'https://example.invalid/synthetic');
  await expect(external).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(external).toHaveAttribute('referrerpolicy', 'no-referrer');
  await expect(page.getByRole('link', { name: 'Safe app entry' })).toHaveAttribute('href', '/');
});

test('all action variants retain target dimensions and wrap in both themes', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    for (const button of await page.locator('.pt-action').all()) {
      const box = await button.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: info.outputPath(theme + '.png'), fullPage: true });
  }
});
