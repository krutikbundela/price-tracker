import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const chart = (page: Page) =>
  page.getByRole('region', { name: 'Synthetic scoped chart', exact: true });
const detail = (page: Page) => chart(page).getByRole('region', { name: 'Selected history fact' });
const open = async (page: Page) => {
  await page.getByRole('button', { name: 'Open synthetic chart preview', exact: true }).click();
  await expect(chart(page).locator('.pt-history-plot svg.recharts-surface')).toBeVisible();
};

test.beforeAll(async ({ browser }) => {
  console.log('History chart browser: ' + browser.browserType().name() + ' ' + browser.version());
});

test.beforeEach(async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Run-owned origin required');
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || url.pathname.startsWith('/api/'))
      throw Error('Unexpected chart dispatch');
    await route.continue();
  });
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { chartCspViolations: violations });
    document.addEventListener('securitypolicyviolation', (event) =>
      violations.push(event.violatedDirective),
    );
  });
  await page.goto('/gallery.html');
});

test('chart is lazy and eight coincident identities remain inspectable by keyboard', async ({
  page,
}) => {
  const chunks = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((name) => /HistoryPlot-.*\.js/.test(name)),
    );
  expect(await chunks()).toEqual([]);
  await open(page);
  expect((await chunks()).length).toBeGreaterThan(0);
  const root = chart(page),
    legend = root.getByRole('list', { name: 'History series legend' });
  await expect(legend.getByRole('button')).toHaveCount(8);
  expect(
    new Set(
      await legend
        .locator('[data-marker]')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-marker'))),
    ).size,
  ).toBe(8);
  await expect(root.locator('.recharts-line-curve')).toHaveCount(16);
  await expect(root.locator('.pt-history-plot [data-observation]')).toHaveCount(32);
  for (const path of await root
    .locator('.recharts-line-curve')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d') ?? ''))) {
    expect(path).toMatch(/^M/);
    expect(path).not.toMatch(/[CQ]/); // Piecewise linear; no interpolated smoothing.
    expect((path.match(/L/g) ?? []).length).toBe(1); // Each reported gap separates the two actual pairs.
  }
  const target = legend.getByRole('button', { name: 'Synthetic source 1; circle', exact: true });
  await target.focus();
  await page.keyboard.press('Enter');
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  await expect(detail(page)).toContainText('Exact amount: ₹1,620.00');
  await expect(detail(page).locator('time')).toHaveAttribute(
    'datetime',
    '2026-01-01T01:00:00.000Z',
  );
  await expect(root.locator('.pt-history-plot [data-selected="true"]')).toHaveCount(1);
  const inspect = root.getByRole('button', {
    name: 'Inspect observation from Synthetic source 8, 2026-01-01T04:00:00.000Z',
    exact: true,
  });
  await inspect.focus();
  await page.keyboard.press('Space');
  await expect(detail(page)).toContainText('Selected historical fact: Synthetic source 8');
  await expect(detail(page)).toContainText('Exact amount: ₹1,500.00');
  await page.getByLabel('Appearance').selectOption('dark');
  await expect(detail(page)).toContainText('Exact amount: ₹1,500.00');
  await expect(root.locator('.recharts-line-curve')).toHaveCount(16);
  expect(
    await page.evaluate(
      () => (window as unknown as { chartCspViolations: string[] }).chartCspViolations,
    ),
  ).toEqual([]);
});

test('aggregates expose actual extrema and empty bins without connecting fabricated samples', async ({
  page,
}) => {
  await open(page);
  await chart(page).getByRole('button', { name: 'Load aggregate chart', exact: true }).click();
  const root = chart(page);
  await expect(root.locator('.recharts-line-curve')).toHaveCount(0);
  await expect(root.locator('.pt-history-plot [data-observation]')).toHaveCount(24);
  await expect(root.getByRole('table')).toContainText('No in-bin observation');
  await expect(root.getByRole('table')).toContainText('Quality hold: yes');
  await expect(root.getByRole('table')).toContainText('Identity change: yes');
  const minimum = root.getByRole('button', {
    name: 'Inspect minimum from Synthetic source 1, 2026-01-01T04:00:00.000Z',
    exact: true,
  });
  await minimum.click();
  await expect(detail(page)).toContainText('₹1,500.00');
  await expect(detail(page).locator('time')).toHaveAttribute(
    'datetime',
    '2026-01-01T04:00:00.000Z',
  );
  await expect(detail(page)).toContainText('Availability detail is not supplied');
  await root.getByRole('button', { name: 'Load empty chart', exact: true }).click();
  await expect(root.locator('.pt-history-plot')).toHaveCount(0);
  await expect(detail(page)).not.toContainText('Selected historical fact:');
  await root.getByRole('button', { name: 'Load carried-only chart', exact: true }).click();
  await expect(root.locator('.pt-history-plot')).toHaveCount(0);
  await root.getByText('Modeled boundary support; not new observations', { exact: true }).click();
  await expect(
    root.getByText('Original pre-range observation:', { exact: false }).first(),
  ).toBeVisible();
  await expect(root.getByRole('button', { name: /^Inspect observation from/ })).toHaveCount(0);
});

for (const transition of [
  'owner',
  'generation',
  'item',
  'old response',
  'error',
  'invalid',
] as const) {
  test(
    'chart clears private facts and rejects queued callbacks after ' + transition,
    async ({ page }) => {
      await open(page);
      await chart(page)
        .getByRole('list', { name: 'History series legend' })
        .getByRole('button')
        .first()
        .click();
      await chart(page)
        .getByRole('button', { name: 'Queue delayed chart selection', exact: true })
        .click();
      if (transition === 'owner')
        await page.getByRole('button', { name: 'Replace chart owner', exact: true }).click();
      if (transition === 'generation')
        await page.getByRole('button', { name: 'Replace chart A generation', exact: true }).click();
      if (transition === 'item')
        await chart(page)
          .getByRole('button', { name: 'Switch chart item and wait', exact: true })
          .click();
      if (transition === 'old response')
        await chart(page)
          .getByRole('button', { name: 'Advance chart context with old response', exact: true })
          .click();
      if (transition === 'error')
        await chart(page).getByRole('button', { name: 'Show chart error', exact: true }).click();
      if (transition === 'invalid')
        await chart(page)
          .getByRole('button', { name: 'Load invalid chart fixture', exact: true })
          .click();
      await expect(chart(page).getByText(/^Selected historical fact:/)).toHaveCount(0);
      if (!['owner', 'generation'].includes(transition)) {
        await expect(chart(page).getByRole('table')).toHaveCount(0);
        await expect(chart(page).locator('.pt-history-plot')).toHaveCount(0);
      }
      await page
        .getByRole('button', { name: 'Deliver queued chart selection', exact: true })
        .click();
      await expect(page.getByLabel('Queued chart selection result', { exact: true })).toHaveText(
        'Queued chart selection: discarded',
      );
      await expect(chart(page).getByText(/^Selected historical fact:/)).toHaveCount(0);
    },
  );
}

test('incomplete gap metadata removes all continuous lines', async ({ page }) => {
  await open(page);
  await chart(page).getByRole('button', { name: 'Load truncated-gap chart', exact: true }).click();
  await expect(chart(page).locator('.recharts-line-curve')).toHaveCount(0);
  await expect(chart(page).locator('.pt-history-plot [data-observation]')).toHaveCount(32);
  await expect(chart(page).getByText(/Only separate observed markers are drawn/)).toBeVisible();
});

test('source and variant markup remain inert escaped text', async ({ page }) => {
  await open(page);
  await chart(page)
    .getByRole('button', { name: 'Load untrusted chart labels', exact: true })
    .click();
  const root = chart(page);
  await expect(root.getByRole('table')).toContainText('<svg onload="alert(1)">synthetic</svg>');
  const label = root
    .getByRole('list', { name: 'History series legend' })
    .getByRole('button')
    .first();
  await expect(label).toContainText('<img src="https://untrusted.invalid/" onerror="alert(1)">');
  await label.click();
  await expect(detail(page)).toContainText('<svg onload="alert(1)">synthetic</svg>');
  await expect(
    root.locator('img, script, iframe, foreignObject, svg[onload], [onerror]'),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as unknown as { chartCspViolations: string[] }).chartCspViolations,
    ),
  ).toEqual([]);
});

test('failed lazy renderer retains exact data and inspection controls', async ({ page }) => {
  await page.route('**/HistoryPlot-*.js', (route) => route.abort());
  await page.getByRole('button', { name: 'Open synthetic chart preview', exact: true }).click();
  await expect(chart(page).getByText(/The plot could not be loaded/)).toBeVisible();
  await expect(chart(page).getByRole('table')).toBeVisible();
  await chart(page)
    .getByRole('button', {
      name: 'Inspect observation from Synthetic source 1, 2026-01-01T01:00:00.000Z',
      exact: true,
    })
    .click();
  await expect(detail(page)).toContainText('₹1,620.00');
});

for (const theme of ['light', 'dark']) {
  test(
    'chart reflows and exposes an accessible exact alternative in ' + theme,
    async ({ page, browser }, info) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await page.getByLabel('Appearance').selectOption(theme);
      await open(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
      const result = await new AxeBuilder({ page })
        .include('[aria-label="Synthetic scoped chart"]')
        .analyze();
      await info.attach('chart-accessibility', {
        body: JSON.stringify({
          theme,
          browser: browser.version(),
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
      await chart(page)
        .locator('.pt-history-plot')
        .screenshot({ path: info.outputPath(theme + '-320-chart.png') });
      await chart(page)
        .getByRole('region', { name: 'History data; scroll horizontally if needed' })
        .focus();
      await expect(
        chart(page).getByRole('region', { name: 'History data; scroll horizontally if needed' }),
      ).toBeFocused();
      await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
      const canvasText = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'CanvasText';
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      });
      await expect(chart(page).locator('.recharts-line-curve').first()).toHaveCSS(
        'stroke',
        canvasText,
      );
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
      await page.setViewportSize({ width: 1024, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        1024,
      );
    },
  );
}
