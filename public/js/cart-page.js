import { getCart, setCart, loadCatalog } from './cart.js';
import { quoteCart } from './rules.js';
import cfg from './store-config.js';
import { esc, money, PLACEHOLDER } from './util.js';

const view = document.querySelector('[data-cart-view]');

async function render() {
  const catalog = await loadCatalog();
  const items = getCart();
  if (!items.length) {
    view.innerHTML = '<p>Your cart is empty.</p><p><a class="btn btn-olive" href="/">Keep shopping</a></p>';
    return;
  }
  const quote = quoteCart(items, catalog, null, null, cfg);
  const rows = items
    .map((i) => {
      const p = catalog[i.sku];
      if (!p) return `<tr><td colspan="4">Item ${esc(i.sku)} is no longer sold. <button class="linklike" data-remove="${esc(i.sku)}">Remove</button></td></tr>`;
      return `<tr>
  <td><img src="${esc(p.image || PLACEHOLDER)}" alt=""></td>
  <td><a href="${esc(p.url)}">${esc(p.name)}</a><br><small>#${esc(p.sku)}${p.noCA ? ' · cannot ship to CA' : ''}</small></td>
  <td><label class="visually-hidden" for="q-${esc(p.sku)}">Quantity</label><input id="q-${esc(p.sku)}" type="number" min="0" max="${p.qty}" value="${i.qty}" data-qty="${esc(p.sku)}"><br><small>${p.qty} in stock</small></td>
  <td>${money(p.price * i.qty)}<br><button class="linklike" data-remove="${esc(p.sku)}">Remove</button></td>
</tr>`;
    })
    .join('');
  const problems = quote.errors.filter((e) => e.code !== 'empty');
  view.innerHTML = `<table class="cart-table"><thead><tr><th></th><th>Item</th><th>Qty</th><th>Price</th></tr></thead><tbody>${rows}</tbody></table>
${problems.length ? `<div class="co-errors"><ul>${problems.map((e) => `<li>${esc(e.message)}</li>`).join('')}</ul></div>` : ''}
<p class="cart-total">Subtotal: <b>${money(quote.subtotal)}</b><br><small>Free standard shipping. Faster shipping is available at checkout.</small></p>
<div class="cart-actions"><a href="/">Keep shopping</a>${problems.length ? '<span class="co-errors">Fix the items above to check out.</span>' : '<a class="btn btn-orange btn-big" href="/checkout/">Check out</a>'}</div>`;
}

view.addEventListener('change', async (e) => {
  const sku = e.target.dataset.qty;
  if (!sku) return;
  const catalog = await loadCatalog();
  const max = catalog[sku] ? catalog[sku].qty : 0;
  const qty = Math.min(Math.max(0, Math.floor(Number(e.target.value) || 0)), max);
  setCart(getCart().map((i) => (i.sku === sku ? { ...i, qty } : i)).filter((i) => i.qty > 0));
  render();
});
view.addEventListener('click', (e) => {
  const sku = e.target.dataset.remove;
  if (!sku) return;
  setCart(getCart().filter((i) => i.sku !== sku));
  render();
});
render();
