import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { EMERGENCY_NUMBERS } from '../../src/lib/emergencyNumbers';

/**
 * Smoke tests for the citizen app at /citizen (src/pages/citizen-app):
 * four tabs, each with its own address, and an emergency page one tap away.
 * The user is faked by ./helpers/fakeSession.ts.
 */

const tabs = (page: Page) => page.getByRole('navigation').last();

test.describe('Smoke: citizen app', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('i18nextLng', 'en'));
  });

  test('signed out, /citizen opens address search with the four tabs and the emergency button', async ({ page }) => {
    await page.goto('/citizen');
    await expect(page).toHaveURL(/\/citizen\/addresses\?show=search$/);
    await expect(page.getByRole('heading', { name: 'Find an address' })).toBeVisible();
    for (const name of ['Home', 'Addresses', 'Deliveries', 'Account']) {
      await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Emergency', exact: true })).toBeVisible();
  });

  test('each tab has its own address', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/citizen');
    await expect(page.getByText('No home address yet')).toBeVisible();

    await tabs(page).getByRole('link', { name: 'Addresses', exact: true }).click();
    await expect(page).toHaveURL(/\/citizen\/addresses$/);
    await expect(page.getByRole('tab', { name: 'Businesses', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Requests', exact: true }).click();
    await expect(page).toHaveURL(/show=requests$/);

    await tabs(page).getByRole('link', { name: 'Deliveries', exact: true }).click();
    await expect(page).toHaveURL(/\/citizen\/deliveries$/);
    await expect(page.getByRole('button', { name: /Request a pickup/ })).toBeVisible();

    await tabs(page).getByRole('link', { name: 'Account', exact: true }).click();
    // The header has a sign-out button of its own, so look for the one on the Account page
    await expect(page.getByRole('main').getByRole('button', { name: 'Sign out' })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/citizen\/deliveries$/);
  });

  test('the emergency page puts the police call first', async ({ page }) => {
    await page.goto('/citizen/emergency');
    const police = EMERGENCY_NUMBERS.police;
    await expect(page.getByRole('link', { name: `Call the police · ${police}` })).toHaveAttribute('href', `tel:${police}`);
  });

  test('old citizen pages lead into the app', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/my-businesses');
    await expect(page).toHaveURL(/\/citizen\/addresses\?show=businesses$/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/citizen/);
  });

  test('staff get one link to their own citizen app instead of citizen menu items', async ({ page }) => {
    await signInAs(page, ['field_agent']);
    // Skip the first-visit walkthrough, which would cover the menu
    await page.addInitScript(() => window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true'));
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'My ConEG' }).first()).toBeVisible();
    await expect(page.getByText('My Deliveries', { exact: true })).toHaveCount(0);
  });
});
