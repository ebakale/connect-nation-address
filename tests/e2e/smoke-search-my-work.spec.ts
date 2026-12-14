import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the staff search box (src/components/staff/StaffSearch.tsx) and
 * "My work" (src/pages/MyWorkPage.tsx). The user and data are faked by
 * ./helpers/fakeSession.ts, which answers every filter with the same sample rows.
 */

const now = new Date(Date.now() - 3 * 3600_000).toISOString();
const orders = [{
  id: 'order-1', order_number: 'ORD-0001', status: 'pending_intake', priority_level: 1,
  sender_name: 'Central Post Office', recipient_name: 'Ana Nsue', recipient_address_uac: 'GQ-BN-MAL-000001',
  package_type: 'small_parcel', created_at: now, updated_at: now, delivery_assignments: [],
}];
const incidents = [{
  id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'medical', priority_level: 2,
  status: 'reported', reported_at: now, city: 'Malabo',
}];
// Postal clerk and dispatcher for Malabo: both areas in one person
const clerkAndDispatcher = [
  { id: 'role-clerk', role: 'postal_clerk', user_role_metadata: [] },
  { id: 'role-dispatcher', role: 'police_dispatcher', user_role_metadata: [{ scope_type: 'city', scope_value: 'Malabo' }] },
];

const queue = (page: Page, id: string) => page.getByTestId(`work-queue-${id}`);

test.describe('Smoke: search and My work', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
  });

  test('My work gathers the waiting lists of every area the person works in', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['postal_clerk', 'police_dispatcher'], {
      user_roles: clerkAndDispatcher,
      delivery_orders: orders,
      emergency_incidents: incidents,
    });
    await page.goto('/work');
    await expect(page.getByRole('link', { name: 'My work', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(queue(page, 'incidents-unassigned')).toContainText('INC-0001');
    await expect(queue(page, 'orders-intake')).toContainText('ORD-0001');
    // Lists of areas the person does not work in are not there
    await expect(queue(page, 'residency-reviews')).toHaveCount(0);

    // A waiting item opens in its side panel
    await queue(page, 'orders-intake').getByRole('link', { name: /ORD-0001/ }).click();
    await expect(page).toHaveURL(/\/postal\?tab=overview&order=order-1$/);
    await expect(page.getByRole('dialog')).toContainText('Ana Nsue');
  });

  test('citizens have no work page and go to their ConEG app', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/work');
    await expect(page).toHaveURL(/\/citizen/);
  });

  test('the search box finds records and pages, and opens a record in its panel', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['postal_clerk', 'police_dispatcher'], {
      user_roles: clerkAndDispatcher,
      delivery_orders: orders,
      emergency_incidents: incidents,
    });
    await page.goto('/work');
    // The shortcut works once the page (and its search box) has loaded
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
    await page.keyboard.press('ControlOrMeta+k');
    const box = page.getByRole('dialog');
    await box.getByRole('combobox').fill('Dispatch');
    await expect(box.getByRole('option', { name: /Dispatch Center/ })).toBeVisible();

    await box.getByRole('combobox').fill('ORD-0001');
    await box.getByRole('option', { name: /ORD-0001/ }).click();
    await expect(page).toHaveURL(/\/postal\?tab=overview&order=order-1$/);
    await expect(page.getByRole('dialog')).toContainText('Ana Nsue');
  });

  test('the search box only searches the areas the person works in', async ({ page }) => {
    await signInAs(page, ['police_dispatcher'], {
      user_roles: [clerkAndDispatcher[1]],
      delivery_orders: orders,
      emergency_incidents: incidents,
    });
    await page.goto('/police?tab=dispatch');
    await page.getByRole('button', { name: 'Search' }).click();
    const box = page.getByRole('dialog');
    await box.getByRole('combobox').fill('0001');
    await expect(box.getByRole('option', { name: /INC-0001/ })).toBeVisible();
    await expect(box.getByRole('option', { name: /ORD-0001/ })).toHaveCount(0);
  });
});
