import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { commandService, shownRole, storedRole } from '../../src/lib/emergencyServices';

// One dispatch centre for police, fire brigade and ambulances: what each role sees.
const INCIDENT = {
  id: '00000000-0000-4000-8000-0000000000aa', incident_number: 'INC-FIRE-1', emergency_type: 'fire', priority_level: 1,
  status: 'dispatched', reported_at: '2026-12-26T10:00:00Z', city: 'Malabo', region: 'Bioko Norte',
  assigned_units: ['F1', 'P1'], services: ['fire', 'police'], hazards: ['gas'], reporter_id: null,
};
const REQUEST = {
  id: 'n1', user_id: 'x', incident_id: INCIDENT.id, title: 'Backup request', message: 'More water needed', type: 'backup_request',
  priority_level: 1, read: true, created_at: '2026-12-26T10:05:00Z', metadata: { requesting_unit: 'P1', requesting_unit_name: 'Patrol 1', incident_number: 'INC-FIRE-1' },
};
const options = (o: object) => ({ 'rpc/backup_options': [{ service: 'fire', status: 'pending', requested_at: null, can_decide: false, can_send_now: false, ...o }] });
const national = { police_supervisor: [{ scope_type: 'national', scope_value: 'GQ' }] };
const calls = (page: Page, path: string) => {
  const sent: any[] = [];
  page.on('request', (r) => { if (r.url().includes(path) && r.method() === 'POST') sent.push(r.postDataJSON()); });
  return sent;
};
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
});

test('roles and command at the scene', () => {
  expect(storedRole('fire_supervisor')).toEqual({ role: 'police_supervisor', service: 'fire' });
  expect(shownRole('police_operator', null)).toBe('police_operator');
  expect(shownRole('police_supervisor', 'centre')).toBe('centre_manager');
  expect(shownRole('postal_clerk')).toBe('postal_clerk');
  expect(commandService('accident', [], ['ambulance', 'police'])).toBe('police');
  expect(commandService('accident', ['trapped'], ['ambulance', 'fire', 'police'])).toBe('fire');
  expect(commandService('theft', ['weapon'], ['ambulance', 'police'])).toBe('police');
  expect(commandService('medical', [], ['ambulance'])).toBe('ambulance');
  expect(commandService('fire', [], ['ambulance', 'fire'])).toBe('fire');
});

test('a fire supervisor decides backup of their service and manages only its staff', async ({ page }) => {
  await signInAs(page, ['police_supervisor'], {
    emergency_incidents: [{ ...INCIDENT, backup_requested: true, backup_request_status: 'pending', backup_service: 'fire' }],
    emergency_notifications: [REQUEST], ...options({ can_decide: true }), 'rpc/decide_backup': [],
  }, { scopes: national, services: { police_supervisor: 'fire' } });
  const decided = calls(page, 'rpc/decide_backup');
  await page.goto('/police?tab=supervision');
  await expect(page.getByTestId('decisions')).toContainText('asks for backup: Fire');
  // The full request, with its history, is under the other options
  await page.getByText('Other options').click();
  await page.getByTestId('backup-received').getByText('More water needed').click();
  await expect(page.getByText(/service that sends the unit: Fire/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lives at risk: send now' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Approve/ }).click();
  await expect.poll(() => decided.length).toBe(1);
  expect(decided[0]).toMatchObject({ p_incident: INCIDENT.id, p_approve: true });

  await page.goto('/units-profiles?tab=accounts');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Full name').fill('Eva Nchama');
  await page.getByLabel('Email', { exact: true }).fill('eva@example.com');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('roles').getByRole('button')).toHaveText(['Firefighter', 'Fire brigade supervisor']);
});

test('a dispatcher sends backup at once where lives are at risk', async ({ page }) => {
  await signInAs(page, ['police_dispatcher'], {
    emergency_incidents: [{ ...INCIDENT, backup_requested: true, backup_request_status: 'pending', backup_service: 'fire' }], ...options({ can_send_now: true }), 'rpc/send_backup_now': [],
    emergency_units: [{ id: 'u1', unit_code: 'F2', unit_name: 'Engine 2', status: 'available', service: 'fire', coverage_city: 'Malabo' }],
  }, { scopes: { police_dispatcher: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  const sent = calls(page, 'rpc/send_backup_now');
  await page.goto('/police?tab=dispatch');
  await page.getByTestId('to-do').getByRole('button', { name: /Asks for backup: Fire/ }).click();
  await expect(page.getByRole('button', { name: /^Approve/ })).toHaveCount(0);
  const backup = page.getByTestId('incident-backup');
  await backup.getByRole('button', { name: 'Lives at risk: send now' }).click();
  await backup.getByRole('button', { name: /F2/ }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ p_incident: INCIDENT.id, p_unit_code: 'F2' });
});

test('the centre manager oversees without units, evidence or notes', async ({ page }) => {
  await signInAs(page, ['police_supervisor'], { emergency_incidents: [INCIDENT], emergency_units: [] },
    { scopes: national, services: { police_supervisor: 'centre' } });
  // An old link lands on the centre's page
  await page.goto('/police?tab=supervision');
  await expect(page.getByText(/without the caller's details/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Request Regional Backup/i })).toHaveCount(0);
  await page.goto(`/police?tab=centre&incident=${INCIDENT.id}`);
  const safety = page.getByTestId('incident-safety');
  await expect(safety).toContainText('Command at the scene: Fire');
  await expect(safety).toContainText('Gas or chemicals');
  await expect(safety.getByRole('button')).toHaveCount(0);
  await expect(page.getByText('Add Field Note')).toHaveCount(0);
  await page.goto('/units-profiles');
  await expect(page.getByRole('tab', { name: 'Accounts' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Units' })).toHaveCount(0);
});

test('a responder marks dangers and keeps notes within the service unless shared', async ({ page }) => {
  await signInAs(page, ['police_operator'], {
    emergency_incidents: [INCIDENT],
    emergency_unit_members: [{ unit_id: 'u1', is_lead: true, role: 'officer', officer_id: 'x', emergency_units: { id: 'u1', unit_code: 'F1', unit_name: 'Engine 1', service: 'fire', coverage_city: 'Malabo' } }],
  }, { services: { police_operator: 'fire' }, scopes: { police_operator: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  const actions = calls(page, 'police-incident-actions');
  await page.goto(`/police?tab=field&incident=${INCIDENT.id}`);
  await page.getByTestId('incident-safety').getByRole('button', { name: 'People trapped' }).click();
  await expect.poll(() => actions.length).toBe(1);
  expect(actions[0]).toMatchObject({ action: 'updateHazards', data: { hazards: ['gas', 'trapped'] } });
  await page.getByPlaceholder(/note/i).first().fill('Two floors');
  await page.getByLabel(/Share with the other services/).check();
  await page.getByRole('button', { name: 'Add Note' }).click();
  await expect.poll(() => actions.length).toBe(2);
  expect(actions[1]).toMatchObject({ action: 'addNote', data: { notes: 'Two floors', shared: true } });
  await page.goto('/field');
  await expect(page.getByText('⚠ Gas or chemicals').first()).toBeVisible();
});

test('a unit needs a city, within the area of whoever creates it', async ({ page }) => {
  const units = [
    { id: 'u1', unit_code: 'AL-01', unit_name: 'Alpha', unit_type: 'patrol', status: 'available', service: 'police', coverage_city: 'Bata', coverage_region: 'Litoral', emergency_unit_members: [] },
    { id: 'u2', unit_code: 'NO-02', unit_name: 'Lost', unit_type: 'patrol', status: 'available', service: 'police', coverage_city: null, coverage_region: null, emergency_unit_members: [] },
  ];
  await signInAs(page, ['police_supervisor'], { emergency_units: units },
    { scopes: { police_supervisor: [{ scope_type: 'region', scope_value: 'Litoral' }] } });
  const created = calls(page, 'rest/v1/emergency_units');
  await page.goto('/units-profiles?tab=units');
  await expect(page.getByRole('alert').filter({ hasText: 'NO-02' })).toContainText('no city');
  await expect(page.getByText('Bata, Litoral')).toBeVisible();

  await page.getByRole('button', { name: /Create/ }).first().click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Unit Name').fill('Engine');
  await form.getByLabel('Unit Code').fill('B-9');
  await expect(form.getByRole('combobox', { name: 'Region' })).toHaveText('Litoral');
  await expect(form.getByRole('button', { name: /^Create/ })).toBeDisabled();
  await form.getByRole('combobox', { name: 'City' }).click();
  await expect(page.getByRole('option')).toHaveText(['Bata', 'Mbini', 'Kogo', 'Acalayong']);
  await page.getByRole('option', { name: 'Mbini' }).click();
  await form.getByRole('button', { name: /^Create/ }).click();
  await expect.poll(() => created.length).toBe(1);
  expect(created[0]).toMatchObject({ unit_code: 'B-9', coverage_region: 'Litoral', coverage_city: 'Mbini' });
});

test('a city supervisor creates units in their own city', async ({ page }) => {
  await signInAs(page, ['police_supervisor'], { emergency_units: [] },
    { scopes: { police_supervisor: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  await page.goto('/units-profiles?tab=units');
  await page.getByRole('button', { name: /Create/ }).first().click();
  const city = page.getByRole('dialog').getByRole('combobox', { name: 'City' });
  await expect(city).toHaveText('Malabo');
  await expect(city).toBeDisabled();
});
