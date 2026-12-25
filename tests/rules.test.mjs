import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeNoCA, quoteCart, normalizeState } from '../src/lib/rules.js';
import { normalizeProduct, mapCategory, slugify, cleanName } from '../src/lib/catalog.js';
import { shipping, californiaRule, categoryMap } from '../config/site.js';
import { buildVeeqoOrder } from '../functions/_lib/veeqo.js';

const opts = { shipping, allowBackorders: false };
const catalog = {
  A: { sku: 'A', name: 'Glock spring', price: 1850, qty: 4, noCA: false },
  W: { sku: 'W', name: 'Wilson extractor', price: 4495, qty: 3, noCA: true },
  Z: { sku: 'Z', name: 'Sold out thing', price: 999, qty: 0, noCA: false },
};

test('Wilson brand is blocked for California, others are not', () => {
  assert.equal(computeNoCA({ brand: 'Wilson' }, californiaRule), true);
  assert.equal(computeNoCA({ brand: 'wilson combat' }, californiaRule), true);
  assert.equal(computeNoCA({ brand: 'Lee Precision' }, californiaRule), false);
});

test('a no-ca tag or NoCA attribute also blocks California', () => {
  assert.equal(computeNoCA({ brand: 'Ruger', tags: ['No-CA'] }, californiaRule), true);
  assert.equal(computeNoCA({ brand: 'Ruger', attributes: { noca: 'Yes' } }, californiaRule), true);
  assert.equal(computeNoCA({ brand: 'Ruger', attributes: { NoCA: 'no' } }, californiaRule), false);
});

test('checkout refuses Wilson parts to CA but allows them elsewhere', () => {
  const ca = quoteCart([{ sku: 'W', qty: 1 }], catalog, { state: 'california', country: 'US' }, 'standard', opts);
  assert.equal(ca.ok, false);
  assert.equal(ca.errors[0].code, 'ca');
  const tx = quoteCart([{ sku: 'W', qty: 1 }], catalog, { state: 'TX', country: 'US' }, 'standard', opts);
  assert.equal(tx.ok, true);
  const caOk = quoteCart([{ sku: 'A', qty: 1 }], catalog, { state: 'CA', country: 'US' }, 'standard', opts);
  assert.equal(caOk.ok, true);
});

test('no backorders: quantity is capped at stock and sold-out items are refused', () => {
  assert.equal(quoteCart([{ sku: 'A', qty: 5 }], catalog, null, null, opts).errors[0].code, 'stock');
  assert.equal(quoteCart([{ sku: 'Z', qty: 1 }], catalog, null, null, opts).errors[0].code, 'stock');
});

test('free standard shipping and paid faster shipping', () => {
  const std = quoteCart([{ sku: 'A', qty: 2 }], catalog, { state: 'OH' }, 'standard', opts);
  assert.equal(std.shipping, 0);
  assert.equal(std.total, 3700);
  const fast = quoteCart([{ sku: 'A', qty: 2 }], catalog, { state: 'OH' }, 'priority', opts);
  assert.equal(fast.total, 3700 + shipping.methods.find((m) => m.id === 'priority').price);
});

test('prices come from the catalog, not the cart', () => {
  const q = quoteCart([{ sku: 'A', qty: 1, price: 1 }], catalog, null, null, opts);
  assert.equal(q.subtotal, 1850);
});

test('unknown SKUs and non-US addresses are refused', () => {
  assert.equal(quoteCart([{ sku: 'NOPE', qty: 1 }], catalog, null, null, opts).errors[0].code, 'missing');
  assert.equal(quoteCart([{ sku: 'A', qty: 1 }], catalog, { state: 'ON', country: 'CA' }, 'standard', opts).errors[0].code, 'country');
});

test('Sellbrite category paths map to store menus', () => {
  assert.deepEqual(mapCategory('Sporting Goods > Hunting > Gun Parts > Pistol', categoryMap), ['Gun Parts', 'Pistol']);
  assert.deepEqual(mapCategory('Sporting Goods > Hunting > Gun Cleaning > Lubricants', categoryMap), ['Cleaning & Lube', 'Lubricants']);
  assert.deepEqual(mapCategory('Reloading Equipment', categoryMap), ['Reloading', 'Reloading Equipment']);
  assert.deepEqual(mapCategory('Sporting Goods &gt; Hunting &gt; Reloading Equipment &gt; Other', categoryMap)[0], 'Reloading');
  assert.deepEqual(mapCategory('Books & Magazines', categoryMap), ['Other Gear', 'Books & Magazines']);
  assert.deepEqual(mapCategory('Grips/Pads/Stocks', categoryMap), ['Gun Parts', 'Grips/Pads/Stocks']);
  assert.deepEqual(mapCategory('Rear Sight', categoryMap), ['Gun Parts', 'Rear Sight']);
  assert.deepEqual(mapCategory('Scope Mounts', categoryMap), ['Optics', 'Scope Mounts']);
  assert.deepEqual(mapCategory('Black Powder Accessories', categoryMap), ['Hunting', 'Black Powder Accessories']);
  assert.deepEqual(mapCategory('Other', categoryMap), ['Other Gear']);
  assert.deepEqual(mapCategory('', categoryMap), ['Other Gear']);
});

test('Sellbrite names lose the trailing ~SKU', () => {
  assert.equal(cleanName('Wilson Combat 1911 Firing Pin Return Spring, Extra Power~26', '26'), 'Wilson Combat 1911 Firing Pin Return Spring, Extra Power');
  assert.equal(cleanName('Glock 19 Spring', 'G19'), 'Glock 19 Spring');
});

test('normalizeProduct reads Sellbrite-shaped records', () => {
  const p = normalizeProduct(
    { sku: 'WC-1', name: 'Wilson Combat Thing', brand: 'Wilson Combat', price: '44.95', available: '3', category_name: 'Sporting Goods > Hunting > Gun Parts > Pistol', condition: 'Used - Good', image_list: 'https://images.sellbrite.com/a.jpg,https://images.sellbrite.com/b.jpg' },
    { categoryMap, californiaRule }
  );
  assert.equal(p.price, 4495);
  assert.equal(p.qty, 3);
  assert.equal(p.noCA, true);
  assert.equal(p.condition, 'Used');
  assert.equal(p.images.length, 2);
  assert.equal(p.url, '/p/wilson-combat-thing-wc-1/');
  assert.equal(normalizeState(' ca '), 'CA');
  assert.equal(slugify("Hoppe's No. 9 & Oil"), 'hoppes-no-9-and-oil');
});

test('Veeqo order body has the fields Veeqo needs', () => {
  const body = buildVeeqoOrder(
    { id: 'AS-1', email: 'a@b.co', contact: { phone: '' }, shippingLabel: 'Free standard shipping', address: { name: 'Pat Doe', address1: '1 Main', city: 'Austin', state: 'TX', zip: '78701' }, lines: [{ sku: 'A', price: 1850, qty: 2 }] },
    { A: 99 },
    { VEEQO_CHANNEL_ID: '12' }
  );
  assert.equal(body.order.channel_id, 12);
  assert.equal(body.order.line_items_attributes[0].sellable_id, 99);
  assert.equal(body.order.deliver_to_attributes.last_name, 'Doe');
});
