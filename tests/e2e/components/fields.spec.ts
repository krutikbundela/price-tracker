import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected field dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});

test('submission errors are associated, focusable and preserve safe drafts', async ({ page }) => {
  const label = page.getByLabel('Synthetic label (required)', { exact: true });
  await expect(label).not.toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Submit local fields', exact: true }).click();
  await expect(label).toBeFocused();
  await expect(label).toHaveAttribute('aria-invalid', 'true');
  await expect(label).toHaveAttribute(
    'aria-describedby',
    'synthetic-label-help synthetic-label-error',
  );
  const summary = page.getByRole('region', { name: 'Review these fields' });
  await summary.getByRole('link', { name: /Synthetic option:/ }).click();
  await expect(page.getByLabel('Synthetic option (required)', { exact: true })).toBeFocused();
  await label.fill('Synthetic dirty draft');
  await page.getByRole('button', { name: 'Simulate safe refresh' }).click();
  await expect(label).toHaveValue('Synthetic dirty draft');
  await expect(page.getByLabel('Synthetic option (required)', { exact: true })).toHaveValue('b');
  await page.getByRole('button', { name: 'Simulate field error' }).click();
  await expect(label).toBeFocused();
  await expect(label).toHaveValue('Synthetic dirty draft');
  await expect(
    page.getByText('Synthetic field failure; correct this label.', { exact: true }),
  ).toBeVisible();
});

test('controlled selections, pending snapshots and switch confirmation retain their meaning', async ({
  page,
}) => {
  await page
    .getByLabel('Synthetic label (required)', { exact: true })
    .fill('Synthetic submitted draft');
  const selection = page.getByLabel('Synthetic option (required)', { exact: true });
  await selection.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(selection).toHaveValue('a');
  const acknowledgement = page.getByRole('checkbox', {
    name: 'Synthetic acknowledgement (required)',
  });
  await acknowledgement.focus();
  await page.keyboard.press('Space');
  await expect(acknowledgement).toBeChecked();
  const draft = page.getByRole('switch', { name: 'Synthetic draft switch (optional)' });
  await draft.focus();
  await page.keyboard.press('Space');
  await expect(draft).toBeChecked();
  await page.getByRole('button', { name: 'Submit local fields', exact: true }).click();
  await page
    .getByRole('form', { name: 'Synthetic controlled form' })
    .evaluate((form: HTMLFormElement) => {
      form.requestSubmit();
      form.requestSubmit();
    });
  await expect(
    page.getByText('Local field submissions: 1. No save request is sent.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Synthetic submitted snapshot')).toHaveText(
    'Local snapshot: Synthetic submitted draft; a; acknowledged true; enabled true.',
  );
  await expect(page.getByLabel('Synthetic label (required)', { exact: true })).toHaveValue(
    'Synthetic submitted draft',
  );
  const canonical = page.getByRole('switch', { name: 'Synthetic canonical switch (optional)' });
  await canonical.click();
  await expect(canonical).not.toBeChecked();
  await expect(canonical).toHaveAttribute('aria-busy', 'true');
  await canonical.evaluate((input: HTMLInputElement) => {
    input.click();
    input.click();
  });
  await page.getByRole('button', { name: 'Confirm local switch result' }).click();
  await expect(canonical).toBeChecked();
});

test('composition and paste-shaped input retain raw Unicode and do not implicitly submit', async ({
  page,
}) => {
  const label = page.getByLabel('Synthetic label (required)', { exact: true });
  const raw = '合成 🛍️ ' + 'long'.repeat(100);
  await label.dispatchEvent('compositionstart', { data: '合成' });
  await label.fill(raw);
  await page
    .getByRole('form', { name: 'Synthetic controlled form' })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(
    page.getByText('Local field submissions: 0. No save request is sent.', { exact: true }),
  ).toBeVisible();
  await label.dispatchEvent('compositionend', { data: raw });
  await expect(label).toHaveValue(raw);
  expect(await label.evaluate((input) => !input.hasAttribute('maxlength'))).toBe(true);
  const pasteAllowed = await label.evaluate((input) =>
    input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true })),
  );
  expect(pasteAllowed).toBe(true);
  await label.fill('Synthetic paste-shaped text 🛍️');
  await label.dispatchEvent('input', {
    inputType: 'insertFromPaste',
    data: 'Synthetic paste-shaped text 🛍️',
  });
  await expect(label).toHaveValue('Synthetic paste-shaped text 🛍️');
});

test('field labels, errors and hit areas reflow in both themes', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await page.getByRole('button', { name: 'Submit local fields', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Review these fields' })).toBeVisible();
    await expect(page.getByLabel(/A deliberately long synthetic field label/)).toHaveValue(
      'Synthetic read-only text',
    );
    for (const target of await page.locator('.pt-check-target').all()) {
      const box = await target.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(48);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page
      .getByRole('region', { name: 'Synthetic field composition', exact: true })
      .screenshot({ path: info.outputPath(theme + '.png') });
  }
});
