import { expect, test } from '@playwright/test';

import { mockBackend } from './support/backend';

test.describe('profile & account', () => {
  test('a guest sees the sign-in card', async ({ page }) => {
    await mockBackend(page, 'success');
    await page.goto('/profile');

    await expect(page.getByText("You're not signed in")).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Log in', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Create account', exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Fashion news')).toBeVisible();
    await expect(page.getByText('Help & support')).toBeVisible();
  });

  test('a signed-in user edits their name and logs out', async ({
    page,
    context,
  }) => {
    await mockBackend(page, 'success');
    await context.addInitScript(() => {
      window.localStorage.setItem('kikae.auth.token', 'e2e-fake-token');
      window.localStorage.setItem('kikae.auth.userId', '1');
    });

    await page.goto('/profile');
    await expect(page.getByText('Ada Okafor')).toBeVisible();

    await page.getByText('Account details').click();
    await expect(page).toHaveURL(/\/account/);
    await page.getByLabel('First name', { exact: true }).fill('Adaeze');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Profile updated')).toBeVisible();

    await page.goto('/profile');
    await page.getByText('Log out', { exact: true }).click();
    await expect(page.getByText("You're not signed in")).toBeVisible();
  });
});
