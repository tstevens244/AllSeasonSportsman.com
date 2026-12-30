import { api, esc, money } from './util.js';

const inEl = document.querySelector('[data-account-signed-in]');
const outEl = document.querySelector('[data-account-signed-out]');
const msg = document.querySelector('[data-account-msg]');

const STATUS = { awaiting_payment: 'Waiting for payment', paid: 'Paid, preparing to ship', shipped: 'Shipped', cancelled: 'Cancelled' };

async function show() {
  const { ok, data } = await api('/api/account/me');
  if (!ok || !data.user) {
    inEl.hidden = true;
    outEl.hidden = false;
    return;
  }
  outEl.hidden = true;
  inEl.hidden = false;
  document.querySelector('[data-account-email]').textContent = data.user.email;
  const res = await api('/api/account/orders');
  const orders = (res.data && res.data.orders) || [];
  document.querySelector('[data-orders]').innerHTML = orders.length
    ? `<table class="orders-table"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead><tbody>${orders
        .map((o) => `<tr><td><a href="/order/?id=${encodeURIComponent(o.id)}&t=${encodeURIComponent(o.viewToken)}">${esc(o.id)}</a></td><td>${esc(new Date(o.createdAt).toLocaleDateString())}</td><td>${esc(STATUS[o.status] || o.status)}</td><td>${money(o.total)}</td></tr>`)
        .join('')}</tbody></table>`
    : '<p>No orders yet.</p>';
}

for (const [sel, path] of [['[data-login]', '/api/account/login'], ['[data-register]', '/api/account/register']]) {
  const f = document.querySelector(sel);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    const btn = f.querySelector('button');
    btn.disabled = true;
    const { ok, data } = await api(path, Object.fromEntries(new FormData(f)));
    btn.disabled = false;
    if (ok) {
      f.reset();
      show();
    } else msg.textContent = data.error || 'That did not work. Please try again.';
  });
}
document.querySelector('[data-logout]').addEventListener('click', async () => {
  await api('/api/account/logout', {});
  show();
});
show();
