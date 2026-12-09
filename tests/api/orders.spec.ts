import { test, expect } from '../../fixtures/api';
import { expectedTotals, users, Order, ApiErrors } from '../../fixtures/test-data';

test.describe('Orders API: pricing', () => {
  const cases = [
    { name: 'UA, one item, no discount', items: [{ sku: 'MUG-01', qty: 1 }], country: 'UA', pct: 0 },
    { name: 'DE, mixed cart, SAVE10', items: [{ sku: 'TEE-02', qty: 2 }, { sku: 'CAP-04', qty: 1 }], country: 'DE', pct: 10 },
    { name: 'PL, rounding on odd cents', items: [{ sku: 'BAG-03', qty: 3 }], country: 'PL', pct: 10 },
  ];

  for (const c of cases) {
    test(`${c.name}: subtotal, discount, VAT and total match`, async ({ shop }) => {
      const token = await shop.login();
      const res = await shop.createOrder(token, { items: c.items, country: c.country, ...(c.pct ? { discountCode: 'SAVE10' } : {}) });
      expect(res.status()).toBe(201);
      const order = (await res.json()) as Order;
      expect(order).toMatchObject({ status: 'paid', ...expectedTotals(c.items, c.country, c.pct) });
      expect(order.total).toBe(order.subtotal - order.discount + order.vat);
    });
  }

  test('discount code is case-insensitive', async ({ shop }) => {
    const token = await shop.login();
    const res = await shop.createOrder(token, { items: [{ sku: 'MUG-01', qty: 2 }], country: 'UA', discountCode: 'save10' });
    expect(((await res.json()) as Order).discount).toBe(250);
  });
});

test.describe('Orders API: validation', () => {
  const bad = [
    ['empty cart', { items: [], country: 'UA' }, 'items must be a non-empty array'],
    ['unknown sku', { items: [{ sku: 'NOPE', qty: 1 }], country: 'UA' }, 'unknown sku: NOPE'],
    ['zero qty', { items: [{ sku: 'MUG-01', qty: 0 }], country: 'UA' }, 'invalid qty for MUG-01'],
    ['fractional qty', { items: [{ sku: 'MUG-01', qty: 1.5 }], country: 'UA' }, 'invalid qty for MUG-01'],
    ['unsupported country', { items: [{ sku: 'MUG-01', qty: 1 }], country: 'US' }, 'unsupported country: US'],
    ['unknown discount', { items: [{ sku: 'MUG-01', qty: 1 }], country: 'UA', discountCode: 'FREE' }, 'unknown discount code: FREE'],
  ] as const;

  for (const [title, body, message] of bad) {
    test(`rejects ${title} with 422`, async ({ shop }) => {
      const token = await shop.login();
      const res = await shop.createOrder(token, body as never);
      expect(res.status()).toBe(422);
      expect(((await res.json()) as ApiErrors).errors).toContain(message);
    });
  }

  test('rejects a request without Idempotency-Key', async ({ request, shop }) => {
    const token = await shop.login();
    const res = await request.post('/api/orders', {
      data: { items: [{ sku: 'MUG-01', qty: 1 }], country: 'UA' },
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.status()).toBe(400);
  });
});

test.describe('Orders API: retries and access', () => {
  test('a retried request with the same Idempotency-Key does not charge twice', async ({ shop }) => {
    const token = await shop.login();
    const body = { items: [{ sku: 'TEE-02', qty: 1 }], country: 'UA' };
    const first = await shop.createOrder(token, body, 'retry-1');
    const retry = await shop.createOrder(token, body, 'retry-1');
    expect(first.status()).toBe(201);
    expect(retry.status()).toBe(200);
    expect(((await retry.json()) as Order).id).toBe(((await first.json()) as Order).id);
  });

  test("a user cannot read another user's order (no IDOR)", async ({ request, shop }) => {
    const owner = await shop.login(users.demo);
    const stranger = await shop.login(users.other);
    const order = (await (await shop.createOrder(owner, { items: [{ sku: 'MUG-01', qty: 1 }], country: 'UA' })).json()) as Order;
    const res = await request.get(`/api/orders/${order.id}`, { headers: { authorization: `Bearer ${stranger}` } });
    expect(res.status()).toBe(404);
  });
});
