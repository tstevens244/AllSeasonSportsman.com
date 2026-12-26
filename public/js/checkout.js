import { getCart, setCart, loadCatalog } from './cart.js';
import { quoteCart } from './rules.js';
import cfg from './store-config.js';
import { esc, money, api } from './util.js';

const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const form = document.querySelector('[data-checkout]');
const summary = document.querySelector('[data-summary]');
const errorsEl = document.querySelector('[data-errors]');
const placeBtn = document.querySelector('[data-place]');
const stateSel = form.querySelector('[data-state-select]');
stateSel.innerHTML = '<option value="">Choose…</option>' + STATES.map((s) => `<option>${s}</option>`).join('');

// Prefill from a signed-in account, if any.
api('/api/account/me').then(({ ok, data }) => {
  if (ok && data.user) {
    if (!form.email.value) form.email.value = data.user.email;
    if (!form.name.value && data.user.name) form.name.value = data.user.name;
  }
});

function formData() {
  const f = Object.fromEntries(new FormData(form));
  return {
    contact: { email: f.email, phone: f.phone },
    address: { name: f.name, address1: f.address1, address2: f.address2, city: f.city, state: f.state, zip: f.zip, country: f.country },
    method: f.method,
  };
}

function showErrors(list) {
  errorsEl.innerHTML = list.length ? `<ul>${list.map((e) => `<li>${esc(e.message)}</li>`).join('')}</ul>` : '';
}

async function refresh() {
  const catalog = await loadCatalog();
  const items = getCart();
  const { address, method } = formData();
  const q = quoteCart(items, catalog, address.state ? address : null, method, cfg);
  if (!items.length) {
    summary.innerHTML = '<p>Your cart is empty. <a href="/">Keep shopping</a></p>';
    placeBtn.disabled = true;
    return q;
  }
  summary.innerHTML = `<h2>Order summary</h2><table>
${q.lines.map((l) => `<tr><td>${esc(l.name)} × ${l.qty}</td><td>${money(l.lineTotal)}</td></tr>`).join('')}
<tr><td>Shipping${q.method ? ` (${esc(q.method.label)})` : ''}</td><td>${q.shipping ? money(q.shipping) : 'Free'}</td></tr>
<tr><td>Sales tax</td><td><small>Added at payment if required</small></td></tr>
<tr class="total"><td>Total</td><td>${money(q.total)}</td></tr></table>
<p class="fine"><a href="/cart/">Edit cart</a></p>`;
  showErrors(q.errors.filter((e) => e.code !== 'method'));
  return q;
}

form.addEventListener('change', refresh);
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const q = await refresh();
  if (!q.ok) return;
  if (cfg.payments.ordersLocked) {
    // Orders are locked for now: show the notice, keep the cart, send nothing.
    const msg = document.querySelector('[data-locked-msg]');
    msg.hidden = false;
    msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  placeBtn.disabled = true;
  placeBtn.textContent = 'Placing…';
  const { ok, data } = await api('/api/orders', { items: getCart(), ...formData() });
  if (ok && data.order) {
    setCart([]);
    location.href = `/order/?id=${encodeURIComponent(data.order.id)}&t=${encodeURIComponent(data.order.viewToken)}`;
    return;
  }
  showErrors(data.errors || [{ message: data.error || 'Something went wrong placing your order. Please try again or contact us.' }]);
  placeBtn.disabled = false;
  placeBtn.textContent = cfg.payments.enabled || cfg.payments.ordersLocked ? 'Place order' : 'Place order request';
});
refresh();
