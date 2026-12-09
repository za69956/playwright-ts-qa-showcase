import { test, expect } from '../../fixtures/api';
import { users } from '../../fixtures/test-data';

test.describe('Auth API', () => {
  test('valid credentials return a token', async ({ shop }) => {
    const token = await shop.login();
    expect(token).toMatch(/^[a-f0-9]{32}$/);
  });

  for (const [title, data] of [
    ['wrong password', { email: users.demo.email, password: 'nope' }],
    ['unknown email', { email: 'ghost@shop.test', password: 'demo123' }],
    ['empty body', {}],
  ] as const) {
    test(`login rejects ${title} with 401`, async ({ request, shop }) => {
      void shop; // resets app state
      const res = await request.post('/api/login', { data });
      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ error: 'invalid email or password' });
    });
  }

  test('order endpoints require a bearer token', async ({ request, shop }) => {
    void shop;
    const res = await request.post('/api/orders', { data: {}, headers: { 'idempotency-key': 'k1' } });
    expect(res.status()).toBe(401);
  });
});
