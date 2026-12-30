import { addToCart, getCart } from './cart.js';

const form = document.querySelector('[data-add-to-cart]');
const msg = document.querySelector('[data-cart-msg]');
if (form) {
  const sku = form.dataset.sku;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const max = Number(form.dataset.max); // live stock may have updated it
    const want = Math.max(1, Math.floor(Number(form.qty.value) || 1));
    const already = (getCart().find((i) => i.sku === sku) || {}).qty || 0;
    const now = addToCart(sku, want, max);
    msg.innerHTML =
      now - already < want
        ? `We only have ${max} in stock, so your cart has ${now}. <a href="/cart/">View cart</a>`
        : `Added to cart. <a href="/cart/">View cart</a> or <a href="/checkout/">check out</a>`;
  });
}
for (const btn of document.querySelectorAll('[data-thumb]')) {
  btn.addEventListener('click', () => { document.querySelector('[data-main-img]').src = btn.dataset.thumb; });
}
