import type { Page } from '@playwright/test';

/**
 * Signs a made-up user in for smoke tests.
 *
 * No real account is used: the browser gets a made-up session and every Supabase
 * request is answered here, so nothing reaches the backend. The roles a user holds
 * come from the faked `user_roles` response; `tables` gives other tables (or `rpc/<name>`
 * functions) sample rows,
 * and every other table answers with no rows.
 */

const SUPABASE_URL = 'https://calegudnfdbeznyiebbh.supabase.co';
const STORAGE_KEY = 'sb-calegudnfdbeznyiebbh-auth-token';
const USER_ID = '00000000-0000-4000-8000-000000000001';

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

export interface FakeSessionOptions {
  /** Answer writes to the given tables with the rows written, as the database does when asked to return them */
  echoWrites?: boolean;
  /** Scopes of the user's roles, e.g. { police_supervisor: [{ scope_type: 'national', scope_value: 'GQ' }] } */
  scopes?: Record<string, { scope_type: string; scope_value: string }[]>;
  /** Service of the user's emergency roles, e.g. { police_supervisor: 'fire' } */
  services?: Record<string, string>;
}

export async function signInAs(page: Page, roles: string[], tables: Record<string, object[]> = {}, options: FakeSessionOptions = {}) {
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
    else if (url.pathname.startsWith('/rest/v1/') && url.pathname.slice('/rest/v1/'.length) in tables) {
      const rows = tables[url.pathname.slice('/rest/v1/'.length)];
      // Reads and database functions (rpc/<name>) get the rows; anything else just succeeds
      const read = route.request().method() === 'GET' || url.pathname.startsWith('/rest/v1/rpc/');
      if (!read && options.echoWrites) {
        const sent = route.request().postDataJSON() as object | object[] | null;
        const written = (Array.isArray(sent) ? sent : [sent ?? {}]).map((row) => ({ id: url.searchParams.get('id')?.replace(/^eq\./, ''), ...row }));
        body = single ? written[0] : written;
      } else if (!read) body = single ? null : [];
      else body = single ? rows[0] ?? null : rows;
    } else if (url.pathname === '/rest/v1/user_roles') {
      const rows = roles.map((role) => ({ id: `role-${role}`, user_id: USER_ID, role, service: options.services?.[role] ?? null, user_role_metadata: options.scopes?.[role] ?? [] }));
      body = single ? rows[0] ?? null : rows;
    } else if (url.pathname.startsWith('/functions/v1/')) body = {};
    await route.fulfill({ status: body === null ? 406 : 200, contentType: 'application/json', body: JSON.stringify(body ?? {}) });
  });

  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [STORAGE_KEY, JSON.stringify(session)],
  );
}

/** For signed-out tests: no session, and every Supabase request gets an empty answer here. */
export async function signedOut(page: Page) {
  await page.route(`${SUPABASE_URL}/**`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
}
