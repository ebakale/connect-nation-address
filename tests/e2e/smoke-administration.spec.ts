import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import * as XLSX from 'xlsx';
import { expect, test, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

const now = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const person = (n: number, name: string, email: string) => ({ user_id: `p${n}`, full_name: name, email, phone: '+240222000111', organization: null });
const PEOPLE = [person(1, 'Ana Nsue', 'ana@example.com'), person(2, 'Luis Obono', 'luis@example.com'), person(3, 'Marta Ela', 'marta@example.com')];
const ROLES = [
  { id: 'r1', user_id: 'p1', role: 'verifier', service: null, user_role_metadata: [{ id: 'm1', scope_type: 'region', scope_value: 'Litoral' }] },
  { id: 'r2', user_id: 'p2', role: 'auditor', service: null, user_role_metadata: [] },
];

/** The staff list, while the signed-in person keeps their own roles; writes are recorded */
const staff = async (page: Page) => {
  const writes: { method: string; path: string; body: unknown }[] = [];
  await page.route('**/rest/v1/user_roles*', async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (method === 'HEAD') return route.fallback();
    if (method !== 'GET') {
      writes.push({ method, path: url.search, body: route.request().postDataJSON() });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'new-role' }) });
    }
    if (url.searchParams.get('user_id')?.startsWith('eq.')) return route.fallback();
    const ids = url.searchParams.get('user_id');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ids ? [] : ROLES) });
  });
  await page.route('**/rest/v1/user_role_metadata*', async (route) => {
    writes.push({ method: route.request().method(), path: new URL(route.request().url()).search, body: route.request().postDataJSON() });
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.route('**/rest/v1/profiles*', (route) => {
    const params = new URL(route.request().url()).searchParams;
    const ids = params.get('user_id');
    if (ids?.startsWith('eq.')) return route.fallback();
    const rows = params.has('or') ? [PEOPLE[2]] : PEOPLE.filter((p) => ids?.includes(p.user_id));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  // The whole list and the namesakes, as the database functions give them
  const everyone = PEOPLE.map((p) => ({ ...p, created_at: '2026-05-04T10:00:00Z', roles: ROLES.filter((r) => r.user_id === p.user_id) }));
  await page.route('**/rest/v1/rpc/list_accounts', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    const { p_show, p_search } = route.request().postDataJSON();
    const accounts = everyone.filter((p) => (p_show === 'everyone' || p.roles.length === 0) && p.full_name.includes(p_search));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ total: accounts.length, everyone: 3, citizens: 1, accounts }) });
  });
  await page.route('**/rest/v1/rpc/accounts_with_name', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    const { p_name } = route.request().postDataJSON();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PEOPLE.filter((p) => p.full_name === p_name)) });
  });
  await page.route('**/rest/v1/rpc/download_accounts', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    writes.push({ method: 'RPC', path: 'download_accounts', body: route.request().postDataJSON() });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ ...everyone[0], full_name: '=Ana "Nsue"' }, everyone[2]]) });
  });
  return writes;
};
const operations = async (page: Page, answer: { status: number; body: object } = { status: 200, body: { success: true } }) => {
  const sent: { operation: string; userData?: Record<string, unknown>; userId?: string; data?: Record<string, unknown> }[] = [];
  await page.route('**/functions/v1/admin-user-operations', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) });
  });
  return sent;
};

test('the system administrator has accounts, the system status and the team, and nothing technical', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  await page.goto('/dashboard?view=admin-panel');
  await expect(page).toHaveURL(/view=accounts/);
  await expect(page.getByRole('link', { name: 'Accounts' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'System status' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Analytics', exact: true })).toHaveCount(0);
  await page.goto('/dashboard?view=analytics');
  await expect(page).toHaveURL(/view=registry-team&tab=figures/);
  await expect(page.getByRole('tab', { name: 'Accounts' })).toHaveCount(0);
});

test('an account is created in three steps', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  const sent = await operations(page);
  await page.goto('/dashboard?view=accounts');
  await page.getByRole('button', { name: 'Create account' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Step 1 of 3');
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await dialog.getByLabel('Full name').fill('Pedro Mba');
  await dialog.getByLabel('Email', { exact: true }).fill('pedro@example.com');
  const password = await dialog.getByLabel('Password').inputValue();
  expect(password).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog.getByRole('button', { name: 'Auditor' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Fire brigade supervisor' }).click();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog.getByRole('button', { name: 'Create the account' })).toBeDisabled();
  await dialog.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Whole country' }).click();
  await dialog.getByRole('button', { name: 'Create the account' }).click();
  await expect(dialog.getByTestId('credentials')).toContainText(password);
  expect(sent[0]).toMatchObject({ operation: 'createUser', userData: { full_name: 'Pedro Mba', email: 'pedro@example.com', role: 'police_supervisor', service: 'fire', scope_type: 'national', scope_value: 'GQ' } });
});

test('an email that is taken is explained', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  await operations(page, { status: 400, body: { error: 'A user with this email address has already been registered' } });
  await page.goto('/dashboard?view=accounts');
  await page.getByRole('button', { name: 'Create account' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Full name').fill('Ana');
  await dialog.getByLabel('Email', { exact: true }).fill('ana@example.com');
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByRole('button', { name: 'Counter clerk' }).click();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await dialog.getByRole('button', { name: 'Create the account' }).click();
  await expect(dialog.getByRole('alert')).toContainText('There is already an account with this email');
});

test('roles are changed only after asking, and the new area goes in before the old one', async ({ page }) => {
  await signInAs(page, ['admin']);
  const writes = await staff(page);
  await page.goto('/dashboard?view=accounts');
  await expect(page.getByTestId('accounts').getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: /^Unused roles/ }).click();
  await page.getByRole('button', { name: /Luis Obono/ }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Take role away' }).click();
  expect(writes).toHaveLength(0);
  await expect(dialog).toContainText('Luis Obono (luis@example.com) will no longer have the role “Auditor”');
  await dialog.getByRole('button', { name: 'Take role away' }).last().click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0]).toMatchObject({ method: 'DELETE', path: expect.stringContaining('id=eq.r2') });
  // The question goes once the change is saved
  await expect(dialog).not.toContainText('will no longer have');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: /^All staff/ }).click();
  await page.getByRole('button', { name: /Ana Nsue/ }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByTestId('held-role')).toContainText('Litoral');
  await dialog.getByRole('button', { name: 'Change area' }).click();
  await dialog.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Malabo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect.poll(() => writes.length).toBe(3);
  expect(writes[1]).toMatchObject({ method: 'POST', body: { user_role_id: 'r1', scope_type: 'city', scope_value: 'Malabo' } });
  expect(writes[2]).toMatchObject({ method: 'DELETE', path: expect.stringContaining('m1') });
});

test('someone without a staff role is found by name and gets a new password', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  const sent = await operations(page);
  await page.goto('/dashboard?view=accounts');
  await page.getByPlaceholder(/Search by name/).fill('Marta');
  await page.getByTestId('other-accounts').getByRole('button', { name: /Marta Ela/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('New password').click();
  await dialog.getByRole('button', { name: 'Make a new password' }).click();
  await expect(dialog.getByTestId('credentials')).toContainText('marta@example.com');
  expect(sent[0]).toMatchObject({ operation: 'updateUser', userId: 'p3', data: { full_name: 'Marta Ela', email: 'marta@example.com' } });
});

test('citizens and all users are listed and searched', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  await page.goto('/dashboard?view=accounts');
  await expect(page.getByText(/^This list shows the staff\. To see citizens/)).toBeVisible();
  await page.getByRole('button', { name: 'Citizens (1)' }).click();
  await expect(page.getByTestId('accounts').getByRole('listitem')).toHaveText([/Marta Ela/]);
  await page.getByRole('button', { name: 'All users (3)' }).click();
  await expect(page.getByTestId('accounts').getByRole('listitem')).toHaveCount(3);
  await page.getByPlaceholder(/Search by name/).fill('Luis');
  await expect(page.getByTestId('accounts').getByRole('listitem')).toHaveText([/Luis Obono/]);
});

test('the list is downloaded only with a reason', async ({ page }) => {
  await signInAs(page, ['admin']);
  const writes = await staff(page);
  await page.goto('/dashboard?view=accounts');
  await page.getByRole('button', { name: 'Registry (1)' }).click();
  await page.getByRole('button', { name: 'Download list' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Registry · 1 person');
  const button = dialog.getByRole('button', { name: 'Download', exact: true });
  await expect(button).toBeDisabled();
  await dialog.getByLabel('What do you need it for?').fill('Yearly review');
  const file = page.waitForEvent('download');
  await button.click();
  const saved = await file;
  expect(saved.suggestedFilename()).toMatch(/^coneg-users-.*\.xlsx$/);
  if (process.env.SHOT) await saved.saveAs(`${process.env.SHOT}/users.xlsx`);
  const bytes = readFileSync((await saved.path())!);
  expect(writes).toEqual([{ method: 'RPC', path: 'download_accounts', body: { p_show: 'roles', p_roles: ['field_agent', 'verifier', 'registrar', 'ndaa_admin'], p_list: 'Registry', p_reason: 'Yearly review' } }]);
  const book = XLSX.read(bytes, { cellDates: true });
  expect(book.SheetNames).toEqual(['Registry']);
  const lines = XLSX.utils.sheet_to_json<string[]>(book.Sheets.Registry, { header: 1, raw: false });
  const head = lines.findIndex((l) => l[0] === 'Full name');
  expect(lines[head]).toEqual(['Full name', 'Email', 'Phone', 'Role', 'Area', 'Registered on']);
  expect(lines.slice(0, head).flat().join(' ')).toMatch(/ConEG users: Registry.*2 people.*Reason: Yearly review.*Personal data/);
  // Text, never a formula, and the phone stays a phone
  expect(lines[head + 1].slice(0, 4)).toEqual(['=Ana "Nsue"', 'ana@example.com', '+240 222 000 111', 'Verifier']);
  expect(book.Sheets.Registry[`A${head + 2}`]?.f).toBeUndefined();
  expect(lines[head + 2].slice(0, 4)).toEqual(['Marta Ela', 'marta@example.com', '+240 222 000 111', 'Citizen']);
  // The logo travels inside the file
  expect(Object.keys(unzipSync(bytes))).toContain('xl/media/logo.png');
});

test('a name already registered is shown, without stopping the account', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  await page.goto('/dashboard?view=accounts');
  // The email tells two people with the same name apart
  await expect(page.getByTestId('accounts')).toContainText('ana@example.com');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Full name').fill('Ana Nsue');
  await expect(page.getByTestId('namesakes')).toContainText('ana@example.com · +240222000111');
  await page.getByLabel('Email', { exact: true }).fill('ana2@example.com');
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
});

test('a file is checked before any account is created', async ({ page }) => {
  await signInAs(page, ['admin']);
  await staff(page);
  const sent = await operations(page);
  await page.goto('/dashboard?view=accounts');
  await page.getByRole('button', { name: 'Create several accounts from a file' }).click();
  const file = page.getByLabel('CSV file');
  const upload = (text: string) => file.setInputFiles({ name: 'staff.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await upload('Name,Email,Phone,Role,Area,Password\nEva,eva@example.com,,Verifier,Atlantis,\n');
  await expect(page.getByRole('alert')).toContainText('Line 2: the area is missing or not on the list');
  await expect(page.getByRole('button', { name: /^Create 1 account/ })).toBeDisabled();
  await upload('\uFEFFName;Email;Phone;Role;Area;Password\n"Eva; Nchama";eva@example.com;;Verifier;kie ntem;\nJosé;jose@example.com;;Delivery agent;;Secret-1234\n');
  await expect(page.getByTestId('import-rows')).toContainText('Eva; Nchama · Verifier · Kié-Ntem');
  await page.getByRole('button', { name: 'Create 2 accounts' }).click();
  await expect(page.getByRole('status').filter({ hasText: '2 accounts created' })).toBeVisible();
  expect(sent.map((s) => s.userData)).toMatchObject([
    { role: 'verifier', scope_type: 'region', scope_value: 'Kié-Ntem' }, { role: 'postal_agent', password: 'Secret-1234' },
  ]);
});

const job = (name: string, more: object = {}) => ({ name, active: true, last_run: now(1), last_status: 'succeeded', message: null, failures: 0, ...more });
const fine = {
  scheduler: true, jobs: [job('send-sms'), job('escalate-unanswered-backup'), job('forget-old-sms-lookups', { last_run: now(600) }), job('archive-old-rejected', { last_run: now(60 * 24 * 20) })],
  sms: { sent: 12, failed: 0, not_set_up: 0, stuck: 0 }, lookups: { total: 4, suspects: [] }, last_cleanup: now(60 * 24 * 5), public_documents: 0, checked_at: now(0),
};
const status = (page: Page, state: object) => page.route('**/rest/v1/rpc/system_status', (route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(state) }));

test('the system status says when everything works', async ({ page }) => {
  await signInAs(page, ['admin']);
  await status(page, fine);
  await page.goto('/dashboard?view=system-status');
  await expect(page.getByTestId('system-summary')).toContainText('Everything works.');
  await expect(page.getByTestId('check-documents')).toHaveCount(0);
});

test('the monthly archiving is fine while it waits for its first day', async ({ page }) => {
  await signInAs(page, ['admin']);
  await status(page, { ...fine, last_cleanup: null, jobs: fine.jobs.map((j) => (j.name === 'archive-old-rejected' ? { ...j, last_run: null, last_status: null } : j)) });
  await page.goto('/dashboard?view=system-status');
  await expect(page.getByTestId('system-summary')).toContainText('Everything works.');
  await expect(page.getByTestId('check-cleanup')).toContainText('for the first time on the next 1st of the month');
});

test('the system status puts what needs attention first', async ({ page }) => {
  await signInAs(page, ['admin']);
  await status(page, {
    ...fine, jobs: [job('send-sms', { last_run: now(90) }), job('escalate-unanswered-backup', { last_status: 'failed', message: 'function is missing', failures: 3 })],
    sms: { sent: 0, failed: 0, not_set_up: 5, stuck: 0 }, lookups: { total: 20, suspects: [{ phone: '+240222333444', misses: 15, limited: 2, last: now(5) }] }, public_documents: 2,
  });
  await page.goto('/dashboard?view=system-status');
  await expect(page.getByTestId('system-summary')).toContainText('4 things need attention.');
  const jobs = page.getByTestId('check-jobs');
  await expect(jobs).toContainText('Send text messages: has not run for too long');
  await expect(jobs).toContainText('failed last time');
  await expect(jobs).toContainText('Delete SMS lookups older than 90 days: is not scheduled');
  await expect(page.getByTestId('check-lookups')).toContainText('+240222333444: 15 wrong codes and 2 tries');
  await expect(page.getByTestId('check-documents').getByRole('button', { name: 'Move the old documents' })).toBeVisible();
  await expect(page.locator('[data-testid^="check-"]').last()).toHaveAttribute('data-ok', 'true');
});

test('the registry administrator manages registry staff only', async ({ page }) => {
  await signInAs(page, ['ndaa_admin']);
  await staff(page);
  await page.goto('/dashboard?view=system-status');
  await expect(page).toHaveURL(/view=registry-team/);
  await page.goto('/dashboard?view=accounts');
  await expect(page).toHaveURL(/view=registry-team&tab=accounts/);
  await expect(page.getByTestId('accounts').getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Full name').fill('X');
  await page.getByLabel('Email', { exact: true }).fill('x@example.com');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('roles').getByRole('button')).toHaveText(['Field agent', 'Verifier', 'Registrar', 'Registry administrator']);
});
