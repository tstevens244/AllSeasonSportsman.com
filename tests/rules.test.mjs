import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeNoCA, quoteCart, normalizeState } from '../src/lib/rules.js';
import { normalizeProduct, slugify, cleanName, tidyModelNumbers } from '../src/lib/catalog.js';
import { shipping, californiaRule } from '../config/site.js';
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

test('Sellbrite names lose the trailing ~SKU', () => {
  assert.equal(cleanName('Wilson Combat 1911 Firing Pin Return Spring, Extra Power~26', '26'), 'Wilson Combat 1911 Firing Pin Return Spring, Extra Power');
  assert.equal(cleanName('Glock 19 Spring', 'G19'), 'Glock 19 Spring');
});

test('normalizeProduct reads Sellbrite-shaped records', () => {
  const p = normalizeProduct(
    { sku: 'WC-1', name: 'Wilson Combat Thing', brand: 'Wilson Combat', price: '44.95', available: '3', category_name: 'Sporting Goods > Hunting > Gun Parts > Pistol', condition: 'Used - Good', image_list: 'https://images.sellbrite.com/a.jpg,https://images.sellbrite.com/b.jpg' },
    { californiaRule }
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

test('"Does not apply" is not a model number', () => {
  const model = (model_number) => normalizeProduct({ sku: 'A1', name: 'Part', price: '1.00', model_number }, { californiaRule }).modelNumber;
  assert.equal(model('Does Not Apply'), '');
  assert.equal(model("Doesn't apply"), '');
  assert.equal(model('N/A'), '');
  assert.equal(model(' SP07496 '), 'SP07496');
});

test('each part shows its own model number, not the ones of its other sizes', () => {
  // Part number, what Sellbrite says, what the store should show.
  const cases = [
    // One list on every size.
    ['MAG406', 'MAG406, MAG407', 'MAG406'],
    ['MAG407', 'MAG406, MAG407', 'MAG407'],
    ['6.1mm-SP00154', 'SP00154, SP00182', 'SP00154'],
    ['6.5mm-SP00182', 'SP00154, SP00182', 'SP00182'],
    ['90114', '90114, 90139....', '90114'],
    ['90139', '90114, 90139....', '90139'],
    ['90814', '90114, 90139....', ''],
    ['R15', 'R15, R15S', 'R15'],
    ['R15S', 'R15, R15S', 'R15S'],
    // The number of one size on the others.
    ['390556', '390556', '390556'],
    ['390541', '390556', ''],
    ['112055190', '112055190', '112055190'],
    ['112055191', '112055190', ''],
    // Words.
    ['33324', 'Glock Dummy Rounds', ''],
    ['M2.0 SMALL', 'Backstrap Grip Palmswell', ''],
    // These are right as they are: maker's numbers, packs of one part, and sets.
    ['510FDE', 'MAG510-FDE', 'MAG510-FDE'],
    ['21-13938', 'BSDKKAPPR', 'BSDKKAPPR'],
    ['CLP-PS', 'CLP-PS', 'CLP-PS'],
    ['14706~2-PACK', '14706', '14706'],
    ['14706~3-PACK', '14706', '14706'],
    ['WC Buffer-X2', '2B', '2B'],
    ['WC Buffer-X4', '2B', '2B'],
    ['V8-F64S-CR3C', '10875', '10875'],
    ['10875-3 PACK BUNDLE', '10875', '10875'],
    ["Hoppe's Bundle 1003 & 1102N", '1003, 1102N', '1003, 1102N'],
    ['SP07079', 'SP07079, SP05946', 'SP07079, SP05946'],
    ['NO-NUMBER', '', ''],
  ];
  const products = tidyModelNumbers(cases.map(([sku, modelNumber]) => ({ sku, modelNumber })));
  assert.deepEqual(products.map((p) => [p.sku, p.modelNumber]), cases.map(([sku, , shown]) => [sku, shown]));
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
