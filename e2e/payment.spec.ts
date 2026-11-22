import { expect, test, type BrowserContext } from '@playwright/test';

import { cartPopulated } from './fixtures';
import { API_URL, mockBackend } from './support/backend';

const PAYSTACK_HOST = 'https://checkout.paystack.test';

async function signIn(context: BrowserContext) {
  await context.addInitScript(() => {
    window.localStorage.setItem('kikae.auth.token', 'e2e-fake-token');
    window.localStorage.setItem('kikae.auth.userId', '1');
  });
}

test.describe('payment', () => {
  test('pay redirects to Paystack without verifying', async ({
    page,
    context,
  }) => {
    await mockBackend(page, 'success');
    await signIn(context);

    await page.route(`${API_URL}/getCart`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(cartPopulated),
      });
    });

    await page.route(`${API_URL}/payments/initiate`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: true,
          authorization_url: `${PAYSTACK_HOST}/pay/TOKEN`,
        }),
      });
    });

    await page.route(`${PAYSTACK_HOST}/**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<html><body>Paystack</body></html>',
      });
    });

    // The app never verifies after the redirect: any unmocked request to a
    // dummy host throws (see support/backend.ts).

    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Area' }).click();
    await page.getByRole('radio', { name: 'Ikeja', exact: true }).click();
    await page.getByRole('button', { name: 'Delivery service' }).click();
    await page.getByRole('radio', { name: /Kikae Logistics/ }).click();

    await page.getByRole('button', { name: 'Pay ₦14,000' }).click();

    await expect(page).toHaveURL(`${PAYSTACK_HOST}/pay/TOKEN`);
  });
});


