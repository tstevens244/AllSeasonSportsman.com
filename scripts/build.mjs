// Builds the whole static site into dist/.
// Product source: data/products.json (from `npm run sync`) or, if that is missing,
// data/sample-products.json. Site-side copy: data/copy/<SKU>.json.

import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { site, catalog as catalogCfg, shipping, californiaRule, brandAliases, payments } from '../config/site.js';
import { normalizeProduct, slugify, tidyModelNumbers } from '../src/lib/catalog.js';
import { buildStore, byDefault, relatedTo } from '../src/lib/store.js';
import { parseFrontMatter, renderMarkdown } from '../src/lib/markdown.js';
import { useAssets } from '../src/templates/layout.js';
import { mainPicture } from '../src/templates/diagram.js';
import { shelfPhoto } from '../src/templates/parts.js';
import * as T from '../src/templates/pages.js';
import * as Shop from '../src/templates/shop.js';
import { placingPage } from '../src/templates/admin.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const started = Date.now();

async function write(urlPath, html) {
  const file = urlPath.endsWith('/') ? join(DIST, urlPath, 'index.html') : join(DIST, urlPath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

async function loadRaw() {
  const live = join(ROOT, 'data/products.json');
  const file = existsSync(live) ? live : join(ROOT, 'data/sample-products.json');
  console.log(`Products from ${file.replace(ROOT + '/', '')}`);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function loadCopy() {
  const dir = join(ROOT, 'data/copy');
  const copy = {};
  if (!existsSync(dir)) return copy;
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.json')) continue;
    const c = JSON.parse(await readFile(join(dir, f), 'utf8'));
    copy[c.sku || f.replace(/\.json$/, '')] = c;
  }
  return copy;
}

async function loadMarkdownDir(dir, urlPrefix) {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  const items = [];
  for (const f of (await readdir(full)).filter((f) => f.endsWith('.md')).sort()) {
    const { data, body } = parseFrontMatter(await readFile(join(full, f), 'utf8'));
    const slug = f.replace(/\.md$/, '');
    items.push({ ...data, slug, url: `${urlPrefix}${slug}/`, html: renderMarkdown(body) });
  }
  return items;
}

/**
 * Copies styles and scripts to a folder named after what's in them and returns its address.
 * Browsers can keep that folder for good, and a returning visitor never gets a new page
 * with last week's styles.
 */
async function versionAssets() {
  const hash = createHash('sha256');
  for (const dir of ['css', 'js']) {
    for (const f of (await readdir(join(DIST, dir))).sort()) hash.update(f).update(await readFile(join(DIST, dir, f)));
  }
  const folder = `/v/${hash.digest('hex').slice(0, 10)}`;
  for (const dir of ['css', 'js']) await cp(join(DIST, dir), join(DIST, folder, dir), { recursive: true });
  return folder;
}

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(join(ROOT, 'public'), DIST, { recursive: true });
  // Rules the browser shares with the build: cart checks, and what counts as "for a 1911".
  await cp(join(ROOT, 'src/lib/rules.js'), join(DIST, 'js/rules.js'));
  await cp(join(ROOT, 'config/shelves.js'), join(DIST, 'js/shelf-rules.js'));
  await cp(join(ROOT, 'src/lib/diagram-rules.js'), join(DIST, 'js/diagram-rules.js'));
  // Public store settings for the browser.
  await write(
    '/js/store-config.js',
    `export default ${JSON.stringify({ shipping, payments, allowBackorders: catalogCfg.allowBackorders, californiaRule: { state: californiaRule.state } })};\n`
  );
  useAssets(await versionAssets());

  const [raw, copy] = await Promise.all([loadRaw(), loadCopy()]);
  const seen = new Set();
  let products = raw
    .map((r) => normalizeProduct(r, { californiaRule, copy: copy[r.sku] }))
    .filter((p) => p.price > 0 && !seen.has(p.sku) && seen.add(p.sku));
  tidyModelNumbers(products);
  if (catalogCfg.hideOutOfStock) products = products.filter((p) => p.inStock);

  // One spelling per brand: apply aliases, then use the most common capitalisation.
  for (const p of products) if (brandAliases[p.brand]) p.brand = brandAliases[p.brand];
  const spellings = new Map();
  for (const p of products) {
    if (!p.brand) continue;
    const key = p.brand.toLowerCase();
    const m = spellings.get(key) || new Map();
    m.set(p.brand, (m.get(p.brand) || 0) + 1);
    spellings.set(key, m);
  }
  const canonical = new Map([...spellings].map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1] || (/[a-z]/.test(b[0]) ? 1 : -1))[0][0]]));
  for (const p of products) if (p.brand) p.brand = canonical.get(p.brand.toLowerCase());

  const store = buildStore(products);
  const nav = store.sections.filter((x) => x.inStock).map((x) => ({ name: x.name, url: x.url }));

  const sitemap = [{ loc: '/', priority: '1.0' }];

  // Guides (GUESS: a small how-to section helps SEO and answers "will this fit" questions).
  const guides = (await loadMarkdownDir('content/guides', '/guides/')).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const pages = await loadMarkdownDir('content/pages', '/');

  // Brands: one page each, plus an index. The home page shows the biggest ones.
  const brandMap = new Map();
  for (const p of products) {
    if (!p.brand || /^(generic|unbranded|n\/?a|does not apply)$/i.test(p.brand)) continue;
    const slug = slugify(p.brand);
    if (!brandMap.has(slug)) brandMap.set(slug, { name: p.brand, url: `/b/${slug}/`, products: [] });
    p.brandUrl = `/b/${slug}/`;
    if (!p.isHolder) brandMap.get(slug).products.push(p);
  }
  const brands = [...brandMap.values()];
  for (const b of brands) {
    b.products.sort(byDefault);
    b.shelves = store.shelves
      .map((shelf) => ({ shelf, products: b.products.filter((p) => p.shelf === shelf) }))
      .map((x) => ({ ...x, inStock: x.products.filter((p) => p.inStock).length }))
      .filter((x) => x.products.length);
  }
  // Logos: drop a file named after the brand's slug into public/img/brands/
  // (e.g. lee-precision.svg or glock.png). Brands without one show their name.
  for (const b of brands) {
    const slug = b.url.split('/')[2];
    const ext = ['svg', 'png', 'webp', 'jpg'].find((e) => existsSync(join(ROOT, `public/img/brands/${slug}.${e}`)));
    b.logo = ext ? `/img/brands/${slug}.${ext}` : '';
  }
  const topBrands = [...brands].sort((a, b) => b.products.length - a.products.length || a.name.localeCompare(b.name)).slice(0, 30)
    // Logo cards first so the carousel opens on recognisable marks.
    .sort((a, b) => Boolean(b.logo) - Boolean(a.logo));

  // The pages people shop from
  await write('/', Shop.homePage({ nav, store, guides, brands: topBrands }));
  await write('/for/', Shop.fitsIndexPage({ nav, store }));
  sitemap.push({ loc: '/for/', priority: '0.8' });
  for (const fit of store.fits) {
    await write(fit.url, Shop.fitPage({ nav, store, fit }));
    if (fit.inStock) sitemap.push({ loc: fit.url, priority: '0.8', image: fit.diagram && mainPicture(fit.diagram.art) });
  }
  for (const section of store.sections) {
    await write(section.url, Shop.sectionPage({ nav, section, store }));
    sitemap.push({ loc: section.url, priority: '0.8' });
  }
  for (const shelf of store.shelves) {
    if (!shelf.products.length) continue; // "More Gun Parts" and the like, until something lands there
    await write(shelf.url, Shop.shelfPage({ nav, shelf }));
    if (shelf.inStock) sitemap.push({ loc: shelf.url, priority: '0.8' });
  }
  for (const b of brands) {
    await write(b.url, Shop.brandPage({ nav, brand: b }));
    sitemap.push({ loc: b.url, priority: '0.6' });
  }
  if (brands.length) {
    await write('/brands/', Shop.brandsIndexPage({ nav, brands }));
    sitemap.push({ loc: '/brands/', priority: '0.5' });
  }

  // Products, and one page per family where you choose the size
  for (const family of store.families) {
    await write(family.url, Shop.sizesPage({ nav, family }));
    sitemap.push({ loc: family.url, priority: '0.7' });
  }
  for (const p of products) {
    if (p.isHolder && p.family) continue; // its address is the family's page
    await write(p.url, T.productPage({ nav, p, related: relatedTo(p, products) }));
    sitemap.push({ loc: p.url, priority: '0.7' });
  }

  // Guides and plain pages
  if (guides.length) {
    await write('/guides/', T.guidesIndexPage({ nav, guides }));
    sitemap.push({ loc: '/guides/', priority: '0.5' });
    for (const g of guides) {
      await write(g.url, T.guidePage({ nav, guide: g }));
      sitemap.push({ loc: g.url, priority: '0.5' });
    }
  }
  for (const pg of pages) {
    await write(pg.url, T.plainPage({ nav, page: pg }));
    sitemap.push({ loc: pg.url, priority: '0.3' });
  }

  // App pages (not in sitemap, noindex)
  await write('/search/', T.searchPage({ nav }));
  await write('/cart/', T.cartPage({ nav }));
  await write('/checkout/', T.checkoutPage({ nav }));
  await write('/order/', T.orderPage({ nav }));
  await write('/account/', T.accountPage({ nav }));
  await write('/404.html', T.notFoundPage({ nav }));
  await write('/admin/shelves/', placingPage({ nav, products, store }));

  // Search index: short keys keep it small. Loaded only when someone types in search.
  // h is the shelf's position in /js/shelves.js, f the guns and calibers.
  const index = products
    .filter((p) => !p.isHolder)
    .map((p) => ({
      s: p.sku,
      n: p.name,
      b: p.brand,
      u: p.url,
      p: p.price,
      q: p.qty,
      i: p.images[0] || '',
      k: [p.modelNumber, p.upc, ...p.fits, ...p.keywords, ...p.tags].filter(Boolean).join(' '),
      h: store.shelves.indexOf(p.shelf),
      f: p.madeFor.map((f) => f.id).join(' '),
    }));
  await write('/data/search-index.json', JSON.stringify(index));

  // What the browser needs to know about the store: search suggestions, the menu and filters.
  // It changes with the stock, so it stays out of the versioned folder.
  const inStockOf = (b) => b.products.filter((p) => p.inStock).length;
  const forBrowser = {
    sections: store.sections.map((x) => ({ name: x.name, url: x.url, n: x.inStock })),
    shelves: store.shelves.map((x) => ({
      name: x.name,
      url: x.url,
      section: x.section.url,
      photo: shelfPhoto(x),
      n: x.inStock,
      fits: Object.fromEntries(x.fits.map(({ fit, n }) => [fit.id, n])),
    })),
    fits: Object.fromEntries(store.fits.map((f) => [f.id, { label: f.label, url: f.url, n: f.inStock }])),
    brands: brands.map((b) => ({ name: b.name, url: b.url, n: inStockOf(b), logo: b.logo })).filter((b) => b.n),
  };
  await write(
    '/js/shelves.js',
    `// Written by scripts/build.mjs. Change config/shelves.js instead.\n${Object.entries(forBrowser)
      .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};\n`)
      .join('')}`
  );

  // Catalog the checkout Function checks prices and stock against. Never trust the browser's prices.
  // listing: the name in Sellbrite, when it differs. category: Sellbrite's, when the sorting
  // needed it. Both are for test copies, which have no keys and build from this file.
  const cat = {};
  for (const p of products) {
    cat[p.sku] = { sku: p.sku, name: p.name, price: p.price, qty: p.qty, noCA: p.noCA, url: p.url, image: p.images[0] || '', weightLb: p.weightLb, brand: p.brand };
    if (p.listingName !== p.name) cat[p.sku].listing = p.listingName;
    if (!p.placing.matched && p.sourceCategory) cat[p.sku].category = p.sourceCategory;
  }
  await write('/data/catalog.json', JSON.stringify(cat));
  // When this stock snapshot was taken, so /api/stock can ask Sellbrite for changes since then.
  let syncedAt = null;
  if (existsSync(join(ROOT, 'data/products.json')) && existsSync(join(ROOT, 'data/sync-meta.json'))) {
    try { syncedAt = JSON.parse(await readFile(join(ROOT, 'data/sync-meta.json'), 'utf8')).syncedAt; } catch {}
  }
  await write('/data/stock-meta.json', JSON.stringify({ syncedAt }));

  // sitemap.xml and robots.txt
  const today = new Date().toISOString().slice(0, 10);
  await write(
    '/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemap
      .map((u) => `<url><loc>${site.url}${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority>${u.image ? `<image:image><image:loc>${site.url}${u.image}</image:loc></image:image>` : ''}</url>`)
      .join('\n')}\n</urlset>\n`
  );
  await write(
    '/robots.txt',
    `User-agent: *\nDisallow: /cart/\nDisallow: /checkout/\nDisallow: /account/\nDisallow: /order/\nDisallow: /api/\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`
  );

  const oos = products.filter((p) => !p.inStock).length;
  const noCA = products.filter((p) => p.noCA).length;
  const loose = products.filter((p) => !p.placing.matched).length;
  if (loose) console.log(`${loose} products matched no shelf rule. They are listed at /admin/shelves/.`);
  console.log(
    `Built ${products.length} products (${oos} out of stock, ${noCA} no-CA), ${sitemap.length} sitemap URLs, ${guides.length} guides in ${Date.now() - started} ms`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

