import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveStock, exactStock } from '../functions/_lib/stock.js';

// Fake Sellbrite + Pages environment. Records every request so we can prove only GETs are sent.
function setup({ changes = [], perSku = {}, meta = { syncedAt: '2026-12-25T10:00:00.000Z' } } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init.method });
    const u = new URL(url);
    const rows = u.searchParams.has('sku') ? perSku[u.searchParams.get('sku')] || [] : changes;
    return new Response(JSON.stringify(rows), { headers: { 'Total-Pages': '1' } });
  };
  const store = new Map();
  globalThis.caches = { default: { match: async (k) => store.get(k.url)?.clone(), put: async (k, r) => store.set(k.url, r) } };
  const assets = { '/data/catalog.json': { A: { sku: 'A', qty: 5 }, B: { sku: 'B', qty: 0 }, C: { sku: 'C', qty: 2 } }, '/data/stock-meta.json': meta };
  const context = {
    request: new Request('https://shop.test/api/stock'),
    env: { SELLBRITE_TOKEN: 't', SELLBRITE_SECRET: 's', ASSETS: { fetch: async (u) => new Response(JSON.stringify(assets[new URL(u).pathname])) } },
    waitUntil: (p) => p,
  };
  return { calls, context };
}

test('liveStock lays Sellbrite changes over the build snapshot', async () => {
  const { calls, context } = setup({ changes: [{ sku: 'A', available: 1 }, { sku: 'B', available: 4 }] });
  const r = await liveStock(context, ['A', 'B', 'C', 'NOPE']);
  assert.equal(r.live, true);
  assert.deepEqual(r.stock, { A: 1, B: 4, C: 2 });
  assert.ok(calls.every((c) => c.method === 'GET'));
  assert.match(calls[0].url, /updated_at_min=2026-12-25T10/);
});

test('liveStock falls back to the snapshot without keys or sync time', async () => {
  const { calls, context } = setup({ meta: { syncedAt: null } });
  const r = await liveStock(context, ['A']);
  assert.equal(r.live, false);
  assert.deepEqual(r.stock, { A: 5 });
  assert.equal(calls.length, 0);
});

test('exactStock asks per SKU and ignores rows for other SKUs', async () => {
  const { calls, context } = setup({ perSku: { A: [{ sku: 'A', available: 2 }, { sku: 'A2', available: 9 }], B: [] } });
  const r = await exactStock(context.env, ['A', 'B']);
  assert.deepEqual(r, { A: 2, B: 0 });
  assert.ok(calls.every((c) => c.method === 'GET'));
});

test('exactStock refuses without keys', async () => {
  await assert.rejects(() => exactStock({}, ['A']));
});
