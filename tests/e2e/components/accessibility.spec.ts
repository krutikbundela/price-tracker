import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected accessibility dispatch');
    await route.continue();
  });
  await page.goto('/gallery.html');
});
for (const theme of ['light', 'dark']) {
  for (const state of ['default', 'dialog', 'confirmation', 'menu', 'errors']) {
    test(`axe ${theme} ${state} under enforcing CSP`, async ({ page, browser }, info) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await page.getByLabel('Appearance').selectOption(theme);
      if (state === 'dialog')
        await page.getByRole('button', { name: 'Open synthetic dialog', exact: true }).click();
      if (state === 'confirmation')
        await page.getByRole('button', { name: 'Open synthetic confirmation' }).click();
      if (state === 'menu')
        await page.getByRole('button', { name: 'Synthetic secondary actions' }).click();
      if (state === 'errors') {
        await page.getByRole('button', { name: 'Simulate revision conflict' }).click();
        await page.getByRole('button', { name: 'Simulate uncertain write' }).click();
        await page.getByRole('button', { name: 'Simulate ordinary failure' }).click();
      }
      const result = await new AxeBuilder({ page }).analyze();
      await info.attach('synthetic-accessibility-result', {
        body: JSON.stringify({
          browser: browser.browserType().name(),
          version: browser.version(),
          theme,
          state,
          passes: result.passes.map((rule) => rule.id),
          incomplete: result.incomplete.map((rule) => ({
            id: rule.id,
            targets: rule.nodes.map((node) => node.target),
          })),
          violations: result.violations,
        }),
        contentType: 'application/json',
      });
      expect(result.passes.length).toBeGreaterThan(0);
      expect(result.violations).toEqual([]);
    });
  }
}
