import catalog from '../pages/catalog.page.js';
import product from '../pages/product.page.js';
import cart from '../pages/cart.page.js';
import { restartApp } from '../pages/selectors.js';
import { cartTotal, usd } from '../data.js';

async function add(name: string, qty = 1) {
  await catalog.openProduct(name);
  await product.addToCart(qty);
  await driver.back();
  await catalog.waitForLoaded();
}

describe('Cart', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
  });

  it('badge, item count and total add up for several products and quantities', async () => {
    const lines = [
      { name: 'Sauce Labs Backpack', qty: 2 },
      { name: 'Sauce Labs Bike Light', qty: 1 },
    ];
    for (const l of lines) await add(l.name, l.qty);

    await expect(catalog.cartBadge).toHaveText('3');
    await catalog.openCart();
    await expect(cart.itemCount).toHaveText('3 Items');
    await expect(cart.total).toHaveText(usd(cartTotal(lines))); // 2 x 29.99 + 9.99 = 69.97
    expect((await cart.productTitles()).sort()).toEqual(lines.map((l) => l.name).sort());
  });

  it('removing a product updates the count and the total', async () => {
    await add('Sauce Labs Backpack');
    await add('Sauce Labs Bike Light');
    await catalog.openCart();
    await expect(cart.total).toHaveText(usd(cartTotal([{ name: 'Sauce Labs Backpack', qty: 1 }, { name: 'Sauce Labs Bike Light', qty: 1 }])));

    const [first] = await cart.productTitles();
    await cart.removeFirst();
    const left = first === 'Sauce Labs Backpack' ? 'Sauce Labs Bike Light' : 'Sauce Labs Backpack';
    await expect(cart.itemCount).toHaveText('1 Items');
    await expect(cart.total).toHaveText(usd(cartTotal([{ name: left, qty: 1 }])));
  });

  it('removing the last product shows the empty cart with a way back to shopping', async () => {
    await add('Sauce Labs Onesie');
    await catalog.openCart();
    await cart.removeFirst();
    await expect(cart.emptyTitle).toBeDisplayed();
    await cart.goShopping.click();
    await catalog.waitForLoaded();
  });

  it('the cart survives the app going to the background', async () => {
    await add('Sauce Labs Backpack');
    await driver.execute('mobile: backgroundApp', { seconds: 3 });
    await expect(catalog.cartBadge).toHaveText('1');
  });
});
