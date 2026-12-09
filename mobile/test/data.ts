// Expected values come from the app's product seed, kept here as an independent oracle.
export const PRICES: Record<string, number> = {
  'Sauce Labs Backpack': 29.99,
  'Sauce Labs Bike Light': 9.99,
  'Sauce Labs Bolt T-Shirt': 15.99,
  'Sauce Labs Fleece Jacket': 49.99,
  'Sauce Labs Onesie': 7.99,
  'Test.allTheThings() T-Shirt': 15.99,
};

/** Formats a price the way the app shows it: "$ 29.99". */
export const usd = (n: number) => `$ ${n.toFixed(2)}`;

export const cartTotal = (lines: { name: string; qty: number }[]) =>
  lines.reduce((s, l) => s + Math.round(priceOf(l.name) * 100) * l.qty, 0) / 100;

export const USERS = {
  valid: { name: 'bod@example.com', pass: '10203040' },
  locked: { name: 'alice@example.com', pass: '10203040' },
};

/** Price of a catalog item; colour variants like "Sauce Labs Backpack (red)" cost the same as the base product. */
export const priceOf = (title: string) => {
  const base = title.replace(/ \([^)]*\)$/, '');
  if (!(base in PRICES)) throw new Error(`no expected price for "${title}"`);
  return PRICES[base];
};
