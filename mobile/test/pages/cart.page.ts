import { byDesc, byId, allById, byText } from './selectors.js';

class CartPage {
  get itemCount() { return byId('itemsTV'); }
  get total() { return byId('totalPriceTV'); }
  get emptyTitle() { return byText('No Items'); }
  get goShopping() { return byId('shoppingBt'); }

  async productTitles(): Promise<string[]> {
    const els = await allById('titleTV').getElements();
    const out: string[] = [];
    for (const el of els) out.push(await el.getText());
    return out;
  }

  /** Removes the first product row in the cart. */
  async removeFirst() {
    await byDesc('Removes product from cart').click();
  }
}

export default new CartPage();
