// Live stock. Pages are built with the stock from build time; this swaps in the
// numbers from /api/stock (Sellbrite, at most about a minute old) as soon as the page loads.
// Checkout is checked again on the server against Sellbrite directly.

const cache = new Map(); // sku -> qty, for this page view

/** Returns { sku: qty } for the given SKUs, or null if the live lookup isn't available. */
export async function liveStock(skus) {
  const need = [...new Set(skus)].filter((s) => !cache.has(s));
  for (let i = 0; i < need.length; i += 200) {
    const chunk = need.slice(i, i + 200);
    try {
      const res = await fetch('/api/stock?skus=' + chunk.map(encodeURIComponent).join(','));
      if (!res.ok) return null;
      const data = await res.json();
      for (const [s, q] of Object.entries(data.stock || {})) cache.set(s, q);
    } catch {
      return null;
    }
  }
  const out = {};
  for (const s of skus) if (cache.has(s)) out[s] = cache.get(s);
  return out;
}

export function badge(qty) {
  if (qty <= 0) return '<span class="stock stock-out">Out of stock</span>';
  if (qty <= 3) return `<span class="stock stock-low">Only ${qty} left</span>`;
  return '<span class="stock stock-in">In stock</span>';
}

/** Updates every stock badge, product line and buy box on the page. */
export async function refreshPageStock() {
  const els = [...document.querySelectorAll('[data-stock-sku]')];
  if (!els.length) return;
  const stock = await liveStock(els.map((e) => e.dataset.stockSku));
  if (!stock) return;
  for (const el of els) {
    const qty = stock[el.dataset.stockSku];
    if (qty === undefined) continue;
    el.innerHTML = badge(qty);
    const row = el.closest('[data-instock]');
    if (!row) continue;
    row.dataset.instock = qty > 0 ? '1' : '0';
    const add = row.querySelector('[data-add]');
    if (add) { add.hidden = qty <= 0; add.dataset.max = qty; }
  }
  const form = document.querySelector('[data-add-to-cart]');
  if (form && stock[form.dataset.sku] !== undefined) {
    const qty = stock[form.dataset.sku];
    form.dataset.max = qty;
    form.qty.max = Math.max(1, qty);
    form.hidden = qty <= 0;
    const note = document.querySelector('[data-oos-note]');
    if (note) note.hidden = qty > 0;
  }
  document.dispatchEvent(new CustomEvent('stock:change'));
}
