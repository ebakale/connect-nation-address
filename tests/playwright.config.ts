import { defineConfig, devices } from '@playwright/test';

/**
 * Locally the tests start the Vite dev server (port 8080, as in vite.config.ts).
 * On CI they run against the production build served by `vite preview`, so
 * the workflow must run `npm run build` first.
 *
 * @see https://playwright.dev/docs/test-configuration
 */
const isCI = !!process.env.CI;
const port = isCI ? 4173 : 8080;
const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL || `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'html',

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    /* The app registers an offline service worker; keep it out of tests */
    serviceWorkers: 'block',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } },
  ],

  /* Start the app unless PLAYWRIGHT_TEST_BASE_URL points at a running one */
  webServer: process.env.PLAYWRIGHT_TEST_BASE_URL ? undefined : {
    command: isCI ? `npm run preview -- --port ${port} --strictPort` : 'npm run dev',
    cwd: '..',
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120 * 1000,
  },
});
