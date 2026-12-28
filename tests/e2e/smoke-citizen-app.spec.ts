import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { EMERGENCY_NUMBERS } from '../../src/lib/emergencyNumbers';

/**
 * Smoke tests for the citizen app at /citizen (src/pages/citizen-app):
 * four tabs, each with its own address, and an emergency page one tap away.
 * The user is faked by ./helpers/fakeSession.ts.
 */

const tabs = (page: Page) => page.getByRole('navigation').last();

test.describe('Smoke: citizen app', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('i18nextLng', 'en'));
  });

  test('signed out, /citizen opens address search with the four tabs and the emergency button', async ({ page }) => {
    await page.goto('/citizen');
    await expect(page).toHaveURL(/\/citizen\/addresses\?show=search$/);
    await expect(page.getByRole('heading', { name: 'Find an address' })).toBeVisible();
    for (const name of ['Home', 'Addresses', 'Deliveries', 'Account']) {
      await expect(tabs(page).getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Emergency', exact: true })).toBeVisible();
  });

  test('each tab has its own address', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/citizen');
    await expect(page.getByText('No home address yet')).toBeVisible();

    await tabs(page).getByRole('link', { name: 'Addresses', exact: true }).click();
    await expect(page).toHaveURL(/\/citizen\/addresses$/);
    await expect(page.getByRole('tab', { name: 'Businesses', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Requests', exact: true }).click();
    await expect(page).toHaveURL(/show=requests$/);

    await tabs(page).getByRole('link', { name: 'Deliveries', exact: true }).click();
    await expect(page).toHaveURL(/\/citizen\/deliveries$/);
    await expect(page.getByRole('button', { name: /Request a pickup/ })).toBeVisible();

    await tabs(page).getByRole('link', { name: 'Account', exact: true }).click();
    // The header has a sign-out button of its own, so look for the one on the Account page
    await expect(page.getByRole('main').getByRole('button', { name: 'Sign out' })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/citizen\/deliveries$/);
  });

  test('the emergency page has the three numbers to call at once', async ({ page }) => {
    await page.goto('/citizen/emergency');
    for (const [name, number] of [['Police', EMERGENCY_NUMBERS.police], ['Fire brigade', EMERGENCY_NUMBERS.fire], ['Ambulance', EMERGENCY_NUMBERS.medical]]) {
      await expect(page.getByRole('link', { name: `${name} ${number}` })).toHaveAttribute('href', `tel:${number}`);
    }
  });

  test('old citizen pages lead into the app', async ({ page }) => {
    await signInAs(page, ['citizen']);
    await page.goto('/my-businesses');
    await expect(page).toHaveURL(/\/citizen\/addresses\?show=businesses$/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/citizen/);
  });

  test('staff get one link to their own citizen app instead of citizen menu items', async ({ page }) => {
    await signInAs(page, ['field_agent']);
    // Skip the first-visit walkthrough, which would cover the menu
    await page.addInitScript(() => window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true'));
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'My ConEG' }).first()).toBeVisible();
    await expect(page.getByText('My Deliveries', { exact: true })).toHaveCount(0);
  });

  const myHome = [{ id: 'home-1', person_id: 'person-1', address_kind: 'PRIMARY', status: 'CONFIRMED', scope: 'BUILDING', uac: 'GQ-BN-MAL-001A23-PB',
    street: 'Calle A', city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', effective_from: '2026-01-01', effective_to: null, created_at: '2026-01-01T00:00:00Z' }];
  const share = async (page: Page, options: { phone: boolean; sheet: 'opens' | 'closed' | 'refused'; copy?: boolean }) => {
    await page.addInitScript(({ phone, sheet, copy }) => {
      const real = window.matchMedia.bind(window);
      window.matchMedia = (q) => (q === '(pointer: coarse)' ? { ...real(q), matches: phone } : real(q)) as MediaQueryList;
      const log = window as unknown as { shared?: string; copied?: string };
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: { text: string }) => {
        if (sheet !== 'opens') throw new DOMException('no', sheet === 'closed' ? 'AbortError' : 'NotAllowedError');
        log.shared = data.text;
      } });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => {
        if (copy === false) throw new DOMException('no', 'NotAllowedError');
        log.copied = text;
      } } });
      if (copy === false) document.execCommand = () => false;
    }, options);
    await signInAs(page, ['citizen'], { person: [{ id: 'person-1', auth_user_id: '00000000-0000-4000-8000-000000000001' }], citizen_address: myHome });
    await page.goto('/citizen');
    await page.getByRole('button', { name: 'Share code' }).click();
    return () => page.evaluate(() => { const { shared, copied } = window as unknown as { shared?: string; copied?: string }; return { shared, copied }; });
  };
  const code = 'GQ-BN-MAL-001A23-PB';
  const copiedNote = (page: Page) => page.getByText('Address code copied', { exact: true });

  test('Share code copies the code on a computer and says so', async ({ page }) => {
    const result = await share(page, { phone: false, sheet: 'refused' });
    await expect(copiedNote(page)).toBeVisible();
    expect((await result()).copied).toBe(code);
  });

  test('Share code opens the share sheet on a phone', async ({ page }) => {
    const result = await share(page, { phone: true, sheet: 'opens' });
    await expect.poll(async () => (await result()).shared).toBe(code);
    expect((await result()).copied).toBeUndefined();
  });

  test('closing the share sheet copies nothing', async ({ page }) => {
    const result = await share(page, { phone: true, sheet: 'closed' });
    await page.waitForTimeout(500);
    await expect(copiedNote(page)).toHaveCount(0);
    expect(await result()).toEqual({});
  });

  test('when a phone refuses the share sheet, the code is copied', async ({ page }) => {
    const result = await share(page, { phone: true, sheet: 'refused' });
    await expect(copiedNote(page)).toBeVisible();
    expect((await result()).copied).toBe(code);
  });

  test('when copying fails too, the button says so', async ({ page }) => {
    await share(page, { phone: false, sheet: 'refused', copy: false });
    await expect(page.getByText('Failed to copy to clipboard', { exact: true })).toBeVisible();
  });
});
