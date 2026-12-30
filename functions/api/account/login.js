import { json, readJson, handle } from '../../_lib/http.js';
import { verifyPassword, createSession, normalizeEmail } from '../../_lib/auth.js';
import { checkLimit, recordAttempt, clientIp } from '../../_lib/throttle.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const ip = clientIp(request);
  await checkLimit(env, `login:${ip}:${email}`, 8, 15);
  await checkLimit(env, `login:${ip}`, 30, 15);
  const row = await env.DB.prepare('SELECT id, password_hash FROM users WHERE email = ?').bind(email).first();
  const ok = row && (await verifyPassword(String(body.password || ''), row.password_hash));
  if (!ok) {
    await recordAttempt(env, `login:${ip}:${email}`, `login:${ip}`);
    return json({ error: 'Email or password is incorrect.' }, 401);
  }
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(row.id, Date.now()).run();
  return json({ user: { email } }, 200, { 'Set-Cookie': await createSession(env, row.id) });
});
