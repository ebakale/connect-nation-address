import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the role checks on /police, /postal and /units-profiles
 * (see ROUTE_ROLES in src/lib/routeAccess.ts).
 * The user is faked by ./helpers/fakeSession.ts.
 */

const accessDenied = (page: Page) => page.getByTestId('access-denied');
const menuLink = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

test.describe('Smoke: role-restricted pages', () => {
  test('a citizen is refused the police, postal and unit management pages', async ({ page }) => {
    await signInAs(page, ['citizen']);
    for (const path of ['/police', '/postal', '/units-profiles']) {
      await page.goto(path);
      await expect(accessDenied(page)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });

  test('a police operator can open /police but not /postal', async ({ page }) => {
    await signInAs(page, ['police_operator']);
    await page.goto('/police');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);

    await page.goto('/postal');
    await expect(accessDenied(page)).toBeVisible();
  });

  test('any of a user\'s roles counts, not only the highest-priority one', async ({ page }) => {
    // "admin" outranks the police roles, so a check on the highest role alone would refuse this user
    await signInAs(page, ['admin', 'police_supervisor']);
    await page.goto('/police');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);
  });

  test('the police section of the menu lists the views of every role the user holds', async ({ page }) => {
    // Dispatcher + supervisor: before, only the dispatcher's tabs appeared
    await signInAs(page, ['police_dispatcher', 'police_supervisor']);
    await page.goto('/police');
    for (const name of ['Dispatch Center', 'Coordination Center', 'Leadership', 'Management']) {
      await expect(menuLink(page, name)).toBeVisible();
    }
    await expect(menuLink(page, 'Police administration')).toHaveCount(0);
  });

  test('a police admin who is also a supervisor gets the supervisor views as well', async ({ page }) => {
    // Before, police_admin outranked police_supervisor and only the admin panel appeared
    await signInAs(page, ['police_admin', 'police_supervisor']);
    await page.goto('/police');
    for (const name of ['Coordination Center', 'Management', 'Police administration']) {
      await expect(menuLink(page, name)).toBeVisible();
    }
  });

  test('a police admin can open unit and officer management', async ({ page }) => {
    await signInAs(page, ['police_admin']);
    await page.goto('/units-profiles');
    await expect(page.getByRole('banner').getByRole('heading', { name: 'Unit Management' })).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);
  });
});
