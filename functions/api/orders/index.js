// POST /api/orders: place an order (or an order request while payments are off).
import { shipping, catalog as catalogCfg, payments } from '../../../config/site.js';
import { quoteCart } from '../../../src/lib/rules.js';
import { json, readJson, handle, randomId, orderNumber } from '../../_lib/http.js';
import { loadCatalog } from '../../_lib/catalog.js';
import { exactStock } from '../../_lib/stock.js';
import { adjustSellbriteStock } from '../../_lib/sellbrite-stock-write.js';
import { currentUser, normalizeEmail, validEmail } from '../../_lib/auth.js';
import { notifyNewOrder } from '../../_lib/notify.js';

const clean = (v, max = 120) => String(v ?? '').trim().slice(0, max);

export const onRequestPost = handle(async (context) => {
  const { request, env } = context;
  if (payments.ordersLocked) return json({ error: payments.lockedMessage }, 403);
  if (!payments.enabled && payments.mode === 'off') return json({ error: 'Online checkout is not open yet.' }, 403);

  const body = await readJson(request);
  const email = normalizeEmail(body.contact && body.contact.email);
  const a = body.address || {};
  const address = {
    name: clean(a.name),
    address1: clean(a.address1),
    address2: clean(a.address2),
    city: clean(a.city, 60),
    state: clean(a.state, 2).toUpperCase(),
    zip: clean(a.zip, 10),
    country: clean(a.country || 'US', 2).toUpperCase(),
  };
  const errors = [];
  if (!validEmail(email)) errors.push({ code: 'email', message: 'Please enter a valid email.' });
  if (!address.name || !address.address1 || !address.city || !address.state) errors.push({ code: 'address', message: 'Please complete the shipping address.' });
  if (!/^\d{5}(-\d{4})?$/.test(address.zip)) errors.push({ code: 'zip', message: 'Please enter a valid ZIP code.' });
  const items = Array.isArray(body.items) ? body.items.slice(0, 100) : [];

  const catalog = await loadCatalog(context);
  // Check every item against Sellbrite right now, not the build snapshot. If Sellbrite
  // can't be reached, refuse the order rather than risk selling stock we don't have.
  try {
    const live = await exactStock(env, items.map((i) => String(i && i.sku)).filter((s) => catalog[s]));
    for (const [sku, qty] of Object.entries(live)) catalog[sku] = { ...catalog[sku], qty };
  } catch (err) {
    console.error('exact stock check failed:', err.message);
    return json({ error: "We couldn't confirm stock just now. Please try again in a minute." }, 503);
  }
  const quote = quoteCart(items, catalog, address, String(body.method || ''), { shipping, allowBackorders: catalogCfg.allowBackorders });
  if (!body.method) quote.errors.push({ code: 'method', message: 'Please choose a shipping method.' });
  errors.push(...quote.errors);
  if (errors.length) return json({ errors }, 422);

  const user = await currentUser(request, env);
  const now = new Date().toISOString();
  const order = {
    id: orderNumber(),
    viewToken: randomId(18),
    status: payments.enabled ? 'pending_payment' : 'awaiting_payment',
    email,
    contact: { email, phone: clean(body.contact.phone, 30) },
    address,
    lines: quote.lines,
    subtotal: quote.subtotal,
    shipping: quote.shipping,
    shippingMethod: quote.method.id,
    shippingLabel: quote.method.label,
    total: quote.total,
    createdAt: now,
  };
  await env.DB.prepare(
    'INSERT INTO orders (id, view_token, user_id, email, status, total, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(order.id, order.viewToken, user ? user.id : null, email, order.status, order.total, JSON.stringify(order), now, now)
    .run();

  // Lower the sold items' stock in Sellbrite right away, so eBay and Amazon can't sell
  // the same units. If it fails, the order is flagged and the shop is told to fix it by hand.
  context.waitUntil(
    adjustSellbriteStock(env, order.lines, order.id, -1)
      .then((r) => ({ ...r, ok: true }))
      .catch((err) => ({ ok: false, error: err.message }))
      .then(async (stockSync) => {
        order.stockSync = { ...stockSync, at: new Date().toISOString() };
        await env.DB.prepare('UPDATE orders SET data = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(order), order.stockSync.at, order.id).run();
        await notifyNewOrder(env, order);
      })
  );
  // Payment goes here once a processor is chosen. After it succeeds, set status to
  // 'paid' and call sendOrderToVeeqo(env, order) from functions/_lib/veeqo.js.
  return json({ order: { id: order.id, viewToken: order.viewToken, status: order.status } }, 201);
});
