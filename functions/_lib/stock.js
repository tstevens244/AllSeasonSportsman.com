// Live stock from Sellbrite for the running site.
//
// READ ONLY. Only GET requests, exactly like scripts/sync-sellbrite.mjs. Never add a
// write here: Sellbrite also feeds eBay, Amazon and Walmart.
//
// How it stays current without a rebuild:
//   1. The build bakes every SKU's stock into /data/catalog.json and records when that
//      snapshot was taken in /data/stock-meta.json.
//   2. liveStock() asks Sellbrite only for inventory rows changed since then
//      (GET /inventory?updated_at_min=...), usually a single request, and lays them over
//      the snapshot. The answer is cached for STOCK_TTL seconds per Cloudflare location,
//      so pages are at most about a minute behind.
//   3. exactStock() asks Sellbrite for each SKU directly with no cache. Checkout uses it,
//      so an order is never accepted against a stale number.
//
// Needs the Pages secrets SELLBRITE_TOKEN and SELLBRITE_SECRET (the same ones the build
// uses). Without them it falls back to the build snapshot and says so (live: false).

const BASE = 'https://api.sellbrite.com/v1';
const PAGE_SIZE = 100;
const MAX_CHANGE_PAGES = 5; // 500 changed rows; past that the next rebuild catches up
export const STOCK_TTL = 60;

function authHeader(env) {
  if (!env.SELLBRITE_TOKEN || !env.SELLBRITE_SECRET) return null;
  return 'Basic ' + btoa(`${env.SELLBRITE_TOKEN}:${env.SELLBRITE_SECRET}`);
}

async function sbGet(path, params, auth) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { method: 'GET', headers: { Authorization: auth, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Sellbrite GET ${url.pathname} ${res.status}`);
  const body = await res.json();
  return { rows: Array.isArray(body) ? body : body.inventory || [], totalPages: Number(res.headers.get('Total-Pages')) || null };
}

/** Sums `available` across warehouses per SKU. */
function sumBySku(rows, into = new Map()) {
  for (const r of rows) {
    if (r == null || r.sku == null) continue;
    const sku = String(r.sku);
    into.set(sku, (into.get(sku) || 0) + Math.max(0, Number(r.available) || 0));
  }
  return into;
}

async function loadAsset(context, path) {
  const res = await context.env.ASSETS.fetch(new URL(path, context.request.url));
  if (!res.ok) throw new Error(`${path} missing`);
  return res.json();
}

/** SKU -> available for every SKU changed in Sellbrite since `since`. Cached per location. */
async function changesSince(context, since, auth) {
  const cache = caches.default;
  const key = new Request(`https://stock-cache.internal/changes?since=${encodeURIComponent(since)}`);
  const hit = await cache.match(key);
  if (hit) return hit.json();

  const rows = [];
  let complete = true;
  for (let page = 1; ; page++) {
    const { rows: list, totalPages } = await sbGet('/inventory', { updated_at_min: since, limit: PAGE_SIZE, page }, auth);
    rows.push(...list);
    if ((totalPages && page >= totalPages) || list.length < PAGE_SIZE) break;
    if (page >= MAX_CHANGE_PAGES) { complete = false; break; }
  }
  const data = { changes: Object.fromEntries(sumBySku(rows)), complete, checkedAt: new Date().toISOString() };
  context.waitUntil(
    cache.put(key, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${STOCK_TTL}` } }))
  );
  return data;
}

/**
 * Near-live stock for the given SKUs (all SKUs if none given).
 * Returns { live, checkedAt, stock: { sku: qty } }.
 */
export async function liveStock(context, skus) {
  const [catalog, meta] = await Promise.all([loadAsset(context, '/data/catalog.json'), loadAsset(context, '/data/stock-meta.json').catch(() => ({}))]);
  const wanted = skus && skus.length ? skus.filter((s) => catalog[s]) : Object.keys(catalog);
  const stock = {};
  for (const s of wanted) stock[s] = catalog[s].qty;

  const auth = authHeader(context.env);
  if (!auth || !meta.syncedAt) return { live: false, checkedAt: meta.syncedAt || null, stock };
  try {
    const { changes, checkedAt } = await changesSince(context, meta.syncedAt, auth);
    for (const s of wanted) if (s in changes) stock[s] = changes[s];
    return { live: true, checkedAt, stock };
  } catch (err) {
    console.error('live stock failed, using build snapshot:', err.message);
    return { live: false, checkedAt: meta.syncedAt, stock };
  }
}

/**
 * Exact stock straight from Sellbrite, one uncached GET per SKU. For checkout.
 * Throws if Sellbrite can't be reached, so callers refuse the order instead of guessing.
 */
export async function exactStock(env, skus) {
  const auth = authHeader(env);
  if (!auth) throw new Error('Sellbrite keys are not set, so stock cannot be confirmed.');
  const out = {};
  const list = [...new Set(skus)].slice(0, 25);
  for (const [i, sku] of list.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 550)); // Sellbrite allows 2 requests a second
    const { rows } = await sbGet('/inventory', { sku, limit: PAGE_SIZE }, auth);
    // The sku filter should be exact, but only count rows that really match.
    out[sku] = sumBySku(rows.filter((r) => String(r.sku) === sku)).get(sku) || 0;
  }
  return out;
}
