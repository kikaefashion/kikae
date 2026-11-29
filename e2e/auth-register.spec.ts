import { expect, test, type Page } from '@playwright/test';

import { mockBackend } from './support/backend';

const email = (page: Page) => page.getByLabel('Email', { exact: true });

async function fillRegisterForm(page: Page): Promise<void> {
  await page.getByLabel('First name', { exact: true }).fill('Ada');
  await page.getByLabel('Last name', { exact: true }).fill('Okafor');
  await page.getByLabel('Phone number', { exact: true }).fill('09038692680');
  await email(page).fill('ada@example.com');
  await page.getByLabel('Password', { exact: true }).fill('Password1!');
  await page.getByLabel('Confirm password', { exact: true }).fill('Password1!');
}

test.describe('register flow', () => {
  test('registers, verifies the code and lands on login with the email pre-filled', async ({
    page,
  }) => {
    await mockBackend(page, 'success');
    await page.goto('/register');

    await expect(page).toHaveTitle('Register | Kikae');
    await expect(page.getByText('Create your account')).toBeVisible();

    await fillRegisterForm(page);
    await page
      .getByRole('button', { name: 'Create account', exact: true })
      .click();

    await expect(page).toHaveTitle('Verify email | Kikae');
    await expect(page.getByText('Verify your email')).toBeVisible();

    await page.getByLabel('Verification code', { exact: true }).fill('123456');
    await page
      .getByRole('button', { name: 'Verify email', exact: true })
      .click();

    await expect(page).toHaveTitle('Log in | Kikae');
    await expect(email(page)).toHaveValue('ada@example.com');
  });
});
