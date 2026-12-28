import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { fakeGoogle } from './helpers/fakeGoogle';

/**
 * Smoke tests for asking for an address (AddressRequestForm), registering an
 * organisation (OrganizationForm) and how a reviewer sees both. All answers are faked.
 */

const ME = '00000000-0000-4000-8000-000000000001';
const UAC = 'GQ-BN-MAL-001A23-PB';
const building = { uac: UAC, street: 'Calle A', city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', building: 'Edificio A', latitude: 3.75, longitude: 8.78, verified: true, public: false, address_type: 'residential' };
const person = { person: [{ id: 'person-1', auth_user_id: ME }] };
const verifier = { verifier: [{ scope_type: 'verification_domain', scope_value: 'both' }, { scope_type: 'city', scope_value: 'Malabo' }] };
const pdf = { name: 'deed.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') };

const start = (page: Page) => page.addInitScript((id) => {
  window.localStorage.setItem('i18nextLng', 'en');
  window.localStorage.setItem(`onboarding_completed_${id}`, 'true');
}, ME);

/** Answers a call and keeps what was sent to it */
const record = async (page: Page, path: string, answer: unknown) => {
  const sent: Record<string, unknown>[] = [];
  await page.route(`**/${path}*`, (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) });
  });
  return sent;
};
const uploads = async (page: Page) => {
  const paths: string[] = [];
  await page.route('**/storage/v1/object/**', (route) => {
    paths.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"Id":"1","Key":"k"}' });
  });
  return paths;
};
const pick = async (page: Page, label: string, option: string) => {
  await page.getByLabel(label).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};
const fillPlace = async (page: Page) => {
  await page.getByRole('button', { name: 'Enter Coordinates' }).click();
  await page.locator('#position-latitude').fill('3.75');
  await page.locator('#position-longitude').fill('8.78');
  await page.locator('#region').click();
  await page.getByRole('option', { name: 'Bioko Norte', exact: true }).click();
  await page.locator('#city').click();
  await page.getByRole('option', { name: 'Malabo', exact: true }).click();
};

test.describe('Smoke: address requests', () => {
  test('a citizen requests an address for a building, with a private document', async ({ page }) => {
    await start(page);
    // Someone who already has a home also finds the button
    await signInAs(page, ['citizen'], { ...person, citizen_address_with_details: [] });
    const sent = await record(page, 'rest/v1/address_requests', []);
    await record(page, 'rest/v1/rpc/check_address_duplicates', { has_duplicates: false });
    const files = await uploads(page);
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    const form = page.getByTestId('address-request-form');
    await expect(form.getByText(/you will give your floor and door when you declare your home/)).toBeVisible();
    await expect(form.getByTestId('unit-fields')).toHaveCount(0);

    await form.getByRole('button', { name: 'Submit Request' }).click();
    await expect(form.getByText('Give the position of the building')).toBeVisible();
    await expect(form.getByText('Proof of ownership is required')).toBeVisible();
    expect(sent).toHaveLength(0);

    await fillPlace(page);
    await page.locator('#street').fill('Calle B');
    await pick(page, 'What the building is for', 'Mixed: homes with offices or shops');
    await form.getByTestId('proof-file').locator('input[type="file"]').setInputFiles(pdf);
    await page.locator('#justification').fill('I live here');
    await form.getByRole('button', { name: 'Submit Request' }).click();
    await expect(page.getByText('Request sent', { exact: true })).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ address_type: 'mixed', latitude: 3.75, longitude: 8.78, city: 'Malabo', region: 'Bioko Norte', street: 'Calle B', requester_id: ME });
    expect(String(sent[0].proof_path)).toMatch(new RegExp(`^${ME}/proof-\\d+\\.pdf$`));
    expect(files).toHaveLength(1);
    expect(files[0]).toContain('/ownership-documents/');
  });

  test('a citizen is warned when the place already has an address', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], person);
    const sent = await record(page, 'rest/v1/address_requests', []);
    await record(page, 'rest/v1/rpc/check_address_duplicates', { has_duplicates: true });
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    await fillPlace(page);
    await page.locator('#landmark').fill('Behind the market');
    await pick(page, 'You are', 'Resident');
    await page.locator('#justification').fill('I live here');
    await page.getByRole('button', { name: 'Submit Request' }).click();
    await expect(page.getByTestId('already-there')).toBeVisible();
    expect(sent).toHaveLength(0);
    await page.getByRole('button', { name: 'Find my building' }).click();
    await expect(page.getByTestId('building-finder')).toBeVisible();
  });

  test('a new address can be requested under search results and from "Add another address"', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { ...person, 'rpc/search_addresses_safely': [building] });
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Find or register my address/ }).click();
    await page.locator('#building-search').fill('Calle A');
    await page.locator('#building-search').press('Enter');
    await expect(page.getByText(UAC, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /My building is not in the list/ }).click();
    await expect(page.getByTestId('address-request-form')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Add another address/ }).click();
    await page.getByRole('button', { name: /My building is not in the list/ }).click();
    await expect(page.getByTestId('address-request-form')).toBeVisible();
  });

  test('a residency needs a choice, and the door where there are several homes', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], person);
    const sent = await record(page, 'rest/v1/rpc/add_secondary_address', 'new-id');
    await record(page, 'rest/v1/rpc/building_needs_unit', true);
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Add another address/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog.getByText('Say whether it is the whole house or an apartment')).toBeVisible();
    await dialog.locator('input[name="uac"]').fill(UAC);
    await expect(dialog.getByText('This building has several homes or premises: give your floor and door.')).toBeVisible();
    await expect(dialog.getByTestId('unit-fields')).toBeVisible();
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog.getByText('Enter the door')).toBeVisible();
    expect(sent).toHaveLength(0);
    await dialog.getByTestId('unit-fields').getByRole('textbox').fill('4');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ p_scope: 'UNIT', p_unit_uac: '4' });
  });

  test('a school registers in a building that has its code, with proof', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { ...person, 'rpc/search_addresses_safely': [building] });
    const sent = await record(page, 'functions/v1/register-business-address', { success: true, requestId: 'r' });
    await uploads(page);
    await page.goto('/business/register');
    await expect(page.getByText('Register a business or institution')).toBeVisible();
    await page.locator('#building-search').fill(UAC);
    await page.locator('#building-search').press('Enter');
    await page.getByRole('button', { name: new RegExp(UAC) }).click();
    const form = page.getByTestId('organization-form');
    await expect(form.getByTestId('position-field')).toHaveCount(0);
    await pick(page, 'Which address is it?', 'An apartment, shop or office');
    await form.getByTestId('unit-fields').getByRole('textbox').fill('2');
    await page.locator('#organizationName').fill('Escuela Uno');
    await pick(page, 'Kind of business or institution', 'School');
    await form.getByRole('button', { name: 'Send for review' }).click();
    await expect(form.getByText('A document is needed to register an institution')).toBeVisible();
    expect(sent).toHaveLength(0);
    await form.getByTestId('proof-file').locator('input[type="file"]').setInputFiles(pdf);
    await form.getByRole('button', { name: 'Send for review' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ uac: UAC, unit: '2', organizationName: 'Escuela Uno', businessCategory: 'SCHOOL' });
    await expect(page).toHaveURL(/show=requests/);
  });

  test('a reviewer opens the documents and approves an organisation in its building', async ({ page }) => {
    await start(page);
    const base = { ...building, uac: undefined, status: 'pending', created_at: '2027-01-01T10:00:00Z', flagged: false, justification: 'x' };
    await signInAs(page, ['verifier'], { address_requests: [
      { ...base, id: 'req-1', address_type: 'commercial', claimant_type: 'owner', proof_path: `${ME}/proof-1.pdf` },
      { ...base, id: 'req-2', address_type: 'business', latitude: null, longitude: null, proof_path: `${ME}/proof-2.pdf`, requested_building_uac: UAC, requested_unit: '0-2',
        verification_analysis: { organization: { organization_name: 'Escuela Uno', business_category: 'SCHOOL' } } },
    ] }, { scopes: verifier });
    const sent = await record(page, 'rest/v1/rpc/approve_request_as_unit', { success: true });
    await page.goto('/dashboard?view=verification-queue');
    // A building of shops is an ordinary address request, not an organisation
    await page.goto('/dashboard?view=verification-queue&request=req-1');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByTestId('request-document').getByText('The person says they are: Property Owner')).toBeVisible();
    await page.goto('/dashboard?view=verification-queue&request=req-2');
    await expect(page.getByRole('heading', { name: 'Escuela Uno' })).toBeVisible();
    await expect(page.getByText('Ground floor, door 2')).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Make sure that this person may represent the institution.')).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toEqual({ p_request_id: 'req-2', p_uac: UAC, p_unit: '0-2' });
  });

  test('"Pick on Map" opens Google Maps, also a second time', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], person);
    await fakeGoogle(page);
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    const map = page.getByTestId('google-location-map');
    for (let i = 0; i < 2; i++) {
      await page.getByRole('button', { name: 'Pick on Map' }).click();
      await expect(map).toHaveAttribute('data-drawn', 'yes');
      await map.click();
      await page.getByRole('button', { name: 'Confirm Location' }).click();
      await expect(map).toHaveCount(0);
      await expect(page.getByText(/Position set \(3\.760000, 8\.790000\)/)).toBeVisible();
    }
  });

  test('"Pick on Map" opens OpenStreetMap when there is no Google Maps', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], person);
    await page.route('https://*.tile.openstreetmap.org/**', (route) => route.abort());
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    await page.getByRole('button', { name: 'Pick on Map' }).click();
    await page.locator('.leaflet-container').click();
    await page.getByRole('button', { name: 'Confirm Location' }).click();
    await expect(page.getByText(/Position set/)).toBeVisible();
  });

  // What buildings_on_map gives: a name, a place and a code
  const onMap = { uac: UAC, building: 'Edificio A', street: 'Calle A', neighbourhood: null, landmark: null, city: 'Malabo', region: 'Bioko Norte', latitude: 3.75, longitude: 8.7833 };

  test('a citizen chooses their building on Google Maps and declares their home in it', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], person);
    await fakeGoogle(page);
    const asked = await record(page, 'rest/v1/rpc/buildings_on_map', [onMap]);
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    await page.getByRole('button', { name: 'Pick on Map' }).click();
    await expect(page.getByText(/The blue markers are registered buildings/)).toBeVisible();
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    expect(asked[0]).toEqual({ p_south: 3.74, p_west: 8.77, p_north: 3.76, p_east: 8.79 });
    const tap = () => page.evaluate(() => {
      type Fake = { options: { title?: string }; on: { click: () => void } };
      (window as unknown as { markers: Fake[] }).markers.find((m) => m.options.title === 'Edificio A, Calle A')!.on.click();
    });
    await tap();
    await expect(page.getByTestId('map-building')).toContainText(UAC);
    await expect(page.getByRole('button', { name: 'Confirm Location' })).toBeDisabled();
    // Tapping the map instead goes back to marking a place
    await page.getByTestId('google-location-map').click();
    await expect(page.getByTestId('map-building')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirm Location' })).toBeEnabled();
    await tap();
    await page.getByRole('button', { name: 'This is my building' }).click();
    await expect(page.getByTestId('address-request-form')).toHaveCount(0);
    await expect(page.locator('input[name="uac"]')).toHaveValue(UAC);
  });

  test('an organisation chooses its building on OpenStreetMap', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { ...person, 'rpc/buildings_on_map': [onMap] });
    await page.route('https://*.tile.openstreetmap.org/**', (route) => route.abort());
    await page.goto('/business/register');
    await page.getByTestId('building-finder').getByRole('button').last().click();
    await page.getByRole('button', { name: 'Pick on Map' }).click();
    await page.getByRole('button', { name: 'Edificio A, Calle A' }).click();
    await page.getByRole('button', { name: 'This is my building' }).click();
    await expect(page.getByTestId('organization-form')).toContainText(UAC);
    await expect(page.getByTestId('position-field')).toHaveCount(0);
  });

  test('the map asks people to zoom in when it shows too much', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], { ...person, 'rpc/buildings_on_map': [onMap] });
    await page.route('https://*.tile.openstreetmap.org/**', (route) => route.abort());
    await page.goto('/citizen/addresses?show=mine');
    await page.getByRole('button', { name: /Request a new address/ }).click();
    await page.getByRole('button', { name: 'Pick on Map' }).click();
    const marker = page.getByRole('button', { name: 'Edificio A, Calle A' });
    await expect(marker).toBeVisible();
    for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Zoom out' }).click(); await page.waitForTimeout(400); }
    await expect(page.getByText(/Zoom in to see the buildings/)).toBeVisible();
    await expect(marker).toHaveCount(0);
  });
});
