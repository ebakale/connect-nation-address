import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { areasMeet, citiesInArea } from '../../src/lib/roleArea';

// The dispatch centre manager's page, and the area fixes for regional supervisors.
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const incident = (n: number, o: object = {}) => ({
  id: `00000000-0000-4000-8000-0000000000b${n}`, incident_number: `INC-${n}`, emergency_type: 'fire', priority_level: 2, status: 'reported',
  reported_at: ago(12), city: 'Bata', region: 'Litoral', assigned_units: [], services: ['fire'], hazards: [], reporter_id: null, assigned_operator_id: null, ...o,
});
const ANA = { user_id: 'd-ana', full_name: 'Ana', places: ['Bata'], duty: 'active', since: ago(60), last_seen: ago(0), open_incidents: 2 };
const LUIS = { user_id: 'd-luis', full_name: 'Luis', places: ['Litoral'], duty: 'off', since: ago(900), last_seen: ago(600), open_incidents: 0 };
const EVA = { user_id: 'd-eva', full_name: 'Eva', places: ['Malabo'], duty: 'off', since: null, last_seen: null, open_incidents: 0 };
const litoral = { police_supervisor: [{ scope_type: 'region', scope_value: 'Litoral' }] };
const TABLES = {
  emergency_incidents: [
    incident(1, { assigned_operator_id: 'd-ana' }),
    incident(2, { assigned_operator_id: 'd-ana', status: 'dispatched', assigned_units: ['P1'], services: ['police'], emergency_type: 'theft' }),
    incident(3, { city: 'Mbini', reported_at: ago(2) }),
  ],
  emergency_units: [
    { id: 'u1', unit_code: 'F1', unit_name: 'Engine 1', status: 'available', service: 'fire', coverage_city: 'Bata' },
    { id: 'u2', unit_code: 'P1', unit_name: 'Patrol 1', status: 'on_scene', service: 'police', coverage_city: 'Bata' },
    { id: 'u3', unit_code: 'F9', unit_name: 'Engine 9', status: 'available', service: 'fire', coverage_city: 'Malabo' },
  ],
  'rpc/centre_dispatchers': [ANA, LUIS, EVA],
  'rpc/centre_messages': [{ message_id: 'm1', message: 'Change of shift at 8', sent_at: ago(30), to_all: true, recipients: ['Ana', 'Luis'], unread: ['Luis'] }],
  'rpc/centre_access_log': [{ user_id: 'd-ana', full_name: 'Ana', role: 'police_dispatcher', service: null, incident_id: 'x', incident_number: 'INC-1', city: 'Bata', last_at: ago(5), times: 3 }],
};
const asCentre = (page: Page, tables: object = TABLES) =>
  signInAs(page, ['police_supervisor'], tables as Record<string, unknown[]>, { scopes: litoral, services: { police_supervisor: 'centre' } });
const requests = (page: Page, path: string, method: string) => {
  const seen: { url: string; body: any }[] = [];
  page.on('request', (r) => { if (r.url().includes(path) && r.method() === method) seen.push({ url: decodeURIComponent(r.url()), body: method === 'POST' ? r.postDataJSON() : null }); });
  return seen;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
});

test('areas: a region is its towns', () => {
  expect(citiesInArea({ scope_type: 'region', scope_value: 'Litoral' })).toContain('Bata');
  expect(citiesInArea({ scope_type: 'city', scope_value: 'Malabo' })).toEqual(['Malabo']);
  expect(citiesInArea(null)).toBeNull();
  const malabo = { scope_type: 'city', scope_value: 'Malabo' };
  expect(areasMeet([{ scope_type: 'region', scope_value: 'Bioko Norte' }], malabo)).toBe(true);
  expect(areasMeet([{ scope_type: 'city', scope_value: 'Bata' }], malabo)).toBe(false);
  expect(areasMeet([], malabo)).toBe(true);
});

test('now: what waits, uncovered towns, and units of the manager\'s region', async ({ page }) => {
  await asCentre(page);
  const reads = requests(page, '/rest/v1/emergency_incidents', 'GET');
  await page.goto('/police');
  await expect(page.getByText('Litoral', { exact: true }).first()).toBeVisible();
  const waiting = page.getByTestId('centre-incidents');
  // One list: those without a unit first, the longest wait on top
  await expect(waiting.getByRole('listitem')).toHaveCount(3);
  await expect(waiting.getByRole('listitem').last()).toContainText('P1: Sent');
  await expect(waiting.getByRole('listitem').first()).toContainText('INC-1');
  await expect(waiting.getByRole('listitem').first()).toContainText('Ana');
  // Mbini has an incident, and Ana only covers Bata
  await expect(page.getByRole('alert').filter({ hasText: 'no dispatcher on duty' })).toContainText('Mbini');
  await expect(page.getByRole('alert').filter({ hasText: 'no dispatcher on duty' })).not.toContainText('Bata');
  const units = page.getByTestId('centre-units');
  await expect(units).toContainText('1 available, 0 busy, 0 out of service');
  await units.getByText('Police', { exact: true }).click();
  await expect(units).toContainText('At the scene');
  await expect(units).not.toContainText('Engine 9');
  expect(reads.some((r) => r.url.includes('city.in.("Bata"') && r.url.includes('city.is.null'))).toBe(true);
  await page.getByRole('combobox', { name: 'City' }).click();
  await page.getByRole('option', { name: 'Mbini' }).click();
  await expect(waiting.getByRole('listitem')).toHaveCount(1);
});

test('dispatchers: passes cases only to those who cover the town, and writes to them', async ({ page }) => {
  await asCentre(page, { ...TABLES, 'rpc/reassign_incidents': [1], 'rpc/send_dispatcher_message': [2] });
  const moved = requests(page, 'rpc/reassign_incidents', 'POST');
  const sent = requests(page, 'rpc/send_dispatcher_message', 'POST');
  await page.goto('/police?tab=centre&section=dispatchers');
  const list = page.getByTestId('centre-dispatchers');
  await expect(list).toContainText('On duty');
  await expect(list).toContainText('has not signed in yet');
  await expect(page.getByTestId('centre-orphans')).toContainText('INC-3');
  await list.getByRole('combobox', { name: 'Pass INC-1 to' }).click();
  await expect(page.getByRole('option')).toHaveText(['Luis · Off duty']);
  await page.getByRole('option').click();
  await expect.poll(() => moved.length).toBe(1);
  expect(moved[0].body).toMatchObject({ p_incidents: [TABLES.emergency_incidents[0].id], p_dispatcher: 'd-luis' });

  const messages = page.getByTestId('centre-messages');
  await expect(messages).toContainText('read by 1 of 2');
  await messages.getByRole('textbox').fill('Meeting at noon');
  await messages.getByRole('button', { name: 'Send' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0].body).toMatchObject({ p_message: 'Meeting at noon' });
  expect(sent[0].body.p_dispatcher).toBeUndefined();
  await expect(messages.getByRole('textbox')).toHaveValue('');
});

test('results and access', async ({ page }) => {
  await asCentre(page);
  const row = { name: 'Ana', incidents: 4, closed: 3, median_minutes: 3.5 };
  await page.route('**/rest/v1/rpc/centre_figures', (route) => route.fulfill({ json: {
    incidents: 5, sent: 4, median_minutes: 3.5, over_5: 1, by_dispatcher: [row, { ...row, name: null, incidents: 1 }], by_city: [], by_service: [{ ...row, name: 'fire' }], backup: { requests: 2, late: 1, median_minutes: 4 } } }));
  await page.goto('/police?tab=centre&section=results');
  await expect(page.getByText('3.5 min').first()).toBeVisible();
  await expect(page.getByText('1 / 4')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'No dispatcher' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Fire' })).toBeVisible();
  await expect(page.getByTestId('centre-closed')).toBeVisible();
  await page.getByRole('tab', { name: 'Access' }).click();
  const access = page.getByTestId('centre-access');
  await expect(access).toContainText('INC-1');
  await access.getByRole('textbox').fill('nobody');
  await expect(access).toContainText('Nobody in this period');
});

test('a regional supervisor of a service sees their region, not an empty page', async ({ page }) => {
  await signInAs(page, ['police_supervisor'], TABLES, { scopes: litoral, services: { police_supervisor: 'fire' } });
  const reads = requests(page, '/rest/v1/emergency_incidents', 'GET');
  await page.goto('/police');
  await expect(page.getByText('INC-1').first()).toBeVisible();
  await expect(page.getByText('Litoral', { exact: true }).first()).toBeVisible();
  expect(reads.some((r) => /city=in\.\("?Bata/.test(r.url))).toBe(true);
});

test('supervisors and the centre manager see the incidents on the map', async ({ page }) => {
  await asCentre(page, { ...TABLES, emergency_incidents: [incident(1, { location_latitude: 1.86, location_longitude: 9.77 })] });
  await page.goto('/map');
  await expect(page.getByLabel('Incidents')).toBeVisible();
});

test('the shift starts on a staff page and ends on signing out', async ({ page }) => {
  await signInAs(page, ['police_dispatcher'], { 'rpc/duty_heartbeat': [{ id: 's1', status: 'active', session_start: ago(1) }] });
  const beats = requests(page, 'rpc/duty_heartbeat', 'POST');
  const ends = requests(page, 'rpc/end_duty', 'POST');
  await page.goto('/map');
  await expect.poll(() => beats.length).toBeGreaterThan(0);
  await page.getByRole('button', { name: /log ?out|sign out/i }).first().click();
  await expect.poll(() => ends.length).toBe(1);
});

test('the centre manager\'s staff page lists their dispatchers', async ({ page }) => {
  await signInAs(page, ['police_supervisor'], { profiles: [{ user_id: 'x', full_name: 'Someone' }] },
    { scopes: { police_supervisor: [{ scope_type: 'city', scope_value: 'Malabo' }] }, services: { police_supervisor: 'centre' } });
  const members = requests(page, 'coverage_city=eq', 'GET');
  await page.goto('/units-profiles');
  await expect(page.getByRole('tab', { name: 'Accounts' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Before, a city manager was given the members of the city's units
  expect(members).toHaveLength(0);
});

test('the centre manager decides, in one tap, only backup nobody answered in time', async ({ page }) => {
  const asked = { backup_requested: true, backup_request_status: 'pending', backup_service: 'fire', backup_requesting_unit: 'P1' };
  await asCentre(page, { ...TABLES, emergency_notifications: [], emergency_incidents: [
    incident(1, { ...asked, backup_requested_at: ago(8) }), incident(2, { ...asked, backup_requested_at: ago(1) }),
    incident(3, { ...asked, backup_request_status: 'escalated', backup_requested_at: ago(2) }),
  ] });
  const decided = requests(page, 'rpc/decide_backup', 'POST');
  await page.goto('/police');
  const box = page.getByTestId('decisions');
  await expect(box.getByRole('listitem')).toHaveCount(2);
  await expect(box).not.toContainText('INC-2');
  await box.getByRole('listitem').first().getByRole('button', { name: 'Approve' }).click();
  await expect.poll(() => decided.length).toBe(1);
  expect(decided[0].body).toMatchObject({ p_incident: TABLES.emergency_incidents[0].id, p_approve: true });
});
