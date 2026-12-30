// How the store is arranged: shelves, guns and calibers, names and sizes.
// The product names are real listing names from Sellbrite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { sections, placed, shelfRules, alsoOn, sectionWords, sectionCategories, gunFits, caliberFits, featuredFits } from '../config/shelves.js';
import { californiaRule } from '../config/site.js';
import { shelve } from '../src/lib/shelves.js';
import { splitName, findFamilies, plainText } from '../src/lib/names.js';
import { normalizeProduct, slugify } from '../src/lib/catalog.js';
import { buildStore, toLines, relatedTo, sizeWord } from '../src/lib/store.js';
import { across } from '../src/templates/parts.js';
import { toRecords } from '../scripts/test-copy-data.mjs';

const shelves = sections.flatMap((s) => s.shelves);
const store = (rows) => {
  const products = rows.map(([sku, name, brand = '', available = 5, more = {}]) =>
    normalizeProduct({ sku, name, brand, price: '10.00', available, ...more }, { californiaRule })
  );
  return { products, ...buildStore(products), get: (sku) => products.find((p) => p.sku === sku) };
};

test('config/shelves.js only names shelves, guns and calibers that exist', () => {
  assert.equal(new Set(shelves).size, shelves.length, 'a shelf is listed twice');
  for (const s of sections) assert.ok(s.shelves.includes(s.general), `"${s.name}" needs a general shelf`);
  for (const s of Object.values(placed)) assert.ok(shelves.includes(s), `a product is placed on unknown shelf "${s}"`);
  for (const [name] of [...sectionWords, ...sectionCategories]) assert.ok(sections.some((s) => s.name === name), `unknown section "${name}"`);
  for (const r of shelfRules) assert.ok(shelves.includes(r.shelf), `rule for unknown shelf "${r.shelf}"`);
  for (const a of alsoOn) for (const s of [a.shelf, ...a.from]) assert.ok(shelves.includes(s), `unknown shelf "${s}"`);
  for (const s of sections.flatMap((x) => x.alsoShow || [])) assert.ok(shelves.includes(s), `unknown shelf "${s}"`);
  const ids = [...gunFits, ...caliberFits].map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length, 'a gun or caliber is listed twice');
  for (const id of featuredFits) assert.ok(ids.includes(id), `unknown pick "${id}"`);
});

test('every shelf has its photo', () => {
  // These stay hidden until something new lands there, and then show that product's photo.
  const onlyForNewThings = ['More Gun Parts', 'More Reloading', 'Rods, Kits & More', 'More Accessories'];
  for (const s of shelves.filter((x) => !onlyForNewThings.includes(x))) assert.ok(existsSync(new URL(`../public/img/shelves/${slugify(s)}.webp`, import.meta.url)), `no photo for "${s}"`);
});

test('products land on the shelf a shopper would look on', () => {
  for (const [brand, name, shelf] of [
    ['GLOCK', 'Glock Trigger Housing with Ejector, Glock Generation 4, 9mm', 'Triggers & Hammers'], // eBay files it under cleaning supplies
    ['Ruger', 'Ruger Magazine Latch Plunger Spring Ruger 10/22 & 10/22 Magnum-Ruger # B-37', 'Magazine Parts'],
    ['Wilson Combat', 'Wilson Combat 1911 Firing Pin Return Spring, Extra Power', 'Springs'],
    ['Remington', 'Remington 870 Extractor Plunger, 870 12-20-28 Gauge, 1100, 11-87', 'Firing Pins & Extractors'],
    ['Lee Precision', 'Lee Pacesetter 3-Die Set~Choose Desired Cartridge Size (308 Winchester~90507)', 'Dies'],
    ['Lee Precision', 'Lee Case Length Gauge And Shellholder, Select Desired Caliber From Menu (223 Remington~90114)', 'Case Trimming & Gauges'],
    ['Thompson/Center', 'Thompson Center Triumph Speed Breech XT Breech Plug', 'Breech Plugs & Nipples'],
    ['CVA', 'CVA Optima/Kodiak Breech Plug Wrench Steel', 'Muzzleloader Tools & Parts'],
    ['Ruger', 'Ruger Redhawk Moon clips, .357 Mag, 8 Rounds, Stainless, 3/Pack', 'Moon Clips'],
    ['HKS', 'HKS Double Speedloader Case, Black', 'Cases & Pouches'],
    ['Lucas Oil', 'Lucas Oil Extreme Duty Gun Oil, 8 oz', 'Gun Oil, CLP & Solvent'],
    ['Browning', 'Browning Buck Mark Vinyl Decal 6" White', 'Hats, Shirts & Stickers'],
  ]) assert.equal(shelve({ name, brand }).shelf, shelf, name);
});

test('small parts are also on the shelf of what they repair', () => {
  assert.deepEqual(shelve({ brand: 'Wilson Combat', name: 'Wilson Combat 1911 Firing Pin Return Spring, Extra Power' }).also, ['Firing Pins & Extractors']);
  assert.deepEqual(shelve({ brand: 'GLOCK', name: 'Glock Trigger Housing Pin For Glock 17,19' }).also, ['Triggers & Hammers']);
});

test('a shelf chosen by hand wins over the rules', () => {
  const thing = { sku: 'X-1', brand: 'GLOCK', name: 'Glock Trigger Housing with Ejector' };
  assert.equal(shelve({ ...thing, tags: ['Shelf: gun tool'] }).shelf, 'Gun Tools');
  assert.equal(shelve({ ...thing, attributes: { Color: 'Black', shelf: 'pins and screws' } }).shelf, 'Pins & Screws');
  placed['X-1'] = 'Springs';
  assert.equal(shelve({ ...thing, tags: ['shelf: Gun Tools'] }).shelf, 'Springs');
  delete placed['X-1'];
  const wrong = shelve({ ...thing, tags: ['shelf: No Such Shelf'] });
  assert.equal(wrong.shelf, 'Triggers & Hammers');
  assert.equal(wrong.unknown, 'No Such Shelf');
});

test('kinds of things the store has never carried find a shelf', () => {
  for (const [brand, name, shelf] of [
    ['Wilson Combat', 'Wilson Combat 1911 Ambidextrous Thumb Safety Stainless', 'Triggers & Hammers'],
    ['CMMG', 'CMMG AR-15 Charging Handle Mil-Spec', 'Slide, Barrel & Action'],
    ['Mossberg', 'Mossberg 500 590 Elevator 12 Gauge', 'Slide, Barrel & Action'], // lifts shells, not a sight
    ['Marlin', 'Marlin Rear Sight Elevator Marlin 882, 883, 336', 'Sights'],
    ['Lyman', 'Lyman Turbo 1200 Case Tumbler 115V', 'Case Lube & Prep'], // not a drinking cup
    ['RTIC', 'RTIC 20 oz Stainless Steel Vacuum Insulated Tumbler', 'Knives, Mugs & More'],
    ['Redding', 'Redding Competition Bushing Neck Die 243 Winchester', 'Dies'],
    ['Hornady', 'Hornady Lock-N-Load Die Bushings, 10 Pack', 'Press Parts & Lock Rings'],
    ['Warne', 'Warne Maxima 30mm High QD Rings', 'Scope Bases & Mounts'],
    ['Streamlight', 'Streamlight TLR-1 HL Weapon Light', 'Lights & Lasers'],
    ['Plano', 'Plano Tactical 36" Long Gun Case', 'Cases & Pouches'],
  ]) {
    const place = shelve({ name, brand });
    assert.equal(place.shelf, shelf, name);
    assert.ok(place.matched, name);
  }
});

test('an item no rule knows goes to the general shelf of the right section', () => {
  const guess = (thing, brandSection) => { const { shelf, why, matched } = shelve({ brand: 'New Brand', ...thing }, brandSection); assert.equal(matched, false); return [shelf, why]; };
  assert.deepEqual(guess({ name: 'Harris S-BRM 6-9 Inch Bipod' }), ['More Accessories', 'word']);
  assert.deepEqual(guess({ name: 'Hoppe\'s Boresnake Pistol 9mm .38 .357' }), ['Rods, Kits & More', 'word']);
  assert.deepEqual(guess({ name: 'Hornady XTP Bullets 9mm .355 124 Grain 100ct' }), ['More Reloading', 'word']);
  assert.deepEqual(guess({ name: 'LimbSaver AirTech Precision-Fit Pad Remington 870' }), ['More Gun Parts', 'gun']);
  assert.deepEqual(guess({ name: 'Henry Big Boy Loading Tube', category: 'Sporting Goods > Hunting > Gun Parts > Rifle' }), ['More Gun Parts', 'category']);
  assert.deepEqual(guess({ name: 'Otis Ripcord', category: 'Sporting Goods > Hunting > Gun Cleaning > Other' }), ['Rods, Kits & More', 'category']);
  assert.deepEqual(guess({ name: 'Great Plains Nipple', category: 'Sporting Goods > Hunting > Black Powder & Muzzleloading' }), ['Muzzleloader Tools & Parts', 'category']);
  assert.deepEqual(guess({ name: 'Mystery Widget' }, 'Reloading'), ['More Reloading', 'brand']);
  assert.deepEqual(guess({ name: 'Mystery Widget' }), ['Knives, Mugs & More', 'nothing']);
});

test('an unknown item can follow its brand, and its general shelf then joins the wall', () => {
  const known = [1, 2, 3].map((n) => [`A${n}`, `Acme Seating Die ${n}`, 'Acme']);
  const wall = (s, name) => s.sections.find((x) => x.name === name).wall.map((x) => x.name);
  const before = store(known);
  assert.ok(!wall(before, 'Reloading').includes('More Reloading'));
  const after = store([...known, ['A9', 'Acme Mystery Widget', 'Acme']]);
  assert.equal(after.get('A9').placing.why, 'brand');
  assert.ok(wall(after, 'Reloading').includes('More Reloading'));
  // Two products aren't enough to know what a brand makes.
  assert.equal(store([...known.slice(0, 2), ['A9', 'Acme Mystery Widget', 'Acme']]).get('A9').placing.why, 'nothing');
});

test('the wall has one row for up to 7 shelves and two even rows for up to 14', () => {
  assert.deepEqual([1, 5, 6, 7, 8, 11, 12, 13, 14, 15].map(across), [1, 5, 6, 7, 4, 6, 6, 7, 7, 5]);
});

test('guns and calibers come from the name, and only when it says so', () => {
  const fits = (brand, name) => { const s = shelve({ brand, name }); return [...s.guns, ...s.calibers].sort(); };
  assert.deepEqual(fits('Ruger', 'Ruger 10/22 Extended Magazine Release, Also For The 22 Charger'), ['ruger-10-22']);
  assert.deepEqual(fits('Smith & Wesson', 'Smith & Wesson MEDIUM Backstrap For Fullsize S&W M&P, 9mm Luger, 357 Sig, 40 S&W'), ['357-sig', '40-10mm', '9mm', 'sw-mp']);
  assert.deepEqual(fits('Browning', 'Browning Buck Mark Vinyl Decal 6" White'), []); // the logo, not the pistol
  assert.deepEqual(fits('Lee Precision', 'Lee Carbide 3-Die Set 9mm Makarov'), ['9mm-makarov']); // not plain 9mm
  assert.deepEqual(fits('CCI', 'CCI 1911-22 Something'), []);
  assert.deepEqual(fits("Hoppe's", "Hoppe's Gun Grease 1 3/4 oz Tube"), []);
});

test('a die is for its caliber, not for the gun in the cartridge name', () => {
  const s = store([['90999', 'Lee Pacesetter 3-Die Set 444 Marlin', 'Lee Precision']]);
  assert.deepEqual(s.get('90999').madeFor.map((f) => f.id), ['444']);
});

test('listing names become names people can read', () => {
  const name = (n, sku) => splitName(n, sku).title;
  assert.equal(name('Ruger Magazine Latch Plunger Spring Ruger 10/22 & 10/22 Magnum-Ruger # B-37', 'B-37'), 'Ruger Magazine Latch Plunger Spring Ruger 10/22 & 10/22 Magnum');
  assert.equal(name('Glock Trigger Housing Pin For Glock 17,19,20,21,22,23,24,25,26,27,28...SP00427', 'SP00427'), 'Glock Trigger Housing Pin For Glock 17,19,20,21,22,23,24,25,26,27,28');
  assert.equal(name('RTIC 12 oz Lowball Tumbler Stainless Steel W/Fliptop Lid*NEW*', 'Rtic Lowball 12oz-Stainless'), 'RTIC 12 oz Lowball Tumbler Stainless Steel W/Fliptop Lid');
  assert.equal(name('Lee Pacesetter 3-Die Set~Choose Desired Cartridge Size (308 Winchester~90507)', '90507'), 'Lee Pacesetter 3-Die Set, 308 Winchester');
  assert.equal(name('Magpul MOE Grip', 'MAG544-FDE'), 'Magpul MOE Grip, Flat Dark Earth'); // the colour is only in the part number
  assert.equal(name('Lee Factory Crimp Die', 'Crimp Die'), 'Lee Factory Crimp Die'); // a part number made of words stays
  assert.equal(plainText('Two P\u0430ck'), 'Two Pack'); // Cyrillic letter that looks like an a
});

test('"(size)" is only split off when the same thing comes in other sizes', () => {
  const items = [{ name: 'HKS Case (Two Pack)', qty: 1 }, { name: 'Gauge (Blue)', qty: 1 }, { name: 'Gauge (Red)', qty: 1 }];
  const { heads } = findFamilies(items);
  assert.equal(splitName('HKS Case (Two Pack)', 'X1', heads).variant, '');
  assert.equal(splitName('Gauge (Blue)', 'X2', heads).variant, 'Blue');
});

const DIE = 'Lee Pacesetter 3-Die Set~Choose Desired Cartridge Size';
const dies = [
  ['DIE-SET', DIE, 'Lee Precision', 0],
  ['90505', `${DIE} (270 Winchester~90505)`, 'Lee Precision', 1],
  ['90507', `${DIE} (308 Winchester~90507)`, 'Lee Precision', 2],
  ['90501', `${DIE} (222 Remington~90501)`, 'Lee Precision', 3],
  ['90509', `${DIE} (30-06 Springfield~90509)`, 'Lee Precision', 0],
];

test('sizes of one thing share a line, and the empty listing that held them is not for sale', () => {
  const s = store(dies);
  const shelf = s.shelves.find((x) => x.name === 'Dies');
  assert.equal(shelf.products.length, 4);
  assert.equal(shelf.inStock, 3);
  const { inStock, outOfStock } = toLines(shelf.products);
  assert.equal(inStock.length, 1);
  assert.deepEqual(inStock[0].sizes.map((p) => p.variant), ['222 Remington', '270 Winchester', '308 Winchester']);
  assert.equal(inStock[0].family.word, 'calibers');
  assert.equal(inStock[0].family.url, s.get('DIE-SET').url);
  assert.deepEqual(outOfStock.map((p) => p.sku), ['90509']);
});

test('calibers go by bullet size, whether they are in inches or millimeters', () => {
  const s = store(['7mm Remington Magnum', '308 Winchester', '30-06 Springfield', '222 Remington', '6.5 Creedmoor', '270 Winchester', '9mm Luger', '45 ACP'].map((c, i) => [`9010${i}`, `${DIE} (${c}~9010${i})`, 'Lee Precision']));
  assert.deepEqual(s.families[0].sizes.map((p) => p.variant), ['222 Remington', '6.5 Creedmoor', '270 Winchester', '7mm Remington Magnum', '30-06 Springfield', '308 Winchester', '9mm Luger', '45 ACP']);
});

test('two in stock are shown as they are', () => {
  const s = store(dies.slice(0, 3));
  assert.equal(toLines(s.shelves.find((x) => x.name === 'Dies').products).inStock.length, 2);
});

test('a listing with stock is a product, even when others share its name', () => {
  const s = store([['A1', 'Pearce Grip Extension', 'Pearce', 4], ['A2', 'Pearce Grip Extension (Two Pack)', 'Pearce', 4]]);
  assert.equal(s.get('A1').isHolder, false);
});

test('page addresses come from the listing name and never change', () => {
  const s = store(dies);
  assert.equal(s.get('90507').url, '/p/lee-pacesetter-3-die-set-choose-desired-cartridge-size-308-w-90507/');
});

test('shelves and guns count what is in stock, and empty shelves leave the wall', () => {
  const s = store([
    ['1', 'Wilson Combat 1911 Firing Pin Return Spring', 'Wilson Combat', 3],
    ['2', 'Wilson Combat 1911 Hammer Spring', 'Wilson Combat', 0],
    ['3', 'Glock Trigger Spring For Glock 19', 'GLOCK', 1],
  ]);
  const springs = s.shelves.find((x) => x.name === 'Springs');
  assert.equal(springs.inStock, 2);
  assert.deepEqual(springs.fits.map(({ fit, n }) => [fit.id, n]), [['1911', 1], ['glock', 1]]);
  assert.equal(s.fits.find((f) => f.id === '1911').inStock, 1);
  const wall = s.sections[0].wall.map((x) => x.name);
  assert.ok(wall.includes('Springs') && !wall.includes('Magazines'));
  assert.equal(s.get('1').noCA, true); // sorting doesn't touch the California rule
});

test('related products are for the same gun and in stock', () => {
  const s = store([
    ['1', 'Wilson Combat 1911 Firing Pin Return Spring', 'Wilson Combat', 3],
    ['2', 'Wilson Combat 1911 Hammer Spring', 'Wilson Combat', 0],
    ['3', 'Glock Trigger Spring For Glock 19', 'GLOCK', 1],
    ['4', 'Wilson Combat 1911 Grips Full Size', 'Wilson Combat', 1],
    ['5', "Hoppe's Gun Grease", "Hoppe's", 9],
  ]);
  assert.deepEqual(relatedTo(s.get('1'), s.products).map((p) => p.sku), ['4', '3']);
});

test('sizes are called by the right name', () => {
  assert.equal(sizeWord(['Black', 'Flat Dark Earth', 'Olive Drab Green']), 'colors');
  assert.equal(sizeWord(['Blued', 'Stainless Steel']), 'finishes');
  assert.equal(sizeWord(['223 Remington', '308 Winchester']), 'calibers');
  assert.equal(sizeWord(['#1', '#2', '#3']), 'sizes');
  assert.equal(sizeWord(['12 Gauge', '20 Gauge']), 'gauges');
});

test('a test copy is built from the public product list with the same results', () => {
  const [row] = toRecords({ 26: { sku: '26', name: 'Tidy name', listing: 'Wilson Combat 1911 Spring~26', price: 1149, qty: 4, noCA: true, image: 'https://x/a.jpg', weightLb: 0.2, brand: 'Wilson Combat' } });
  const p = normalizeProduct(row, { californiaRule });
  assert.deepEqual([p.name, p.price, p.qty, p.noCA, p.images.length], ['Wilson Combat 1911 Spring', 1149, 4, true, 1]);
});
