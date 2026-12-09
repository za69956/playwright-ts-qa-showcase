import catalog, { SORT } from '../pages/catalog.page.js';
import product from '../pages/product.page.js';
import cart from '../pages/cart.page.js';
import { restartApp } from '../pages/selectors.js';
import { cartTotal, usd } from '../data.js';

/** Adds the first product of the catalog (in the current sort order) and returns to the catalog. */
async function addFirst(qty = 1) {
  const name = await catalog.openCard(1);
  await product.addToCart(qty);
  await catalog.goTo();
  return { name, qty };
}

describe('Cart', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  it('badge, item count and total add up for two products and quantities', async () => {
    const lines = [await addFirst(2)];
    await catalog.sortBy(SORT.priceAsc);
    lines.push(await addFirst(1));

    await expect(catalog.cartBadge).toHaveText('3');
    await catalog.openCart();
    await expect(cart.itemCount).toHaveText('3 Items');
    await expect(cart.total).toHaveText(usd(cartTotal(lines))); // e.g. 2 x 29.99 + 7.99 = 67.97
    expect((await cart.productTitles()).sort()).toEqual(lines.map((l) => l.name).sort());
  });

  it('removing a product updates the count and the total', async () => {
    const lines = [await addFirst()];
    await catalog.sortBy(SORT.priceAsc);
    lines.push(await addFirst());
    await catalog.openCart();
    await expect(cart.total).toHaveText(usd(cartTotal(lines)));

    const [first] = await cart.productTitles();
    await cart.removeFirst();
    const left = lines.filter((l) => l.name !== first);
    await expect(cart.itemCount).toHaveText('1 Items');
    await expect(cart.total).toHaveText(usd(cartTotal(left)));
  });

  it('removing the last product shows the empty cart with a way back to shopping', async () => {
    await addFirst();
    await catalog.openCart();
    await cart.removeFirst();
    await expect(cart.emptyTitle).toBeDisplayed();
    await cart.goShopping.click();
    await catalog.waitForLoaded();
  });

  it('the cart survives the app going to the background', async () => {
    await addFirst();
    await driver.execute('mobile: backgroundApp', { seconds: 3 });
    await expect(catalog.cartBadge).toHaveText('1');
  });
});
