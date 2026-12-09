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

  /** Only the product image is tappable on a card, so find the card by its title and tap its image. */
  async openProduct(name: string) {
    await scrollToText(name).waitForDisplayed();
    await driver.pause(800); // let the list settle after the scroll fling, or the tap lands on another card
    await $(`//*[@text="${name}"]/../*[@resource-id="${PKG}:id/productIV"]`).click();
    await expect(byId('productTV')).toHaveText(name);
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

  /** Back to the catalog through the side menu (system Back on a product page closes the app, see BUGS.md MOBILE-01). */
  async goTo() {
    await this.openMenu();
    await scrollToText('Catalog').click();
    await this.waitForLoaded();
  }
}

export default new CatalogPage();
