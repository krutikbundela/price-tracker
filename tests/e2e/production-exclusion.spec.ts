import { test, expect } from '@playwright/test';
test('built production server has no gallery route or synthetic controls', async ({ page }) => {
  const response = await page.request.get('/gallery.html');
  expect(response.status()).toBe(404);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Synthetic component gallery' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Record local intent' })).toHaveCount(0);
});
