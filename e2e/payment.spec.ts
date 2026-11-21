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
  test('pay, return with a reference, see success', async ({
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
          reference: 'TX-E2E',
          payment_id: 1,
          amount_expected: 14000,
          callback_url: null,
        }),
      });
    });

    // Mocked Paystack checkout: full-page redirect back to /payment.
    await page.route(`${PAYSTACK_HOST}/**`, async (route) => {
      await route.fulfill({
        status: 302,
        headers: {
          location:
            'http://localhost:8091/payment?reference=TX-E2E&trxref=TX-E2E',
        },
      });
    });

    await page.route(`${API_URL}/payments/verify/TX-E2E`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Payment verified successfully',
        }),
      });
    });

    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Area' }).click();
    await page.getByRole('radio', { name: 'Ikeja', exact: true }).click();
    await page.getByRole('button', { name: 'Delivery service' }).click();
    await page.getByRole('radio', { name: /Kikae Logistics/ }).click();

    await page.getByRole('button', { name: 'Pay ₦14,000' }).click();
    await expect(page.getByText('Payment successful')).toBeVisible();
    await expect(page.getByText(/TX-E2E/)).toBeVisible();
  });

  test('an abandoned return shows cancelled', async ({ page, context }) => {
    await mockBackend(page, 'success');
    await signIn(context);

    await page.route(`${API_URL}/payments/verify/TX-E2E`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Payment failed' }),
      });
    });

    await page.goto('/payment?reference=TX-E2E&cancelled=1');
    await expect(page.getByText('Payment cancelled')).toBeVisible();
  });
});
