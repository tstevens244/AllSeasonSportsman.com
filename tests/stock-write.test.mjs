import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustSellbriteStock } from '../functions/_lib/sellbrite-stock-write.js';

function fake(avail) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const u = new URL(url);
    calls.push({ method: init.method, path: u.pathname, body: init.body && JSON.parse(init.body) });
    if (u.pathname === '/v1/warehouses') return new Response(JSON.stringify([{ uuid: 'W1' }]));
    if (init.method === 'GET') return new Response(JSON.stringify([{ sku: u.searchParams.get('sku'), warehouse_uuid: 'W1', available: avail[u.searchParams.get('sku')] }]));
    return new Response('');
  };
  return calls;
}
const env = { SELLBRITE_TOKEN: 't', SELLBRITE_SECRET: 's' };

test('sale lowers only `available` of sold SKUs via PUT /inventory, never below 0', async () => {
  const calls = fake({ A: 5, B: 1 });
  const r = await adjustSellbriteStock(env, [{ sku: 'A', qty: 2 }, { sku: 'B', qty: 3 }], 'AS-TEST');
  assert.deepEqual(r.done, [{ sku: 'A', from: 5, to: 3 }, { sku: 'B', from: 1, to: 0 }]);
  const writes = calls.filter((c) => c.method !== 'GET');
  assert.ok(writes.every((c) => c.method === 'PUT' && c.path === '/v1/inventory'));
  assert.deepEqual(writes.map((w) => Object.keys(w.body.inventory).sort()), [['available', 'description', 'sku', 'warehouse_uuid'], ['available', 'description', 'sku', 'warehouse_uuid']]);
});

test('cancel puts stock back', async () => {
  fake({ A: 3 });
  const r = await adjustSellbriteStock(env, [{ sku: 'A', qty: 2 }], 'AS-TEST', +1);
  assert.deepEqual(r.done, [{ sku: 'A', from: 3, to: 5 }]);
});

test('does nothing without keys', async () => {
  const calls = fake({});
  assert.deepEqual(await adjustSellbriteStock({}, [{ sku: 'A', qty: 1 }], 'X'), { skipped: 'Sellbrite keys not set' });
  assert.equal(calls.length, 0);
});

test('markOrderPaid lowers stock once, even if called twice', async () => {
  const { markOrderPaid } = await import('../functions/_lib/order-paid.js');
  const calls = fake({ A: 4 });
  const db = { status: 'awaiting_payment', data: JSON.stringify({ id: 'AS-1', lines: [{ sku: 'A', qty: 1 }] }) };
  const DB = {
    prepare: (sql) => ({
      bind: (...a) => ({
        first: async () => ({ ...db }),
        run: async () => { if (sql.startsWith('UPDATE')) { db.status = a[0]; db.data = a[1]; } },
      }),
    }),
  };
  const e = { ...env, DB };
  const r1 = await markOrderPaid(e, 'AS-1');
  assert.equal(r1.order.status, 'paid');
  assert.deepEqual(r1.order.stockSync.done, [{ sku: 'A', from: 4, to: 3 }]);
  await markOrderPaid(e, 'AS-1');
  assert.equal(calls.filter((c) => c.method === 'PUT').length, 1);
});
