import { json, handle } from '../../_lib/http.js';
import { currentUser } from '../../_lib/auth.js';

export const onRequestGet = handle(async ({ request, env }) => json({ user: await currentUser(request, env) }));
