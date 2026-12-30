// The ONE write the site makes to Sellbrite (Tyler's decision, 2026-12-25).
//
// When a website order is PAID (see ./order-paid.js), lower the `available` count of each sold SKU in
// Sellbrite so eBay, Amazon and Walmart stop offering units we no longer have.
// Veeqo can't do this for us: Sellbrite holds the stock and Veeqo only receives orders.
//
// Scope, on purpose:
//   * Only PUT /inventory, only the `available` field, only for SKUs on the order.
//   * Never products, listings, prices, orders or anything else. Don't widen it.
//   * Turned off by config `stockWriteBack.enabled` or by leaving the secrets unset.
// Docs: https://developer.sellbrite.com/endpoints/inventory-put (adjustments are queued
// and applied asynchronously; sending `available` avoids double-deducting synced orders).

import { stockWriteBack } from '../../config/site.js';

const BASE = 'https://api.sellbrite.com/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function auth(env) {
  if (!env.SELLBRITE_TOKEN || !env.SELLBRITE_SECRET) return null;
  return 'Basic ' + btoa(`${env.SELLBRITE_TOKEN}:${env.SELLBRITE_SECRET}`);
}

async function call(method, path, a, { params, body } = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    method,
    headers: { Authorization: a, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Sellbrite ${method} ${url.pathname} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function warehouseUuid(env, a) {
  if (env.SELLBRITE_WAREHOUSE_UUID) return env.SELLBRITE_WAREHOUSE_UUID;
  const list = await call('GET', '/warehouses', a);
  const rows = Array.isArray(list) ? list : list.warehouses || [];
  if (rows.length !== 1) throw new Error(`Expected 1 Sellbrite warehouse, found ${rows.length}. Set SELLBRITE_WAREHOUSE_UUID.`);
  return rows[0].uuid;
}

/**
 * change: -1 to sell (lower stock), +1 to put stock back (cancelled order).
 * Returns [{ sku, from, to }] or throws. Never sets a count below 0.
 */
export async function adjustSellbriteStock(env, lines, orderId, change = -1) {
  if (!stockWriteBack.enabled) return { skipped: 'disabled in config' };
  const a = auth(env);
  if (!a) return { skipped: 'Sellbrite keys not set' };
  const wh = await warehouseUuid(env, a);
  const done = [];
  for (const line of lines) {
    await sleep(550); // Sellbrite allows 2 requests a second
    // Read the count right before changing it, so a sale on eBay a moment ago isn't undone.
    const rows = await call('GET', '/inventory', a, { params: { sku: line.sku, warehouse_uuid: wh, limit: 100 } });
    const row = (Array.isArray(rows) ? rows : rows.inventory || []).find((r) => String(r.sku) === line.sku && (!r.warehouse_uuid || r.warehouse_uuid === wh));
    if (!row) throw new Error(`No Sellbrite inventory row for ${line.sku}`);
    const from = Math.max(0, Number(row.available) || 0);
    const to = Math.max(0, from + change * line.qty);
    await sleep(550);
    await call('PUT', '/inventory', a, {
      body: {
        inventory: {
          sku: line.sku,
          warehouse_uuid: wh,
          available: to,
          description: `${change < 0 ? 'Sold on' : 'Returned to stock from'} AllSeasonSportsman.com order ${orderId}`,
        },
      },
    });
    done.push({ sku: line.sku, from, to });
  }
  return { done };
}
