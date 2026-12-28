import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the shared map (src/pages/MapPage.tsx, src/lib/mapLayers.ts).
 * The user and data are faked by ./helpers/fakeSession.ts, which answers every
 * filter with the same sample rows. Map tiles are not loaded.
 */

const now = new Date().toISOString();
const incidents = [{
  id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'medical', priority_level: 2,
  status: 'reported', reported_at: now, city: 'Malabo', location_latitude: 3.752, location_longitude: 8.774,
}];
const units = [{
  id: 'unit-1', unit_code: 'U-07', unit_name: 'Patrol 7', unit_type: 'patrol', status: 'available',
  location_latitude: 3.748, location_longitude: 8.792,
}];
const orders = [{
  id: 'order-1', order_number: 'ORD-0001', status: 'out_for_delivery', recipient_name: 'Ana Nsue',
  recipient_address_uac: 'GQ-BN-MAL-000001',
}];
const addresses = [{
  uac: 'GQ-BN-MAL-000001', street: 'Calle de Argelia', city: 'Malabo', latitude: 3.755, longitude: 8.783, verified: true,
}];
const clerkAndDispatcher = [
  { id: 'role-clerk', role: 'postal_clerk', user_role_metadata: [] },
  { id: 'role-dispatcher', role: 'police_dispatcher', user_role_metadata: [{ scope_type: 'city', scope_value: 'Malabo' }] },
];

const layer = (page: Page, name: string) => page.getByRole('checkbox', { name });
// Points are drawn as circles, filled with their layer's (or priority's) colour
const points = (page: Page) => page.locator('.leaflet-overlay-pane path.leaflet-interactive');

test.describe('Smoke: shared map', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
    await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  });

  test('shows the layers of every area the person works in, on one map', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, ['postal_clerk', 'police_dispatcher'], {
      user_roles: clerkAndDispatcher,
      emergency_incidents: incidents,
      emergency_units: units,
      delivery_orders: orders,
      addresses,
    });
    await page.goto('/map');
    await expect(page.getByRole('link', { name: 'Map', exact: true })).toHaveAttribute('aria-current', 'page');
    for (const name of ['Active incidents', 'Units', 'Deliveries under way', 'Addresses']) {
      await expect(layer(page, name)).toBeChecked();
    }
    // Incident, unit and delivery; addresses wait until the map is zoomed in
    await expect(points(page)).toHaveCount(3);
    await expect(page.getByText('Zoom in to see addresses')).toBeVisible();

    // Switching a layer off removes its points and is kept in the address
    await layer(page, 'Units').click();
    await expect(points(page)).toHaveCount(2);
    await expect(page).toHaveURL(/layers=addresses%2Cdeliveries%2Cincidents$|layers=addresses,deliveries,incidents$/);

    // A point opens its record in its side panel
    await page.locator('.leaflet-overlay-pane path[fill="#ea580c"]').click({ force: true });
    await expect(page.getByTestId('map-point-incidents')).toContainText('INC-0001');
    await page.getByTestId('map-point-incidents').getByRole('link', { name: 'Open' }).click();
    await expect(page).toHaveURL(/\/police\?tab=dispatch&incident=inc-1$/);
  });

  test("a crew's map opens on their unit's town, not on the area of their own role", async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 3.752, longitude: 8.774 });
    const tiles: string[] = [];
    page.on('request', (r) => { if (r.url().includes('tile.openstreetmap.org')) tiles.push(r.url()); });
    await signInAs(page, ['police_operator'], {
      emergency_unit_members: [{ is_lead: false, emergency_units: { id: 'unit-1', unit_code: 'AMB-1', unit_name: 'Ambulance 1', status: 'available', service: 'ambulance', coverage_city: 'Bata', coverage_region: 'Litoral' } }],
    }, { scopes: { police_operator: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
    await page.goto('/map');
    await expect.poll(() => tiles.length).toBeGreaterThan(0);
    // Bata (1.863, 9.767) at zoom 13 is tile 4318/4053; Malabo is 4295/4010
    const rows = tiles.map((u) => Number(u.match(/\/13\/\d+\/(\d+)/)?.[1]));
    expect(Math.min(...rows)).toBeGreaterThan(4040);
  });

  test('a postal clerk sees no emergency layers', async ({ page }) => {
    await signInAs(page, ['postal_clerk'], {
      user_roles: [clerkAndDispatcher[0]],
      delivery_orders: orders,
      addresses,
    });
    await page.goto('/map?layers=deliveries');
    await expect(layer(page, 'Deliveries under way')).toBeChecked();
    await expect(layer(page, 'Addresses')).not.toBeChecked();
    await expect(layer(page, 'Active incidents')).toHaveCount(0);
    await expect(layer(page, 'Units')).toHaveCount(0);
    await expect(points(page)).toHaveCount(1);
  });

  test('citizens have no staff map and go to their ConEG app', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/map');
    await expect(page).toHaveURL(/\/citizen/);
  });
});
