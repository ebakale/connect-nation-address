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
    for (const name of ['Dispatch Center', 'Supervision']) {
      await expect(menuLink(page, name)).toBeVisible();
    }
    // The four supervisor pages are now one
    for (const name of ['Coordination Center', 'Leadership', 'Management', 'Police administration']) {
      await expect(menuLink(page, name)).toHaveCount(0);
    }
  });

  test('a city supervisor has no staff, settings or audit sections', async ({ page }) => {
    await signInAs(page, ['police_supervisor'], {}, { scopes: { police_supervisor: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
    await page.goto('/police?tab=supervision');
    await expect(page.getByRole('tab', { name: 'Performance' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Police staff' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Settings' })).toHaveCount(0);
  });

  test('a country-wide supervisor also manages police staff, settings and the audit log', async ({ page }) => {
    await signInAs(page, ['police_supervisor'], {}, { scopes: { police_supervisor: [{ scope_type: 'national', scope_value: 'GQ' }] } });
    await page.goto('/police');
    await expect(menuLink(page, 'Supervision')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('Whole country').first()).toBeVisible();
    for (const name of ['Settings', 'Audit log']) {
      await expect(page.getByRole('tab', { name })).toBeVisible();
    }
    // Police staff accounts are on Units & staff
    await expect(page.getByRole('tab', { name: 'Police staff' })).toHaveCount(0);
    await menuLink(page, 'Units & staff').first().click();
    await expect(page.getByRole('tab', { name: 'Accounts' })).toBeVisible();
  });

  test('old links to the supervisor pages open Supervision', async ({ page }) => {
    await signInAs(page, ['police_supervisor']);
    for (const tab of ['coordination', 'leadership', 'management', 'admin']) {
      await page.goto(`/police?tab=${tab}`);
      await expect(menuLink(page, 'Supervision')).toHaveAttribute('aria-current', 'page');
    }
  });

  test('a supervisor can open unit and officer management', async ({ page }) => {
    await signInAs(page, ['police_supervisor']);
    await page.goto('/units-profiles');
    await expect(page.getByRole('banner').getByRole('heading', { name: 'Units & staff' })).toBeVisible();
    for (const name of ['Units', 'My team', 'Officers']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    // A city supervisor does not manage accounts
    await expect(page.getByRole('tab', { name: 'Accounts' })).toHaveCount(0);
    await expect(accessDenied(page)).toHaveCount(0);
  });
});
