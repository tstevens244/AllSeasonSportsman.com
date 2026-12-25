// Slows down password guessing and mass sign-ups. Counts recent attempts in D1.
import { HttpError } from './http.js';
import { sha256 } from './auth.js';

const DAY = 864e5;
export const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';

/** Throws 429 if `name` was recorded `max` or more times in the last `minutes`. */
export async function checkLimit(env, name, max, minutes) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE key = ? AND at > ?')
    .bind(await sha256(name), Date.now() - minutes * 60000)
    .first();
  if (row && row.n >= max) throw new HttpError(429, 'Too many tries. Please wait a few minutes and try again.');
}

export async function recordAttempt(env, ...names) {
  const now = Date.now();
  const add = env.DB.prepare('INSERT INTO attempts (key, at) VALUES (?, ?)');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now - DAY),
    ...(await Promise.all(names.map(async (n) => add.bind(await sha256(n), now)))),
  ]);
}
