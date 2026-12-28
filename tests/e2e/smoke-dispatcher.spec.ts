import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/** Smoke tests for the dispatcher's page (src/pages/police-dashboard/DispatchTab.tsx) */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const incident = (n: number, extra: object = {}) => ({
  id: `inc-${n}`, incident_number: `INC-000${n}`, emergency_type: 'fire', priority_level: 2, status: 'reported', city: 'Malabo',
  reported_at: ago(n), location_address: `Street ${n}`, assigned_units: [], unit_progress: {}, services: ['fire'], hazards: [],
  backup_requested: false, assigned_operator_id: null, ...extra,
});
const unit = (code: string, extra: object = {}) => ({
  id: `id-${code}`, unit_code: code, unit_name: `Unit ${code}`, unit_type: 'patrol', service: 'police', status: 'available',
  coverage_city: 'Malabo', location_latitude: null, location_longitude: null,
  emergency_unit_members: [{ is_lead: true, profiles: { full_name: `Lead ${code}`, phone: '+240 111' } }], ...extra,
});
const answer = async (page: Page, path: string, json: unknown, status = 200) => {
  const sent: any[] = [];
  await page.route(`**/${path}`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status, json });
  });
  return sent;
};
const signIn = (page: Page, tables: Record<string, object[]>, place = { scope_type: 'city', scope_value: 'Malabo' }) =>
  signInAs(page, ['police_dispatcher'], tables, { scopes: { police_dispatcher: [place] } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
});

test('one page, without sections, in the order things need doing', async ({ page }) => {
  await signIn(page, {
    emergency_units: [unit('P1'), unit('F1', { service: 'fire' }), unit('P2', { status: 'on_scene' }), unit('B1', { coverage_city: 'Bata' })],
    emergency_incidents: [
      incident(1), incident(9), incident(3, { priority_level: 1 }),
      incident(4, { status: 'responding', assigned_units: ['P2'], unit_progress: { P2: { responding: ago(2) } } }),
      incident(5, { status: 'dispatched', assigned_units: ['P2'], backup_requested: true, backup_request_status: 'approved', backup_service: 'fire' }),
      incident(6, { is_officer_down: true, priority_level: 1 }),
    ],
  });
  await page.goto('/police?tab=dispatch');
  await expect(page.getByRole('main').getByRole('tab')).toHaveCount(0);
  // The most urgent first, then the one that waits longest
  await expect(page.getByTestId('to-do-waiting').getByRole('listitem')).toHaveText([/INC-0003/, /INC-0009/, /INC-0001/]);
  await expect(page.getByTestId('to-do').locator('section').first()).toContainText('INC-0006');
  await expect(page.getByTestId('to-do-backup')).toContainText('Send backup: Fire');
  await expect(page.getByTestId('to-do-underWay')).toContainText('P2 · On the way');
  const units = page.getByTestId('dispatch-units-list');
  await expect(units).toContainText('Unit F1');
  await expect(units).not.toContainText('Unit B1');
  await expect(units.getByText('Unit P2')).toBeHidden();
  await expect(units.getByRole('link', { name: 'Call Lead P1' })).toHaveAttribute('href', 'tel:+240111');
});

test('an emergency without a unit opens on the units to send; the rest is out of the way', async ({ page }) => {
  await signIn(page, { emergency_units: [unit('F1', { service: 'fire' })], emergency_incidents: [incident(1)] });
  await page.goto('/police?tab=dispatch');
  await page.getByTestId('to-do').getByRole('button', { name: /INC-0001/ }).click();
  const box = page.getByTestId('incident-focus-action');
  await expect(box.getByRole('checkbox', { name: /F1/ })).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Activity Log' })).toBeHidden();
  await page.getByTestId('incident-more').locator('summary').click();
  await expect(page.getByRole('heading', { name: 'Activity Log' })).toBeVisible();
});

test('approved backup opens with a unit of that service already chosen', async ({ page }) => {
  await signIn(page, {
    emergency_units: [unit('P1'), unit('P2', { status: 'on_scene' }), unit('F1', { service: 'fire' })],
    emergency_incidents: [incident(1, { status: 'on_scene', assigned_units: ['P2'], backup_requested: true, backup_request_status: 'approved', backup_service: 'police', backup_requesting_unit: 'P2' })],
  });
  await page.goto('/police?tab=dispatch&incident=inc-1');
  await expect(page.getByTestId('incident-backup')).toContainText('Approved by the supervisor');
  const box = page.getByTestId('incident-focus-action');
  await expect(box.getByRole('checkbox', { name: /P1/ })).toBeChecked();
  await expect(box.getByRole('checkbox', { name: /F1/ })).not.toBeChecked();
});

test("backup in a colleague's case is seen too, and appears without the live connection", async ({ page }) => {
  await page.clock.install();
  const row = (extra: object) => incident(1, { status: 'on_scene', assigned_units: ['P2'], assigned_operator_id: 'colleague', backup_service: 'ambulance', ...extra });
  const rows = [row({}), incident(2, { status: 'on_scene', assigned_units: ['P2'], assigned_operator_id: 'colleague' }), incident(3)];
  await signIn(page, { emergency_units: [unit('P2', { status: 'on_scene' }), unit('A1', { service: 'ambulance' })], emergency_incidents: rows });
  await page.goto('/police?tab=dispatch');
  await expect(page.getByTestId('to-do')).toContainText('INC-0003');
  await expect(page.getByTestId('to-do')).not.toContainText('INC-0001');
  rows[0] = row({ backup_requested: true, backup_request_status: 'approved' });
  await page.clock.runFor(31_000);
  await expect(page.getByTestId('to-do-backup')).toContainText('INC-0001');
  await expect(page.getByTestId('to-do')).not.toContainText('INC-0002');
  await page.getByTestId('to-do-backup').getByRole('button').click();
  await expect(page.getByTestId('incident-focus-action').getByRole('checkbox', { name: /A1/ })).toBeChecked();
});

test('a message reaches a unit that never wrote, or all of those on duty', async ({ page }) => {
  await signIn(page, { emergency_incidents: [], emergency_units: [unit('P1'), unit('P2', { status: 'on_scene' }), unit('P3', { status: 'off_duty' })] });
  const sent = await answer(page, 'functions/v1/unit-communications', { success: true, messages: [
    { id: 'm1', from_user_id: 'crew', from_unit_id: 'id-P2', message_content: 'Road closed', acknowledged: false, created_at: ago(2), metadata: {} },
    { id: 'm2', from_user_id: 'crew', from_unit_id: 'id-elsewhere', message_content: 'From another town', acknowledged: false, created_at: ago(2), metadata: {} },
  ] });
  await page.goto('/police?tab=dispatch');
  await page.getByRole('button', { name: 'Messages 1' }).click();
  const box = page.getByTestId('dispatch-messages');
  await expect(box).toContainText('Road closed');
  await expect(box).not.toContainText('From another town');
  const write = async (to: RegExp, text: string) => {
    await box.getByLabel('To').click();
    await page.getByRole('option', { name: to }).click();
    await box.getByLabel('Message').fill(text);
    await box.getByRole('button', { name: 'Send message' }).click();
  };
  const messages = () => sent.filter((s) => s.action === 'send_message');
  await write(/Unit P1/, 'Go to the port');
  await expect.poll(() => messages().length).toBe(1);
  expect(messages()[0]).toMatchObject({ to_unit_ids: ['id-P1'], message_content: 'Go to the port' });
  await write(/All units on duty/, 'Storm tonight');
  await expect.poll(() => messages().length).toBe(2);
  expect(messages()[1].to_unit_ids).toEqual(['id-P1', 'id-P2']);
  await box.getByRole('button', { name: 'Mark as read' }).click();
  await expect.poll(() => sent.find((s) => s.action === 'acknowledge_message')?.message_id).toBe('m1');
});

test('a break that was not saved is not shown as saved', async ({ page }) => {
  await signIn(page, { emergency_incidents: [], emergency_units: [], 'rpc/duty_heartbeat': [{ id: 'shift', status: 'active', session_start: ago(60) }] });
  let saved = false;
  await page.route('**/rest/v1/emergency_operator_sessions*', (route) =>
    route.request().method() === 'PATCH' ? route.fulfill({ json: saved ? [{ id: 'shift', status: 'break' }] : [] }) : route.fallback());
  await page.goto('/police?tab=dispatch');
  const duty = page.getByTestId('duty');
  await duty.getByRole('button', { name: 'Take a break' }).click();
  await expect(page.getByText('Your status was not saved')).toBeVisible();
  await expect(duty).toContainText('On duty');
  saved = true;
  await duty.getByRole('button', { name: 'Take a break' }).click();
  await expect(duty).toContainText('On a break');
});

test('a dispatcher of a region sees its units', async ({ page }) => {
  await signIn(page, { emergency_incidents: [], emergency_units: [unit('P1'), unit('B1', { coverage_city: 'Bata' })] }, { scope_type: 'region', scope_value: 'Bioko Norte' });
  await page.goto('/police?tab=dispatch');
  const units = page.getByTestId('dispatch-units-list');
  await expect(units).toContainText('Unit P1');
  await expect(units).not.toContainText('Unit B1');
});
