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

  test('searches by photo, sees the preview/results header and clears', async ({
    page,
  }) => {
    await openDiscoverAsGuest(page);

    await expect(
      page.getByRole('heading', { name: 'Browse categories' }),
    ).toBeVisible();

    // The camera button opens the web file chooser directly (no sheet).
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('button', { name: 'Search by photo' }).click(),
    ]);
    await fileChooser.setFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        'base64',
      ),
    });

    // The upload resolves via the typed /products/image-search mock.
    await expect(
      page.getByRole('heading', { name: 'Similar to your photo' }),
    ).toBeVisible();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie').first(),
    ).toBeVisible();

    // Clear restores normal Discover.
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(
      page.getByRole('heading', { name: 'Browse categories' }),
    ).toBeVisible();
  });

  test('filters by price, updates the URL and restores on refresh', async ({
    page,
  }) => {
    await openDiscoverAsGuest(page);

    await page.getByRole('link', { name: 'Browse Fashion' }).click();
    await expect(
      page.getByText('Black Printed Tribal Pattern Hoodie').first(),
    ).toBeVisible();
    await expect(page.getByText('3 results')).toBeVisible();

    // Open the sheet and set a maximum price.
    await page.getByRole('button', { name: 'Filters' }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.getByLabel('Maximum').fill('10000');
    await page.getByRole('button', { name: 'Apply' }).click();

    // The count changes and the URL carries the client-side filter.
    await expect(page.getByText('1 result')).toBeVisible();
    await expect(page).toHaveURL(/maxPrice=10000/);

    // A full refresh restores the filter (and its badge) from the URL.
    await page.reload();
    await expect(page.getByText('1 result')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Filters, 1 active' }),
    ).toBeVisible();
  });
});
