import { expect, test } from '@playwright/test';

import { mockBackend } from './support/backend';

test.describe('content (F11/F12)', () => {
  test('opens the news list, an article, and goes back', async ({ page }) => {
    await mockBackend(page, 'success');
    await page.goto('/news');

    await expect(page).toHaveTitle('Fashion news | Kikae');
    await expect(page.getByText('Ankara trends for the season')).toBeVisible();
    // Future-published stories are filtered client-side.
    await expect(page.getByText('Scheduled story')).toBeHidden();

    await page
      .getByRole('link', { name: 'Ankara trends for the season' })
      .click();
    await expect(page).toHaveTitle('Ankara trends for the season | Kikae');
    await expect(page.getByText('First paragraph.')).toBeVisible();
    await expect(page.getByText('Second paragraph.')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveTitle('Fashion news | Kikae');
  });

  test('expands an FAQ and opens Terms from the registration link', async ({
    page,
  }) => {
    await mockBackend(page, 'success');

    await page.goto('/help');
    await expect(page).toHaveTitle('Help & support | Kikae');
    await page
      .getByRole('button', { name: 'How do I create an account?' })
      .click();
    await expect(
      page.getByText(/Tap 'Sign up' on the login screen/),
    ).toBeVisible();

    await page.goto('/register');
    await page.getByText('Terms of Use', { exact: true }).click();
    await expect(page).toHaveTitle('Terms | Kikae');
    await expect(
      page.getByText('KIKAE APP TERMS AND CONDITIONS'),
    ).toBeVisible();
  });
});
