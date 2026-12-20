export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

/** Parses a JSON body. Requiring application/json also blocks plain cross-site form posts. */
export async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').includes('application/json')) throw new HttpError(415, 'Expected JSON');
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function handle(fn) {
  return async (ctx) => {
    try {
      if (!ctx.env.DB) return json({ error: 'Database is not set up yet (missing D1 binding "DB").' }, 503);
      return await fn(ctx);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Server error' }, 500);
    }
  };
}

export function randomId(bytes = 24) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const ALPHA = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export function orderNumber() {
  const b = crypto.getRandomValues(new Uint8Array(7));
  return 'AS-' + [...b].map((x) => ALPHA[x % ALPHA.length]).join('');
}
