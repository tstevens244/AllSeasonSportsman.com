// Pulls products and stock from Sellbrite and writes data/products.json.
//
// READ ONLY. This script only ever sends GET requests. Never add POST/PUT/PATCH/DELETE
// calls here: Sellbrite also feeds eBay, Amazon and Walmart, and a bad write would
// change those listings.
//
// Needs two environment variables (Sellbrite > Settings > API):
//   SELLBRITE_TOKEN   account token
//   SELLBRITE_SECRET  secret key
// Locally, put them in .dev.vars or export them in your shell. In GitHub Actions they
// come from repository secrets. Never paste them into chat or commit them.
//
// API docs: https://developer.sellbrite.com/endpoints/products and /endpoints/inventory
// Rate limit: 2 requests/second and 40/minute, so we pace at one request every 1.6s.

import { writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const BASE = 'https://api.sellbrite.com/v1';
const PAGE_SIZE = 100;
const PACE_MS = 1600;
const OUT = new URL('../data/products.json', import.meta.url);
const META = new URL('../data/sync-meta.json', import.meta.url);

async function loadDevVars() {
  const file = new URL('../.dev.vars', import.meta.url);
  if (!existsSync(file)) return;
  for (const line of (await readFile(file, 'utf8')).split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, params, auth) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { method: 'GET', headers: { Authorization: auth, Accept: 'application/json' } });
    if (res.status === 403 || res.status === 429 || res.status >= 500) {
      // 403 "Rate Limit Exceeded" per Sellbrite docs: back off and retry.
      await sleep(PACE_MS * attempt * 2);
      continue;
    }
    if (!res.ok) throw new Error(`GET ${url.pathname} failed: ${res.status} ${await res.text()}`);
    return { body: await res.json(), totalPages: Number(res.headers.get('Total-Pages')) || null };
  }
  throw new Error(`GET ${url.pathname} kept failing after retries`);
}

async function getAll(path, auth) {
  const rows = [];
  for (let page = 1; ; page++) {
    const { body, totalPages } = await get(path, { page, limit: PAGE_SIZE }, auth);
    const list = Array.isArray(body) ? body : body.products || body.inventory || [];
    rows.push(...list);
    process.stdout.write(`\r${path}: ${rows.length} rows (page ${page}${totalPages ? '/' + totalPages : ''})`);
    if ((totalPages && page >= totalPages) || list.length < PAGE_SIZE) break;
    await sleep(PACE_MS);
  }
  process.stdout.write('\n');
  return rows;
}

function firstNonEmpty(...vals) {
  return vals.find((v) => v !== undefined && v !== null && String(v).trim() !== '');
}

function featuresOf(p) {
  if (Array.isArray(p.features)) return p.features;
  return [p.feature_1, p.feature_2, p.feature_3, p.feature_4, p.feature_5].filter(Boolean);
}

async function main() {
  await loadDevVars();
  const { SELLBRITE_TOKEN, SELLBRITE_SECRET } = process.env;
  if (!SELLBRITE_TOKEN || !SELLBRITE_SECRET) {
    console.log('SELLBRITE_TOKEN / SELLBRITE_SECRET not set. Skipping sync; the build will use data/sample-products.json.');
    return;
  }
  const auth = 'Basic ' + Buffer.from(`${SELLBRITE_TOKEN}:${SELLBRITE_SECRET}`).toString('base64');

  // Taken before any request, so the live stock check (functions/_lib/stock.js) asks
  // Sellbrite for every change from this moment on and nothing slips between the two.
  const syncedAt = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const products = await getAll('/products', auth);
  await sleep(PACE_MS);
  const inventory = await getAll('/inventory', auth);

  // Sum available stock across warehouses per SKU.
  const stock = new Map();
  for (const row of inventory) {
    const sku = String(row.sku);
    stock.set(sku, (stock.get(sku) || 0) + (Number(row.available) || 0));
  }

  // Keep only what the site needs. Deliberately drops cost, bin location and channel data.
  const out = products
    .filter((p) => p.sku && p.name)
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      brand: firstNonEmpty(p.brand, ''),
      manufacturer: firstNonEmpty(p.manufacturer, ''),
      model_number: firstNonEmpty(p.manufacturer_model_number, p.model_number, ''),
      category_name: firstNonEmpty(p.category_name, p.category, ''),
      price: firstNonEmpty(p.price, 0),
      msrp: firstNonEmpty(p.msrp, 0),
      condition: firstNonEmpty(p.condition, 'New'),
      condition_note: firstNonEmpty(p.condition_note, ''),
      description: firstNonEmpty(p.description, ''),
      features: featuresOf(p),
      tags: p.tags || [],
      custom_attributes: p.custom_attributes || {},
      image_list: p.image_list || p.images || [],
      package_weight: firstNonEmpty(p.package_weight, p.weight, 0),
      upc: firstNonEmpty(p.upc, ''),
      available: stock.get(String(p.sku)) || 0,
    }));

  await writeFile(OUT, JSON.stringify(out, null, 1));
  await writeFile(META, JSON.stringify({ syncedAt }));
  console.log(`Wrote ${out.length} products to data/products.json`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
