import { test as base, expect, APIRequestContext } from '@playwright/test';
import { randomUUID } from 'crypto';
import { users, Item } from './test-data';

export type ShopApi = {
  login(user?: { email: string; password: string }): Promise<string>;
  createOrder(token: string, body: { items: Item[]; country: string; discountCode?: string }, key?: string): ReturnType<APIRequestContext['post']>;
};

export const test = base.extend<{ shop: ShopApi }>({
  shop: async ({ request }, use) => {
    await request.post('/api/test/reset');
    await use({
      async login(user = users.demo) {
        const res = await request.post('/api/login', { data: user });
        expect(res.status(), 'login should succeed').toBe(200);
        return (await res.json()).token as string;
      },
      createOrder(token, body, key = randomUUID()) {
        return request.post('/api/orders', {
          data: body,
          headers: { authorization: `Bearer ${token}`, 'idempotency-key': key },
        });
      },
    });
  },
});

export { expect };
