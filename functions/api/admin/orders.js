// GET /api/admin/orders: recent orders for the shop. Needs header
// Authorization: Bearer <ADMIN_TOKEN> (a long random Cloudflare secret).
// Better later: put /admin/* and /api/admin/* behind Cloudflare Access too.
import { json, handle } from '../../_lib/http.js';

function sameString(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export function isAdmin(request, env) {
  const auth = request.headers.get('Authorization') || '';
  return Boolean(env.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 24 && sameString(auth, `Bearer ${env.ADMIN_TOKEN}`));
}

export const onRequestGet = handle(async ({ request, env }) => {
  if (!isAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
  const { results } = await env.DB.prepare('SELECT data, status FROM orders ORDER BY created_at DESC LIMIT 200').all();
  return json({ orders: results.map((r) => ({ ...JSON.parse(r.data), status: r.status })) });
});
