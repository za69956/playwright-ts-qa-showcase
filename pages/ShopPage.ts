import { Page, Locator, expect } from '@playwright/test';

export class ShopPage {
  readonly country: Locator;
  readonly discount: Locator;
  readonly placeOrder: Locator;
  readonly quoteError: Locator;

  constructor(private readonly page: Page) {
    this.country = page.getByLabel('Billing country');
    this.discount = page.getByLabel('Discount code');
    this.placeOrder = page.getByRole('button', { name: 'Place order' });
    this.quoteError = page.locator('#quote-error');
  }

  async expectLoaded(userName: string) {
    await expect(this.page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(this.page.getByTestId('user-name')).toHaveText(userName);
  }

  async add(productName: string, times = 1) {
    for (let i = 0; i < times; i++) {
      await this.page.getByRole('button', { name: `Add ${productName} to cart` }).click();
    }
  }

  async applyDiscount(code: string) {
    await this.discount.fill(code);
    await this.discount.press('Tab'); // the field re-prices on change
  }

  summary(field: 'subtotal' | 'discount' | 'vat' | 'total') {
    return this.page.getByTestId(field);
  }

  cartLine(sku: string) {
    return this.page.getByTestId(`cart-line-${sku}`);
  }
}
