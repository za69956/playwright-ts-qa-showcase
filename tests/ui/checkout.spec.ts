import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { ShopPage } from '../../pages/ShopPage';
import { ConfirmationPage } from '../../pages/ConfirmationPage';
import { users, expectedTotals, eur } from '../../fixtures/test-data';

test.beforeEach(async ({ request, page }) => {
  await request.post('/api/test/reset');
  const login = new LoginPage(page);
  await login.open();
  await login.signIn(users.demo.email, users.demo.password);
  await new ShopPage(page).expectLoaded(users.demo.name);
});

test('checkout: the amount on the confirmation page matches the cart summary and the API', async ({ page }) => {
  const shop = new ShopPage(page);
  await shop.add('Cotton T-shirt', 2);
  await shop.add('Baseball cap');
  await shop.country.selectOption('DE');
  await shop.applyDiscount('SAVE10');

  const expected = expectedTotals([{ sku: 'TEE-02', qty: 2 }, { sku: 'CAP-04', qty: 1 }], 'DE', 10);
  await expect(shop.cartLine('TEE-02')).toContainText('x2');
  await expect(shop.summary('subtotal')).toHaveText(eur(expected.subtotal));
  await expect(shop.summary('discount')).toHaveText(eur(expected.discount));
  await expect(shop.summary('vat')).toHaveText(eur(expected.vat));
  await expect(shop.summary('total')).toHaveText(eur(expected.total));

  const [orderResponse] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/orders') && r.request().method() === 'POST'),
    shop.placeOrder.click(),
  ]);
  expect(orderResponse.status()).toBe(201);
  const orderId = await new ConfirmationPage(page).expectPaid(eur(expected.total));
  expect(((await orderResponse.json()) as { id: string }).id).toBe(orderId);
});

test('changing the country re-prices VAT without reloading', async ({ page }) => {
  const shop = new ShopPage(page);
  await shop.add('Ceramic mug');
  for (const country of ['UA', 'DE', 'PL'] as const) {
    await shop.country.selectOption(country);
    await expect(shop.summary('total')).toHaveText(eur(expectedTotals([{ sku: 'MUG-01', qty: 1 }], country).total));
  }
});

test('an unknown discount code shows an error and blocks the order', async ({ page }) => {
  const shop = new ShopPage(page);
  await shop.add('Canvas tote bag');
  await shop.applyDiscount('FREE100');
  await expect(shop.quoteError).toHaveText('unknown discount code: FREE100');
  await expect(shop.placeOrder).toBeDisabled();
});

test('the order button stays disabled while the cart is empty', async ({ page }) => {
  await expect(new ShopPage(page).placeOrder).toBeDisabled();
});
