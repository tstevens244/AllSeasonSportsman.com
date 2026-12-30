import { json, handle } from '../../_lib/http.js';
import { destroySession } from '../../_lib/auth.js';

export const onRequestPost = handle(async ({ request, env }) => json({ ok: true }, 200, { 'Set-Cookie': await destroySession(request, env) }));
