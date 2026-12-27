import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the commanders' pages: a service's supervisor
 * (src/components/supervision) and a unit's lead (UnitLeadDashboard.tsx).
 */
const ID = '00000000-0000-4000-8000-000000000001';
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const unit = (code: string, extra: object = {}) => ({
  id: `id-${code}`, unit_code: code, unit_name: `Unit ${code}`, unit_type: 'patrol', service: 'police', status: 'available',
  coverage_city: 'Malabo', radio_frequency: '7', location_latitude: null, location_longitude: null, emergency_unit_members: [], ...extra,
});
const incident = (extra: object = {}) => ({
  id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'fire', priority_level: 1, status: 'responding', city: 'Malabo',
  reported_at: ago(20), dispatched_at: ago(15), location_address: 'Next to the market', location_latitude: 3.75, location_longitude: 8.78,
  assigned_units: ['P1'], unit_progress: {}, services: ['police'], hazards: [], backup_requested: false, ...extra,
});
const asked = { backup_requested: true, backup_request_status: 'pending', backup_service: 'police', backup_requested_at: ago(7), backup_requesting_unit: 'P1' };
const answer = async (page: Page, path: string, json: unknown, status = 200) => {
  const sent: any[] = [];
  await page.route(`**/${path}`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status, json });
  });
  return sent;
};
const asSupervisor = (page: Page, tables: Record<string, object[]>) => signInAs(page, ['police_supervisor'], tables,
  { scopes: { police_supervisor: [{ scope_type: 'city', scope_value: 'Malabo' }] }, services: { police_supervisor: 'police' } });
const MEMBERS = [
  { id: 'm1', unit_id: 'id-P1', is_lead: true, role: 'officer', officer_id: ID, profiles: { full_name: 'Ana Nsue', phone: '+240111' }, emergency_units: unit('P1') },
  { id: 'm2', unit_id: 'id-P1', is_lead: false, role: 'officer', officer_id: 'other', profiles: { full_name: 'Luis Obiang', phone: '+240 222 333' }, emergency_units: unit('P1') },
];
const asLead = async (page: Page, tables: Record<string, object[]>) => {
  await signInAs(page, ['police_operator'], { emergency_unit_members: MEMBERS, ...tables }, { scopes: { police_operator: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  // The faked database does not filter: the question "do I lead a unit?" gets one row
  await page.route('**/rest/v1/emergency_unit_members*is_lead=eq.true*', (route) => route.fulfill({ json: [MEMBERS[0]] }));
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
});

test('a supervisor approves backup in one tap', async ({ page }) => {
  await asSupervisor(page, { emergency_incidents: [incident(asked)], emergency_units: [unit('P1', { status: 'en_route' }), unit('P2')], emergency_notifications: [] });
  const sent = await answer(page, 'rest/v1/rpc/decide_backup', null);
  await page.goto('/police?tab=supervision');
  const box = page.getByTestId('decisions');
  await expect(box).toContainText('Unit P1 asks for backup: Police');
  await expect(box).toContainText('1 free unit');
  await expect(box).toContainText('7 min');
  await box.getByRole('button', { name: 'Approve' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ p_incident: 'inc-1', p_approve: true });
});

test('a supervisor refuses backup with a ready-made reason', async ({ page }) => {
  await asSupervisor(page, { emergency_incidents: [incident(asked)], emergency_units: [unit('P1', { status: 'en_route' })], emergency_notifications: [] });
  const sent = await answer(page, 'rest/v1/rpc/decide_backup', null);
  await page.goto('/police?tab=supervision');
  const box = page.getByTestId('decisions');
  await box.getByRole('button', { name: 'Deny' }).click();
  expect(sent).toHaveLength(0);
  await box.getByRole('button', { name: 'No unit is free' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ p_approve: false, p_reason: 'No unit is free' });
});

test('requests of another service, or already decided, do not wait for the supervisor', async ({ page }) => {
  await asSupervisor(page, {
    emergency_incidents: [incident({ ...asked, backup_service: 'fire' }), incident({ ...asked, id: 'inc-2', backup_request_status: 'approved' })],
    emergency_units: [unit('P1')], emergency_notifications: [],
  });
  await page.goto('/police?tab=supervision');
  await expect(page.getByTestId('decisions')).toContainText('Nothing is waiting for your decision');
});

test('a supervisor passes an incident to a free unit in two taps', async ({ page }) => {
  await asSupervisor(page, {
    emergency_incidents: [incident()], emergency_notifications: [],
    emergency_units: [
      unit('P1', { status: 'en_route', emergency_unit_members: [{ is_lead: true, profiles: { full_name: 'Ana Nsue', phone: '+240 111' } }] }),
      unit('P2'), unit('P3', { status: 'off_duty' }), unit('B1', { coverage_city: 'Bata' }),
    ],
  });
  const patched: any[] = [];
  page.on('request', (r) => { if (r.url().includes('/emergency_incidents') && r.method() === 'PATCH') patched.push(r.postDataJSON()); });
  const notices = await answer(page, 'functions/v1/notify-unit-assignment', { success: true });
  await page.goto('/police?tab=supervision');
  const box = page.getByTestId('area-units');
  await expect(box.getByRole('listitem').filter({ hasText: 'Unit P1' })).toContainText('On the way');
  await expect(box).not.toContainText('Unit B1');
  await expect(box.getByRole('link', { name: 'Call Ana Nsue' })).toHaveAttribute('href', 'tel:+240111');
  await box.getByRole('button', { name: 'Pass on' }).click();
  await expect(box.getByRole('button', { name: /Unit P3/ })).toHaveCount(0);
  await box.getByRole('button', { name: /Unit P2/ }).click();
  await expect.poll(() => patched.length).toBe(1);
  expect(patched[0]).toEqual({ assigned_units: ['P2'] });
  await expect.poll(() => notices.length).toBe(1);
});

test('a unit lead sees the current emergency and asks for backup in two taps', async ({ page }) => {
  await asLead(page, { emergency_incidents: [incident()], emergency_units: [unit('P1')] });
  const sent = await answer(page, 'functions/v1/process-backup-request', { success: true, notifications_sent: 2 });
  await page.goto('/police?tab=field');
  const box = page.getByTestId('current-incident');
  await expect(box).toContainText('Next to the market');
  await expect(box.getByTestId('unit-steps').getByRole('button')).toHaveText('On scene');
  await expect(page.getByTestId('unit-team').getByRole('link')).toHaveCount(1);
  await box.getByRole('button', { name: 'Ask for backup' }).click();
  expect(sent).toHaveLength(0);
  await box.getByRole('button', { name: 'Fire' }).click();
  await expect(box.getByRole('status')).toContainText('waiting for an answer');
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ incident_id: 'inc-1', requesting_unit: 'P1', backup_service: 'fire', urgency_level: 1 });
  await expect(box.getByRole('button', { name: /Ask for/ })).toHaveCount(0);
});

test('backup that was not requested is never shown as requested, and a refusal gives its reason', async ({ page }) => {
  await asLead(page, { emergency_incidents: [incident({ ...asked, backup_request_status: 'denied', backup_denied_reason: 'No unit is free' })], emergency_units: [unit('P1')] });
  await answer(page, 'functions/v1/process-backup-request', { error: 'no' }, 500);
  await page.goto('/police?tab=field');
  const box = page.getByTestId('ask-backup');
  await expect(box).toContainText('No unit is free');
  await box.getByRole('button', { name: 'Ask for more backup' }).click();
  await box.getByRole('button', { name: 'Police' }).click();
  await expect(page.getByText('BACKUP WAS NOT REQUESTED')).toBeVisible();
  await expect(box).not.toContainText('waiting for an answer');
});

test('a unit lead writes to the centre and marks what they receive as read', async ({ page }) => {
  await asLead(page, { emergency_incidents: [], emergency_units: [unit('P1')] });
  const sent = await answer(page, 'functions/v1/unit-communications', { success: true, messages: [
    { id: 'msg-1', from_user_id: 'dispatcher', message_content: 'Road closed', acknowledged: false, created_at: ago(3) },
    { id: 'msg-2', from_user_id: ID, message_content: 'Understood', acknowledged: true, created_at: ago(2) },
  ] });
  await page.goto('/police?tab=field');
  const lead = page.getByTestId('unit-lead');
  await expect(lead).toContainText('Your unit has no emergency');
  await lead.getByRole('button', { name: 'Mark as read' }).click();
  await expect.poll(() => sent.find((s) => s.action === 'acknowledge_message')?.message_id).toBe('msg-1');
  await lead.getByLabel('Write to the dispatch centre').fill('We are at the bridge');
  await lead.getByRole('button', { name: 'Send message' }).click();
  await expect.poll(() => sent.find((s) => s.action === 'send_message')?.message_content).toBe('We are at the bridge');
});
