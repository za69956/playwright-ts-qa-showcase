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

// Open defects: these tests assert the current wrong behaviour, so they turn red once the bug is
// fixed (then flip the assertion). Details in BUGS.md.
describe('Known defects (open)', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  it('MOBILE-01: system Back on a product page closes the app instead of returning to the catalog', async () => {
    await catalog.openCard(1);
    await driver.back();
    await driver.pause(1500);
    const state = await driver.queryAppState(PKG); // 4 = running in foreground
    expect(state).not.toBe(4);
  });

  it('MOBILE-02: tapping the second product card crashes the app', async () => {
    await $(`(//*[@resource-id="${PKG}:id/productIV"])[2]`).click();
    await expect($('android=new UiSelector().textContains("keeps stopping")')).toBeDisplayed();
  });
});
