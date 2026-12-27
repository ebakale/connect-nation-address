import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { signInAs, signedOut } from './helpers/fakeSession';
import { fakeGoogle } from './helpers/fakeGoogle';

/**
 * Smoke tests for maps and directions, which open inside ConEG (src/hooks/useMapWindow.ts).
 * Only the route screen can hand over to the phone's navigation app.
 */

const HERE = { latitude: 3.75, longitude: 8.78 };

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(HERE);
  await context.route(/www\.google\.com\/maps/, (route) => route.fulfill({ status: 200, body: 'outside' }));
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
});

const outside = (page: Page) => {
  const opened: string[] = [];
  page.context().on('page', (p) => opened.push(p.url()));
  return opened;
};

// Beside the list on a wide screen, over the page on a phone
for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) test(`a dispatcher sees the way to an incident, which stays open behind it (${size.width} wide)`, async ({ page }) => {
  await page.setViewportSize(size);
  await signInAs(page, ['police_dispatcher'], { emergency_incidents: [{
    id: 'inc-1', incident_number: 'INC-0001', emergency_type: 'medical', priority_level: 2, status: 'reported', reported_at: '2026-12-01T10:00:00Z',
    city: 'Malabo', incident_message: 'Help', location_latitude: 3.752, location_longitude: 8.774,
  }] }, { scopes: { police_dispatcher: [{ scope_type: 'city', scope_value: 'Malabo' }] } });
  await fakeGoogle(page);
  const opened = outside(page);
  await page.goto('/police?view=incidents&incident=inc-1');
  await page.getByRole('dialog').getByRole('button', { name: 'Navigate' }).first().click();

  const route = page.getByTestId('route-window');
  await expect(route).toContainText('To: INC-0001');
  await expect(route).toContainText('2.3 km');
  await expect(route).toContainText('Turn left');
  expect(await page.evaluate(() => (window as unknown as { routeAsked: object }).routeAsked)).toMatchObject({
    origin: { lat: 3.75, lng: 8.78 }, destination: { lat: 3.752, lng: 8.774 }, travelMode: 'DRIVING' });
  expect(opened).toEqual([]);

  // Spoken guidance is one press away, for everyone
  const app = page.waitForEvent('popup');
  await route.getByRole('button', { name: 'Open in navigation app' }).click();
  expect((await app).url()).toContain('destination=3.752,8.774');

  await route.getByRole('button', { name: 'Close' }).click();
  await expect(route).toHaveCount(0);
  await expect(page.getByRole('dialog')).toContainText('INC-0001');
});

test('someone signed out sees a found address on the map, then the way there', async ({ page }) => {
  await signedOut(page);
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [{
    uac: 'GQ-BN-MAL-001A23-PB', street: 'Calle A', city: 'Malabo', region: 'Bioko Norte', country: 'Equatorial Guinea', latitude: 3.752, longitude: 8.774,
    addressType: 'commercial', verified: true, completenessScore: 90 }], totalCount: 1, searchMetadata: { query: 'x', searchType: 'text', executionTime: 1 } }) }));
  await fakeGoogle(page);
  const opened = outside(page);
  await page.goto('/search');
  await page.getByRole('textbox').first().fill('Calle A');
  await page.getByRole('textbox').first().press('Enter');
  await page.getByRole('button', { name: /Calle A.*GQ-BN-MAL-001A23-PB/ }).click();
  await page.getByRole('button', { name: 'View on map' }).first().click();
  const place = page.getByTestId('place-window');
  await expect(place).toContainText('GQ-BN-MAL-001A23-PB');
  await expect(place.getByTestId('place-map-google')).toHaveAttribute('data-drawn', 'yes');
  await place.getByRole('button', { name: 'Directions' }).click();
  await expect(page.getByTestId('route-window')).toContainText('2.3 km');
  expect(opened).toEqual([]);
});

test('no other part of the app opens an outside map', () => {
  // The navigation app button, links in shared messages, and exports for other tools
  const allowed = ['lib/NavigationService.ts', 'components/EnhancedAddressDetailModal.tsx', 'components/AddressExporter.tsx'];
  const src = resolve(process.cwd(), process.cwd().endsWith('tests') ? '../src' : 'src');
  const found = (readdirSync(src, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && /google\.com\/maps\b|maps\.google\.com|maps\.apple\.com|maps:\/\/|google\.navigation|geo:\$/.test(readFileSync(join(src, f), 'utf8')));
  expect(found.sort()).toEqual(allowed.sort());
});
