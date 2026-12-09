import { PKG, byDesc, byId, allById, scrollToText } from './selectors.js';

export const SORT = {
  priceAsc: 'Ascending order by price',
  priceDesc: 'Descending order by price',
  nameAsc: 'Ascending order by name',
  nameDesc: 'Descending order by name',
} as const;

class CatalogPage {
  get title() { return byId('productTV'); }
  get cartBadge() { return byId('cartTV'); }

  async waitForLoaded() {
    await this.title.waitForDisplayed({ timeout: 60_000 });
    await expect(this.title).toHaveText('Products');
  }

  /**
   * Opens the product card at a position in the grid (1-based) by tapping its image, the only
   * tappable part of a card, and returns the product name shown on the details page.
   * Only some positions are safe: the 2nd card crashes the app (BUGS.md MOBILE-02).
   */
  async openCard(position = 1): Promise<string> {
    await $(`(//*[@resource-id="${PKG}:id/productIV"])[${position}]`).click();
    const title = byId('productTV');
    await title.waitUntil(async () => (await title.getText()) !== 'Products', { timeoutMsg: 'product details did not open' });
    return title.getText();
  }

  async firstCardTitle(): Promise<string> {
    return $(`(//*[@resource-id="${PKG}:id/titleTV"])[1]`).getText();
  }

  /** Price texts of the product cards currently on screen, top to bottom, e.g. ["$ 7.99", ...]. */
  async visiblePrices(): Promise<string[]> {
    const els = await allById('priceTV').getElements();
    const out: string[] = [];
    for (const el of els) out.push(await el.getText());
    return out;
  }

  async sortBy(option: (typeof SORT)[keyof typeof SORT]) {
    await byDesc('Shows current sorting order and displays available sorting options').click();
    await byDesc(option).click();
  }

  async openCart() {
    await byDesc('View cart').click();
  }

  async openMenu() {
    await byDesc('View menu').click();
  }

  /** Back to the catalog through the side menu (system Back on a product page closes the app: BUGS.md MOBILE-01). */
  async goTo() {
    await this.openMenu();
    await scrollToText('Catalog').click();
    await this.waitForLoaded();
  }
}

export default new CatalogPage();
