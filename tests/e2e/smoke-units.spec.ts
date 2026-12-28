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
const applicant = { ...waiting, id: 'home-1', unit_id: 'unit-1', unit_status: 'pending', person_name: 'Ana Nsue', dependent_name: null, living_there: 0, others_waiting: 0, document_message: null, document_requested_at: null, document_path: null, document_sent_at: null };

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
    await signInAs(page, ['verifier'], { 'rpc/address_units_for_staff': [waiting], 'rpc/home_applicants_for_staff': [applicant] }, { scopes: verifier });
    const sent = await record(page, 'rest/v1/rpc/decide_address_unit', null);
    await page.goto('/dashboard?view=verification-queue&units=1');
    await expect(page.getByTestId('review-list').getByRole('listitem')).toHaveCount(1);
    await page.getByRole('button', { name: 'Start with the oldest' }).click();
    const card = page.getByTestId('pending-unit');
    await expect(card.getByText('Floor 3, door B')).toBeVisible();
    await expect(card.getByText('1 person is waiting')).toBeVisible();
    await expect(card.getByText('Ana Nsue says they live or work here')).toBeVisible();
    await expect(card.getByText(/not the same home written another way/)).toBeVisible();
    // It is the new home's card only, not one more card for the household
    await expect(page.getByTestId('pending-home')).toHaveCount(0);
    await card.getByRole('button', { name: 'Approve' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_unit_id: 'unit-1', p_approve: true });
  });

  test('a second household in the same home is decided on its own', async ({ page }) => {
    await start(page);
    const home = { ...applicant, unit_status: 'approved', living_there: 1 };
    await signInAs(page, ['verifier'], { 'rpc/address_units_for_staff': [], 'rpc/home_applicants_for_staff': [home] }, { scopes: verifier });
    const sent = await record(page, 'rest/v1/rpc/decide_home', null);
    await page.goto('/dashboard?view=verification-queue&units=1&request=home-1');
    const card = page.getByTestId('pending-home');
    await expect(card.getByText('Ana Nsue says they live or work here')).toBeVisible();
    await expect(card.getByText('1 other household is confirmed here')).toBeVisible();
    await card.getByRole('button', { name: 'Refuse' }).click();
    await card.getByRole('textbox').fill('Does not live there');
    await card.getByRole('button', { name: 'Refuse' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toEqual({ p_address_id: 'home-1', p_approve: false, p_reason: 'Does not live there' });
  });

  test('a verifier asks for a field visit and a document, and sees the answers', async ({ page }) => {
    await start(page);
    const visit = { unit_id: 'unit-1', citizen_address_id: null, question: 'Is there a floor 3?', requested_at: now, status: 'done', visited_at: now, result: 'differs', report: 'Only two floors', latitude: 3.75, longitude: 8.78, photo_path: 'agent/visit.jpg' };
    const second = { ...applicant, id: 'home-2', person_name: 'Juan Ela', document_message: 'Rental contract', document_requested_at: now, document_path: 'juan/contract.pdf', document_sent_at: now };
    await signInAs(page, ['verifier'], { 'rpc/address_units_for_staff': [waiting], 'rpc/home_applicants_for_staff': [applicant, second], home_visits: [visit] }, { scopes: verifier });
    const visits = await record(page, 'rest/v1/rpc/request_home_visit', null);
    const documents = await record(page, 'rest/v1/rpc/request_home_document', null);
    await page.goto('/dashboard?view=verification-queue&units=1&request=unit-1');
    const card = page.getByTestId('pending-unit');
    await expect(card.getByText('Only two floors')).toBeVisible();
    await expect(card.getByRole('button', { name: "Agent's photo" })).toBeVisible();
    await expect(card.getByTestId('home-document-home-2').getByRole('button', { name: 'Open the document' })).toBeVisible();
    await card.getByRole('button', { name: 'Ask for another visit' }).click();
    await card.getByRole('textbox').fill('Look again');
    await card.getByRole('button', { name: 'Send to field agents' }).click();
    await expect.poll(() => visits.length).toBe(1);
    expect(visits[0]).toEqual({ p_unit_id: 'unit-1', p_address_id: null, p_question: 'Look again' });
    const ana = card.getByTestId('home-document-home-1');
    await ana.getByRole('button', { name: 'Ask for a document' }).click();
    await ana.getByRole('textbox').fill('Water bill');
    await ana.getByRole('button', { name: 'Send to the person' }).click();
    await expect.poll(() => documents.length).toBe(1);
    expect(documents[0]).toEqual({ p_address_id: 'home-1', p_message: 'Water bill' });
  });

  test('a field agent records a visit to a home', async ({ page }) => {
    await start(page);
    const { id: _id, status: _status, ...place } = waiting;
    await signInAs(page, ['field_agent'], { 'rpc/home_visits_for_agent': [{ ...place, id: 'visit-1', question: 'Is there a floor 3?', requested_at: now, people: 'Ana Nsue' }] });
    const sent = await record(page, 'rest/v1/rpc/record_home_visit', null);
    await page.goto('/dashboard?view=field-visits&request=visit-1');
    await expect(page.getByText('Floor 3, door B · Calle A')).toBeVisible();
    await expect(page.getByText('Ana Nsue says they live or work here')).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    // The next step waits for an answer
    await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await page.getByRole('radio', { name: 'The place matches the request' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.locator('input[type="file"]').setInputFiles({ name: 'door.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') });
    await page.getByRole('button', { name: 'Send the visit' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_visit_id: 'visit-1', p_result: 'matches' });
    // In the agent's own private folder
    expect(sent[0].p_photo_path).toMatch(/^00000000-0000-4000-8000-000000000001\/visit-visit-1-\d+\.jpg$/);
  });

  test('a resident sends the document a verifier asked for', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { 'rpc/my_home_documents': [{ id: 'home-1', uac: UAC, unit: '3-B', message: 'Water bill', requested_at: now, sent_at: null }] });
    const sent = await record(page, 'rest/v1/rpc/send_home_document', null);
    await page.goto('/citizen');
    const card = page.getByTestId('document-request');
    await expect(card.getByText('Water bill')).toBeVisible();
    // A file of another kind is not sent
    await card.locator('input[type="file"]').setInputFiles({ name: 'bill.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await expect(page.getByText(/Send a PDF or a photo/).first()).toBeVisible();
    expect(sent).toHaveLength(0);
    await card.locator('input[type="file"]').setInputFiles({ name: 'bill.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_address_id: 'home-1' });
    expect(sent[0].p_path).toMatch(/^00000000-0000-4000-8000-000000000001\/document-home-1-\d+\.pdf$/);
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
    await page.getByRole('button', { name: 'Start with the oldest' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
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
    await dialog.getByRole('button', { name: 'Fire' }).click();
    await expect(page.getByTestId('unit-fields')).toHaveCount(0);
    await dialog.locator('#call-uac').fill(UAC);
    await chooseUnit(page, 'Floor 3', 'B');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ uac: UAC, unit: '3-B' });
  });
});
