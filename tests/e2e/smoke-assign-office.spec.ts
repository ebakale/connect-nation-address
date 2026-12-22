import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for orders without a post office: the filter that finds them and
 * the supervisor's bulk action (src/components/postal/AssignOfficeBar.tsx).
 * All answers are faked.
 */

const now = '2026-12-01T10:00:00Z';
const office = (id: string, code: string, name: string) => ({ id, code, name, city: name, region: 'Bioko Norte', active: true });
const offices = [office('office-mal', 'MAL', 'Malabo Central'), office('office-bat', 'BAT', 'Bata Central')];
const newOrder = (n: number, uac: string, officeId: string | null = null) => ({
  id: `order-${n}`, order_number: `ORD-000${n}`, status: 'delivered', priority_level: 3,
  sender_name: 'Sender', recipient_name: 'Ana Nsue', recipient_address_uac: uac, delivery_office_id: officeId,
  package_type: 'parcel', postage_paid_by: 'sender', created_at: now, updated_at: now, delivery_assignments: [], counter_payments: [],
});
const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

/** A small stand-in for the orders table; returns the updates it was sent */
const openOrders = async (page: Page, role: string) => {
  const orders = [newOrder(1, 'UAC-MALABO'), newOrder(2, 'UAC-NOWHERE'), newOrder(3, 'UAC-MALABO', 'office-bat')];
  const updates: { ids: string; onlyWithoutOffice: boolean; office: string }[] = [];
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
  await signInAs(page, [role], { post_offices: offices });
  await page.route('**/rest/v1/rpc/post_office_for_address', (route) =>
    route.fulfill(json(route.request().postDataJSON().p_uac === 'UAC-MALABO' ? 'office-mal' : null)));
  await page.route('**/rest/v1/delivery_orders*', (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (route.request().method() === 'PATCH') {
      const ids = params.get('id') ?? '';
      const officeId = route.request().postDataJSON().delivery_office_id;
      updates.push({ ids, onlyWithoutOffice: params.get('delivery_office_id') === 'is.null', office: officeId });
      const changed = orders.filter((o) => ids.includes(o.id) && !o.delivery_office_id);
      changed.forEach((o) => { o.delivery_office_id = officeId; });
      return route.fulfill(json(changed.map(({ id }) => ({ id }))));
    }
    const none = (params.get('or') ?? '').includes('delivery_office_id.is.null');
    const status = params.get('status')?.replace('eq.', '');
    return route.fulfill(json(orders.filter((o) => (!none || !o.delivery_office_id) && (!status || o.status === status))));
  });
  await page.goto('/postal?tab=overview');
  await page.getByRole('combobox', { name: 'Post office', exact: true }).click();
  await page.getByRole('option', { name: 'No post office' }).click();
  await expect(page.getByText('ORD-0001')).toBeVisible();
  await expect(page.getByText('ORD-0003')).toHaveCount(0);
  return updates;
};

test.describe('Smoke: orders without a post office', () => {
  test('a supervisor assigns them by address, then the rest by hand', async ({ page }) => {
    const updates = await openOrders(page, 'postal_supervisor');
    const assign = page.getByRole('button', { name: /Assign post office/ });
    await expect(assign).toBeDisabled();

    await page.getByRole('checkbox', { name: 'Select all' }).click();
    await assign.click();
    await expect(page.getByText('1 order now has a post office')).toBeVisible();
    await expect(page.getByText(/No post office serves the address of 1 order/)).toBeVisible();
    await expect(page.getByText('ORD-0001')).toHaveCount(0);
    expect(updates).toEqual([{ ids: 'in.(order-1)', onlyWithoutOffice: true, office: 'office-mal' }]);

    await page.getByRole('checkbox', { name: 'ORD-0002' }).click();
    await page.getByRole('combobox', { name: 'Delivered by' }).click();
    await page.getByRole('option', { name: 'Bata Central' }).click();
    await assign.click();
    await expect(page.getByText('Every order here has a post office')).toBeVisible();
    expect(updates[1]).toEqual({ ids: 'in.(order-2)', onlyWithoutOffice: true, office: 'office-bat' });
  });

  test('a clerk can find them but not assign them in bulk', async ({ page }) => {
    await openOrders(page, 'postal_clerk');
    await expect(page.getByRole('button', { name: /Assign post office/ })).toHaveCount(0);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  });

  test('a refusal by the database is shown', async ({ page }) => {
    await openOrders(page, 'postal_supervisor');
    await page.route('**/rest/v1/rpc/post_office_for_address', (route) =>
      route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'Not allowed here' }) }));
    await page.getByRole('checkbox', { name: 'ORD-0001' }).click();
    await page.getByRole('button', { name: /Assign post office/ }).click();
    await expect(page.getByText("Couldn't assign the post office")).toBeVisible();
    await expect(page.getByText('Not allowed here')).toBeVisible();
  });
});
