import { expect, test, type Page } from '@playwright/test';

import { mockBackend } from './support/backend';

const guestButton = (page: Page) =>
  page.getByRole('button', { name: 'Continue as guest', exact: true });

async function openDiscoverAsGuest(page: Page): Promise<void> {
  await mockBackend(page, 'success');
  await page.goto('/login');
  await guestButton(page).click();
  await expect(
    page.getByRole('tab', { name: 'Home', exact: true }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Discover', exact: true }).click();
}

test.describe('discover', () => {
  test('opens a category from the tree, then searches and sees results', async ({
    page,
  }) => {
    await openDiscoverAsGuest(page);

    // Browse the category tree.
    await expect(
      page.getByRole('heading', { name: 'Browse categories' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Browse Fashion' }).click();

    // Category results render in the product grid.
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie').first(),
    ).toBeVisible();

    // Search within Discover (the screen search field has the "Search" label).
    await page
      .getByRole('textbox', { name: 'Search', exact: true })
      .fill('hoodie');

    // Search results include the matched product and the store row.
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie').first(),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Store: Dexha Fashion' }),
    ).toBeVisible();
  });
});
