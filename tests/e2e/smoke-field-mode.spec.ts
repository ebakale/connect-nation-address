import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for field mode (src/pages/FieldPage.tsx, src/lib/fieldQueue.ts).
 * The user and data are faked by ./helpers/fakeSession.ts. Going offline is
 * Playwright's setOffline, which the app sees as the browser does.
 */

const order = (id: string, uac: string, name: string, extra: object = {}) => ({
  id, recipient_name: name, recipient_address_uac: uac, status: 'out_for_delivery', priority_level: 3,
  special_instructions: null, notes: null, requires_signature: false, requires_id_verification: false,
  cod_required: false, completed_at: null, ...extra,
});
const round = [
  { route_sequence: 1, order: order('order-1', 'GQ-BN-MAL-000001', 'Ana Nsue', { special_instructions: 'Blue gate, ring twice' }) },
  { route_sequence: 2, order: order('order-2', 'GQ-BN-MAL-000002', 'Pedro Obiang') },
];
const places = [{ uac: 'GQ-BN-MAL-000001', latitude: 3.752, longitude: 8.774 }];

const nextCard = (page: Page) => page.getByTestId('field-next');
const connection = (page: Page) => page.getByTestId('field-connection');

test.describe('Smoke: field mode', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('a delivery made offline is kept on the phone and sent when the connection returns', async ({ page, context }) => {
    await signInAs(page, ['postal_agent'], {
      delivery_assignments: round,
      addresses: places,
      delivery_orders: [],
      delivery_proof: [],
      delivery_status_logs: [],
    }, { echoWrites: true });
    await page.goto('/field');
    await expect(page.getByRole('heading', { name: 'Today: 0 of 2 done' })).toBeVisible();
    await expect(nextCard(page)).toContainText('GQ-BN-MAL-000001');
    await expect(nextCard(page)).toContainText('Blue gate, ring twice');
    // The way there opens in ConEG: without Google Maps, the place on OpenStreetMap
    await nextCard(page).getByRole('button', { name: 'Navigate' }).click();
    await expect(page.getByTestId('route-window').getByRole('button', { name: 'GQ-BN-MAL-000001' })).toBeVisible();
    await expect(page.getByText(/The route cannot be drawn right now/)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    await context.setOffline(true);
    await expect(connection(page)).toContainText('Offline');
    await nextCard(page).getByRole('button', { name: 'Navigate' }).click();
    await expect(page.getByText(/There is no connection, so the route cannot be drawn/)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await nextCard(page).getByRole('button', { name: 'Delivered' }).click();
    await page.getByLabel('Received by').fill('Ana Nsue');
    await page.getByRole('button', { name: 'Confirm delivery' }).click();

    // Saved on the phone: counted as done, and the next stop moves up
    await expect(connection(page)).toHaveText('Offline · 1 update saved on this phone');
    await expect(page.getByRole('heading', { name: 'Today: 1 of 2 done' })).toBeVisible();
    await expect(nextCard(page)).toContainText('GQ-BN-MAL-000002');
    await expect(page.getByText('Saved on this phone', { exact: true })).toBeVisible();

    // Back online: the update goes to the server, with the time it was made
    const statusSent = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().includes('/rest/v1/delivery_orders'));
    const proofSent = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/rest/v1/delivery_proof'));
    await context.setOffline(false);
    const status = (await statusSent).postDataJSON();
    expect(status.status).toBe('delivered');
    expect(status.completed_at).toBeTruthy();
    expect((await proofSent).postDataJSON()).toMatchObject({ order_id: 'order-1', received_by_name: 'Ana Nsue' });
    await expect(connection(page)).toHaveCount(0);
  });

  test('an update for an order changed at the office is not applied and is shown', async ({ page }) => {
    await signInAs(page, ['postal_agent'], {
      delivery_assignments: round,
      // The office cancelled it: the update changes nothing, and the order reads as cancelled
      delivery_orders: [{ id: 'order-1', status: 'cancelled' }],
    });
    await page.goto('/field');
    await nextCard(page).getByRole('button', { name: "Couldn't deliver" }).click();
    await page.getByRole('button', { name: 'Nobody home' }).click();
    await expect(page.getByRole('alert')).toContainText('GQ-BN-MAL-000001 was changed at the office');
  });

  test('a parcel that needs a signature goes to the full delivery screen', async ({ page }) => {
    await signInAs(page, ['postal_agent'], {
      delivery_assignments: [{ route_sequence: 1, order: order('order-3', 'GQ-BN-MAL-000003', 'Rosa Mba', { requires_signature: true }) }],
    });
    await page.goto('/field');
    await expect(nextCard(page)).toContainText('This parcel needs a signature.');
    await expect(nextCard(page).getByRole('button', { name: 'Delivered' })).toHaveCount(0);
    await expect(nextCard(page).getByRole('link', { name: 'Open the delivery screen' })).toHaveAttribute('href', '/postal?tab=my-deliveries');
  });

  test("an officer takes their unit's assignment step by step with one button", async ({ page, context }) => {
    await signInAs(page, ['police_operator'], {
      emergency_unit_members: [{ emergency_units: { id: 'unit-1', unit_code: 'U-07', unit_name: 'Patrol 7' } }],
      // An ambulance is already there: this unit still has to set off
      emergency_incidents: [{
        id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'medical', priority_level: 1, status: 'on_scene',
        assigned_units: ['U-07', 'A-01'], unit_progress: { 'A-01': { on_scene: '2027-01-12T10:00:00Z' } },
        location_address: 'Calle de Argelia', location_latitude: 3.75, location_longitude: 8.78,
        dispatcher_notes: 'Man collapsed outside the market', resolved_at: null,
      }],
      emergency_units: [],
    }, { echoWrites: true });
    // The update stays on the phone until the server confirms it
    const steps: Record<string, unknown>[] = [];
    await page.route('**/rest/v1/rpc/unit_step', async (route) => {
      steps.push(route.request().postDataJSON());
      await route.fulfill({ json: [{ applied: true, incident_status: 'on_scene', previous_status: 'on_scene' }] });
    });
    await page.goto('/field');
    await expect(page.getByText('Patrol 7')).toBeVisible();
    await expect(nextCard(page)).toContainText('Assignment · P1');
    await expect(nextCard(page)).toContainText('Man collapsed outside the market');
    await expect(nextCard(page)).toContainText('Dispatched');
    await expect(nextCard(page).getByRole('button', { name: 'Ask for backup' })).toBeVisible();
    await expect(nextCard(page).getByRole('link', { name: 'Notes and photos' })).toHaveAttribute('href', '/police?tab=field&incident=inc-1');

    await context.setOffline(true);
    await expect(nextCard(page)).toContainText('call by radio');
    await nextCard(page).getByRole('button', { name: 'On the way' }).click();
    await expect(nextCard(page).getByRole('button', { name: 'On the way' })).toHaveCount(0);
    await nextCard(page).getByRole('button', { name: 'On scene' }).click();
    // Finishing asks once, and the note is optional
    await nextCard(page).getByRole('button', { name: 'Finished' }).click();
    await page.getByRole('button', { name: 'Mark resolved' }).click();
    await expect(page.getByRole('heading', { name: 'Today: 1 of 1 done' })).toBeVisible();
    expect(steps).toHaveLength(0);

    await context.setOffline(false);
    await expect.poll(() => steps.map((s) => s.p_step)).toEqual(['responding', 'on_scene', 'resolved']);
    expect(steps[0]).toMatchObject({ p_incident: 'inc-1', p_unit: 'U-07' });
    expect(steps[0].p_at).toBeTruthy();
  });

  test('a crew asks for backup and reads the centre\'s messages on the phone, in their language', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('i18nextLng', 'es'));
    await signInAs(page, ['police_operator'], {
      emergency_unit_members: [{ id: 'm1', officer_id: 'ana', is_lead: true, profiles: { full_name: 'Ana Nsue', phone: '+240 111' }, emergency_units: { id: 'unit-1', unit_code: 'U-07', unit_name: 'Patrol 7', service: 'police' } }],
      emergency_incidents: [{ id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'fire', priority_level: 1, status: 'dispatched', assigned_units: ['U-07'], unit_progress: {}, location_address: 'Calle 1', resolved_at: null }],
      emergency_units: [],
    });
    const asked: any[] = [];
    await page.route('**/functions/v1/process-backup-request', async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      asked.push(route.request().postDataJSON());
      await route.fulfill({ json: { success: true, notifications_sent: 1 } });
    });
    await page.route('**/functions/v1/unit-communications', async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      await route.fulfill({ json: { success: true, messages: [{ id: 'a', from_user_id: 'centre', message_content: 'Calle cortada', acknowledged: false, created_at: new Date().toISOString() }] } });
    });
    await page.goto('/field');
    await expect(nextCard(page)).toContainText('Incendio');
    await nextCard(page).getByRole('button', { name: 'Pedir refuerzos' }).click();
    await nextCard(page).getByRole('button', { name: 'Bomberos' }).click();
    await expect.poll(() => asked.length).toBe(1);
    expect(asked[0]).toMatchObject({ incident_id: 'inc-1', requesting_unit: 'U-07', backup_service: 'fire' });
    await page.getByRole('link', { name: /Unidad/ }).click();
    await expect(page.getByText('Calle cortada')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Llamar a Ana Nsue' })).toHaveAttribute('href', 'tel:+240111');
  });

  test('staff without field work are pointed to the full menu', async ({ page }) => {
    await signInAs(page, ['postal_clerk']);
    await page.goto('/field');
    await expect(page.getByText('Field mode is for postal agents, police, fire and ambulance crews.')).toBeVisible();
  });
});
