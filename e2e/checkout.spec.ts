import { expect, test, type Page } from '@playwright/test';

import { cartPopulated } from './fixtures';
import { API_URL, mockBackend } from './support/backend';

const guestButton = (page: Page) =>
  page.getByRole('button', { name: 'Continue as guest', exact: true });

test.describe('checkout', () => {
  test('a signed-in user chooses address, state, area and logistic and sees the server total', async ({
    page,
    context,
  }) => {
    await mockBackend(page, 'success');
    await context.addInitScript(() => {
      window.localStorage.setItem('kikae.auth.token', 'e2e-fake-token');
      window.localStorage.setItem('kikae.auth.userId', '1');
    });

    // The cart-mode checkout reads the populated cart; the default backend
    // mock returns an empty cart, so override it after mockBackend (newest
    // route wins).
    await page.route(`${API_URL}/getCart`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(cartPopulated),
      });
    });

    await page.goto('/checkout');
    await expect(
      page.getByRole('heading', { name: 'Checkout' }),
    ).toBeVisible();
    await expect(page.getByText('Ankara dress').first()).toBeVisible();

    const nonDefault = page.getByRole('radio', { name: /2 Example Road/ });
    await nonDefault.click();
    await expect(nonDefault).toHaveAttribute('aria-checked', 'true');

    await page.getByRole('button', { name: 'State' }).click();
    await page.getByRole('radio', { name: 'Lagos', exact: true }).click();

    await page.getByRole('button', { name: 'Area' }).click();
    await page.getByRole('radio', { name: 'Ikeja', exact: true }).click();

    await page.getByRole('button', { name: 'Delivery service' }).click();
    await page.getByRole('radio', { name: /Kikae Logistics/ }).click();

    await expect(page.getByText('₦14,000')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Pay' }),
    ).toBeDisabled();
  });

  test('a guest reaching /checkout is redirected to /login', async ({
    page,
  }) => {
    await mockBackend(page, 'success');
    await page.goto('/checkout');

    await expect(page).toHaveURL(/\/login\?redirectTo=/);
    await expect(guestButton(page)).toBeVisible();
  });
});
