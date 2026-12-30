// POST /api/admin/order-paid  { "id": "AS-XXXXXXX" }
// The shop marks an order paid (e.g. after an emailed payment link is paid). That lowers
// its items' stock in Sellbrite. Needs header Authorization: Bearer <ADMIN_TOKEN>.
import { json, handle, readJson } from '../../_lib/http.js';
import { markOrderPaid } from '../../_lib/order-paid.js';
import { isAdmin } from './orders.js';

export const onRequestPost = handle(async ({ request, env }) => {
  if (!isAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await readJson(request);
  const r = await markOrderPaid(env, String(id || ''));
  if (r.error) return json({ error: r.error }, r.status);
  return json({ order: { id: r.order.id, status: r.order.status, stockSync: r.order.stockSync } });
});
