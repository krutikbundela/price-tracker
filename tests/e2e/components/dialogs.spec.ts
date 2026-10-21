import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected dialog dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
test('dialog focus is contained, scrolling is bounded and Escape restores a valid target', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Open synthetic dialog', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Synthetic draft dialog' });
  await expect(dialog.getByRole('heading', { name: 'Synthetic draft dialog' })).toBeFocused();
  await expect(page.locator('html')).toHaveClass(/pt-dialog-scroll-lock/);
  // Radix preserves live-region ancestors; assert the actual background control is hidden.
  expect(
    await page
      .getByRole('button', { name: 'Open synthetic dialog', exact: true, includeHidden: true })
      .evaluate((element) => !!element.closest('[aria-hidden="true"]')),
  ).toBe(true);
  for (let count = 0; count < 12; count++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await dialog.getByRole('button', { name: 'Show long synthetic content' }).click();
  const close = dialog.getByRole('button', { name: 'Close presentation' });
  await close.focus();
  await expect(close).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator('html')).not.toHaveClass(/pt-dialog-scroll-lock/);
  await trigger.click();
  await page.getByRole('button', { name: 'Remove synthetic trigger' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Synthetic overlay return point' })).toBeFocused();
});
test('confirmation requires explicit intent and keeps pending/uncertain outcomes after dismissal', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Open synthetic confirmation' });
  await trigger.click();
  const dialog = page.getByRole('alertdialog', { name: 'Confirm synthetic consequence' });
  await expect(dialog.getByRole('button', { name: 'Keep synthetic item' })).toBeFocused();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep synthetic item' }).click();
  await expect(page.getByLabel('Confirmation intents')).toHaveText('Confirmation intents: 0');
  await trigger.click();
  await dialog.getByRole('button', { name: 'Confirm local intent' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel('Confirmation intents')).toHaveText('Confirmation intents: 1');
  await expect(page.getByRole('status', { name: 'Synthetic submitted operation' })).toContainText(
    'pending',
  );
  await trigger.click();
  await dialog
    .getByRole('button', { name: 'Confirm local intent' })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close presentation' }).click();
  await page.getByRole('button', { name: 'Mark synthetic outcome uncertain' }).click();
  await trigger.click();
  await expect(dialog).toContainText('reconcile before another attempt');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status', { name: 'Synthetic submitted operation' })).toContainText(
    'uncertain',
  );
  await expect(page.getByLabel('Confirmation intents')).toHaveText('Confirmation intents: 1');
});
test('portals inherit both themes under enforcing CSP with no injected style elements', async ({
  page,
}) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error')
      violations.push(JSON.stringify({ text: message.text(), location: message.location() }));
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(
        JSON.stringify({
          directive: event.effectiveDirective,
          blocked: event.blockedURI,
          source: event.sourceFile,
          line: event.lineNumber,
          sample: event.sample,
        }),
      );
    });
  });
  for (const [theme, background] of [
    ['light', 'rgb(255, 255, 255)'],
    ['dark', 'rgb(30, 41, 59)'],
  ] as const) {
    await page.getByLabel('Appearance').selectOption(theme);
    await page.getByRole('button', { name: 'Open synthetic dialog', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Synthetic draft dialog' });
    await expect(dialog).toHaveCSS('background-color', background);
    await expect(page.locator('style')).toHaveCount(0);
    const box = await dialog.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(288);
    expect(box?.height).toBeLessThanOrEqual(688);
    await page.keyboard.press('Escape');
  }
  expect(violations).toEqual([]);
});

test('dialog visual captures are separate from the product CSP check', async ({ page }, info) => {
  // Playwright 1.64 WebKit screenshot preparation injects/removes `body {}` to sync animations.
  // Enforcing CSP blocks that tool-generated style. Product CSP assertions above run without capture.
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Appearance').selectOption(theme);
    await page.getByRole('button', { name: 'Open synthetic dialog', exact: true }).click();
    await page.screenshot({ path: info.outputPath(theme + '.png') });
    await page.keyboard.press('Escape');
  }
});

test('initial validation and interactions make no CSP capability probes', async ({ page }) => {
  await page.addInitScript(() => {
    const events: string[] = [];
    Object.defineProperty(window, '__ptTestPolicyEvents', { value: events });
    document.addEventListener('securitypolicyviolation', (event) =>
      events.push(event.effectiveDirective + ':' + event.blockedURI),
    );
  });
  await page.reload();
  await page.getByRole('button', { name: 'Submit local fields', exact: true }).click();
  await page.getByLabel('Synthetic amount (INR) (optional)', { exact: true }).fill('12.34');
  await page.getByRole('button', { name: 'Commit local amount' }).click();
  await page.getByRole('button', { name: 'Open synthetic dialog', exact: true }).click();
  await page.keyboard.press('Escape');
  expect(
    await page.evaluate(
      () => (window as Window & { __ptTestPolicyEvents?: string[] }).__ptTestPolicyEvents,
    ),
  ).toEqual([]);
});
