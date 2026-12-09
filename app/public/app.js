const $ = (s) => document.querySelector(s);
const money = (c) => (c / 100).toFixed(2);
let token = null;
let products = [];
const cart = new Map();

async function api(path, opts = {}) {
  const headers = { 'content-type': 'application/json', ...(opts.headers || {}) };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(path, { ...opts, headers });
  const body = res.status === 204 ? null : await res.json();
  return { status: res.status, body };
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ email: $('#email').value, password: $('#password').value }) });
  if (r.status !== 200) { $('#login-error').textContent = r.body.error; return; }
  token = r.body.token;
  $('#user').textContent = r.body.name;
  $('#login-view').hidden = true;
  $('#shop-view').hidden = false;
  products = (await api('/api/products')).body;
  $('#catalog').innerHTML = products.map((p) => `
    <div class="card" data-testid="product-${p.sku}">
      <h3>${p.name}</h3><p>${money(p.price)} EUR</p>
      <button data-sku="${p.sku}" aria-label="Add ${p.name} to cart">Add to cart</button>
    </div>`).join('');
});

$('#catalog').addEventListener('click', (e) => {
  const sku = e.target.dataset && e.target.dataset.sku;
  if (!sku) return;
  cart.set(sku, (cart.get(sku) || 0) + 1);
  refresh();
});
$('#country').addEventListener('change', refresh);
$('#discount').addEventListener('change', refresh);

async function refresh() {
  const items = [...cart].map(([sku, qty]) => ({ sku, qty }));
  $('#cart-lines').innerHTML = items.map((i) => {
    const p = products.find((x) => x.sku === i.sku);
    return `<tr data-testid="cart-line-${i.sku}"><td>${p.name}</td><td>x${i.qty}</td><td>${money(p.price * i.qty)}</td></tr>`;
  }).join('');
  $('#place-order').disabled = items.length === 0;
  if (!items.length) return;
  const r = await api('/api/quote', { method: 'POST', body: JSON.stringify(payload(items)) });
  if (r.status !== 200) { $('#quote-error').textContent = r.body.errors.join('; '); $('#place-order').disabled = true; return; }
  $('#quote-error').textContent = '';
  for (const k of ['subtotal', 'discount', 'vat', 'total']) document.querySelector(`[data-testid="${k}"]`).textContent = money(r.body[k]);
}

function payload(items) {
  const code = $('#discount').value.trim();
  return { items, country: $('#country').value, ...(code ? { discountCode: code } : {}) };
}

$('#place-order').addEventListener('click', async () => {
  const items = [...cart].map(([sku, qty]) => ({ sku, qty }));
  $('#place-order').disabled = true;
  const r = await api('/api/orders', { method: 'POST', headers: { 'idempotency-key': crypto.randomUUID() }, body: JSON.stringify(payload(items)) });
  if (r.status !== 201) { $('#quote-error').textContent = 'Order failed'; $('#place-order').disabled = false; return; }
  $('#shop-view').hidden = true;
  $('#confirm-view').hidden = false;
  document.querySelector('[data-testid="order-id"]').textContent = r.body.id;
  document.querySelector('[data-testid="order-total"]').textContent = money(r.body.total);
});
