import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the registry's work pages: reviews one at a time
 * (src/components/review), a registrar's corrections and publishing and the
 * administrator's team page (src/components/registry), and the field agent's
 * round and captures (src/components/field). All answers are faked.
 */

const ME = '00000000-0000-4000-8000-000000000001';
const now = '2027-01-10T10:00:00Z';
const place = { street: 'Calle A', neighbourhood: null, landmark: null, building: null, city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', latitude: 3.75, longitude: 8.78, address_type: 'residential', description: null, photo_url: null };
const request = { ...place, id: 'req-1', status: 'pending', created_at: now, justification: 'My home', flagged: false };
const uses = { people: 0, homes: 0, businesses: 0, parcels: 0 };
const address = { ...place, id: 'addr-1', uac: 'GQ-BN-MAL-001A23-PB', verified: true, public: false, created_at: now, uses };
const malabo = (role: string) => ({ [role]: [{ scope_type: 'verification_domain', scope_value: 'both' }, { scope_type: 'city', scope_value: 'Malabo' }] });

test.beforeEach(({ page }) => page.addInitScript((id) => {
  window.localStorage.setItem('i18nextLng', 'en');
  window.localStorage.setItem(`onboarding_completed_${id}`, 'true');
}, ME));

/** Answers a function or table call and keeps what was sent to it */
const record = async (page: Page, path: string, answer: unknown, methods = ['POST']) => {
  const sent: Record<string, unknown>[] = [];
  await page.route(`**/rest/v1/${path}*`, (route) => {
    if (!methods.includes(route.request().method())) return route.fallback();
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) });
  });
  return sent;
};
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const steps = async (page: Page, count: number) => { for (let i = 0; i < count; i++) await press(page, 'Continue'); };

test('requests open one after another, and a refusal needs a reason', async ({ page }) => {
  await signInAs(page, ['registrar'], { address_requests: [request, { ...request, id: 'req-2', street: 'Calle B', created_at: '2027-01-11T10:00:00Z' }] }, { scopes: malabo('registrar') });
  const sent = await record(page, 'rpc/reject_address_request_with_feedback', {});
  await page.goto('/dashboard?view=verification-queue');
  await press(page, 'Start with the oldest');
  await expect(page.getByRole('heading', { name: 'Calle A' })).toBeVisible();
  await steps(page, 2);
  await press(page, 'Refuse');
  const send = page.getByRole('button', { name: 'Refuse and send the reason' });
  await expect(send).toBeDisabled();
  await page.getByRole('button', { name: 'The photo does not show the place.' }).click();
  await send.click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ p_request_id: 'req-1', p_rejection_reason: 'The photo does not show the place.' });
  await expect(page.getByRole('heading', { name: 'Calle B' })).toBeVisible();
});

test('a residency request put under investigation is still there, and a visit reaches the field agents', async ({ page }) => {
  await signInAs(page, ['verifier'], {
    residency_ownership_verifications: [{
      id: 'ver-1', user_id: 'user-2', verification_type: 'residency', claimant_relationship: 'owner', status: 'under_investigation', primary_document_type: 'utility_bill',
      primary_document_url: 'user-2/bill.pdf', created_at: now, address_request_id: 'req-1', citizen_address_id: null, verification_notes: null,
    }],
    profiles: [{ user_id: 'user-2', full_name: 'Ana Nsue', email: 'ana@example.com' }],
    address_requests: [{ ...request, requested_building_uac: null, requested_unit: null }],
  }, { scopes: malabo('verifier') });
  const visits = await record(page, 'rpc/request_residency_visit', null);
  const decided = await record(page, 'residency_ownership_verifications', [{ id: 'ver-1' }], ['PATCH']);
  await page.goto('/dashboard?view=residency-verification');
  await page.getByText('Ana Nsue').click();
  await expect(page.getByText('Asks to confirm: Residence. Says they are: owner.')).toBeVisible();
  await steps(page, 2);
  await press(page, 'Ask for a field visit');
  await page.getByRole('textbox').fill('Does Ana live here?');
  await press(page, 'Send to field agents');
  await expect.poll(() => visits.length).toBe(1);
  expect(visits[0]).toEqual({ p_verification_id: 'ver-1', p_question: 'Does Ana live here?' });

  await page.goto('/dashboard?view=residency-verification&verification=ver-1');
  await steps(page, 2);
  await press(page, 'Ask for another document');
  await page.getByRole('button', { name: 'Send a document that has not expired.' }).click();
  await press(page, 'Send');
  await expect.poll(() => decided.length).toBe(1);
  expect(decided[0]).toMatchObject({ status: 'requires_additional_documents', verification_notes: 'Send a document that has not expired.' });
});

test('a registrar joins two codes of one place only after confirming', async ({ page }) => {
  const second = { ...address, id: 'addr-2', uac: 'GQ-BN-MAL-001A24-PC', uses: { ...uses, people: 2 } };
  await signInAs(page, ['registrar'], { 'rpc/possible_duplicate_addresses': [{ first: address, second, metres: 3 }] }, { scopes: malabo('registrar') });
  const sent = await record(page, 'rpc/merge_addresses', null);
  await page.goto('/dashboard?view=address-corrections');
  await page.getByRole('button', { name: 'Same place: keep this one' }).first().click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('GQ-BN-MAL-001A24-PC is removed. What it has moves to the other: 2 people.');
  expect(sent).toHaveLength(0);
  await dialog.getByRole('button', { name: 'Yes, make them one' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ p_keep: 'addr-1', p_remove: 'addr-2' });
});

test('a registrar publishes an address', async ({ page }) => {
  await signInAs(page, ['registrar'], { addresses: [{ ...address, address_type: 'commercial' }] }, { scopes: malabo('registrar') });
  const sent = await record(page, 'rpc/set_address_public', null);
  await page.goto('/dashboard?view=address-publishing');
  await press(page, 'Publish');
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toEqual({ p_id: 'addr-1', p_public: true });
});

test('a home just approved is in the registrar\'s list of registered addresses', async ({ page }) => {
  await signInAs(page, ['registrar'], { addresses: [{ ...address, address_type: 'residential', public: false }] }, { scopes: malabo('registrar') });
  await page.goto('/dashboard?view=address-publishing');
  const list = page.getByTestId('publishing-list');
  await expect(list).toContainText(address.uac);
  await expect(list).toContainText('Home: private');
  await expect(list.getByRole('button', { name: 'Publish' })).toHaveCount(0);
});

test('the position gets better before it is taken, and a poor one can be marked on the map', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { better: (metres: number) => void };
    navigator.geolocation.watchPosition = (ok) => {
      w.better = (accuracy) => ok({ timestamp: Date.now(), coords: { latitude: 3.75, longitude: 8.78, accuracy } } as GeolocationPosition);
      w.better(66);
      return 1;
    };
  });
  const better = (metres: number) => page.evaluate((m) => (window as unknown as { better: (metres: number) => void }).better(m), metres);
  await signInAs(page, ['field_agent'], {}, { scopes: { field_agent: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  await page.goto('/dashboard?view=capture-address');
  await press(page, 'Take my position');
  await expect(page.getByTestId('position-progress')).toContainText('±66 m');
  await better(20);
  await better(40);
  await expect(page.getByTestId('position-progress')).toContainText('±20 m');
  await press(page, 'Use this position');
  await expect(page.getByRole('alert')).toContainText('may be 20 m off');
  await expect(page.getByRole('button', { name: 'Mark the entrance on the map' })).toBeVisible();
  await press(page, 'Take it again');
  await better(4);
  await expect(page.getByTestId('position')).toContainText('±4 m');
  await expect(page.getByRole('button', { name: 'Mark the entrance on the map' })).toHaveCount(0);
});

test('a field agent sees what became of an address and sends a new one', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 1.8638, longitude: 9.7658, accuracy: 4 });
  // A camera that films a grey canvas
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      const paint = () => { const c = canvas.getContext('2d')!; c.fillStyle = 'grey'; c.fillRect(0, 0, 300, 150); };
      paint();
      setInterval(paint, 50);
      return canvas.captureStream(20);
    };
  });
  // The visits query and the agent's own requests read the same table
  await signInAs(page, ['field_agent'], {}, { scopes: { field_agent: [{ scope_type: 'city', scope_value: 'Bata' }] } });
  await page.route('**/rest/v1/address_requests*requester_id*', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify([{ ...request, status: 'rejected', rejection_reason: 'The photo does not show the place.', rejection_notes: null }]),
  }));
  const sent = await record(page, 'address_requests', null);
  await page.goto('/dashboard?view=field-visits');
  await expect(page.getByTestId('my-captures')).toContainText('Reason: The photo does not show the place.');
  await page.getByRole('link', { name: 'New address' }).last().click();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await press(page, 'Take my position');
  await expect(page.getByTestId('position')).toContainText('1.863800, 9.765800');
  // On a computer the camera opens here, not the files; a photo taken before can be chosen instead
  await press(page, 'Take a photo now');
  await press(page, 'Take the photo');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Photo' })).toBeVisible();
  const files = page.waitForEvent('filechooser');
  await press(page, 'Choose an existing photo');
  await (await files).setFiles({ name: 'gate.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') });
  await press(page, 'Continue');
  await page.getByLabel('Landmark').fill('Behind the market');
  await press(page, 'Continue');
  // The town came from the position
  await expect(page.getByText(/^Bata, Litoral/)).toBeVisible();
  await press(page, 'Send');
  await expect(page.getByText(/Sent\. A reviewer will check it/)).toBeVisible();
  expect(sent[0]).toMatchObject({ city: 'Bata', region: 'Litoral', landmark: 'Behind the market', claimant_type: 'field_agent', requester_id: ME });
});

test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('a photo is taken with the phone camera or chosen from the gallery', async ({ page }) => {
    await signInAs(page, ['field_agent'], {}, { scopes: { field_agent: [{ scope_type: 'city', scope_value: 'Bata' }] } });
    await page.goto('/dashboard?view=capture-address');
    for (const [name, camera] of [['Take a photo now', 'environment'], ['Choose an existing photo', null]] as const) {
      const chooser = page.waitForEvent('filechooser');
      await press(page, name);
      expect(await (await chooser).element().getAttribute('capture')).toBe(camera);
    }
  });
});

test('the registry administrator sees where nobody can do the waiting work', async ({ page }) => {
  await signInAs(page, ['ndaa_admin'], { address_requests: [request] });
  await page.goto('/dashboard?view=registry-team');
  const malaboRegion = page.getByTestId('regions').getByRole('listitem').first();
  await expect(malaboRegion).toContainText('Bioko Norte');
  await expect(malaboRegion).toContainText('Nobody here can decide these requests.');
  // The technical tools are the system administrator's
  await page.goto('/dashboard?view=admin-panel');
  await expect(page).toHaveURL(/view=registry-team/);
});
