// Builds the whole static site into dist/.
// Product source: data/products.json (from `npm run sync`) or, if that is missing,
// data/sample-products.json. Site-side copy: data/copy/<SKU>.json.

import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { site, catalog as catalogCfg, shipping, californiaRule, categoryMap, topCategories, brandAliases, payments } from '../config/site.js';
import { normalizeProduct, buildCategoryTree, slugify } from '../src/lib/catalog.js';
import { parseFrontMatter, renderMarkdown } from '../src/lib/markdown.js';
import * as T from '../src/templates/pages.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PER_PAGE = 48;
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

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(join(ROOT, 'public'), DIST, { recursive: true });
  // Shared rules module for the browser.
  await cp(join(ROOT, 'src/lib/rules.js'), join(DIST, 'js/rules.js'));

  const [raw, copy] = await Promise.all([loadRaw(), loadCopy()]);
  const seen = new Set();
  let products = raw
    .map((r) => normalizeProduct(r, { categoryMap, californiaRule, copy: copy[r.sku] }))
    .filter((p) => p.price > 0 && !seen.has(p.sku) && seen.add(p.sku));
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

  const tree = buildCategoryTree(products);
  const topNodes = [...tree.children.values()].sort((a, b) => {
    const ia = topCategories.indexOf(a.name);
    const ib = topCategories.indexOf(b.name);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name);
  });
  const nav = topNodes.filter((n) => topCategories.includes(n.name)).map((n) => ({ name: n.name, url: n.url }));

  // Link each product to its category nodes for breadcrumbs.
  for (const p of products) {
    let node = tree;
    p.categoryNodes = p.categoryPath.map((part) => (node = node.children.get(part)));
  }

  // In-stock first, then name. Used everywhere a list needs a default order.
  const byDefault = (a, b) => Number(b.inStock) - Number(a.inStock) || a.name.localeCompare(b.name);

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
    brandMap.get(slug).products.push(p);
    p.brandUrl = `/b/${slug}/`;
  }
  const brands = [...brandMap.values()];
  for (const b of brands) b.products.sort(byDefault);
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

  // Home
  const featured = products.filter((p) => p.inStock).sort(byDefault).slice(0, 12);
  await write('/', T.homePage({ nav, featured, topNodes, guides, brands: topBrands }));
  for (const b of brands) {
    await write(b.url, T.brandPage({ nav, brand: b }));
    sitemap.push({ loc: b.url, priority: '0.6' });
  }
  if (brands.length) {
    await write('/brands/', T.brandsIndexPage({ nav, brands }));
    sitemap.push({ loc: '/brands/', priority: '0.5' });
  }

  // Categories, paginated
  const walk = async (node) => {
    const items = [...node.products].sort(byDefault);
    const pageCount = Math.max(1, Math.ceil(items.length / PER_PAGE));
    const brands = [...new Set(items.map((p) => p.brand).filter(Boolean))].sort();
    for (let page = 1; page <= pageCount; page++) {
      const slice = items.slice((page - 1) * PER_PAGE, page * PER_PAGE);
      const path = node.url + (page > 1 ? `page/${page}/` : '');
      await write(path, T.categoryPage({ nav, node, page, pageCount, items: slice, brands }));
      sitemap.push({ loc: path, priority: node.path.length === 1 ? '0.8' : '0.6' });
    }
    for (const child of node.children.values()) await walk(child);
  };
  for (const n of topNodes) await walk(n);

  // Products
  for (const p of products) {
    const leaf = p.categoryNodes.at(-1);
    const related = leaf.products.filter((o) => o.sku !== p.sku && o.inStock).slice(0, 8);
    await write(p.url, T.productPage({ nav, p, related }));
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

  // Search index: short keys keep it small. Loaded only when someone types in search.
  const index = products.map((p) => ({
    s: p.sku,
    n: p.name,
    b: p.brand,
    c: p.categoryPath.join(' '),
    u: p.url,
    p: p.price,
    q: p.inStock ? 1 : 0,
    i: p.images[0] || '',
    k: [p.modelNumber, p.upc, ...p.fits, ...p.keywords, ...p.tags].filter(Boolean).join(' '),
  }));
  await write('/data/search-index.json', JSON.stringify(index));

  // Catalog the checkout Function checks prices and stock against. Never trust the browser's prices.
  const cat = {};
  for (const p of products) cat[p.sku] = { sku: p.sku, name: p.name, price: p.price, qty: p.qty, noCA: p.noCA, url: p.url, image: p.images[0] || '', weightLb: p.weightLb, brand: p.brand };
  await write('/data/catalog.json', JSON.stringify(cat));
  // When this stock snapshot was taken, so /api/stock can ask Sellbrite for changes since then.
  let syncedAt = null;
  if (existsSync(join(ROOT, 'data/products.json')) && existsSync(join(ROOT, 'data/sync-meta.json'))) {
    try { syncedAt = JSON.parse(await readFile(join(ROOT, 'data/sync-meta.json'), 'utf8')).syncedAt; } catch {}
  }
  await write('/data/stock-meta.json', JSON.stringify({ syncedAt }));

  // Public store settings for the browser.
  await write(
    '/js/store-config.js',
    `export default ${JSON.stringify({ shipping, payments, allowBackorders: catalogCfg.allowBackorders, californiaRule: { state: californiaRule.state } })};\n`
  );

  // sitemap.xml and robots.txt
  const today = new Date().toISOString().slice(0, 10);
  await write(
    '/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
      .map((u) => `<url><loc>${site.url}${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`)
      .join('\n')}\n</urlset>\n`
  );
  await write(
    '/robots.txt',
    `User-agent: *\nDisallow: /cart/\nDisallow: /checkout/\nDisallow: /account/\nDisallow: /order/\nDisallow: /api/\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`
  );

  const oos = products.filter((p) => !p.inStock).length;
  const noCA = products.filter((p) => p.noCA).length;
  console.log(
    `Built ${products.length} products (${oos} out of stock, ${noCA} no-CA), ${sitemap.length} sitemap URLs, ${guides.length} guides in ${Date.now() - started} ms`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

