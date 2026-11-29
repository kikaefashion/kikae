import { expect, test } from '@playwright/test';

import { mockBackend } from './support/backend';

test.describe('storefront', () => {
  test('tabs split products and makeup and survive refresh', async ({ page }) => {
    await mockBackend(page, 'success');
    await page.goto('/store/store-1');

    // The default Products tab shows only products, never makeup services.
    await expect(page.getByRole('tab', { name: 'Products' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Makeup' })).toBeVisible();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toBeVisible();
    await expect(page.getByText('Glam bridal makeup')).toHaveCount(0);

    // Switching to Makeup shows only services and updates the URL.
    await page.getByRole('tab', { name: 'Makeup' }).click();
    await expect(page.getByText('Glam bridal makeup')).toBeVisible();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toHaveCount(0);
    await expect(page).toHaveURL(/tab=makeup/);

    // A full refresh restores the Makeup tab.
    await page.reload();
    await expect(page.getByText('Glam bridal makeup')).toBeVisible();
    await expect(page.getByText('Black Printed Tribal Pattern Hoodie')).toHaveCount(
      0,
    );
    await expect(page).toHaveURL(/tab=makeup/);
  });
});
