// The pages people shop from: the wall, one gun or caliber, one brand, a section, a shelf,
// and the page where you choose a size.
import { site, lifestyle, shareImage } from '../../config/site.js';
import { featuredFits } from '../../config/shelves.js';
import { formatPrice } from '../lib/rules.js';
import { layout, esc, jsonLd, breadcrumbs } from './layout.js';
import { toLines } from '../lib/store.js';
import { diagramSection, mainPicture } from './diagram.js';
import { PLACEHOLDER_IMG, count, cabinet, lineList, pickStrip, productLines, productRow, shelfPhoto, stripSrc } from './parts.js';

const home = { name: 'Home', url: '/' };

function collectionLd(name, path, products = [], more = {}) {
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    url: site.url + path,
    ...more,
    ...(products.length
      ? { mainEntity: { '@type': 'ItemList', itemListElement: products.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: site.url + p.url, name: p.name })) } }
      : {}),
  });
}

/** Guns and calibers for the strip: the picks from config, with the current one marked. */
function fitChips(fits, current) {
  const picks = featuredFits.map((id) => fits.find((f) => f.id === id)).filter((f) => f && f.inStock);
  if (current && !picks.includes(current)) picks.unshift(current);
  return [
    { label: 'All guns & calibers', url: '/for/', all: true },
    ...picks.map((f) => ({ label: f.label, url: f === current ? '/' : f.url, current: f === current })),
  ];
}

// ---------- Home: the wall ----------
export function homePage({ nav, store, brands, guides }) {
  const named = new Set();
  const sections = store.sections.filter((s) => s.wall.length);
  const body = `
${pickStrip({ img: lifestyle.homeHero, h1: 'Gun parts, reloading and hunting supplies', chips: fitChips(store.fits) })}
<div class="wrap wide">
  <nav class="jump" aria-label="Sections"><ul>${sections
    .map((s) => `<li><a href="#${s.slug}"><img src="${esc(stripSrc(s.photo, 900, 150))}" alt="" decoding="async"><span>${esc(s.name)}</span></a></li>`)
    .join('')}</ul></nav>
  <div class="wall">${sections
    .map(
      (s, i) => `<section id="${s.slug}" aria-labelledby="h-${s.slug}">
  <h2 class="sign" id="h-${s.slug}"><a href="${s.url}"><picture><source media="(min-width: 1180px)" srcset="${esc(stripSrc(s.photo, 1600, 150))}"><img src="${esc(stripSrc(s.photo, 900, 150))}" alt=""${i < 2 ? '' : ' loading="lazy"'} decoding="async"></picture><span>${esc(s.name)}</span></a></h2>
  ${cabinet(s.wall.map((shelf) => ({ shelf })), { named, eager: i < 2 })}
</section>`
    )
    .join('')}</div>
</div>
${brandStrip(brands)}
${
  guides.length
    ? `<section class="wrap wide guides-teaser"><h2>Guides and how-tos</h2><ul>${guides
        .slice(0, 3)
        .map((g) => `<li><a href="${g.url}"><b>${esc(g.title)}</b><span>${esc(g.description)}</span></a></li>`)
        .join('')}</ul></section>`
    : ''
}`;
  const ld = jsonLd([
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.legalName,
      url: site.url,
      logo: site.url + '/img/logo.png',
      email: site.contactEmail,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.name,
      url: site.url,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: site.url + '/search/?q={search_term_string}' },
        'query-input': 'required name=search_term_string',
      },
    },
  ]);
  return layout({
    title: `${site.name} | Gun Parts, Reloading Supplies & Hunting Gear`,
    description: site.description,
    path: '/',
    nav,
    // Every section is on the page, so the menu row would only repeat it.
    menu: false,
    head: ld,
    body,
    scripts: ['/js/home.js'],
  });
}

function brandStrip(brands) {
  if (!brands.length) return '';
  return `<section class="brands wrap wide" aria-label="Shop by brand" data-carousel>
  <div class="brands-head"><h2>Shop by brand</h2><span><a href="/brands/">All brands</a><button type="button" class="car-btn" data-prev aria-label="Previous brands">‹</button><button type="button" class="car-btn" data-next aria-label="More brands">›</button></span></div>
  <ul class="brand-track" data-track tabindex="0" aria-label="Brands">${brands
    .map(
      (x) => `<li><a class="brand-card" href="${x.url}">${
        x.logo ? `<img src="${esc(x.logo)}" alt="${esc(x.name)}" loading="lazy">` : `<span class="brand-word">${esc(x.name)}</span>`
      }</a></li>`
    )
    .join('')}</ul>
</section>`;
}

// ---------- One gun, one caliber or one brand ----------

/** A shelf with more than this shows its first few here and links to the rest. */
const GROUP_MAX = 8;
const GROUP_SHOWN = 6;

/**
 * The wall cut down to the shelves that have something, then a look at each shelf.
 * query: what the shelf's own page should be narrowed to, e.g. "for=1911".
 * tiles: false leaves out the wall.
 */
function groupsBody(groups, query, what, { tiles = true } = {}) {
  const stocked = groups.filter((g) => g.inStock);
  const gone = [...new Set(groups.flatMap((g) => g.products.filter((p) => !p.inStock)))];
  const group = (g) => {
    const url = `${g.shelf.url}?${query}`;
    const { inStock } = toLines(g.products);
    const more = inStock.length > GROUP_MAX;
    const all = `See all ${g.inStock} in ${g.shelf.name.toLowerCase()} for ${what}`;
    return `<section class="group"><h2><a href="${url}">${esc(g.shelf.name)} <small>${g.inStock}</small></a></h2>
${lineList(more ? inStock.slice(0, GROUP_SHOWN) : inStock)}${more ? `<p class="see-all"><a href="${url}" aria-label="${esc(all)}">See all ${g.inStock} ›</a></p>` : ''}</section>`;
  };
  return `${tiles && stocked.length > 1 ? cabinet(stocked.map((g) => ({ shelf: g.shelf, url: `${g.shelf.url}?${query}`, n: g.inStock })), { eager: true }) : ''}
${stocked.length || !tiles ? '' : '<p class="oos-note">Nothing in stock right now. We don\'t take backorders, so check back soon.</p>'}
${stocked.map(group).join('')}
${gone.length ? `<section class="group">${productLines(gone)}</section>` : ''}`;
}

export function fitPage({ nav, store, fit }) {
  if (fit.diagram) return diagramPage({ nav, store, fit });
  const gun = fit.kind === 'gun';
  const h1 = gun ? `${fit.label} parts and gear` : `Everything for ${fit.label}`;
  const body = `
${pickStrip({ img: lifestyle.homeHero, h1, lead: `${fit.inStock} in stock`, chips: fitChips(store.fits, fit) })}
<div class="wrap wide">${groupsBody(fit.shelves, `for=${fit.id}`, fit.label)}
${NOT_SURE}</div>`;
  return layout({
    title: gun ? `${fit.label} Parts & Accessories | ${site.name}` : `${fit.label} Reloading, Parts & Gear | ${site.name}`,
    description: `${count(fit.inStock, 'item')} in stock for ${fit.label} at ${site.name}: ${fit.shelves.slice(0, 5).map((s) => s.shelf.name.toLowerCase()).join(', ')}. Free shipping on every order.`,
    path: fit.url,
    nav,
    head: collectionLd(h1, fit.url, fit.products.filter((p) => p.inStock)),
    body: body + fitCrumbs(fit),
  });
}

const NOT_SURE = '<p class="fine">Sorted by what each listing says it fits. Not sure about a part? <a href="/contact/">Ask us</a> before you order.</p>';
const fitCrumbs = (fit) => breadcrumbLd([home, { name: 'Guns and calibers', url: '/for/' }, { name: fit.label, url: fit.url }]);

/** A gun with a parts diagram: the diagram, every kind of part, then what isn't on the drawing. */
function diagramPage({ nav, store, fit }) {
  const d = fit.diagram;
  const h1 = `${fit.label} parts diagram`;
  const query = `for=${fit.id}`;
  const stocked = fit.shelves.filter((g) => g.inStock);
  const others = fit.shelves
    .map((g) => ({ ...g, products: g.products.filter((p) => d.rest.includes(p)) }))
    .filter((g) => g.products.length)
    .map((g) => ({ ...g, inStock: g.products.filter((p) => p.inStock).length }));
  const [, width, height] = d.art.wide.files.at(-1);
  const body = `
${pickStrip({ img: lifestyle.homeHero, h1, lead: `${fit.inStock} in stock`, chips: fitChips(store.fits, fit) })}
<div class="wrap wide">${diagramSection(d)}
${stocked.length ? `<h2>Everything for ${esc(fit.label)} by kind</h2>\n${cabinet(stocked.map((g) => ({ shelf: g.shelf, url: `${g.shelf.url}?${query}`, n: g.inStock })))}` : ''}
${others.length ? groupsBody(others, query, fit.label, { tiles: false }) : ''}
${NOT_SURE}</div>`;
  return layout({
    title: `${fit.label} Parts Diagram & Parts for Sale | ${site.name}`,
    description: `Exploded ${fit.label} parts diagram with ${d.parts.length} numbered parts. Pick a number to see that part's price and stock. ${count(fit.inStock, 'item')} in stock, with free shipping on every order.`,
    path: fit.url,
    nav,
    head: collectionLd(h1, fit.url, fit.products.filter((p) => p.inStock), {
      primaryImageOfPage: { '@type': 'ImageObject', contentUrl: site.url + mainPicture(d.art), caption: h1, width, height },
    }),
    // A JPEG 1200 wide, because not every app that shows a shared link reads WebP.
    ogImage: { url: `${shareImage.origin}/img/diagrams/${d.art.share}`, alt: `${h1} with numbered parts`, width: 1200, height: Math.round((1200 * height) / width) },
    body: body + fitCrumbs(fit),
    scripts: ['/js/diagram.js'],
  });
}

/** For people who know what broke but not what it's called. */
function diagramLinks(store) {
  const fits = store.fits.filter((f) => f.diagram);
  return fits.length ? `<div class="dg-links"><b>Not sure what a part is called? Find it on a drawing:</b><ul class="chips">${fits.map((f) => `<li><a class="chip" href="${f.url}">${esc(f.label)} parts diagram</a></li>`).join('')}</ul></div>` : '';
}

/** Breadcrumbs for search engines only, where the page already shows the way back. */
function breadcrumbLd(items) {
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site.url + it.url })),
  });
}

/** "Ruger 10/22" under the heading Ruger is just "10/22". */
const shortLabel = (fit, heading) => (fit.label.startsWith(heading + ' ') ? fit.label.slice(heading.length + 1) : fit.label).replace(/ muzzleloaders$/, heading === 'Muzzleloaders' ? '' : '$&');

/** Every gun and caliber on one page. */
export function fitsIndexPage({ nav, store }) {
  const column = (kind, title) => {
    const groups = new Map();
    for (const f of store.fits) if (f.kind === kind && f.inStock) groups.set(f.group, [...(groups.get(f.group) || []), f]);
    // Makers with a single entry share one heading, so the page isn't mostly headings.
    const single = kind === 'gun' ? [...groups.values()].filter((g) => g.length === 1).flat() : [];
    const rest = [...groups].filter(([, g]) => kind !== 'gun' || g.length > 1);
    const block = (name, list) => `<h3>${esc(name)}</h3><ul class="fit-list">${list.map((f) => `<li><a href="${f.url}">${esc(shortLabel(f, name))} <i>${f.inStock}</i></a></li>`).join('')}</ul>`;
    const [first, more] = [single.filter((f) => f.inStock >= 20), single.filter((f) => f.inStock < 20)];
    return `<section><h2>${title}</h2>${first.length ? `<ul class="fit-list fit-big">${first.map((f) => `<li><a href="${f.url}">${esc(f.label)} <i>${f.inStock}</i></a></li>`).join('')}</ul>` : ''}${rest.map(([name, list]) => block(name, list)).join('')}${more.length ? block('More', more) : ''}</section>`;
  };
  return layout({
    title: `Shop by Gun or Caliber | ${site.name}`,
    description: 'Find parts, magazines, reloading dies and accessories by gun model or caliber: 1911, Glock, Ruger 10/22, 9mm, .308 and more.',
    path: '/for/',
    nav,
    head: collectionLd('Guns and calibers', '/for/'),
    body: `<div class="wrap wide">${breadcrumbs([home, { name: 'Guns and calibers', url: '/for/' }])}<h1>What's it for?</h1>
${diagramLinks(store)}
<div class="fit-cols">${column('gun', 'Guns')}${column('caliber', 'Calibers and gauges')}</div></div>`,
  });
}

export function brandPage({ nav, brand }) {
  const inStock = brand.products.filter((p) => p.inStock).length;
  const body = `<div class="wrap wide">${breadcrumbs([home, { name: 'Brands', url: '/brands/' }, { name: brand.name, url: brand.url }])}
<h1>${esc(brand.name)} <small>${inStock} in stock</small></h1>
${groupsBody(brand.shelves, `brand=${encodeURIComponent(brand.name)}`, brand.name)}</div>`;
  return layout({
    title: `${brand.name} Parts & Supplies | ${site.name}`,
    description: `Shop ${brand.products.length} ${brand.name} parts and supplies at ${site.name}. Real stock counts and free shipping on every order.`,
    path: brand.url,
    nav,
    head: collectionLd(`${brand.name} at ${site.name}`, brand.url),
    body,
  });
}

export function brandsIndexPage({ nav, brands }) {
  const sorted = [...brands].sort((a, b) => a.name.localeCompare(b.name));
  return layout({
    title: `Shop by Brand | ${site.name}`,
    description: `Every brand we carry at ${site.name}, from Lee Precision to Glock factory parts.`,
    path: '/brands/',
    nav,
    body: `<div class="wrap">${breadcrumbs([home, { name: 'Brands', url: '/brands/' }])}<h1>Shop by brand</h1>
<ul class="brand-list">${sorted.map((x) => `<li><a href="${x.url}">${esc(x.name)} <small>${x.products.length}</small></a></li>`).join('')}</ul></div>`,
  });
}

// ---------- A section and a shelf ----------
export function sectionPage({ nav, section, store }) {
  const fits = store.fits
    .map((fit) => ({ fit, n: new Set(section.shelves.flatMap((s) => s.products.filter((p) => p.inStock && p.madeFor.includes(fit)))).size }))
    .filter((x) => x.n >= 3)
    .sort((a, b) => b.n - a.n)
    .slice(0, 16);
  const body = `
<section class="pick pick-section"><img class="pick-img" src="${esc(stripSrc(section.photo, 1600, 320))}" alt="${esc(section.photo.alt)}" fetchpriority="high" decoding="async">
<div class="wrap wide pick-in"><h1>${esc(section.name)} <small>${section.inStock} in stock</small></h1></div></section>
<div class="wrap wide">
  ${breadcrumbs([home, { name: section.name, url: section.url }])}
  <div class="wall-one">${cabinet(section.wall.map((shelf) => ({ shelf, n: shelf.inStock })), { eager: true })}</div>
  ${section.name === 'Gun Parts' ? diagramLinks(store) : ''}
  ${fits.length > 1 ? `<h2>Or start with the gun or caliber</h2><ul class="chips">${fits.map(({ fit, n }) => `<li><a class="chip" href="${fit.url}">${esc(fit.label)} <i>${n}</i></a></li>`).join('')}<li><a class="chip chip-all" href="/for/">All guns & calibers</a></li></ul>` : ''}
</div>`;
  return layout({
    title: `${section.name} | ${site.name}`,
    description: `Shop ${section.name.toLowerCase()} at ${site.name}: ${section.wall.slice(0, 6).map((s) => s.name.toLowerCase()).join(', ')}. Real stock counts and free shipping on every order.`,
    path: section.url,
    nav,
    head: collectionLd(section.name, section.url),
    body,
  });
}

export function shelfPage({ nav, shelf }) {
  const { section } = shelf;
  const brands = [...new Set(shelf.products.filter((p) => p.inStock).map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  // Guns: the most products first. Calibers: in the order of config, which goes by size.
  const guns = shelf.fits.filter((x) => x.fit.kind === 'gun').sort((a, b) => b.n - a.n);
  const calibers = shelf.fits.filter((x) => x.fit.kind === 'caliber');
  const chips = [...guns, ...calibers];
  const chip = ({ fit, n }) => `<a class="chip" data-pick="${fit.id}" href="${shelf.url}?for=${fit.id}">${esc(fit.label)} <i>${n}</i></a>`;
  const siblings = section.wall.filter((s) => s.section === section);
  const body = `<div class="wrap wide shelf">
  ${breadcrumbs([home, { name: section.name, url: section.url }, { name: shelf.name, url: shelf.url }])}
  <div class="shelf-head"><img src="${esc(shelfPhoto(shelf))}" alt="" width="240" height="180" style="view-transition-name:s-${shelf.slug}"><h1>${esc(shelf.name)} <small><span data-count>${shelf.inStock}</span> in stock<span data-count-for></span></small></h1></div>
  <div class="shelf-cols">
  <nav class="rail" aria-label="${esc(section.name)}"><b>${esc(section.name)}</b><ul>${siblings.map((s) => `<li><a href="${s.url}"${s === shelf ? ' aria-current="page"' : ''}>${esc(s.name)}</a></li>`).join('')}</ul></nav>
  <div data-list>
    ${
      chips.length > 1 || brands.length > 1
        ? `<div class="bar">
      ${chips.length > 1 ? `<div class="bar-fits" role="group" aria-label="What's it for?"><b>What's it for?</b><div class="bar-chips${chips.length > 8 ? ' two-rows' : ''}">${chips.map(chip).join('')}</div></div>` : ''}
      <div class="bar-tools">${brands.length > 1 ? `<label>Brand <select data-brand-pick><option value="">All</option>${brands.map((b) => `<option>${esc(b)}</option>`).join('')}</select></label>` : ''}
      <label>Sort <select data-sort><option value="">Name</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label></div>
    </div>`
        : ''
    }
    ${shelf.inStock ? '' : '<p class="oos-note">Nothing in stock right now. We don\'t take backorders, so check back soon.</p>'}
    ${productLines(shelf.products)}
    <p class="none" data-none hidden>Nothing on this shelf matches both. <button type="button" class="linklike" data-clear>Show everything</button></p>
    <p class="also-for" data-also hidden></p>
  </div>
  </div>
  <section class="more-shelves"><h2>More in ${esc(section.name.toLowerCase())}</h2>${cabinet(siblings.filter((s) => s !== shelf).map((s) => ({ shelf: s })))}</section>
</div>`;
  return layout({
    title: `${shelf.name} | ${section.name} | ${site.name}`,
    description: `${count(shelf.inStock, 'item')} in stock in ${shelf.name.toLowerCase()} at ${site.name}. Real stock counts, fair prices and free shipping on every order.`,
    path: shelf.url,
    nav,
    head: collectionLd(shelf.name, shelf.url, shelf.products.filter((p) => p.inStock)),
    body,
    scripts: ['/js/list.js'],
  });
}

// ---------- Choose a size ----------
export function sizesPage({ nav, family }) {
  const inStock = family.sizes.filter((p) => p.inStock);
  const gone = family.sizes.filter((p) => !p.inStock);
  const { shelf } = family.sizes[0];
  const low = Math.min(...(inStock.length ? inStock : family.sizes).map((p) => p.price));
  const one = family.word.replace(/s$/, '').replace(/finishe$/, 'finish');
  const description = (family.holder && family.holder.description) || (family.sizes.find((p) => p.description) || {}).description || '';
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'ProductGroup',
    name: family.name,
    productGroupID: family.url.split('/')[2],
    url: site.url + family.url,
    ...(family.brand ? { brand: { '@type': 'Brand', name: family.brand } } : {}),
    ...(description ? { description } : {}),
    image: family.image || site.url + PLACEHOLDER_IMG,
    hasVariant: family.sizes.map((p) => ({ '@type': 'Product', name: p.name, sku: p.sku, url: site.url + p.url })),
  });
  return layout({
    title: `${family.name} | ${site.name}`,
    description: `${family.name}: ${count(family.sizes.length, one, family.word)}, ${inStock.length} in stock from ${formatPrice(low)}. Free shipping on every order.`,
    path: family.url,
    nav,
    section: shelf.section.url,
    head: ld,
    ogImage: family.image || undefined,
    body: `<div class="wrap wide product">
  ${breadcrumbs([home, { name: shelf.section.name, url: shelf.section.url }, { name: shelf.name, url: shelf.url }, { name: family.name, url: family.url }])}
  <div class="product-grid">
    <div class="gallery"><img class="main-img" src="${esc(family.image || PLACEHOLDER_IMG)}" alt="${esc(family.name)}" width="600" height="600" fetchpriority="high"></div>
    <div class="buy-col">
      <h1>${esc(family.name)}</h1>
      <p class="sku">${esc(family.brand)}</p>
      <h2 class="sizes-h">${inStock.length ? `Choose the ${esc(one)}` : 'Out of stock right now'}</h2>
      ${inStock.length ? `<ul class="rows rows-sizes">${inStock.map((p) => productRow(p, { name: p.variant })).join('')}</ul>` : ''}
      ${gone.length ? `<details class="oos"${inStock.length ? '' : ' open'}><summary>Show ${gone.length} out of stock</summary><ul class="rows rows-sizes">${gone.map((p) => productRow(p, { name: p.variant })).join('')}</ul></details>` : ''}
    </div>
  </div>
  ${description ? `<section class="details"><h2>About this part</h2><p>${esc(description)}</p></section>` : ''}
</div>`,
  });
}
