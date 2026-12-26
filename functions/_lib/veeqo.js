// Veeqo hand-off (STUB). Veeqo is where orders get picked, packed and labeled.
//
// Not live yet: it runs only when VEEQO_API_KEY and VEEQO_CHANNEL_ID are set AND
// the order is paid. Order requests that are still awaiting payment are never sent.
//
// Before turning it on:
//  1. In Veeqo, add a channel for the website (Settings > Channels > Add "Direct" store)
//     and put its id in VEEQO_CHANNEL_ID.
//  2. Create an API key (Settings > Users > your user > API keys) and store it as the
//     Cloudflare secret VEEQO_API_KEY. Never commit it.
//  3. Check the payload against Veeqo's current API docs (https://developers.veeqo.com/).
//     Veeqo line items need a sellable_id, so we look each SKU up first.
// Docs: https://developers.veeqo.com/docs#/reference/orders/order-collection/create-a-new-order

const BASE = 'https://api.veeqo.com';

async function veeqo(env, path, init = {}) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { 'x-api-key': env.VEEQO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers || {}) },
  });
  if (!res.ok) throw new Error(`Veeqo ${path} ${res.status}: ${await res.text()}`);
  return res.json();
}

async function sellableIdForSku(env, sku) {
  const products = await veeqo(env, `/products?query=${encodeURIComponent(sku)}`);
  for (const p of products) for (const s of p.sellables || []) if (s.sku_code === sku) return s.id;
  throw new Error(`No Veeqo sellable for SKU ${sku}`);
}

export function veeqoEnabled(env) {
  return Boolean(env.VEEQO_API_KEY && env.VEEQO_CHANNEL_ID);
}

/** Builds the Veeqo order body. Exported so tests can check the shape without calling Veeqo. */
export function buildVeeqoOrder(order, sellableIds, env) {
  const [first, ...rest] = String(order.address.name || '').trim().split(/\s+/);
  const addr = {
    first_name: first || '',
    last_name: rest.join(' '),
    address1: order.address.address1,
    address2: order.address.address2 || '',
    city: order.address.city,
    state: order.address.state,
    zip_code: order.address.zip,
    country: order.address.country || 'US',
    phone: order.contact.phone || '',
    email: order.email,
  };
  return {
    order: {
      channel_id: Number(env.VEEQO_CHANNEL_ID),
      number: order.id,
      customer_attributes: { email: order.email, phone: order.contact.phone || '', billing_address_attributes: addr },
      deliver_to_attributes: addr,
      delivery_method_attributes: { name: order.shippingLabel },
      total_discounts: 0,
      line_items_attributes: order.lines.map((l) => ({ sellable_id: sellableIds[l.sku], price_per_unit: (l.price / 100).toFixed(2), quantity: l.qty })),
      payment_attributes: { payment_type: 'website', reference_number: order.paymentReference || order.id },
      customer_note_attributes: { text: `Website order ${order.id}` },
    },
  };
}

/** Call this when an order becomes paid (from the future payment webhook). */
export async function sendOrderToVeeqo(env, order) {
  if (!veeqoEnabled(env)) {
    console.log(`[veeqo stub] Would send order ${order.id} to Veeqo (VEEQO_API_KEY / VEEQO_CHANNEL_ID not set).`);
    return { sent: false, reason: 'not_configured' };
  }
  if (order.status !== 'paid') return { sent: false, reason: 'not_paid' };
  const ids = {};
  for (const l of order.lines) ids[l.sku] = await sellableIdForSku(env, l.sku);
  const created = await veeqo(env, '/orders', { method: 'POST', body: JSON.stringify(buildVeeqoOrder(order, ids, env)) });
  return { sent: true, veeqoOrderId: String(created.id) };
}
