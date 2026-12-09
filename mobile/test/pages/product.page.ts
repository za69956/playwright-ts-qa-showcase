import { byDesc, byId, scrollToDesc } from './selectors.js';

class ProductPage {
  get title() { return byId('productTV'); }
  get price() { return byId('priceTV'); }
  get quantity() { return byId('noTV'); }

  async setQuantity(qty: number) {
    await scrollToDesc('Increase item quantity');
    for (let i = 1; i < qty; i++) await byDesc('Increase item quantity').click();
    await expect(this.quantity).toHaveText(String(qty));
  }

  async addToCart(qty = 1) {
    if (qty > 1) await this.setQuantity(qty);
    await scrollToDesc('Tap to add product to cart').click();
  }
}

export default new ProductPage();
