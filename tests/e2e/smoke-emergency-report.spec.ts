import { test, expect, type Page } from '@playwright/test';
import { signInAs, signedOut } from './helpers/fakeSession';

/**
 * Smoke tests for reporting an emergency from the app and the website
 * (src/components/emergency-report). All answers are faked.
 */
const USER = '00000000-0000-4000-8000-000000000001';
const home = {
  id: 'ca-1', person_id: 'person-1', address_kind: 'PRIMARY', scope: 'BUILDING', status: 'CONFIRMED', uac: 'GQ-BN-MAL-001A23-PB', unit_uac: null,
  street: 'Calle A', city: 'Malabo', region: 'Bioko Norte', latitude: 3.75, longitude: 8.78, effective_from: '2026-01-01', effective_to: null,
};
const accepted = { success: true, incidentId: '11111111-1111-4111-8111-111111111111', incidentNumber: 'INC-2026-000007', dispatchersOnDuty: 1 };

const start = (page: Page) => page.addInitScript((user) => {
  window.localStorage.setItem('i18nextLng', 'en');
  window.localStorage.setItem(`onboarding_completed_${user}`, 'true');
}, USER);

const reports = async (page: Page, answer: () => { status: number; body: unknown }) => {
  const sent: Record<string, unknown>[] = [];
  await page.route('**/functions/v1/process-emergency-alert*', (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().postDataJSON());
    const { status, body } = answer();
    return route.fulfill({
      status, contentType: 'application/json', body: JSON.stringify(body),
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
    });
  });
  return sent;
};

const call = (page: Page, name: RegExp) => page.getByRole('link', { name });

test.describe('Smoke: reporting an emergency', () => {
  test('on the website: call first, position found, nothing typed, real progress', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 1.86, longitude: 9.77, accuracy: 12 });
    await start(page);
    await signedOut(page);
    const sent = await reports(page, () => ({ status: 200, body: accepted }));
    let step = 'received';
    await page.route('**/rest/v1/rpc/report_progress*', (route) => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify([{ incident_number: 'INC-2026-000007', step }]),
    }));
    await page.goto('/emergency');
    await page.getByRole('button', { name: 'Fire', exact: true }).click();
    await expect(call(page, /Fire brigade · 115/)).toHaveAttribute('href', 'tel:115');
    await expect(page.getByText(/Position found/)).toBeVisible();
    await page.getByRole('button', { name: 'Send report' }).click();
    const progress = page.getByTestId('report-progress');
    await expect(progress.getByText(/INC-2026-000007/)).toBeVisible();
    await expect(call(page, /Fire brigade · 115/)).toBeVisible();
    expect(sent[0]).toMatchObject({ emergencyType: 'fire', latitude: 1.86, longitude: 9.77 });
    await expect(progress.locator('[aria-current="step"]')).toHaveText('The centre has your report');
    // Closing the page does not lose it
    step = 'on_the_way';
    await page.reload();
    await expect(progress.locator('[aria-current="step"]')).toHaveText('Unit on the way');
    await page.getByRole('button', { name: 'Report another emergency' }).click();
    await expect(page.getByRole('button', { name: 'Accident' })).toBeVisible();
  });

  test('in the app: home is offered but not assumed, and a lost answer is sent again as the same report', async ({ page }) => {
    await start(page);
    await signInAs(page, ['citizen'], {
      person: [{ id: 'person-1', auth_user_id: USER }], citizen_address: [home], addresses: [{ ...home, id: "addr-1", verified: true }],
      profiles: [{ user_id: USER, phone: '222123456' }],
    });
    let works = false;
    const sent = await reports(page, () => (works ? { status: 200, body: { ...accepted, dispatchersOnDuty: 0 } } : { status: 500, body: { error: 'x' } }));
    await page.goto('/citizen/emergency');
    await page.getByRole('button', { name: 'Accident' }).click();
    await expect(call(page, /Ambulance · 116/)).toBeVisible();
    await expect(call(page, /Police · 114/)).toBeVisible();
    await expect(page.getByRole('radio', { name: /I am here/ })).toBeChecked();
    // Without a position it cannot be sent, and says why
    await expect(page.getByText(/Your position was not found/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send report' })).toBeDisabled();
    await page.getByRole('radio', { name: /At my home/ }).check();
    await expect(page.getByLabel(/Your phone/)).toHaveValue('222123456');
    await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByRole('alert').getByText(/Call now/)).toBeVisible();
    works = true;
    await page.getByRole('button', { name: 'Try sending it again' }).click();
    await expect(page.getByText(/Nobody is at the dispatch centre/)).toBeVisible();
    expect(sent).toHaveLength(2);
    expect(sent[1].reportId).toBe(sent[0].reportId);
    expect(sent[1]).toMatchObject({ emergencyType: 'accident', uac: home.uac, contactInfo: '222123456' });
  });

  test('somewhere else: a description with its town, or a code alone', async ({ page }) => {
    await start(page);
    await signedOut(page);
    const sent = await reports(page, () => ({ status: 200, body: accepted }));
    await page.goto('/citizen/emergency');
    await page.getByRole('button', { name: 'Medical', exact: true }).click();
    await page.getByRole('radio', { name: 'Somewhere else' }).check();
    const send = page.getByRole('button', { name: 'Send report' });
    await page.getByLabel(/Address code or description/).fill('Behind the market');
    await expect(send).toBeDisabled();
    await page.getByLabel('Town').selectOption('Bata');
    await send.click();
    await expect(page.getByTestId('report-progress')).toBeVisible();
    expect(sent[0]).toMatchObject({ placeDescription: 'Behind the market', city: 'Bata' });
    await page.getByRole('button', { name: 'Report another emergency' }).click();
    await page.getByRole('button', { name: 'Police', exact: true }).click();
    await page.getByRole('radio', { name: 'Somewhere else' }).check();
    await page.getByLabel(/Address code or description/).fill('GQ-BN-MAL-001A23-PB');
    await send.click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1]).toMatchObject({ uac: 'GQ-BN-MAL-001A23-PB' });
    expect(sent[1].reportId).not.toBe(sent[0].reportId);
  });
});
