import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for homes and premises inside a building (src/lib/units.ts,
 * src/components/AddressUnits.tsx). All answers are faked.
 */

const UAC = 'GQ-BN-MAL-001A23-PB';
const now = '2026-12-01T10:00:00Z';
const building = { id: 'addr-1', uac: UAC, street: 'Calle A', city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', latitude: 3.75, longitude: 8.78, verified: true, public: false, address_type: 'residential' };
const request = { ...building, id: 'req-1', uac: undefined, building: null, justification: 'My home', status: 'pending', created_at: now, flagged: false };
const waiting = { id: 'unit-1', uac: UAC, unit: '3-B', status: 'pending', rejection_reason: null, created_at: now, building: null, street: 'Calle A', neighbourhood: null, landmark: null, city: 'Malabo', region: 'Bioko Norte', latitude: 3.75, longitude: 8.78, waiting: 1 };

const start = (page: Page) => page.addInitScript(() => {
  window.localStorage.setItem('i18nextLng', 'en');
  window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
});

/** Answers a function or table call and keeps what was sent to it */
const record = async (page: Page, path: string, answer: unknown) => {
  const sent: Record<string, unknown>[] = [];
  await page.route(`**/${path}*`, (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) });
  });
  return sent;
};

const chooseUnit = async (page: Page, floor: string, door: string) => {
  const fields = page.getByTestId('unit-fields');
  await fields.getByRole('combobox').click();
  await page.getByRole('option', { name: floor, exact: true }).click();
  await fields.getByRole('textbox').fill(door);
};

const verifier = { verifier: [{ scope_type: 'verification_domain', scope_value: 'both' }, { scope_type: 'city', scope_value: 'Malabo' }] };

test.describe('Smoke: homes in a building', () => {
  test('a resident declares an apartment by floor and door', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { person: [{ id: 'person-1', auth_user_id: '00000000-0000-4000-8000-000000000001' }] });
    const sent = await record(page, 'rest/v1/rpc/add_secondary_address', 'new-id');
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: new RegExp('Add another address') }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'An apartment, shop or office' }).click();
    await dialog.locator('input[name="uac"]').fill(UAC);
    // Without a door it is not sent
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog.getByText('Enter the door')).toBeVisible();
    expect(sent).toHaveLength(0);
    await chooseUnit(page, 'Floor 3', 'b');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_uac: UAC, p_scope: 'UNIT', p_unit_uac: '3-B' });
  });

  test('a verifier approves a home waiting in their area', async ({ page }) => {
    await start(page);
    await signInAs(page, ['verifier'], { 'rpc/address_units_for_staff': [waiting] }, { scopes: verifier });
    const sent = await record(page, 'rest/v1/rpc/decide_address_unit', null);
    await page.goto('/dashboard?view=verification-queue&units=1');
    const card = page.getByTestId('pending-unit');
    await expect(card.getByText('Floor 3, door B')).toBeVisible();
    await expect(card.getByText('1 person is waiting')).toBeVisible();
    await card.getByRole('button', { name: 'Approve' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_unit_id: 'unit-1', p_approve: true });
  });

  test('a second household in the same home is decided on its own', async ({ page }) => {
    await start(page);
    const home = { ...waiting, id: 'home-1', person_name: 'Ana Nsue', living_there: 1, others_waiting: 0 };
    await signInAs(page, ['verifier'], { 'rpc/address_units_for_staff': [], 'rpc/homes_waiting_for_staff': [home] }, { scopes: verifier });
    const sent = await record(page, 'rest/v1/rpc/decide_home', null);
    await page.goto('/dashboard?view=verification-queue&units=1');
    const card = page.getByTestId('pending-home');
    await expect(card.getByText('Ana Nsue says they live or work here')).toBeVisible();
    await expect(card.getByText('1 other household is confirmed here')).toBeVisible();
    await card.getByRole('button', { name: 'Refuse' }).click();
    await card.getByRole('textbox').fill('Does not live there');
    await card.getByRole('button', { name: 'Refuse' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toEqual({ p_address_id: 'home-1', p_approve: false, p_reason: 'Does not live there' });
  });

  test('a request in a registered building is approved as part of it', async ({ page }) => {
    await start(page);
    await signInAs(page, ['verifier'], { address_requests: [request] }, { scopes: verifier });
    const match = { ...building, distance_meters: 4 };
    await record(page, 'rest/v1/rpc/approve_address_request_with_duplicate_check', {
      success: false, requires_review: true,
      duplicate_check: {
        has_duplicates: true, coordinate_duplicates: { count: 1, matches: [match] }, address_duplicates: { count: 0, matches: [] },
        summary: { total_duplicates: 1, coordinate_matches: 1, address_matches: 0 },
      },
    });
    const sent = await record(page, 'rest/v1/rpc/approve_request_as_unit', { success: true });
    await page.goto('/dashboard?view=verification-queue');
    await page.getByRole('heading', { name: 'Address Request', exact: true }).click();
    await page.getByRole('button', { name: /^Approve/ }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/4m/)).toBeVisible();
    await dialog.getByRole('button', { name: 'It is in this building' }).click();
    await chooseUnit(page, 'Ground floor', '2');
    await dialog.getByRole('button', { name: 'Approve in this building' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toEqual({ p_request_id: 'req-1', p_uac: UAC, p_unit: '0-2' });
  });

  test('a clerk is told a shared building needs a floor and door', async ({ page }) => {
    await start(page);
    await signInAs(page, ['postal_clerk'], { addresses: [building], 'rpc/search_addresses_safely': [building] });
    await record(page, 'rest/v1/rpc/building_has_units', true);
    const orders = await record(page, 'rest/v1/delivery_orders', []);
    await record(page, 'rest/v1/rpc/search_addresses_safely', [building]);
    await page.goto('/postal?tab=overview');
    await page.getByRole('button', { name: /New Delivery Order/ }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('input[required]').nth(0).fill('Sender');
    await dialog.locator('input[required]').nth(1).fill('Ana Nsue');
    await dialog.getByPlaceholder(/search/i).fill('Calle A');
    await dialog.getByText(UAC).first().click();
    await expect(dialog.getByText(/several homes or premises/)).toBeVisible();
    await chooseUnit(page, 'Floor 3', 'B');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(() => orders.length).toBe(1);
    expect(orders[0]).toMatchObject({ recipient_address_uac: UAC, recipient_unit: '3-B' });
  });

  test('a phone call names the apartment', async ({ page }) => {
    await start(page);
    await signInAs(page, ['police_dispatcher'], {}, { scopes: { police_dispatcher: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
    const sent = await record(page, 'functions/v1/process-emergency-alert', { success: true, incidentId: 'inc-1', incidentNumber: 'INC-1' });
    await page.goto('/police?tab=dispatch');
    await page.getByRole('button', { name: /call/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#call-type').click();
    await page.getByRole('option').first().click();
    await dialog.locator('#call-message').fill('Smoke on the third floor');
    await expect(page.getByTestId('unit-fields')).toHaveCount(0);
    await dialog.locator('#call-uac').fill(UAC);
    await chooseUnit(page, 'Floor 3', 'B');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ uac: UAC, unit: '3-B' });
  });
});
