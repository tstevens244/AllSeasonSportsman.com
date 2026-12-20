import { api, esc, money } from './util.js';

const view = document.querySelector('[data-order-view]');
const p = new URLSearchParams(location.search);
const { ok, data } = await api(`/api/orders/${encodeURIComponent(p.get('id') || '')}?t=${encodeURIComponent(p.get('t') || '')}`);
if (!ok || !data.order) {
  view.innerHTML = '<h1>Order not found</h1><p>Check the link in your email, or <a href="/account/">sign in</a> to see your orders.</p>';
} else {
  const o = data.order;
  const awaiting = o.status === 'awaiting_payment';
  view.innerHTML = `<h1>${awaiting ? 'Order request received' : 'Thanks for your order'}</h1>
<p>Order <b>${esc(o.id)}</b>. ${
    awaiting
      ? `We're holding these parts for you. We'll email <b>${esc(o.email)}</b> a secure payment link within one business day. Your order ships once it's paid.`
      : `We'll email <b>${esc(o.email)}</b> when it ships.`
  }</p>
<table class="cart-table"><tbody>${o.lines.map((l) => `<tr><td>${esc(l.name)} × ${l.qty}</td><td>${money(l.lineTotal)}</td></tr>`).join('')}
<tr><td>Shipping (${esc(o.shippingLabel)})</td><td>${o.shipping ? money(o.shipping) : 'Free'}</td></tr>
<tr><td><b>Total</b></td><td><b>${money(o.total)}</b></td></tr></tbody></table>
<p>Shipping to: ${esc(o.address.name)}, ${esc(o.address.city)}, ${esc(o.address.state)} ${esc(o.address.zip)}</p>
<p><a class="btn btn-olive" href="/">Back to the shop</a></p>`;
}
