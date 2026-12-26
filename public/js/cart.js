// Cart lives in localStorage as [{ sku, qty }]. Prices and stock always come from
// /data/catalog.json plus live stock from /api/stock (and are re-checked against
// Sellbrite by the server at checkout).
const KEY = 'ass-cart-v1';

export function getCart() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(c) ? c.filter((i) => i && i.sku && i.qty > 0) : [];
  } catch {
    return [];
  }
}

export function setCart(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  document.dispatchEvent(new CustomEvent('cart:change'));
}

export function addToCart(sku, qty, max) {
  const items = getCart();
  const line = items.find((i) => i.sku === sku);
  const next = Math.min((line ? line.qty : 0) + qty, max ?? Infinity);
  if (line) line.qty = next;
  else items.push({ sku, qty: next });
  setCart(items);
  return next;
}

export function cartCount() {
  return getCart().reduce((n, i) => n + i.qty, 0);
}

import { liveStock } from './stock.js';

// Catalog with live stock laid over the build-time numbers for the SKUs in the cart.
let catalogPromise;
export function loadCatalog() {
  catalogPromise ||= fetch('/data/catalog.json')
    .then((r) => r.json())
    .then(async (cat) => {
      const skus = getCart().map((i) => i.sku).filter((s) => cat[s]);
      const live = skus.length ? await liveStock(skus) : null;
      if (live) for (const [s, q] of Object.entries(live)) cat[s] = { ...cat[s], qty: q };
      return cat;
    });
  return catalogPromise;
}
