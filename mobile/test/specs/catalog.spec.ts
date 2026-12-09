import catalog, { SORT } from '../pages/catalog.page.js';
import product from '../pages/product.page.js';
import { PKG, restartApp } from '../pages/selectors.js';
import { PRICES, priceOf, usd } from '../data.js';

describe('Catalog', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  it('product details show the same name and price as the catalog card', async () => {
    const cardTitle = await catalog.firstCardTitle();
    const name = await catalog.openCard(1);
    expect(name).toBe(cardTitle);
    await expect(product.price).toHaveText(usd(priceOf(name)));
  });

  it('sorting by price ascending puts the cheapest product first', async () => {
    await catalog.sortBy(SORT.priceAsc);
    const prices = await catalog.visiblePrices();
    expect(prices[0]).toBe(usd(Math.min(...Object.values(PRICES))));
  });

  it('sorting by price descending puts the most expensive product first', async () => {
    await catalog.sortBy(SORT.priceDesc);
    const prices = await catalog.visiblePrices();
    expect(prices[0]).toBe(usd(Math.max(...Object.values(PRICES))));
  });
});

// Open defect: this test asserts the current wrong behaviour, so they turn red once the bug is
// fixed (then flip the assertion). Details in BUGS.md.
describe('Known defects (open)', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  it('MOBILE-02: tapping the second product card crashes the app', async () => {
    await $(`(//*[@resource-id="${PKG}:id/productIV"])[2]`).click();
    await driver.pause(2000);
    // 4 = running in foreground. After the crash the app is gone and the launcher is on screen.
    expect(await driver.queryAppState(PKG)).not.toBe(4);
  });
});
