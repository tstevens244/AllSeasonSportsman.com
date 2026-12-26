// Shows where the rules in config/shelves.js put every product.
//   npm run shelves                      how many are on each shelf, and what no rule matched
//   npm run shelves -- "Springs"         everything on one shelf or in one section
//   npm run shelves -- fits              how many there are for each gun and caliber
//   npm run shelves -- fits glock        everything labelled for one gun or caliber
// A + means in stock. "=>" lists the other shelves it is also shown on.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { californiaRule, brandAliases } from '../config/site.js';
import { normalizeProduct } from '../src/lib/catalog.js';
import { buildStore } from '../src/lib/store.js';

const live = new URL('../data/products.json', import.meta.url);
const raw = JSON.parse(await readFile(existsSync(live) ? live : new URL('../data/sample-products.json', import.meta.url), 'utf8'));
const products = raw.map((r) => normalizeProduct(r, { californiaRule })).filter((p) => p.price > 0);
for (const p of products) p.brand = brandAliases[p.brand] || p.brand;
const store = buildStore(products);

const line = (p) => {
  const others = store.shelves.filter((s) => s !== p.shelf && s.products.includes(p)).map((s) => s.name);
  return `${p.inStock ? '+' : '-'} ${p.name}  #${p.sku}${others.length ? `  => ${others.join('; ')}` : ''}`;
};
const [what, id] = process.argv.slice(2);

if (what === 'fits' && id) {
  const fit = store.fits.find((f) => f.id === id);
  console.log(fit ? fit.products.map(line).join('\n') : `No gun or caliber called "${id}". See config/shelves.js for the names.`);
} else if (what === 'fits') {
  for (const f of store.fits) console.log(`${f.id.padEnd(22)} ${f.label.padEnd(44)} ${String(f.inStock).padStart(4)} in stock of ${f.products.length}`);
} else if (what) {
  for (const s of store.shelves.filter((s) => s.name === what || s.section.name === what)) {
    const own = products.filter((p) => p.shelf === s && !p.isHolder);
    console.log(`\n${s.section.name} > ${s.name} (${own.length})\n${own.map(line).join('\n')}`);
  }
} else {
  for (const section of store.sections) {
    console.log(`\n${section.name}: ${section.inStock} in stock`);
    for (const s of section.shelves) console.log(`  ${s.name.padEnd(30)} ${String(s.inStock).padStart(4)} in stock of ${s.products.length}`);
  }
  const loose = products.filter((p) => !p.placing.matched);
  console.log(`\nNo rule matched ${loose.length}${loose.length ? `:\n${loose.map((p) => `${line(p)}  -> ${p.shelf.name} (${p.placing.why})`).join('\n')}` : ''}`);
}
