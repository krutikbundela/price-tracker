import { test, expect } from '@playwright/test';
test.beforeAll(async ({ browser }) => {
  console.log('Owned auth coordination browser:', browser.browserType().name(), browser.version());
});
test.beforeEach(async ({ context, request, baseURL }) => {
  if (!baseURL) throw Error('Owned origin required');
  await context.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin !== baseURL)
      throw Error('Unexpected auth-harness egress');
    await route.continue();
  });
  expect((await request.post('/__synthetic/control', { data: { action: 'reset' } })).ok()).toBe(
    true,
  );
});
test('actual Web Locks serialize tab demand and advisory notifications trigger current verification', async ({
  page,
  context,
  request,
}) => {
  await page.goto('/auth-harness.html');
  const second = await context.newPage();
  await second.goto('/auth-harness.html');
  expect(await page.evaluate(() => typeof navigator.locks?.request)).toBe('function');
  await Promise.all([
    page.getByRole('button', { name: 'Demand synthetic session' }).click(),
    second.getByRole('button', { name: 'Demand synthetic session' }).click(),
  ]);
  await expect
    .poll(async () => (await request.get('/__synthetic/status')).json().then((v) => v.rotations))
    .toBe(1);
  await second.bringToFront();
  await expect(second.getByLabel('Auth state')).toHaveText('active');
  await page.bringToFront();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  expect((await (await request.get('/__synthetic/status')).json()).renewals).toBe(1);
});
test('absent Web Locks uses bounded server conflict fallback without a second rotation', async ({
  context,
  request,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true });
  });
  const first = await context.newPage(),
    second = await context.newPage();
  await first.goto('/auth-harness.html');
  await second.goto('/auth-harness.html');
  await Promise.all([
    first.getByRole('button', { name: 'Demand synthetic session' }).click(),
    second.getByRole('button', { name: 'Demand synthetic session' }).click(),
  ]);
  await expect
    .poll(async () => (await (await request.get('/__synthetic/status')).json()).rotations)
    .toBe(1);
  await second.bringToFront();
  await expect(second.getByLabel('Auth state')).toHaveText('active');
  const state = await (await request.get('/__synthetic/status')).json();
  expect(state.renewals).toBeGreaterThanOrEqual(1);
  expect(state.renewals).toBeLessThanOrEqual(2);
});
test('scope replacement clears the rendered private draft and rejects a delayed previous-owner read', async ({
  page,
  request,
}) => {
  await page.goto('/auth-harness.html');
  await page.getByRole('button', { name: 'Demand synthetic session' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await page.getByLabel('Synthetic private draft').fill('Synthetic owner A dirty draft');
  await request.post('/__synthetic/control', { data: { action: 'hold' } });
  await page.getByRole('button', { name: 'Read synthetic private data' }).click();
  await expect
    .poll(async () => (await (await request.get('/__synthetic/status')).json()).held)
    .toBe(1);
  await page.getByRole('button', { name: 'Switch synthetic owner' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('review_required');
  await expect(page.getByLabel('Synthetic private draft')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue with verified synthetic owner' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await expect(page.getByLabel('Synthetic private draft')).toHaveValue('');
  await request.post('/__synthetic/control', { data: { action: 'release' } });
  await expect(page.getByLabel('Synthetic private result')).toHaveText('none');
});
test('actual navigation and Back require a fresh current-owner gate rather than restoring a private draft', async ({
  page,
}) => {
  await page.goto('/auth-harness.html');
  await page.getByRole('button', { name: 'Demand synthetic session' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await page.getByLabel('Synthetic private draft').fill('Synthetic draft before navigation');
  await page.getByRole('link', { name: 'Public test navigation' }).click();
  await expect(page).toHaveTitle('Public test entry');
  await page.goBack();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await expect(page.getByLabel('Synthetic private draft')).toHaveValue('');
});
test('storage event fallback carries only bounded nonsecret hints and cannot install an owner', async ({
  context,
  request,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true });
    window.addEventListener('storage', (event) => {
      if (event.key === 'pt.web.auth-signal.v1')
        document.documentElement?.setAttribute('data-storage-seen', 'true');
    });
  });
  const first = await context.newPage(),
    second = await context.newPage();
  await first.goto('/auth-harness.html');
  await first.getByRole('button', { name: 'Demand synthetic session' }).click();
  await expect(first.getByLabel('Auth state')).toHaveText('active');
  await second.goto('/auth-harness.html');
  await expect(second.getByLabel('Auth state')).toHaveText('active');
  await first.bringToFront();
  await first.getByRole('button', { name: 'Switch synthetic owner' }).click();
  // Wait for the sender's asynchronous control acknowledgement and hint emission
  // before backgrounding it; click completion alone does not await its Promise.
  await expect(first.getByLabel('Auth state')).toHaveText('review_required');
  await second.bringToFront();
  await expect(second.locator('html')).toHaveAttribute('data-storage-seen', 'true');
  await expect(second.getByLabel('Auth state')).toHaveText('review_required');
  const hint = await first.evaluate(() =>
    JSON.parse(localStorage.getItem('pt.web.auth-signal.v1') ?? 'null'),
  );
  expect(Object.keys(hint).sort()).toEqual(['eventId', 'type', 'version']);
  expect((await (await request.get('/__synthetic/status')).json()).owner).toBe(
    '123e4567-e89b-42d3-a456-426614174002',
  );
});
test('blocked storage requires confirmed logout before restoration and uses the tab fallback without a durable origin claim', async ({
  context,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Synthetic blocked storage', 'SecurityError');
      },
      configurable: true,
    });
  });
  const page = await context.newPage();
  await page.goto('/auth-harness.html');
  await expect(page.getByLabel('Auth state')).toHaveText('ending_session');
  await page.getByRole('button', { name: 'Retry synthetic logout' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('signed_out');
  await page.getByRole('button', { name: 'Demand synthetic session' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await page.getByRole('button', { name: 'Read synthetic private data' }).click();
  await expect(page.getByLabel('Synthetic private result')).toHaveText('synthetic owner A result');
});

test('actual persistent logout marker gates a reloaded document until explicit confirmed revocation', async ({
  page,
  context,
  request,
}) => {
  await page.goto('/auth-harness.html');
  await page.getByRole('button', { name: 'Demand synthetic session' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('active');
  await page.getByLabel('Synthetic private draft').fill('Synthetic private draft before logout');
  await context.route('**/api/v1/auth/web/logout', (route) => route.abort());
  await page.getByRole('button', { name: 'Sign out synthetic session' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('ending_session');
  await expect(page.getByLabel('Synthetic private draft')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('pt.web.logout-pending.v1')))
    .not.toBeNull();
  await page.reload();
  await expect(page.getByLabel('Auth state')).toHaveText('ending_session');
  const before = await (await request.get('/__synthetic/status')).json();
  await page.getByRole('button', { name: 'Demand synthetic session' }).click();
  expect((await (await request.get('/__synthetic/status')).json()).renewals).toBe(before.renewals);
  await context.unroute('**/api/v1/auth/web/logout');
  await page.getByRole('button', { name: 'Retry synthetic logout' }).click();
  await expect(page.getByLabel('Auth state')).toHaveText('signed_out');
  expect(
    await page.evaluate(() => localStorage.getItem('pt.web.logout-confirmed.v1')),
  ).not.toBeNull();
  await page.reload();
  await expect(page.getByLabel('Auth state')).toHaveText('signed_out');
});
