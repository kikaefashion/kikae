import { expect, test } from '@playwright/test';

import { mockBackend } from './support/backend';

test.describe('makeup', () => {
  test('lists services only and a price filter narrows them', async ({
    page,
  }) => {
    await mockBackend(page, 'success');
    await page.goto('/login');
    await page
      .getByRole('button', { name: 'Continue as guest', exact: true })
      .click();
    await page.getByRole('tab', { name: 'Makeup', exact: true }).click();

    // The Makeup tab lists only isMakeup services, never the regular product.
    await expect(page.getByText('Glam bridal makeup')).toBeVisible();
    await expect(page.getByText('Studio glam package')).toBeVisible();
    await expect(page.getByText('Home bridal look')).toBeVisible();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie'),
    ).toHaveCount(0);
    await expect(page.getByText('3 services')).toBeVisible();

    // A client-side price filter narrows the grid.
    await page.getByRole('button', { name: 'Filters' }).click();
    await page.getByLabel('Minimum').fill('20000');
    await page.getByRole('button', { name: 'Apply' }).click();

    await expect(page.getByText('Home bridal look')).toHaveCount(0);
    await expect(page.getByText('2 services')).toBeVisible();
  });

  test('storefront runway tab lists rows and a row opens the feed', async ({
    page,
    context,
  }) => {
    await mockBackend(page, 'success');
    // The row opens the (gated) Runway tab, so browse as a signed-in user.
    await context.addInitScript(() => {
      window.localStorage.setItem('kikae.auth.token', 'e2e-fake-token');
      window.localStorage.setItem('kikae.auth.userId', '1');
    });
    await page.goto('/store/store-1?tab=runway');

    await expect(page.getByRole('tab', { name: 'Runway' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Runway video: Test' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Runway video: Test' }).click();
    await expect(page).toHaveURL(/\/runway\?v=24&store=store-1/);
  });
});
