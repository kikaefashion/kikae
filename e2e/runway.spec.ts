import { expect, test, type Page } from '@playwright/test';

import { mockBackend } from './support/backend';

const guestButton = (page: Page) =>
  page.getByRole('button', { name: 'Continue as guest', exact: true });

/** Enters guest browsing and opens the Runway tab. */
async function openRunwayAsGuest(page: Page): Promise<void> {
  await mockBackend(page, 'success');
  await page.goto('/login');
  await guestButton(page).click();
  await page.getByRole('tab', { name: 'Runway', exact: true }).click();
  await expect(page.getByText('Test').first()).toBeVisible();
}

test('runway feed loads, keyboard navigates and a guest like reaches /login', async ({
  page,
}) => {
  await openRunwayAsGuest(page);

  // The first video renders with its overlay.
  await expect(page.getByText('Test').first()).toBeVisible();

  // Space toggles playback (keyboard handler is active; no crash).
  await page.keyboard.press('Space');

  // ArrowDown moves to the next video.
  await page.keyboard.press('ArrowDown');
  await expect(page.getByText('Second video').first()).toBeVisible();

  // ArrowUp returns to the first video, then a guest like reaches /login.
  await page.keyboard.press('ArrowUp');
  await expect(page.getByText('Test').first()).toBeVisible();
  await page.getByRole('button', { name: 'Like, 1 likes' }).click();
  await expect(page).toHaveURL(/\/login/);
});
