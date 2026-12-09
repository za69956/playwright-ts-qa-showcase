// Demo shop used as the system under test. All data is fictional and kept in memory.
const express = require('express');
const crypto = require('crypto');
const path = require('path');
const assistant = require('./assistant');

const USERS = [
  { id: 'u1', email: 'demo@shop.test', password: 'demo123', name: 'Demo Buyer' },
  { id: 'u2', email: 'other@shop.test', password: 'other123', name: 'Other Buyer' },
];
const PRODUCTS = [
  { sku: 'MUG-01', name: 'Ceramic mug', price: 1250 },
  { sku: 'TEE-02', name: 'Cotton T-shirt', price: 2499 },
  { sku: 'BAG-03', name: 'Canvas tote bag', price: 1899 },
  { sku: 'CAP-04', name: 'Baseball cap', price: 1575 },
];
const VAT_RATES = { UA: 20, DE: 19, PL: 23 };
const DISCOUNTS = { SAVE10: 10 };

let state;
function reset() {
  state = { tokens: new Map(), orders: new Map(), idempotency: new Map(), seq: 1000 };
}
reset();

function priceOrder(items, country, discountCode) {
  const errors = [];
  if (!Array.isArray(items) || items.length === 0) errors.push('items must be a non-empty array');
  if (!VAT_RATES[country]) errors.push(`unsupported country: ${country}`);
  if (discountCode && !DISCOUNTS[String(discountCode).toUpperCase()]) errors.push(`unknown discount code: ${discountCode}`);
  const lines = [];
  for (const it of items || []) {
    const p = PRODUCTS.find((x) => x.sku === it.sku);
    if (!p) { errors.push(`unknown sku: ${it.sku}`); continue; }
    if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99) { errors.push(`invalid qty for ${it.sku}`); continue; }
    lines.push({ sku: p.sku, name: p.name, qty: it.qty, unitPrice: p.price, lineTotal: p.price * it.qty });
  }
  if (errors.length) return { errors };
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const pct = discountCode ? DISCOUNTS[String(discountCode).toUpperCase()] : 0;
  const discount = Math.round((subtotal * pct) / 100);
  const net = subtotal - discount;
  const vatRate = VAT_RATES[country];
  const vat = Math.round((net * vatRate) / 100);
  return { lines, subtotal, discount, vatRate, vat, total: net + vat };
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function auth(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  const user = m && state.tokens.get(m[1]);
  if (!user) return res.status(401).json({ error: 'unauthorized' });
  req.user = user;
  next();
}

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = USERS.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'invalid email or password' });
  const token = crypto.randomBytes(16).toString('hex');
  state.tokens.set(token, user);
  res.json({ token, name: user.name });
});

app.get('/api/products', (_req, res) => res.json(PRODUCTS));

app.post('/api/quote', (req, res) => {
  const { items, country, discountCode } = req.body || {};
  const q = priceOrder(items, country, discountCode);
  if (q.errors) return res.status(422).json({ errors: q.errors });
  res.json(q);
});

app.post('/api/orders', auth, (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header is required' });
  const scoped = `${req.user.id}:${key}`;
  if (state.idempotency.has(scoped)) {
    return res.status(200).json(state.orders.get(state.idempotency.get(scoped)));
  }
  const { items, country, discountCode } = req.body || {};
  const q = priceOrder(items, country, discountCode);
  if (q.errors) return res.status(422).json({ errors: q.errors });
  const order = { id: `ORD-${++state.seq}`, userId: req.user.id, country, status: 'paid', ...q, refunded: 0, refunds: [] };
  state.orders.set(order.id, order);
  state.idempotency.set(scoped, order.id);
  res.status(201).json(order);
});

app.get('/api/orders/:id', auth, (req, res) => {
  const o = state.orders.get(req.params.id);
  if (!o || o.userId !== req.user.id) return res.status(404).json({ error: 'order not found' });
  res.json(o);
});

app.post('/api/orders/:id/refunds', auth, (req, res) => {
  const o = state.orders.get(req.params.id);
  if (!o || o.userId !== req.user.id) return res.status(404).json({ error: 'order not found' });
  const amount = req.body && req.body.amount;
  if (!Number.isInteger(amount) || amount <= 0) return res.status(422).json({ error: 'amount must be a positive integer (cents)' });
  // Seeded defect BUG-01: the remaining refundable balance is not checked.
  o.refunded += amount;
  o.refunds.push({ amount, at: new Date().toISOString() });
  o.status = o.refunded >= o.total ? 'refunded' : 'partially_refunded';
  res.status(201).json(o);
});

// Support assistant (RAG bot). Sign-in is optional; it is needed only for order lookups.
app.post('/api/assistant', (req, res) => {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  const user = m ? state.tokens.get(m[1]) : undefined;
  if (m && !user) return res.status(401).json({ error: 'unauthorized' });
  const message = req.body && req.body.message;
  if (typeof message !== 'string') return res.status(422).json({ error: 'message must be a string' });
  res.json(assistant.answer(message, { user, orders: state.orders }));
});

// Knowledge-base documents, so an evaluator can check that answers are grounded in their sources.
app.get('/api/assistant/kb/:id', (req, res) => {
  const doc = assistant.KB.find((d) => d.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'document not found' });
  res.json(doc);
});

app.post('/api/test/reset', (_req, res) => { reset(); res.status(204).end(); });

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Demo shop on http://localhost:${port}`));
