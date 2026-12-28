import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for ConEG Work, the one staff menu (src/lib/staffMenu.ts): its areas
 * come from every role a person holds, and its items are page addresses.
 * The user is faked by ./helpers/fakeSession.ts.
 */

const menuLink = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const areaLabel = (page: Page, name: string) => page.getByText(name, { exact: true });

test.describe('Smoke: staff menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      // Skip the first-visit walkthrough, which would cover the menu
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
  });

  test('a registrar who is also a postal supervisor gets both areas in one menu', async ({ page }) => {
    // Before, the postal role outranked registrar and /dashboard sent them to /postal
    await signInAs(page, ['registrar', 'postal_supervisor']);
    // The old Overview page is now My work
    await page.goto('/dashboard?view=overview');
    await expect(page).toHaveURL(/\/work$/);
    await expect(areaLabel(page, 'Registry')).toBeVisible();
    await expect(areaLabel(page, 'Postal')).toBeVisible();
    await expect(areaLabel(page, 'Emergency')).toHaveCount(0);

    await menuLink(page, 'Pickup Requests').click();
    await expect(page).toHaveURL(/\/postal\?tab=pickups$/);
    await expect(menuLink(page, 'Pickup Requests')).toHaveAttribute('aria-current', 'page');

    await menuLink(page, 'Address requests').click();
    await expect(page).toHaveURL(/\/dashboard\?view=verification-queue$/);
    // The page this replaced opens it too
    await page.goto('/dashboard?view=registrar-dashboard');
    await expect(menuLink(page, 'Address requests')).toHaveAttribute('aria-current', 'page');
  });

  test('staff with no registry work are sent from /dashboard to their own area', async ({ page }) => {
    await signInAs(page, ['police_dispatcher']);
    // /dashboard on its own is home, My work, for every staff member
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/work$/);
    // A registry view they have no part in sends them to their own area
    await page.goto('/dashboard?view=verification-queue');
    await expect(page).toHaveURL(/\/police\?tab=dispatch$/);
    // Their own settings still open here
    await page.goto('/dashboard?view=profile');
    await expect(page).toHaveURL(/\/dashboard\?view=profile$/);
    await expect(menuLink(page, 'Profile Settings')).toHaveAttribute('aria-current', 'page');
  });

  test('a postal agent starts on their own deliveries', async ({ page }) => {
    await signInAs(page, ['postal_agent']);
    await page.goto('/postal');
    await expect(menuLink(page, 'My Deliveries')).toHaveAttribute('aria-current', 'page');
    await expect(menuLink(page, 'Orders')).toHaveCount(0);
  });

  test('a section the person may not open falls back to their first one', async ({ page }) => {
    await signInAs(page, ['police_operator']);
    await page.goto('/police?tab=admin');
    await expect(menuLink(page, 'My Unit')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('banner').getByRole('heading', { name: 'My Unit' })).toBeVisible();
  });
});
