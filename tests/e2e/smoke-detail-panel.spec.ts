import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for record details in a side panel (src/components/staff/DetailPanel.tsx)
 * instead of a pop-up. The open record is part of the page address, so a link opens it
 * and the back button closes it. The user and data are faked by ./helpers/fakeSession.ts.
 */

const now = '2026-12-01T10:00:00Z';
const order = (id: string, number: string, recipient: string) => ({
  id,
  order_number: number,
  status: 'pending_intake',
  priority_level: 3,
  sender_name: 'Central Post Office',
  recipient_name: recipient,
  recipient_address_uac: 'GQ-BN-MAL-000001',
  package_type: 'parcel',
  created_at: now,
  updated_at: now,
  delivery_assignments: [],
});
const orders = [order('order-1', 'ORD-0001', 'Ana Nsue'), order('order-2', 'ORD-0002', 'Pedro Obiang')];

const incident = (id: string, number: string, message: string) => ({
  id,
  incident_number: number,
  emergency_type: 'medical',
  priority_level: 2,
  status: 'reported',
  reported_at: now,
  city: 'Malabo',
  incident_message: message,
});
// A dispatcher sees the incidents of their city, which comes with their role
const dispatcherInCity = [
  { id: 'role-dispatcher', role: 'police_dispatcher', user_role_metadata: [{ scope_type: 'city', scope_value: 'Malabo' }] },
];

const panel = (page: Page) => page.getByRole('dialog');

test.describe('Smoke: detail panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      // Skip the first-visit walkthrough, which is a pop-up of its own
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
  });

  test('an order opens beside the list on a wide screen, and the address names it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['postal_clerk'], { delivery_orders: orders });
    await page.goto('/postal?tab=overview');

    await page.getByText('ORD-0001').click();
    await expect(page).toHaveURL(/order=order-1/);
    await expect(panel(page)).toContainText('Ana Nsue');

    // The list stays usable: another order replaces the first
    await page.getByText('ORD-0002').click();
    await expect(page).toHaveURL(/order=order-2/);
    await expect(panel(page)).toContainText('Pedro Obiang');

    // Back closes the panel instead of going through every order opened
    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/postal\?tab=overview$/);
  });

  test('a link to an order opens it, and closing leaves the list', async ({ page }) => {
    await signInAs(page, ['postal_clerk'], { delivery_orders: orders });
    await page.goto('/postal?tab=overview&order=order-2');
    await expect(panel(page)).toContainText('Pedro Obiang');

    await panel(page).getByRole('button', { name: 'Close' }).click();
    await expect(panel(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/postal\?tab=overview$/);
  });

  test('on a phone the panel covers the page and Escape closes it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAs(page, ['postal_clerk'], { delivery_orders: orders });
    await page.goto('/postal?tab=overview');
    await page.getByText('ORD-0001').click();
    await expect(panel(page)).toBeVisible();
    // Wait until the panel has finished opening, or Escape can arrive too early
    await expect(panel(page).getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/order=/);
  });

  test('an incident opens in the panel from the dispatch list', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['police_dispatcher'], {
      user_roles: dispatcherInCity,
      emergency_incidents: [incident('inc-1', 'INC-0001', 'Injured person on the street')],
    });
    await page.goto('/police?tab=dispatch');
    await page.getByText('INC-0001').first().click();
    await expect(page).toHaveURL(/incident=inc-1/);
    await expect(panel(page)).toContainText('INC-0001');
    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
  });

  test('the registry administrator looks at a residency request in the panel', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['ndaa_admin'], {
      residency_ownership_verifications: [{
        id: 'ver-1',
        user_id: 'user-2',
        verification_type: 'residency',
        claimant_relationship: 'owner',
        status: 'pending',
        primary_document_type: 'utility_bill',
        created_at: now,
        updated_at: now,
      }],
      profiles: [{ user_id: 'user-2', full_name: 'Ana Nsue', email: 'ana@example.com' }],
    });
    await page.goto('/dashboard?view=residency-verification');
    await page.getByRole('button', { name: 'Review' }).click();
    await expect(page).toHaveURL(/verification=ver-1/);
    await expect(panel(page)).toContainText('Ana Nsue');
    // Deciding it is the reviewers'
    await expect(panel(page).getByRole('button', { name: 'Update Status' })).toHaveCount(0);
    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
  });

  test('in the citizen app an address from a link covers the page instead of docking', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const address = {
      uac: 'GQ-BN-MAL-000001',
      street: 'Calle de Argelia 12',
      city: 'Malabo',
      region: 'Bioko Norte',
      country: 'Equatorial Guinea',
      latitude: 3.75,
      longitude: 8.78,
      address_type: 'residential',
      verified: true,
      completeness_score: 90,
    };
    await signInAs(page, ['citizen'], {
      saved_locations: [{ id: 'saved-1', user_id: 'x', name: 'Home', uac: address.uac, created_at: now, updated_at: now }],
      addresses: [address],
    });
    await page.goto(`/citizen/addresses?show=saved&address=${address.uac}`);
    await expect(panel(page)).toContainText('Calle de Argelia 12');
    // Outside the staff layout the page does not make room for the panel
    await expect(page.locator('body')).not.toHaveAttribute('data-detail-panel', /.*/);
    await panel(page).getByRole('button', { name: 'Close' }).first().click();
    await expect(panel(page)).toHaveCount(0);
    await expect(page).toHaveURL(/show=saved$/);
  });
});

