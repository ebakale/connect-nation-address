import { test, expect, type Page } from '@playwright/test';

/**
 * Smoke tests: the public pages load and render without crashing.
 * These run on every push and pull request (see .github/workflows/ci.yml).
 * They need no login and only read public data.
 */

// Fail a test if the page throws an uncaught JavaScript error.
function trackPageErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.describe('Smoke: public pages', () => {
  test('homepage renders', async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'ConEG' })).toBeVisible();
    await expect(page.getByText('Access Platform').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('delivery tracking page renders its form', async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto('/track');
    await expect(page.getByText('Track Your Package')).toBeVisible();
    await expect(page.getByRole('button', { name: /track package/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('sign-in page shows the login form', async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto('/auth');
    await expect(page.locator('input[type="email"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('protected pages redirect to sign-in when logged out', async ({ page }) => {
    for (const path of ['/dashboard', '/police', '/postal', '/units-profiles']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/auth$/);
    }
  });

  test('unknown pages show the 404 page', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page.getByText('404')).toBeVisible();
  });

  test('Spanish translations load', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('i18nextLng', 'es'));
    await page.goto('/track');
    await expect(page.getByText('Rastrea tu Paquete')).toBeVisible();
  });
});
