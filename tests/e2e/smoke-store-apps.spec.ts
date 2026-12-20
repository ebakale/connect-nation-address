import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { signInAs, signedOut } from './helpers/fakeSession';

/**
 * Smoke tests for the two phone apps (src/lib/appTarget.ts): ConEG for the
 * public and ConEG Staff. Each test runs only against the build it is for,
 * which the page names in <meta name="coneg-app">. To run them:
 *
 *   VITE_APP_TARGET=citizen npm run build   (or staff), then
 *   npx playwright test -c tests/playwright.config.ts store-apps --project=chromium
 *
 * CI builds and runs both (.github/workflows/ci.yml).
 */

let served: string | undefined;
const servedApp = async (request: APIRequestContext) => {
  served ??= (await (await request.get('/')).text()).match(/<meta name="coneg-app" content="([a-z]+)"/)?.[1] ?? 'web';
  return served;
};

const notice = (page: Page) => page.getByTestId('other-app-notice');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
});

test.describe('Smoke: ConEG, the citizen app', () => {
  test.beforeEach(async ({ request }) => {
    test.skip((await servedApp(request)) !== 'citizen', 'needs the citizen build');
  });

  test('signed out, opens on the website\'s home page, and search and tracking need no account', async ({ page }) => {
    await signedOut(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('main').getByRole('link', { name: 'Find an address' }).first()).toBeVisible();
    await page.goto('/search');
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.getByRole('main')).toBeVisible();
    await page.goto('/track');
    await expect(page).toHaveURL(/\/track$/);
  });

  test('signed in, opens on the citizen app', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/');
    await expect(page).toHaveURL(/\/citizen/);
  });

  test('staff pages say that staff work is in ConEG Staff', async ({ page }) => {
    await signInAs(page, ['postal_agent']);
    await page.goto('/work');
    await expect(notice(page)).toHaveAttribute('data-belongs-to', 'staff');
    await expect(page.getByRole('heading', { name: 'Staff work is in ConEG Staff' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to ConEG home' }).click();
    await expect(page).toHaveURL(/\/citizen/);
  });

  test('staff signing in land on the citizen app, not their work', async ({ page }) => {
    await signInAs(page, ['police_operator']);
    await page.goto('/auth');
    await expect(page).toHaveURL(/\/citizen/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/citizen/);
  });
});

test.describe('Smoke: ConEG Staff', () => {
  test.beforeEach(async ({ request }) => {
    test.skip((await servedApp(request)) !== 'staff', 'needs the staff build');
  });

  test('signed out, opens on the website\'s home page; search and tracking need no account', async ({ page }) => {
    await signedOut(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('main').getByRole('link', { name: 'Find an address' }).first()).toBeVisible();
    await page.goto('/search');
    await expect(page).toHaveURL(/\/search$/);
    await page.goto('/track');
    await expect(page).toHaveURL(/\/track$/);
  });

  test('sign-in has no sign-up, and goes back to the home page', async ({ page }) => {
    await signedOut(page);
    await page.goto('/auth');
    await expect(page.getByRole('tab', { name: 'Sign In' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Sign Up' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'ConEG Staff', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('staff land on their work', async ({ page }) => {
    await signInAs(page, ['postal_agent']);
    await page.goto('/');
    await expect(page).toHaveURL(/\/work$/);
  });

  test('people without a staff role are pointed to ConEG', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/');
    await expect(notice(page)).toHaveAttribute('data-belongs-to', 'citizen');
    await expect(page.getByRole('heading', { name: 'ConEG Staff is for staff' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });
});
