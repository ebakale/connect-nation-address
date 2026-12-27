import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

// The emergency button of field staff, and how the alert reaches a dispatcher.
const sentAnswer = [{ incident_number: 'INC-77', notified: 3, dispatchers_on_duty: 1 }];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
});
const alertRequests = (page: Page) => {
  const seen: any[] = [];
  page.on('request', (r) => { if (r.url().includes('rpc/officer_alert') && r.method() === 'POST') seen.push(r.postDataJSON()); });
  return seen;
};

test('field mode: two presses send the position, and the answer is shown', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 1.86, longitude: 9.77 });
  await signInAs(page, ['police_operator'], { 'rpc/officer_alert': sentAnswer });
  const sent = alertRequests(page);
  await page.goto('/field');
  const box = page.getByTestId('officer-alert');
  await box.getByRole('button', { name: 'EMERGENCY' }).click();
  expect(sent).toHaveLength(0);
  await box.getByRole('button', { name: 'Press again to send' }).click();
  await expect(box.getByRole('status')).toContainText('ALERT SENT · INC-77');
  await expect(box.getByRole('status')).toContainText('3 people have been told');
  await expect(box.getByRole('status')).not.toContainText('position could not');
  expect(sent).toEqual([{ p_latitude: 1.86, p_longitude: 9.77, p_title: 'OFFICER IN DANGER' }]);
});

test('without a position or anybody on duty, it says so', async ({ page }) => {
  await signInAs(page, ['police_operator'], { 'rpc/officer_alert': [{ ...sentAnswer[0], dispatchers_on_duty: 0 }] });
  const sent = alertRequests(page);
  await page.goto('/police?tab=field');
  const box = page.getByTestId('officer-alert');
  await box.getByRole('button').click();
  await box.getByRole('button').click();
  await expect(box.getByRole('status')).toContainText('No dispatcher is on duty', { timeout: 15_000 });
  await expect(box.getByRole('status')).toContainText('say where you are by radio');
  expect(sent[0]).toMatchObject({ p_latitude: null });
});

test('an alert that did not go out is never called sent', async ({ page }) => {
  await signInAs(page, ['police_operator']);
  await page.route('**/rest/v1/rpc/officer_alert', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"no"}' }));
  await page.goto('/field');
  const box = page.getByTestId('officer-alert');
  await box.getByRole('button').click();
  await box.getByRole('button').click();
  await expect(box.getByRole('alert')).toContainText('THE ALERT WAS NOT SENT', { timeout: 15_000 });
  await expect(box).not.toContainText('ALERT SENT ·');
});

test('postal agents have no such button', async ({ page }) => {
  await signInAs(page, ['postal_agent']);
  await page.goto('/field');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByTestId('officer-alert')).toHaveCount(0);
});

test('a dispatcher gets a warning that stays and opens the incident', async ({ page }) => {
  const id = '00000000-0000-4000-8000-0000000000c7';
  const now = new Date().toISOString();
  await signInAs(page, ['police_dispatcher'], {
    emergency_notifications: [{ id: 'n1', user_id: 'x', incident_id: id, title: 'OFFICER IN DANGER · INC-77', message: '⚠: Ana · P1 Patrol 1', type: 'officer_down', read: false, created_at: now, priority_level: 1 }],
    emergency_incidents: [{ id, incident_number: 'INC-77', emergency_type: 'police', priority_level: 1, status: 'reported', reported_at: now, city: 'Bata', region: 'Litoral', assigned_units: [], services: ['police'], hazards: [], is_officer_down: true, reporter_id: null, assigned_operator_id: null }],
  });
  await page.goto('/work');
  const warning = page.locator('[data-sonner-toast]').filter({ hasText: 'OFFICER IN DANGER · INC-77' });
  await expect(warning).toHaveCount(1);
  await warning.getByRole('button', { name: 'Open' }).click();
  await expect(page).toHaveURL(/\/police\?.*incident=/);
  await expect(page.getByText('OFFICER IN DANGER', { exact: true }).first()).toBeVisible();
  await expect(warning).toHaveCount(0);
});
