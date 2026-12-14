import { test, expect, type Page } from '@playwright/test';

/**
 * Smoke tests for the role checks on /police, /postal and /units-profiles
 * (see ROUTE_ROLES in src/lib/routeAccess.ts).
 *
 * No real account is used: the test stores a made-up session in the browser
 * and answers every Supabase request itself, so nothing reaches the backend.
 * The roles a user holds come from the faked `user_roles` response.
 */

const SUPABASE_URL = 'https://calegudnfdbeznyiebbh.supabase.co';
const STORAGE_KEY = 'sb-calegudnfdbeznyiebbh-auth-token';
const USER_ID = '00000000-0000-4000-8000-000000000001';

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function signInAs(page: Page, roles: string[]) {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const user = {
    id: USER_ID,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'role-test@example.com',
    app_metadata: { provider: 'email' },
    user_metadata: {},
    created_at: '2026-01-01T00:00:00Z',
  };
  // Unsigned token: only the app reads it, the requests below never leave the browser
  const accessToken = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: USER_ID, role: 'authenticated', aud: 'authenticated', exp: expiresAt })}.test`;
  const session = { access_token: accessToken, token_type: 'bearer', expires_in: 3600, expires_at: expiresAt, refresh_token: 'test-refresh', user };

  await page.route(`${SUPABASE_URL}/**`, async (route) => {
    const url = new URL(route.request().url());
    const single = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
    let body: unknown = single ? null : [];
    if (url.pathname.startsWith('/auth/v1/user')) body = user;
    else if (url.pathname.startsWith('/auth/v1/token')) body = session;
    else if (url.pathname === '/rest/v1/user_roles') {
      const rows = roles.map((role) => ({ id: `role-${role}`, user_id: USER_ID, role, user_role_metadata: [] }));
      body = single ? rows[0] ?? null : rows;
    } else if (url.pathname.startsWith('/functions/v1/')) body = {};
    await route.fulfill({ status: body === null ? 406 : 200, contentType: 'application/json', body: JSON.stringify(body ?? {}) });
  });

  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [STORAGE_KEY, JSON.stringify(session)],
  );
}

const accessDenied = (page: Page) => page.getByTestId('access-denied');

test.describe('Smoke: role-restricted pages', () => {
  test('a citizen is refused the police, postal and unit management pages', async ({ page }) => {
    await signInAs(page, ['citizen']);
    for (const path of ['/police', '/postal', '/units-profiles']) {
      await page.goto(path);
      await expect(accessDenied(page)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });

  test('a police operator can open /police but not /postal', async ({ page }) => {
    await signInAs(page, ['police_operator']);
    await page.goto('/police');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);

    await page.goto('/postal');
    await expect(accessDenied(page)).toBeVisible();
  });

  test('any of a user\'s roles counts, not only the highest-priority one', async ({ page }) => {
    // "admin" outranks the police roles, so a check on the highest role alone would refuse this user
    await signInAs(page, ['admin', 'police_supervisor']);
    await page.goto('/police');
    await expect(page.locator('header').first()).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);
  });

  test('the police dashboard shows the tabs of every role the user holds', async ({ page }) => {
    // Dispatcher + supervisor: before, only the dispatcher's tabs appeared
    await signInAs(page, ['police_dispatcher', 'police_supervisor']);
    await page.goto('/police');
    for (const name of ['Dispatch Center', 'Coordination Center', 'Leadership', 'Management']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'Admin', exact: true })).toHaveCount(0);
  });

  test('a police admin who is also a supervisor gets the supervisor tabs as well', async ({ page }) => {
    // Before, police_admin outranked police_supervisor and only the admin panel appeared
    await signInAs(page, ['police_admin', 'police_supervisor']);
    await page.goto('/police');
    for (const name of ['Coordination Center', 'Management', 'Admin']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
  });

  test('a police admin can open unit and officer management', async ({ page }) => {
    await signInAs(page, ['police_admin']);
    await page.goto('/units-profiles');
    await expect(page.getByRole('tab').first()).toBeVisible();
    await expect(accessDenied(page)).toHaveCount(0);
  });
});
