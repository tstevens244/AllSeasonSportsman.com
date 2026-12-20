import { json, readJson, handle, randomId } from '../../_lib/http.js';
import { hashPassword, createSession, normalizeEmail, validEmail } from '../../_lib/auth.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  if (!validEmail(email)) return json({ error: 'Please enter a valid email.' }, 422);
  if (password.length < 10 || password.length > 200) return json({ error: 'Password must be at least 10 characters.' }, 422);
  const exists = await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first();
  if (exists) return json({ error: 'An account with that email already exists. Try signing in.' }, 409);
  const id = randomId(12);
  await env.DB.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, email, String(body.name || '').trim().slice(0, 100), await hashPassword(password), new Date().toISOString())
    .run();
  // Link earlier guest orders placed with this email.
  await env.DB.prepare('UPDATE orders SET user_id = ? WHERE email = ? AND user_id IS NULL').bind(id, email).run();
  return json({ user: { email } }, 201, { 'Set-Cookie': await createSession(env, id) });
});
