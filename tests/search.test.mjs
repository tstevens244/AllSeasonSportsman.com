// The search box, run the way the browser runs it but on a handful of products.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const shelves = [
  { name: 'Springs', url: '/c/gun-parts/springs/', section: '/c/gun-parts/', photo: 's.webp', n: 6, fits: { 1911: 2, glock: 4 } },
  { name: 'Recoil Springs & Guide Rods', url: '/c/gun-parts/recoil/', section: '/c/gun-parts/', photo: 'r.webp', n: 3, fits: { 1911: 1, glock: 2 } },
  { name: 'Gun Oil, CLP & Solvent', url: '/c/cleaning/oil/', section: '/c/cleaning/', photo: 'o.webp', n: 4, fits: {} },
];
const item = (s, n, h, f = '', q = 5, b = '') => ({ s, n, b, u: `/p/${s}/`, p: 999, q, i: '', k: '', h, f });
const index = [
  item('SP05446', 'Glock Slide Lock Spring Glock 17, 20, 21', 0, 'glock'),
  item('SP00063S', 'Glock Firing Pin Spring Glock 17, 19', 0, 'glock'),
  item('SP01', 'Glock Trigger Spring For Glock 19', 0, 'glock'),
  item('SP02', 'Glock Magazine Catch Spring', 0, 'glock', 0),
  item('SP03', 'Glock Guide Rod & Recoil Spring Assembly For Glock 19', 1, 'glock'),
  item('SP04', 'Glock Recoil Spring', 1, 'glock'),
  item('26', '1911 Firing Pin Return Spring', 0, '1911'),
  item('B-37', 'Ruger Magazine Latch Plunger Spring Ruger 10/22', 0, 'ruger-10-22'),
  item('3084', 'Safety Cap', 2),
  item('H308', 'Hornady Neck Sizer Die 30 Caliber (.308)', 2, '308'),
  item('O1', "Hoppe's Lubricating Oil", 2, '', 5, "Hoppe's"),
  item('O2', 'Ballistol Oil', 2),
  item('O3', 'Lucas Oil Extreme Duty', 2),
  item('O4', 'Break-Free CLP', 2),
  item('MP1', 'Smith & Wesson M&P Backstrap', 0, 'sw-mp', 5, 'Smith & Wesson'),
];
let search, shelfJumps;
const names = async (q) => (await search(q)).map((r) => r.n);

before(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'search-'));
  await writeFile(join(dir, 'package.json'), '{"type":"module"}');
  const code = await readFile(new URL('../public/js/search.js', import.meta.url), 'utf8');
  await writeFile(join(dir, 'search.js'), code.replace("'/js/shelves.js'", "'./shelves.js'"));
  await cp(new URL('../config/shelves.js', import.meta.url), join(dir, 'shelf-rules.js'));
  const data = {
    shelves,
    sections: [{ name: 'Gun Parts', url: '/c/gun-parts/', n: 9 }, { name: 'Cleaning & Lube', url: '/c/cleaning/', n: 4 }],
    brands: [{ name: "Hoppe's", url: '/b/hoppes/', n: 27, logo: '' }],
    fits: { glock: { label: 'Glock', url: '/for/glock/', n: 6 }, 1911: { label: '1911', url: '/for/1911/', n: 3 }, 308: { label: '.308 Win', url: '/for/308/', n: 1 } },
  };
  await writeFile(join(dir, 'shelves.js'), Object.entries(data).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n'));
  globalThis.fetch = async () => ({ json: async () => index });
  ({ search, shelfJumps } = await import(pathToFileURL(join(dir, 'search.js'))));
});

test('a part number finds the part, with or without the dash', async () => {
  assert.deepEqual(await names('sp05446'), ['Glock Slide Lock Spring Glock 17, 20, 21']);
  assert.equal((await names('b37'))[0], 'Ruger Magazine Latch Plunger Spring Ruger 10/22');
  assert.equal((await names('B-37'))[0], 'Ruger Magazine Latch Plunger Spring Ruger 10/22');
});

test('a caliber is not mistaken for the start of a part number', async () => {
  assert.equal((await names('308'))[0], 'Hornady Neck Sizer Die 30 Caliber (.308)');
});

test('small words and plurals do not get in the way', async () => {
  assert.equal((await search('spring for my glock')).length, 6);
  assert.equal((await search('m&p')).length, 1);
  assert.equal((await search('s & w backstrap')).length, 1);
});

test('"oil" does not find recoil springs', async () => {
  assert.ok((await names('oil')).every((n) => !/recoil/i.test(n)));
});

test('what is in stock comes first', async () => {
  assert.equal((await names('glock spring')).at(-1), 'Glock Magazine Catch Spring');
});

test('a misspelling is read as the closest word, a wrong number is not', async () => {
  const r = await search('glock sprign');
  assert.equal(r.fixed, 'glock spring');
  assert.equal(r.length, 6);
  assert.equal((await search('sp99999')).length, 0);
});

test('suggestions lead to the right shelf, already narrowed to the gun', async () => {
  const jumps = async (q) => shelfJumps(q, await search(q)).map((j) => [j.label, j.url, j.n]);
  assert.deepEqual(await jumps('glock spring'), [
    ['Springs for Glock', '/c/gun-parts/springs/?for=glock', 4],
    ['Recoil Springs & Guide Rods for Glock', '/c/gun-parts/recoil/?for=glock', 2],
  ]);
  assert.deepEqual((await jumps('glock'))[0], ['Everything for Glock', '/for/glock/', 6]);
  assert.deepEqual((await jumps('hoppes'))[0], ["Everything from Hoppe's", '/b/hoppes/', 27]);
  assert.deepEqual(await jumps('gun parts'), [['All gun parts', '/c/gun-parts/', 9]]);
  assert.deepEqual(await jumps('sp05446'), []);
});
