import { test, expect, ShopApi } from '../../fixtures/api';
import { users, Order } from '../../fixtures/test-data';

// Security checks mapped to the OWASP API Security Top 10 (2023).
// Each describe block names the category it covers.

async function ordersOfTwoUsers(shop: ShopApi) {
  const owner = await shop.login(users.demo);
  const intruder = await shop.login(users.other);
  const res = await shop.createOrder(owner, { items: [{ sku: 'MUG-01', qty: 2 }], country: 'UA' });
  return { owner, intruder, order: (await res.json()) as Order };
}

test.describe('API1 Broken Object Level Authorization', () => {
  test("another user cannot refund someone else's order", async ({ request, shop }) => {
    const { owner, intruder, order } = await ordersOfTwoUsers(shop);
    const res = await request.post(`/api/orders/${order.id}/refunds`, {
      data: { amount: 100 },
      headers: { authorization: `Bearer ${intruder}` },
    });
    expect(res.status()).toBe(404);

    const check = await request.get(`/api/orders/${order.id}`, { headers: { authorization: `Bearer ${owner}` } });
    expect((await check.json()) as Order).toMatchObject({ refunded: 0, status: 'paid' });
  });

  test('a foreign order and a missing order look the same (no existence leak)', async ({ request, shop }) => {
    const { intruder, order } = await ordersOfTwoUsers(shop);
    const headers = { authorization: `Bearer ${intruder}` };
    const foreign = await request.get(`/api/orders/${order.id}`, { headers });
    const missing = await request.get('/api/orders/ORD-999999', { headers });
    expect(foreign.status()).toBe(missing.status());
    expect(await foreign.json()).toEqual(await missing.json());
  });
});

test.describe('API2 Broken Authentication', () => {
  for (const [title, value] of [
    ['a forged token', 'Bearer 0123456789abcdef0123456789abcdef'],
    ['a token without the Bearer prefix', 'TOKEN'],
    ['an empty bearer value', 'Bearer '],
  ] as const) {
    test(`rejects ${title} with 401`, async ({ request, shop }) => {
      await shop.login();
      const res = await request.get('/api/orders/ORD-1001', { headers: { authorization: value } });
      expect(res.status()).toBe(401);
    });
  }

  test('login error does not reveal whether the email exists', async ({ request, shop }) => {
    void shop; // resets state
    const wrongPassword = await request.post('/api/login', { data: { email: users.demo.email, password: 'nope' } });
    const unknownEmail = await request.post('/api/login', { data: { email: 'nobody@shop.test', password: 'nope' } });
    expect(wrongPassword.status()).toBe(401);
    expect(unknownEmail.status()).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
  });

  test('BUG-02: repeated failed logins must be throttled', async ({ request, shop }) => {
    test.fail(true, 'BUG-02: no rate limit on /api/login, passwords can be brute-forced');
    void shop;
    const statuses: number[] = [];
    for (let i = 0; i < 20; i++) {
      const res = await request.post('/api/login', { data: { email: users.demo.email, password: `guess-${i}` } });
      statuses.push(res.status());
    }
    expect(statuses, 'expected 429 after several failed attempts').toContain(429);
  });
});

test.describe('API3 Broken Object Property Level Authorization (mass assignment)', () => {
  test('client-sent owner, status and amounts are ignored when creating an order', async ({ shop }) => {
    const token = await shop.login();
    const res = await shop.createOrder(token, {
      items: [{ sku: 'TEE-02', qty: 1 }],
      country: 'DE',
      // fields a client must not control
      ...({ userId: 'u2', status: 'refunded', total: 1, refunded: 99999, id: 'ORD-1' } as object),
    });
    expect(res.status()).toBe(201);
    const order = (await res.json()) as Order & { userId: string };
    expect(order.userId).toBe('u1');
    expect(order.status).toBe('paid');
    expect(order.refunded).toBe(0);
    expect(order.total).toBe(2974); // 24.99 + 19% VAT, computed by the server
    expect(order.id).not.toBe('ORD-1');
  });
});

test.describe('API4 Unrestricted Resource Consumption', () => {
  test('an oversized JSON body is refused with 413', async ({ request, shop }) => {
    void shop;
    const res = await request.post('/api/quote', {
      headers: { 'content-type': 'application/json' },
      data: Buffer.from(JSON.stringify({ items: [], country: 'UA', note: 'a'.repeat(200_000) })),
    });
    expect(res.status()).toBe(413);
  });

  test('quantity per line is capped', async ({ request, shop }) => {
    void shop;
    const res = await request.post('/api/quote', { data: { items: [{ sku: 'MUG-01', qty: 1_000_000 }], country: 'UA' } });
    expect(res.status()).toBe(422);
  });
});

test.describe('API8 Security Misconfiguration', () => {
  test('injection-style input is treated as plain data', async ({ request, shop }) => {
    void shop;
    for (const sku of ["' OR '1'='1", '<script>alert(1)</script>', '../../etc/passwd']) {
      const res = await request.post('/api/quote', { data: { items: [{ sku, qty: 1 }], country: 'UA' } });
      expect(res.status(), sku).toBe(422);
    }
  });

  test('BUG-03: malformed JSON must not return a stack trace', async ({ request, shop }) => {
    test.fail(true, 'BUG-03: default Express error page leaks stack trace and server paths');
    void shop;
    const res = await request.post('/api/quote', { headers: { 'content-type': 'application/json' }, data: Buffer.from('{bad') });
    expect(res.status()).toBe(400);
    const body = await res.text();
    expect(body).not.toContain('node_modules');
    expect(body).not.toMatch(/at \w+ \(/);
  });

  test('BUG-04: responses must not advertise the server framework', async ({ request, shop }) => {
    test.fail(true, 'BUG-04: X-Powered-By: Express header is sent');
    void shop;
    const res = await request.get('/api/products');
    expect(res.headers()['x-powered-by']).toBeUndefined();
  });
});
