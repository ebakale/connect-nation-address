import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for the emergency sequence: a call in three steps
 * (src/components/CallIntakeDialog.tsx, DispatchUnits.tsx) and a unit's one
 * button (UnitSteps.tsx). The user and data are faked by ./helpers/fakeSession.ts.
 */

const unit = (code: string, service: string, extra: object = {}) => ({
  id: `id-${code}`, unit_code: code, unit_name: `Unit ${code}`, unit_type: 'patrol', service, status: 'available',
  coverage_city: 'Malabo', location_latitude: null, location_longitude: null, ...extra,
});
const UNITS = [
  unit('P1', 'police'),
  unit('F1', 'fire', { location_latitude: 3.70, location_longitude: 8.70 }),
  unit('F2', 'fire', { location_latitude: 3.751, location_longitude: 8.781 }),
  unit('F3', 'fire', { status: 'on_scene' }),
  unit('A9', 'ambulance', { coverage_city: 'Bata' }),
];
const INCIDENT = {
  id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'fire', priority_level: 1, status: 'reported', city: 'Malabo',
  reported_at: '2027-01-12T09:00:00Z', location_latitude: 3.75, location_longitude: 8.78, assigned_units: [], unit_progress: {},
  services: ['fire', 'ambulance'], hazards: [],
};
const DISPATCHER = { scopes: { police_dispatcher: [{ scope_type: 'city', scope_value: 'Malabo' }] } };
const OFFICER = { scopes: { police_operator: [{ scope_type: 'city', scope_value: 'Malabo' }] } };
const membership = (lead = false) => [{
  unit_id: 'id-P1', is_lead: lead, role: 'officer', officer_id: 'x', profiles: { full_name: 'Ana Nsue', email: 'ana@example.com' },
  emergency_units: { ...unit('P1', 'police'), emergency_unit_members: [] },
}];

/** Collects what is sent to an address and answers it */
const answer = async (page: Page, path: string, json: unknown) => {
  const sent: Record<string, unknown>[] = [];
  await page.route(`**/${path}`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    sent.push(route.request().postDataJSON());
    await route.fulfill({ json });
  });
  return sent;
};

test.describe('Smoke: emergency steps', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('i18nextLng', 'en');
      window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
    });
  });

  test('a call goes from what to where to sending the recommended units', async ({ page }) => {
    await signInAs(page, ['police_dispatcher'], { emergency_units: UNITS, emergency_incidents: [INCIDENT] }, DISPATCHER);
    const alerts = await answer(page, 'functions/v1/process-emergency-alert', { success: true, incidentId: 'inc-1', incidentNumber: 'INC-0001' });
    const actions = await answer(page, 'functions/v1/police-incident-actions', { success: true });
    // F2 has nobody in it; the notice to A9's crew fails
    const notices: string[] = [];
    await page.route('**/functions/v1/notify-unit-assignment', async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      const { unitCode } = route.request().postDataJSON();
      notices.push(unitCode);
      await route.fulfill({ json: { success: true, recipients: 0, crew: unitCode === 'A9' ? 2 : 0 } });
    });
    await page.goto('/police?tab=dispatch');
    await page.getByRole('button', { name: 'New call' }).click();
    const dialog = page.getByRole('dialog');

    await expect(dialog).toContainText('What is happening?');
    await dialog.getByRole('button', { name: 'Fire' }).click();
    await expect(dialog).toContainText('Where?');
    await dialog.locator('#call-place').fill('Next to the market');
    await dialog.getByRole('button', { name: 'Save and choose units' }).click();

    // Nothing else had to be typed: the type gives the priority and the message
    await expect.poll(() => alerts.length).toBe(1);
    expect(alerts[0]).toMatchObject({ emergencyType: 'fire', priority: 1, message: 'Fire', placeDescription: 'Next to the market', city: 'Malabo' });

    // The nearest free fire engine is chosen; no ambulance is free in this town
    await expect(dialog).toContainText('Which units to send?');
    await expect(dialog.getByRole('alert')).toContainText('No free unit of: Ambulance');
    await expect(dialog.getByRole('checkbox', { name: /F2/ })).toBeChecked();
    await expect(dialog.getByRole('checkbox', { name: /F1/ })).not.toBeChecked();
    await expect(dialog.getByRole('checkbox', { name: /F3/ })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Show units from other towns' }).click();
    await expect(dialog.getByRole('checkbox', { name: /A9/ })).toBeChecked();
    await dialog.getByRole('button', { name: 'Send 2 units' }).click();

    await expect.poll(() => notices.length).toBe(2);
    const assign = actions.find((a) => a.action === 'assignUnits') as { data: { units: string[] } };
    expect([...assign.data.units].sort()).toEqual(['A9', 'F2']);
    // Nobody got the notice: the dispatcher is told to use the radio, and why
    await expect(page.getByText('The app could not warn A9. Call them by radio.')).toBeVisible();
    await expect(page.getByText(/F2 has nobody registered as crew/)).toBeVisible();
  });

  test('a call saved without sending a unit is not lost', async ({ page }) => {
    await signInAs(page, ['police_dispatcher'], { emergency_units: [], emergency_incidents: [INCIDENT] }, DISPATCHER);
    await answer(page, 'functions/v1/process-emergency-alert', { success: true, incidentId: 'inc-1', incidentNumber: 'INC-0001' });
    await page.goto('/police?tab=dispatch');
    await page.getByRole('button', { name: 'New call' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Medical' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Save and choose units' }).click();
    await page.getByRole('button', { name: 'Do not send a unit now' }).click();
    await expect(page).toHaveURL(/incident=inc-1/);
  });

  test('an officer moves only their own unit, one button at a time', async ({ page }) => {
    await signInAs(page, ['police_operator'], {
      emergency_unit_members: membership(),
      emergency_units: UNITS,
      emergency_incidents: [{ ...INCIDENT, status: 'dispatched', assigned_units: ['P1', 'A9'] }],
    }, OFFICER);
    const steps = await answer(page, 'rest/v1/rpc/unit_step', [{ applied: true, incident_status: 'responding', previous_status: 'dispatched' }]);
    const actions = await answer(page, 'functions/v1/police-incident-actions', { success: true });
    await page.goto('/police?tab=field&incident=inc-1');
    // The page behind the sheet shows the same step
    const box = page.getByRole('dialog').getByTestId('unit-steps');
    await expect(box.getByRole('button')).toHaveCount(1);
    await box.getByRole('button', { name: 'On the way' }).click();
    await expect.poll(() => steps.length).toBe(1);
    expect(steps[0]).toMatchObject({ p_incident: 'inc-1', p_unit: 'P1', p_step: 'responding' });
    await expect.poll(() => actions.some((a) => a.action === 'notifyStatus')).toBe(true);
    await expect(page.getByRole('button', { name: 'Mark Complete' })).toHaveCount(0);
  });

  test('a unit status the database did not save is not shown as saved', async ({ page }) => {
    await signInAs(page, ['police_operator'], { emergency_unit_members: membership(), emergency_units: UNITS, emergency_incidents: [] }, OFFICER);
    await page.goto('/police?tab=field');
    // The faked database changes no row
    const box = page.getByTestId('unit-status');
    await box.getByRole('button', { name: 'Off duty' }).click();
    await expect(page.getByText('Failed to update unit status')).toBeVisible();
    await expect(box.getByRole('button', { name: 'Off duty' })).toHaveAttribute('aria-pressed', 'false');
  });
});
