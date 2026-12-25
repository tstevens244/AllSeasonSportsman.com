-- Cloudflare D1 schema. Apply with:
--   npx wrangler d1 execute allseasonsportsman --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

-- status: awaiting_payment | paid | shipped | cancelled
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  view_token TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  email TEXT NOT NULL,
  status TEXT NOT NULL,
  total INTEGER NOT NULL,
  data TEXT NOT NULL,          -- JSON: lines, address, shipping method, contact
  veeqo_order_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_email ON orders(email);

-- Recent failed sign-ins and sign-ups, for rate limiting (functions/_lib/throttle.js).
-- Keys are hashed, and rows are deleted after a day.
CREATE TABLE IF NOT EXISTS attempts (
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS attempts_key ON attempts(key, at);
CREATE INDEX IF NOT EXISTS attempts_at ON attempts(at);
