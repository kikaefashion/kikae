import { expect, test } from '@playwright/test';

import { mockBackend } from './support/backend';

test.describe('orders', () => {
  test('a signed-in user opens the list and a detail', async ({
    page,
    context,
  }) => {
    await mockBackend(page, 'success');
    await context.addInitScript(() => {
      window.localStorage.setItem('kikae.auth.token', 'e2e-fake-token');
      window.localStorage.setItem('kikae.auth.userId', '1');
    });

    await page.goto('/orders');
    await expect(page.getByText('Order #426')).toBeVisible();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeVisible();
    await expect(page.getByText('Order placed')).toBeVisible();

    await page.getByRole('button', { name: 'Order 426' }).click();
    await expect(page).toHaveURL(/\/orders\/426/);
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie').last(),
    ).toBeVisible();
    await expect(page.getByText('Order total')).toBeVisible();
  });

  test('a guest reaching /orders is redirected to /login', async ({ page }) => {
    await mockBackend(page, 'success');
    await page.goto('/orders');

    await expect(page).toHaveURL(/\/login\?redirectTo=/);
  });
});
