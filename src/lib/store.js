// Arranges the catalog for shoppers: which shelf each product sits on, which listings are
// sizes of the same thing, and what there is for each gun and caliber. The page templates
// only read the result. The rules themselves live in config/shelves.js.
import { sections as sectionList, gunFits, caliberFits } from '../../config/shelves.js';
import { shelve } from './shelves.js';
import { splitName, findFamilies, plainText } from './names.js';
import { slugify } from './catalog.js';
import { buildDiagram } from './diagrams.js';

/** Sizes of one thing share a single line in a list once this many are in stock. */
const GROUP_FROM = 3;

const byText = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
/** In stock first, then by name. */
export const byDefault = (a, b) => Number(b.inStock) - Number(a.inStock) || byText(a.name, b.name);
/** ".38 Special" and "#4" sort by their number. */
const bySize = (a, b) => byText(a.variant.replace(/^[.#]/, ''), b.variant.replace(/^[.#]/, ''));

/** Rough bullet size in thousandths of an inch: 7mm goes after .270, and 30-06 before .338. */
function caliberSize({ variant }) {
  const [, digits, mm] = variant.match(/^\.?(\d+(?:\.\d+)?)( ?mm)?/i) || [];
  if (!digits) return Infinity;
  if (mm || digits.includes('.') || digits.length === 1) return Number(digits) / 0.0254;
  return digits.length === 2 ? Number(digits) * 10 : Number(digits);
}
const byCaliber = (a, b) => caliberSize(a) - caliberSize(b) || bySize(a, b);

const CARTRIDGE = /winchester|remington|\bmag(num)?\b|creedmoor|springfield|\bacp\b|special|\bspec\b|\bcolt\b|hornet|calib(er|re)|weatherby|savage|luger|s&w|\bbmg\b/i;

/** What to call the sizes of a family: "calibers", "gauges", "colors", "finishes"... */
export function sizeWord(variants) {
  const most = (re) => variants.filter((v) => re.test(v)).length * 2 > variants.length;
  if (most(/^#\d/)) return 'sizes';
  if (most(/gauge/i)) return 'gauges';
  if (most(/\bshot\b/i)) return 'models';
  if (most(/\b(blued?|stainless|nickel)\b/i)) return 'finishes';
  if (most(/black|gr[ae]y|green|earth|\btan\b|coyote|cherry|olive/i)) return 'colors';
  if (most(/^[\d.]+ ?(lb|#)/i)) return 'weights';
  if (most(CARTRIDGE)) return 'calibers';
  return 'sizes';
}

/** Swaps listing names for shopper-friendly ones and returns the families, keyed. */
function nameProducts(products) {
  const { heads, holders } = findFamilies(products);
  const families = new Map();
  for (const p of products) {
    const t = splitName(p.name, p.sku, heads);
    p.listingName = p.name;
    p.name = t.title;
    p.variant = t.variant;
    p.isHolder = holders.has(plainText(p.listingName).toLowerCase());
    if (!t.family) continue;
    if (!families.has(t.family)) families.set(t.family, { key: t.family, name: t.base, holder: null, sizes: [] });
    const family = families.get(t.family);
    if (p.isHolder) family.holder = p;
    else family.sizes.push(p);
  }
  for (const [key, f] of families) {
    if (f.sizes.length < 2) { families.delete(key); continue; }
    // Two listings with the same size are told apart by their part number.
    for (const p of f.sizes) {
      if (f.sizes.some((o) => o !== p && o.variant.toLowerCase() === p.variant.toLowerCase())) p.sameSize = true;
    }
    for (const p of f.sizes.filter((x) => x.sameSize)) {
      p.variant = `${p.variant} (${p.sku})`;
      p.name = `${p.name} (${p.sku})`;
    }
    f.word = sizeWord(f.sizes.map((p) => p.variant));
    f.sizes.sort(f.word === 'calibers' ? byCaliber : bySize);
    f.url = f.holder ? f.holder.url : `/p/${slugify(f.name).slice(0, 60).replace(/-+$/, '')}-sizes/`;
    f.brand = f.sizes[0].brand;
    f.image = (f.holder && f.holder.images[0]) || (f.sizes.find((p) => p.images[0]) || { images: [] }).images[0] || '';
    for (const p of f.sizes) p.family = f;
    if (f.holder) f.holder.family = f;
  }
  return families;
}

/**
 * Lines for a list of products. In-stock sizes of the same thing are grouped, everything
 * else is a line of its own. Returns { inStock: [{ product } | { family, sizes }], outOfStock: [product] }.
 */
export function toLines(products) {
  const byFamily = new Map();
  for (const p of products) if (p.inStock && p.family) byFamily.set(p.family, [...(byFamily.get(p.family) || []), p]);
  const inStock = [];
  for (const p of products.filter((x) => x.inStock)) {
    const sizes = p.family ? byFamily.get(p.family) : [];
    if (sizes.length < GROUP_FROM) inStock.push({ name: p.name, product: p });
    else if (sizes[0] === p) inStock.push({ name: p.family.name, family: p.family, sizes: p.family.sizes.filter((x) => sizes.includes(x)) });
  }
  inStock.sort((a, b) => byText(a.name, b.name));
  return { inStock, outOfStock: products.filter((p) => !p.inStock).sort(byDefault) };
}

/** Other things to show on a product's page: same gun first, then same shelf. */
export function relatedTo(p, products, limit = 6) {
  const guns = p.madeFor.filter((f) => f.kind === 'gun');
  const scored = [];
  for (const o of products) {
    if (!o.inStock || o === p || (p.family && o.family === p.family)) continue;
    const gun = guns.some((g) => o.madeFor.includes(g));
    const shelf = o.shelf === p.shelf;
    if (!gun && !shelf) continue;
    const both = p.madeFor.filter((f) => o.madeFor.includes(f)).length;
    scored.push([(gun ? 4 : 0) + (shelf ? 3 : 0) + both + (o.brand === p.brand ? 1 : 0), o]);
  }
  scored.sort((a, b) => b[0] - a[0] || byText(a[1].name, b[1].name));
  // One size per family, so six die sets don't fill the row.
  const seen = new Set();
  return scored.map(([, o]) => o).filter((o) => !o.family || (!seen.has(o.family) && seen.add(o.family))).slice(0, limit);
}

/** Map of brand to the section most of its products are in, for brands we know well enough. */
function usualSections(products, places) {
  const tally = new Map();
  products.forEach(({ brand }, i) => {
    if (!brand || !places[i].matched) return;
    const sections = tally.get(brand) || new Map();
    sections.set(places[i].section, (sections.get(places[i].section) || 0) + 1);
    tally.set(brand, sections);
  });
  const usual = new Map();
  for (const [brand, sections] of tally) {
    const [section, n] = [...sections].sort((a, b) => b[1] - a[1])[0];
    const all = [...sections.values()].reduce((a, b) => a + b, 0);
    if (all >= 3 && n / all >= 2 / 3) usual.set(brand, section);
  }
  return usual;
}

/** shelve() for every product, in the same order. */
function placeAll(products) {
  const place = (p, brandSection) =>
    shelve({ sku: p.sku, name: p.listingName, brand: p.brand, tags: p.tags, attributes: p.attributes, category: p.sourceCategory }, brandSection);
  const places = products.map((p) => place(p));
  const usual = usualSections(products, places);
  return places.map((x, i) => (x.why === 'nothing' && usual.has(products[i].brand) ? place(products[i], usual.get(products[i].brand)) : x));
}

/**
 * products: from normalizeProduct(). Each one gains: listingName, variant, family, shelf,
 * section, categoryPath, madeFor (guns and calibers), and placing (what shelve() returned).
 * Its page address never changes.
 */
export function buildStore(products) {
  const families = nameProducts(products);
  const fits = [
    ...gunFits.map(([id, label, group]) => ({ id, label, group, kind: 'gun' })),
    ...caliberFits.map(([id, label, group]) => ({ id, label, group, kind: 'caliber' })),
  ].map((f) => ({ ...f, url: `/for/${f.id}/`, products: [], shelves: [] }));
  const fitById = new Map(fits.map((f) => [f.id, f]));

  const sections = sectionList.map((s) => {
    const section = { name: s.name, slug: slugify(s.name), url: `/c/${slugify(s.name)}/`, photo: s.photo };
    section.shelves = s.shelves.map((name) => ({
      name,
      slug: slugify(name),
      url: `${section.url}${slugify(name)}/`,
      section,
      products: [],
    }));
    return section;
  });
  const shelves = sections.flatMap((s) => s.shelves);
  const shelfByName = new Map(shelves.map((s) => [s.name, s]));

  const places = placeAll(products);
  products.forEach((p, i) => {
    const place = places[i];
    p.placing = place;
    p.shelf = shelfByName.get(place.shelf);
    p.section = p.shelf.section;
    p.categoryPath = [p.section.name, p.shelf.name];
    p.category = p.section.name;
    // A .444 Marlin die is for a caliber, not for the gun named in it.
    const guns = p.section.name === 'Reloading' ? [] : place.guns;
    p.madeFor = [...guns, ...place.calibers].map((id) => fitById.get(id));
    if (p.isHolder) return; // shown through its sizes
    for (const shelf of [p.shelf, ...place.also.map((n) => shelfByName.get(n))]) shelf.products.push(p);
    for (const f of p.madeFor) f.products.push(p);
  });

  for (const shelf of shelves) {
    shelf.products.sort(byDefault);
    shelf.inStock = shelf.products.filter((p) => p.inStock).length;
    shelf.fits = fits
      .map((fit) => ({ fit, n: shelf.products.filter((p) => p.inStock && p.madeFor.includes(fit)).length }))
      .filter((x) => x.n);
  }
  for (const fit of fits) {
    fit.products.sort(byDefault);
    fit.inStock = fit.products.filter((p) => p.inStock).length;
    fit.shelves = shelves
      .map((shelf) => ({ shelf, products: shelf.products.filter((p) => p.madeFor.includes(fit)) }))
      .map((x) => ({ ...x, inStock: x.products.filter((p) => p.inStock).length }))
      .filter((x) => x.products.length);
    fit.diagram = buildDiagram(fit);
  }
  sections.forEach((section, i) => {
    // Shelves of another section that get looked for here too.
    const extra = (sectionList[i].alsoShow || []).map((n) => shelfByName.get(n));
    section.wall = [...section.shelves, ...extra].filter((s) => s.inStock);
    section.inStock = new Set(section.shelves.flatMap((s) => s.products.filter((p) => p.inStock))).size;
  });

  return { sections, shelves, fits: fits.filter((f) => f.products.length), families: [...families.values()] };
}
