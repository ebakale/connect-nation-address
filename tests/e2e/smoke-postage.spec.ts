import { test, expect, type Page } from '@playwright/test';
import { signInAs } from './helpers/fakeSession';

/**
 * Smoke tests for a payment the database refuses: the counter must see why
 * (src/components/postal/CounterPaymentDialog.tsx). All answers are faked.
 */

const now = '2026-12-01T10:00:00Z';
const order = {
  id: 'order-1', order_number: 'ORD-0001', status: 'pending_intake', priority_level: 3,
  sender_name: 'Central Post Office', recipient_name: 'Ana Nsue', recipient_address_uac: 'GQ-BN-MAL-000001',
  package_type: 'parcel', postage_paid_by: 'sender', created_at: now, updated_at: now, delivery_assignments: [],
};

const takePostageRefused = async (page: Page, message: string) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
  await signInAs(page, ['postal_clerk'], { delivery_orders: [order] });
  await page.route('**/rest/v1/rpc/postage_price', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '1500' }));
  await page.route('**/rest/v1/rpc/take_postage', (route) =>
    route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message, details: null, hint: null }) }));
  await page.route('**/rest/v1/counter_payments*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('/postal?tab=overview&order=order-1');
  await page.getByTestId('take-postage').click();
  await page.getByRole('button', { name: 'Take payment' }).click();
  await expect(page.getByText("Couldn't record the payment")).toBeVisible();
};

test.describe('Smoke: postage refused', () => {
  test('the reason is shown', async ({ page }) => {
    await takePostageRefused(page, 'The postage for this order has already been taken');
    await expect(page.getByText('The postage for this order has already been taken')).toBeVisible();
  });

  test('an order without a post office says who can fix it', async ({ page }) => {
    await takePostageRefused(page, 'The order has no post office to issue the receipt from');
    await expect(page.getByText(/A postal supervisor places staff/)).toBeVisible();
  });
});

test('once the postage is taken, the list stops saying it is unpaid', async ({ page }) => {
  const receipt = {
    id: 'pay-1', receipt_number: 'MAL-2026-000001', kind: 'postage', order_id: 'order-1', price: 1500, amount: 1500,
    currency: 'XAF', method: 'cash', payer_name: 'Central Post Office', received_at: now, voided_at: null,
  };
  const other = { ...order, id: 'order-2', order_number: 'ORD-0002' };
  let paid = false;
  const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, ['postal_clerk'], {});
  await page.route('**/rest/v1/delivery_orders*', (route) =>
    route.fulfill(json([{ ...order, counter_payments: paid ? [receipt] : [] }, { ...other, counter_payments: [] }])));
  await page.route('**/rest/v1/counter_payments*', (route) => route.fulfill(json(paid ? [receipt] : [])));
  await page.route('**/rest/v1/rpc/postage_price', (route) => route.fulfill(json(1500)));
  await page.route('**/rest/v1/rpc/take_postage', (route) => { paid = true; return route.fulfill(json(receipt)); });

  await page.goto('/postal?tab=overview&order=order-1');
  const unpaidInList = page.locator('#order-order-1').getByText('Postage unpaid');
  await expect(unpaidInList).toBeVisible();
  await page.getByTestId('take-postage').click();
  await page.getByRole('button', { name: 'Take payment' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toContainText('MAL-2026-000001');
  await expect(unpaidInList).toHaveCount(0);
  // The other order still owes its postage
  await expect(page.locator('#order-order-2').getByText('Postage unpaid')).toBeVisible();
});

test('closing the new order window loads the list again', async ({ page }) => {
  let added = false;
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
    window.localStorage.setItem('onboarding_completed_00000000-0000-4000-8000-000000000001', 'true');
  });
  await signInAs(page, ['postal_clerk'], {});
  await page.route('**/rest/v1/delivery_orders*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(added ? [order] : []) }));
  await page.goto('/postal?tab=overview');
  await page.getByRole('button', { name: 'New Delivery Order' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.waitForLoadState('networkidle');
  added = true;
  await page.keyboard.press('Escape');
  await expect(page.getByText('ORD-0001')).toBeVisible();
});
