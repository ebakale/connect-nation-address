import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';
import { fakeGoogle } from './helpers/fakeGoogle';

/**
 * Smoke tests that text people type is shown as typed and never runs as code
 * (src/lib/safeHtml.ts): map pop-ups, printed labels and website links.
 */

const ME = '00000000-0000-4000-8000-000000000001';
/** Runs as soon as it is put into a page as HTML; "top" is the app, also from the printed label's frame */
const harmful = '<img src="/none.png" onerror="top.ranTypedCode = true"><script>top.ranTypedCode = true</script>';
const ran = (page: Page) => page.evaluate(() => (window as unknown as { ranTypedCode?: boolean }).ranTypedCode ?? false);

test.beforeEach(async ({ page }) => {
  await page.addInitScript((id) => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem(`onboarding_completed_${id}`, 'true');
    window.print = () => {};
  }, ME);
});

test("a reviewer's map shows a harmful building name as plain text", async ({ page }) => {
  await signInAs(page, ['verifier'], { address_requests: [{
    id: 'req-1', status: 'pending', created_at: '2027-01-01T10:00:00Z', flagged: false, justification: 'x', address_type: 'residential',
    street: `Calle ${harmful}`, building: `Casa ${harmful}`, city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', latitude: 3.75, longitude: 8.78,
  }] }, { scopes: { verifier: [{ scope_type: 'verification_domain', scope_value: 'both' }, { scope_type: 'city', scope_value: 'Malabo' }] } });
  await fakeGoogle(page);
  await page.goto('/dashboard?view=verification-queue');
  await page.getByRole('button', { name: 'Start with the oldest' }).click();
  await page.getByRole('button', { name: 'View on Map' }).click();
  const popup = page.getByTestId('map-popup').first();
  await expect(popup).toContainText(`Casa ${harmful}, Calle ${harmful}`);
  await expect(popup.locator('img')).toHaveCount(0);
  expect(await ran(page)).toBe(false);
});

test('a printed label shows harmful names as plain text', async ({ page }) => {
  const now = '2026-12-01T10:00:00Z';
  await signInAs(page, ['postal_clerk'], {
    delivery_orders: [{
      id: 'order-1', order_number: 'ORD-0001', status: 'ready_for_assignment', priority_level: 3, sender_name: `Sender ${harmful}`, sender_phone: harmful,
      recipient_name: `Ana ${harmful}`, recipient_phone: harmful, recipient_address_uac: 'GQ-BN-MAL-000001', package_type: 'parcel',
      postage_paid_by: 'sender', created_at: now, updated_at: now, delivery_assignments: [],
    }],
    postal_labels: [{ id: 'label-1', order_id: 'order-1', s10_tracking_number: 'RR000000001GQ' }],
  });
  await page.goto('/postal?tab=overview&order=order-1');
  await page.getByRole('button', { name: 'Print' }).click();
  await page.getByRole('dialog').last().getByRole('button', { name: 'Print' }).click();
  const label = page.frameLocator('iframe').last();
  await expect(label.locator('.recipient-name')).toHaveText(`Ana ${harmful}`);
  await expect(label.locator('.sender-name')).toHaveText(`Sender ${harmful}`);
  await expect(label.locator('img:not(.qr-code), script')).toHaveCount(0);
  expect(await ran(page)).toBe(false);
});

test('typed website links only ever open web pages', async ({ page }) => {
  await page.goto('/');
  const links = await page.evaluate(async () => {
    const path = '/src/lib/safeHtml.ts';
    const { webLink, htmlToText } = await import(/* @vite-ignore */ path);
    return [...['https://a.gq', 'www.a.gq', 'javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', '', null].map((x) => webLink(x) ?? null),
      htmlToText('Turn <b>left</b><div style="x">Arrive &amp; stop</div>')];
  });
  expect(links.slice(0, 2)).toEqual(['https://a.gq', 'https://www.a.gq']);
  for (const link of links.slice(2, 7)) expect(link === null || link.startsWith('https://')).toBe(true);
  expect(links[7]).toBe('Turn left Arrive & stop');
});
