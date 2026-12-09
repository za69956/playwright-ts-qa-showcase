import catalog, { SORT } from '../pages/catalog.page.js';
import product from '../pages/product.page.js';
import { restartApp } from '../pages/selectors.js';
import { PRICES, usd } from '../data.js';

describe('Catalog', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  for (const name of ['Sauce Labs Backpack', 'Sauce Labs Bike Light']) it(`product details for "${name}" show the catalog name and price`, async () => {
    await catalog.openProduct(name);
    await expect(product.title).toHaveText(name);
    await expect(product.price).toHaveText(usd(PRICES[name]));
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
