import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected scope dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
for (const replacement of ['Replace scope with B', 'Replace scope with new A generation']) {
  test(
    'generation replacement clears private state and rejects callbacks: ' + replacement,
    async ({ page }) => {
      await page.getByLabel('Private synthetic draft').fill('Private A dirty draft');
      await page.getByRole('button', { name: 'Queue delayed private callback' }).click();
      await page.getByRole('button', { name: 'Show private synthetic notice' }).click();
      await page.getByRole('button', { name: 'Select synthetic point' }).click();
      await page.getByRole('button', { name: 'Open private synthetic overlay' }).click();
      await expect(page.getByRole('dialog', { name: 'Private synthetic overlay' })).toBeVisible();
      // Simulate coordinator invalidation while modal content is active, without clicking through it.
      await page
        .getByRole('button', { name: replacement, includeHidden: true })
        .evaluate((button: HTMLButtonElement) => button.click());
      await expect(page.getByRole('dialog', { name: 'Private synthetic overlay' })).toHaveCount(0);
      await expect(page.getByText('Private synthetic notice', { exact: true })).toHaveCount(0);
      await expect(page.getByLabel('Private synthetic draft')).toHaveValue('');
      await expect(page.getByLabel('Private selection')).toHaveText('Selection: none');
      await expect(page.locator('html')).not.toHaveClass(/pt-dialog-scroll-lock/);
      await page.getByRole('button', { name: 'Deliver delayed synthetic callback' }).click();
      await expect(page.getByLabel('Delayed callback result')).toHaveText(
        'Delayed callback: discarded',
      );
      await expect(page.getByLabel('Private synthetic result')).toHaveText('Result: none');
      await expect(page.getByText('Old synthetic notice', { exact: true })).toHaveCount(0);
      await page.getByRole('button', { name: 'Clear synthetic private scope' }).click();
      await expect(page.getByLabel('Private synthetic draft')).toHaveCount(0);
      await expect(page.getByText('No private synthetic owner.')).toBeVisible();
    },
  );
}
test('ordinary errors and conflicts preserve drafts; uncertain writes offer reconciliation only', async ({
  page,
}) => {
  const draft = page.getByLabel('Private synthetic draft');
  await draft.fill('Safe synthetic unsaved content');
  await page.getByRole('button', { name: 'Simulate ordinary failure' }).click();
  await expect(draft).toHaveValue('Safe synthetic unsaved content');
  await expect(page.getByRole('status', { name: 'Unable to complete' })).toContainText(
    'safe draft remains',
  );
  await page.getByRole('button', { name: 'Simulate revision conflict' }).click();
  const conflict = page.getByRole('complementary', { name: 'Saved version changed' });
  await expect(conflict).toContainText('Saved revision 42: Synthetic canonical description');
  await expect(conflict).toContainText('Draft: Safe synthetic unsaved content');
  await conflict.getByRole('button', { name: 'Review changes' }).click();
  await expect(draft).toHaveValue('Safe synthetic unsaved content');
  await page.getByRole('button', { name: 'Simulate uncertain write' }).click();
  const uncertain = page.getByRole('complementary', { name: 'Submission outcome unknown' });
  await expect(uncertain.getByRole('button')).toHaveCount(1);
  await uncertain.getByRole('button', { name: 'Check outcome' }).click();
  await expect(
    page.getByText('Synthetic operation remains pending. No new submission was made.'),
  ).toBeVisible();
  await conflict.getByRole('button', { name: 'Discard draft' }).click();
  await expect(draft).toHaveValue('');
  await expect(conflict).toHaveCount(0);
});

test('safe conflict and uncertain feedback wraps in both themes at 320px', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page
    .getByLabel('Private synthetic draft')
    .fill('Synthetic long private description '.repeat(8));
  await page.getByRole('button', { name: 'Simulate revision conflict' }).click();
  await page.getByRole('button', { name: 'Simulate uncertain write' }).click();
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    const area = page.getByRole('region', { name: 'Synthetic private-scope and write feedback' });
    await area.screenshot({ path: info.outputPath(theme + '.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});
