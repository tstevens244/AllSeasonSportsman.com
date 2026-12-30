import { json, handle } from '../../_lib/http.js';
import { currentUser } from '../../_lib/auth.js';

export const onRequestGet = handle(async ({ request, env }) => {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'Not signed in' }, 401);
  const { results } = await env.DB.prepare('SELECT id, view_token, status, total, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .bind(user.id)
    .all();
  return json({ orders: results.map((r) => ({ id: r.id, viewToken: r.view_token, status: r.status, total: r.total, createdAt: r.created_at })) });
});
