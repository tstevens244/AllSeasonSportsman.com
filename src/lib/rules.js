// Store rules shared by the build, the browser and the Cloudflare Functions.
// Pure functions only: no imports, no I/O, so the same file runs everywhere.

/** True when a product must not ship to California, per the configured rule. */
export function computeNoCA(product, rule) {
  const brand = String(product.brand || '').trim().toLowerCase();
  if (rule.blockedBrands.some((b) => b.toLowerCase() === brand)) return true;
  const tags = (product.tags || []).map((t) => String(t).trim().toLowerCase());
  if (rule.blockedTags.some((t) => tags.includes(t.toLowerCase()))) return true;
  const attrs = product.attributes || {};
  const key = Object.keys(attrs).find((k) => k.toLowerCase() === rule.blockedAttribute.toLowerCase());
  if (key && /^(y|yes|true|1)$/i.test(String(attrs[key]).trim())) return true;
  return false;
}

export function normalizeState(state) {
  const s = String(state || '').trim().toUpperCase();
  if (s === 'CALIFORNIA' || s === 'CALIF' || s === 'CALIF.') return 'CA';
  return s;
}

/** Restricted states for one product, as two-letter codes. */
export function restrictedStates(product) {
  return product.noCA ? ['CA'] : [];
}

export function formatPrice(cents) {
  return '$' + (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Check a cart against the live catalog and return priced lines plus any errors.
 * items: [{ sku, qty }]
 * catalog: { [sku]: { sku, name, price (cents), qty, noCA } }
 * address: { state, country } (optional until the shipping step)
 * methodId: shipping method id (optional)
 * opts: { shipping, allowBackorders }
 */
export function quoteCart(items, catalog, address, methodId, opts) {
  const errors = [];
  const lines = [];
  const state = normalizeState(address && address.state);
  const country = String((address && address.country) || 'US').toUpperCase();

  if (address && address.country && !opts.shipping.countries.includes(country)) {
    errors.push({ code: 'country', message: 'Sorry, we only ship within the United States right now.' });
  }

  for (const item of items || []) {
    const p = catalog[item.sku];
    const qty = Math.floor(Number(item.qty));
    if (!p) {
      errors.push({ code: 'missing', sku: item.sku, message: `Item ${item.sku} is no longer available.` });
      continue;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      errors.push({ code: 'qty', sku: p.sku, message: `Quantity for ${p.name} must be at least 1.` });
      continue;
    }
    if (!opts.allowBackorders && qty > p.qty) {
      errors.push({
        code: 'stock',
        sku: p.sku,
        available: p.qty,
        message: p.qty > 0 ? `Only ${p.qty} of ${p.name} in stock.` : `${p.name} is out of stock.`,
      });
    }
    if (state === 'CA' && p.noCA) {
      errors.push({ code: 'ca', sku: p.sku, message: `${p.name} cannot be shipped to California.` });
    }
    lines.push({ sku: p.sku, name: p.name, price: p.price, qty, lineTotal: p.price * qty });
  }

  if (!lines.length && !errors.length) errors.push({ code: 'empty', message: 'Your cart is empty.' });

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let method = null;
  if (methodId) {
    method = opts.shipping.methods.find((m) => m.id === methodId) || null;
    if (!method) errors.push({ code: 'method', message: 'Please choose a shipping method.' });
  }
  const shippingCost = method ? method.price : 0;
  return { ok: errors.length === 0, errors, lines, subtotal, shipping: shippingCost, method, total: subtotal + shippingCost };
}
