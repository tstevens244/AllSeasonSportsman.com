// Pieces shared by the shop pages: product lines, the wall of shelf photos and the strip
// of guns and calibers.
import { existsSync } from 'node:fs';
import { lifestyleSrc } from '../../config/site.js';
import { formatPrice } from '../lib/rules.js';
import { toLines } from '../lib/store.js';
import { esc } from './layout.js';

export const PLACEHOLDER_IMG = '/img/product-placeholder.svg';

export const count = (n, one, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

// The page shows the stock from build time; /js/stock.js swaps in live numbers on load.
export function stockBadge(p) {
  const inner = !p.inStock
    ? '<span class="stock stock-out">Out of stock</span>'
    : p.qty <= 3
      ? `<span class="stock stock-low">Only ${p.qty} left</span>`
      : '<span class="stock stock-in">In stock</span>';
  return `<span data-stock-sku="${esc(p.sku)}">${inner}</span>`;
}

const thumb = (src) => `<img src="${esc(src || PLACEHOLDER_IMG)}" alt="" width="96" height="96" loading="lazy" decoding="async">`;
const rowData = ({ name, brand, price, inStock, madeFor }) =>
  `data-name="${esc(name.toLowerCase())}" data-brand="${esc(brand)}" data-price="${price}" data-instock="${inStock ? 1 : 0}" data-for="${madeFor.map((f) => f.id).join(' ')}"`;

/**
 * One product as a line: photo, name, part number, price, stock and an Add button.
 * name: shown instead of the full name (a size chooser only needs "223 Remington").
 * folded: a size that stays hidden until its caliber or gun is picked.
 * data: more attributes for the line.
 */
export function productRow(p, { name = p.name, folded = false, data = '' } = {}) {
  return `<li class="row"${folded ? ' data-size hidden' : ''} ${rowData(p)}${data}>
<a class="row-main" href="${p.url}">${thumb(p.images[0])}<span class="row-text"><b>${esc(name)}</b><small>#${esc(p.sku)}${p.brand && name === p.name ? ` · ${esc(p.brand)}` : ''}${p.condition !== 'New' ? ` · ${esc(p.condition)}` : ''}</small></span></a>
<span class="row-buy"><b class="price">${formatPrice(p.price)}</b>${stockBadge(p)}${p.inStock ? `<button type="button" class="btn-add" data-add="${esc(p.sku)}" data-max="${p.qty}" aria-label="Add ${esc(p.name)} to cart">Add</button>` : ''}</span></li>`;
}

/** Several sizes of one thing as a single line, followed by the folded sizes. */
export function familyRow(family, sizes) {
  const prices = sizes.map((p) => p.price);
  const low = Math.min(...prices);
  const madeFor = [...new Set(sizes.flatMap((p) => p.madeFor))];
  const line = { name: family.name, brand: family.brand, price: low, inStock: true, madeFor };
  return `<li class="row" data-family ${rowData(line)}>
<a class="row-main" href="${family.url}">${thumb(family.image)}<span class="row-text"><b>${esc(family.name)}</b><small>${esc(`${sizes.length} ${family.word}: ${sizes.map((p) => p.variant).join(', ')}`)}</small></span></a>
<span class="row-buy"><b class="price">${low === Math.max(...prices) ? '' : '<small>from</small> '}${formatPrice(low)}</b><span class="stock stock-in">In stock</span><a class="btn-add" href="${family.url}" aria-label="Choose from ${sizes.length} ${family.word} of ${esc(family.name)}">Choose</a></span></li>${sizes.map((p) => productRow(p, { folded: true })).join('')}`;
}

/** Lines from toLines(). */
export const lineList = (lines) => `<ul class="rows">${lines.map((l) => (l.family ? familyRow(l.family, l.sizes) : productRow(l.product))).join('')}</ul>`;

/** A list of products: what's in stock, then the rest behind a button. */
export function productLines(products) {
  const { inStock, outOfStock } = toLines(products);
  const rest = `<details class="oos" data-oos><summary>Show <span data-oos-count>${outOfStock.length}</span> out of stock</summary><ul class="rows">${outOfStock.map((p) => productRow(p)).join('')}</ul></details>`;
  return `${inStock.length ? lineList(inStock) : ''}${outOfStock.length ? rest : ''}`;
}

// ----- The wall -----

/** Small photo for a shelf: public/img/shelves/<slug>.webp, or its first product's photo. */
export function shelfPhoto(shelf) {
  const file = `/img/shelves/${shelf.slug}.webp`;
  if (existsSync(new URL(`../../public${file}`, import.meta.url))) return file;
  return (shelf.products.find((p) => p.inStock && p.images[0]) || { images: [PLACEHOLDER_IMG] }).images[0];
}

/** How many shelves go side by side on a computer: one row for up to 7, two rows for up to 14. */
export const across = (n) => Math.ceil(n / Math.ceil(n / 7));

/**
 * Shelves as a grid of small photos.
 * tiles: [{ shelf, url, n }]. n is shown when given.
 * named: a Set for this page. A photo keeps the same name on every page, so the browser can
 * slide it from where it was to where it goes. A name may only be used once per page.
 */
export function cabinet(tiles, { named = new Set(), eager = false } = {}) {
  return `<ul class="cab" style="--across:${across(tiles.length)}">${tiles
    .map(({ shelf, url = shelf.url, n }) => {
      const move = named.has(shelf.slug) ? '' : ` style="view-transition-name:s-${shelf.slug}"`;
      named.add(shelf.slug);
      return `<li><a href="${url}"><img src="${esc(shelfPhoto(shelf))}" alt="" width="240" height="180"${eager ? '' : ' loading="lazy"'} decoding="async"${move}><span><b>${esc(shelf.name)}${n ? ` <i>${n}</i>` : ''}</b></span></a></li>`;
    })
    .join('')}</ul>`;
}

/** Section photo cut to a strip, around the part of it worth seeing (focus is 0 to 1 from the top). */
export function stripSrc(img, width, height) {
  if (img.src) return img.src;
  return `${lifestyleSrc(img, width)}&h=${height}&crop=focalpoint&fp-y=${img.focus ?? 0.5}`;
}

/**
 * The strip at the top of the shop pages: what the page is, then the guns and calibers.
 * chips: [{ label, url, current }]
 */
export function pickStrip({ img, h1, lead = '', chips }) {
  return `<section class="pick">
  <img class="pick-img" src="${esc(stripSrc(img, 1600, 320))}" alt="" fetchpriority="high" decoding="async">
  <div class="wrap wide pick-in">
    <h1>${esc(h1)}${lead ? ` <small>${esc(lead)}</small>` : ''}</h1>
    <nav class="pick-row" aria-label="Shop by gun or caliber"><b>What's it for?</b><ul>${chips
      .map((c) => `<li><a class="chip${c.all ? ' chip-all' : ''}" href="${c.url}"${c.current ? ' aria-current="true"' : ''}>${esc(c.label)}${c.current ? ' <span aria-label="Clear">✕</span>' : ''}</a></li>`)
      .join('')}</ul></nav>
  </div>
</section>`;
}
