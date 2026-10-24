import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected gallery dispatch');
    await route.continue();
  });
});

test('theme mappings retain reflow, text spacing, focus and reduced motion', async ({ page }) => {
  await page.goto('/gallery.html');
  for (const [width, padding] of [
    [320, '16px'],
    [639, '16px'],
    [640, '24px'],
    [1023, '24px'],
    [1024, '32px'],
  ] as const) {
    await page.setViewportSize({ width, height: 720 });
    await expect(page.locator('main')).toHaveCSS('padding-left', padding);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
    for (const element of document.querySelectorAll<HTMLElement>('p, h1, h2, label, button')) {
      element.style.lineHeight = '1.5';
      element.style.letterSpacing = '0.12em';
      element.style.wordSpacing = '0.16em';
    }
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Appearance').focus();
  await expect(page.getByLabel('Appearance')).toBeFocused();
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(page.getByLabel('Appearance')).toHaveCSS('outline-style', 'solid');
  await expect(page.getByLabel('Appearance')).toHaveCSS('outline-width', '3px');
  await expect(page.getByLabel('Appearance')).toHaveCSS('animation-name', 'none');
  await expect(page.getByLabel('Appearance')).toHaveCSS('transition-duration', '0s');
});
