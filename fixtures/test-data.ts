// Fictional test users and expected prices (cents). Mirrors the demo app's seed data.
export const users = {
  demo: { email: 'demo@shop.test', password: 'demo123', name: 'Demo Buyer' },
  other: { email: 'other@shop.test', password: 'other123', name: 'Other Buyer' },
} as const;

export type Item = { sku: string; qty: number };

/** Independent oracle: the tests compute the expected money values themselves. */
export const PRICES: Record<string, number> = { 'MUG-01': 1250, 'TEE-02': 2499, 'BAG-03': 1899, 'CAP-04': 1575 };
export const VAT: Record<string, number> = { UA: 20, DE: 19, PL: 23 };

export function expectedTotals(items: Item[], country: string, discountPct = 0) {
  const subtotal = items.reduce((s, i) => s + PRICES[i.sku] * i.qty, 0);
  const discount = Math.round((subtotal * discountPct) / 100);
  const vat = Math.round(((subtotal - discount) * VAT[country]) / 100);
  return { subtotal, discount, vat, total: subtotal - discount + vat };
}

export const eur = (cents: number) => (cents / 100).toFixed(2);

export type Order = {
  id: string;
  status: 'paid' | 'partially_refunded' | 'refunded';
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  refunded: number;
};
export type ApiErrors = { errors: string[] };
