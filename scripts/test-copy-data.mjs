// Gives a test copy of the site the real product list.
//
// Cloudflare builds a test copy for every branch, and those builds don't get the Sellbrite
// keys. Without this step they would show the 24 sample products. This reads the list the
// live store already shows every visitor (names, prices, stock, one photo each), so nothing
// private is involved. Descriptions and extra photos aren't in that list, so product pages
// in a test copy are shorter than on the live site.
//
// It does nothing on your own computer, on the live branch, or when the sync worked.
import { writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LIVE_STORE = 'https://allseasonsportsman.pages.dev';
const LIVE_BRANCHES = ['main', 'claude/project-thread-oqmjdu'];
const OUT = new URL('../data/products.json', import.meta.url);

/** Turns the store's public list back into the records the build reads. */
export function toRecords(catalog) {
  return Object.values(catalog).map((p) => ({
    sku: p.sku,
    name: p.listing || p.name,
    brand: p.brand,
    price: p.price / 100,
    available: p.qty,
    image_list: p.image ? [p.image] : [],
    package_weight: p.weightLb,
    tags: p.noCA ? ['no-ca'] : [],
    category_name: p.category || '',
  }));
}

async function main() {
  const { CF_PAGES, CF_PAGES_BRANCH } = process.env;
  if (!CF_PAGES || LIVE_BRANCHES.includes(CF_PAGES_BRANCH) || existsSync(OUT)) return;
  const res = await fetch(`${LIVE_STORE}/data/catalog.json`);
  if (!res.ok) {
    console.log(`Test copy: the live store's list didn't load (${res.status}), so this uses the sample products.`);
    return;
  }
  const records = toRecords(await res.json());
  await writeFile(OUT, JSON.stringify(records));
  console.log(`Test copy: using ${records.length} products from the live store's public list.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
