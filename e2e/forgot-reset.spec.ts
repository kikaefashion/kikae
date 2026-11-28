import { expect, test, type Page } from '@playwright/test';

import { mockBackend } from './support/backend';

const email = (page: Page) => page.getByLabel('Email', { exact: true });

test('forgot password to reset to login', async ({ page }) => {
  await mockBackend(page, 'success');
  await page.goto('/forgot-password');

  await expect(page).toHaveTitle('Forgot password | Kikae');
  await expect(
    page.getByRole('heading', { name: 'Forgot password' }),
  ).toBeVisible();

  await email(page).fill('ada@example.com');
  await page.getByRole('button', { name: 'Send code', exact: true }).click();

  await expect(page).toHaveTitle('Reset password | Kikae');
  await expect(
    page.getByRole('heading', { name: 'Reset password' }),
  ).toBeVisible();
  await expect(
    page.getByText('Enter the 6-digit code we sent to ada@example.com'),
  ).toBeVisible();

  await page.getByLabel('Verification code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  await page.getByLabel('New password', { exact: true }).fill('NewPassword1!');
  await page
    .getByLabel('Confirm password', { exact: true })
    .fill('NewPassword1!');
  await page
    .getByRole('button', { name: 'Reset password', exact: true })
    .click();

  await expect(page).toHaveTitle('Log in | Kikae');
  await expect(
    page.getByText('Password updated. Log in with your new password.'),
  ).toBeVisible();
  await expect(email(page)).toHaveValue('ada@example.com');
});
