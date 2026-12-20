// GET /api/orders/:id?t=<viewToken>: order confirmation details.
import { json, handle } from '../../_lib/http.js';

export const onRequestGet = handle(async ({ request, env, params }) => {
  const t = new URL(request.url).searchParams.get('t') || '';
  const row = await env.DB.prepare('SELECT data, status FROM orders WHERE id = ? AND view_token = ?').bind(params.id, t).first();
  if (!row) return json({ error: 'Not found' }, 404);
  const o = JSON.parse(row.data);
  return json({
    order: { id: o.id, status: row.status, email: o.email, lines: o.lines, shipping: o.shipping, shippingLabel: o.shippingLabel, total: o.total, address: { name: o.address.name, city: o.address.city, state: o.address.state, zip: o.address.zip }, createdAt: o.createdAt },
  });
});
