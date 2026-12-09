import { test, expect, ShopApi } from '../../fixtures/api';
import { Order } from '../../fixtures/test-data';

async function paidOrder(shop: ShopApi) {
  const token = await shop.login();
  const res = await shop.createOrder(token, { items: [{ sku: 'MUG-01', qty: 2 }], country: 'UA' }); // total 3000
  return { token, order: (await res.json()) as Order };
}

test.describe('Refunds API', () => {
  test('partial refund keeps the order partially refunded', async ({ request, shop }) => {
    const { token, order } = await paidOrder(shop);
    const res = await request.post(`/api/orders/${order.id}/refunds`, { data: { amount: 1000 }, headers: { authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(201);
    expect(await res.json()).toMatchObject({ refunded: 1000, status: 'partially_refunded' });
  });

  test('refunding the full remaining balance closes the order', async ({ request, shop }) => {
    const { token, order } = await paidOrder(shop);
    const headers = { authorization: `Bearer ${token}` };
    await request.post(`/api/orders/${order.id}/refunds`, { data: { amount: 1000 }, headers });
    const res = await request.post(`/api/orders/${order.id}/refunds`, { data: { amount: order.total - 1000 }, headers });
    expect(await res.json()).toMatchObject({ refunded: order.total, status: 'refunded' });
  });

  for (const amount of [0, -100, 10.5]) {
    test(`rejects refund amount ${amount} with 422`, async ({ request, shop }) => {
      const { token, order } = await paidOrder(shop);
      const res = await request.post(`/api/orders/${order.id}/refunds`, { data: { amount }, headers: { authorization: `Bearer ${token}` } });
      expect(res.status()).toBe(422);
    });
  }

  // Known defect, documented in BUGS.md. test.fail() keeps CI green while the bug is open
  // and turns red as a reminder once the fix lands, so the marker can be removed.
  test('BUG-01: refund above the remaining balance must be rejected', async ({ request, shop }) => {
    test.fail(true, 'BUG-01: API accepts refunds larger than the amount paid');
    const { token, order } = await paidOrder(shop);
    const res = await request.post(`/api/orders/${order.id}/refunds`, { data: { amount: order.total + 1 }, headers: { authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(422);
  });
});
