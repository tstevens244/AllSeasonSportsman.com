import { site, shipping, catalog as catalogCfg, lifestyle, lifestyleSrc, payments } from '../../config/site.js';
import { formatPrice } from '../lib/rules.js';
import { categoryUrl } from '../lib/catalog.js';
import { layout, esc, jsonLd, breadcrumbs } from './layout.js';

const PLACEHOLDER_IMG = '/img/product-placeholder.svg';

function shipWindow() {
  const std = shipping.methods[0];
  return `Ships in ${catalogCfg.handlingDays} business day${catalogCfg.handlingDays === 1 ? '' : 's'}. ${std.label}: ${std.minDays}–${std.maxDays} business days.`;
}

// The page shows the stock from build time; /js/stock.js swaps in live numbers on load.
function stockBadge(p) {
  const inner = !p.inStock
    ? '<span class="stock stock-out">Out of stock</span>'
    : p.qty <= 3
      ? `<span class="stock stock-low">Only ${p.qty} left</span>`
      : '<span class="stock stock-in">In stock</span>';
  return `<span data-stock-sku="${esc(p.sku)}">${inner}</span>`;
}

export function productCard(p) {
  const img = p.images[0] || PLACEHOLDER_IMG;
  return `<li class="card" data-sku="${esc(p.sku)}" data-brand="${esc(p.brand)}" data-instock="${p.inStock ? 1 : 0}" data-price="${p.price}" data-name="${esc(p.name.toLowerCase())}">
  <a href="${p.url}">
    <img src="${esc(img)}" alt="${esc(p.name)}" width="300" height="300" loading="lazy" decoding="async">
    <span class="card-name">${esc(p.name)}</span>
  </a>
  <span class="card-meta">${esc(p.brand)}${p.condition !== 'New' ? ` · ${esc(p.condition)}` : ''}</span>
  <span class="card-row"><b class="price">${formatPrice(p.price)}</b>${stockBadge(p)}</span>
</li>`;
}

// ---------- Home ----------
export function categoryImage(name) {
  return lifestyle.sections.find((x) => x.category === name) || lifestyle.extraCategories[name] || null;
}

function photo(img, cls, sizes, eager) {
  const srcset = img.src ? '' : ` srcset="${[800, 1400, 2200].map((w) => `${esc(lifestyleSrc(img, w))} ${w}w`).join(', ')}" sizes="${sizes}"`;
  return `<img class="${cls}" src="${esc(lifestyleSrc(img, 1400))}"${srcset} alt="${esc(img.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

// ---------- Home ----------
export function homePage({ nav, featured, topNodes, guides, brands }) {
  const byName = new Map(topNodes.map((n) => [n.name, n]));
  const sections = lifestyle.sections.filter((x) => byName.has(x.category));
  const panel = (x, sizes) => {
    const n = byName.get(x.category);
    return `<a class="panel" href="${n.url}">${photo(x, 'panel-img', sizes)}<span class="panel-text"><small>${esc(x.kicker)}</small><b>${esc(x.title)}</b><span>${esc(x.text)}</span><span class="panel-cta">${esc(x.cta)}</span></span></a>`;
  };
  // Layout like a magazine: full width, two side by side, full width, then repeat.
  let panels = '';
  for (let i = 0; i < sections.length; ) {
    const pos = i % 3;
    if (pos === 1 && sections[i + 1]) {
      panels += `<div class="panels-2">${panel(sections[i], '(max-width: 860px) 100vw, 50vw')}${panel(sections[i + 1], '(max-width: 860px) 100vw, 50vw')}</div>`;
      i += 2;
    } else {
      panels += `<div class="panels-1">${panel(sections[i], '100vw')}</div>`;
      i += 1;
    }
  }
  const others = topNodes.filter((n) => !sections.some((x) => x.category === n.name));
  const hero = lifestyle.homeHero;
  const body = `
<section class="hero">
  ${
    hero.video
      ? `<video class="hero-media" autoplay muted loop playsinline preload="metadata" poster="${esc(lifestyleSrc(hero, 1600))}"><source src="${esc(hero.video)}" type="video/mp4"></video>`
      : photo(hero, 'hero-media', '100vw', true)
  }
  <div class="wrap hero-inner">
    <h1>Gun parts, reloading and hunting supplies</h1>
    <p>Free shipping on every order. In-stock parts ship in one business day.</p>
  </div>
</section>
${
  brands.length
    ? `<section class="brands wrap" aria-label="Shop by brand" data-carousel>
  <div class="brands-head"><h2>Shop by brand</h2><span><a href="/brands/">All brands</a><button type="button" class="car-btn" data-prev aria-label="Previous brands">‹</button><button type="button" class="car-btn" data-next aria-label="More brands">›</button></span></div>
  <ul class="brand-track" data-track tabindex="0" aria-label="Brands">${brands
    .map(
      (x) => `<li><a class="brand-card" href="${x.url}">${
        x.logo ? `<img src="${esc(x.logo)}" alt="${esc(x.name)}" loading="lazy">` : `<span class="brand-word">${esc(x.name)}</span>`
      }</a></li>`
    )
    .join('')}</ul>
</section>`
    : ''
}
<section class="panels" aria-label="Shop by category">${panels}</section>
${others.length ? `<section class="wrap"><h2>More to shop</h2><ul class="chips">${others.map((n) => `<li><a href="${n.url}">${esc(n.name)} <small>${n.products.length}</small></a></li>`).join('')}</ul></section>` : ''}
<section class="wrap">
  <h2>In stock and ready to ship</h2>
  <ul class="grid">${featured.map(productCard).join('')}</ul>
</section>
${
  guides.length
    ? `<section class="wrap guides-teaser"><h2>Guides and how-tos</h2><ul>${guides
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
      logo: site.url + '/img/logo-mark.svg',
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
    head: ld,
    body,
    scripts: ['/js/home.js'],
  });
}

// ---------- Category ----------
export function categoryPage({ nav, node, page, pageCount, items, brands }) {
  const crumbs = [{ name: 'Home', url: '/' }];
  node.path.forEach((name, i) => crumbs.push({ name, url: categoryUrl(node.path.slice(0, i + 1)) }));
  const top = node.path.length === 1;
  const img = top ? categoryImage(node.name) : null;
  const children = [...node.children.values()];
  const path = node.url + (page > 1 ? `page/${page}/` : '');
  const pager =
    pageCount > 1
      ? `<nav class="pager" aria-label="Pages">${Array.from({ length: pageCount }, (_, i) => i + 1)
          .map((n) =>
            n === page ? `<span aria-current="page">${n}</span>` : `<a href="${node.url}${n > 1 ? `page/${n}/` : ''}">${n}</a>`
          )
          .join('')}</nav>`
      : '';
  const body = `
${img ? `<section class="cat-hero">${photo(img, 'hero-media', '100vw', true)}<div class="wrap"><h1>${esc(node.name)}</h1></div></section>` : ''}
<div class="wrap">
  ${breadcrumbs(crumbs)}
  ${img ? '' : `<h1>${esc(node.name)}</h1>`}
  <p class="lead">${node.products.length} item${node.products.length === 1 ? '' : 's'}. ${esc(shipWindow())}</p>
  ${children.length ? `<ul class="chips">${children.map((c) => `<li><a href="${c.url}">${esc(c.name)} <small>${c.products.length}</small></a></li>`).join('')}</ul>` : ''}
  <div class="filters" data-filters>
    <label><input type="checkbox" data-filter-stock> In stock only</label>
    ${
      brands.length > 1
        ? `<label>Brand <select data-filter-brand><option value="">All brands</option>${brands.map((b) => `<option>${esc(b)}</option>`).join('')}</select></label>`
        : ''
    }
    <label>Sort <select data-sort><option value="">Best match</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name</option></select></label>
  </div>
  <ul class="grid" data-grid>${items.map(productCard).join('')}</ul>
  ${pager}
</div>`;
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: node.name,
    url: site.url + path,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: site.url + p.url, name: p.name })),
    },
  });
  return layout({
    title: `${node.name}${page > 1 ? ` (page ${page})` : ''} | ${site.name}`,
    description: `Shop ${node.products.length} ${node.name.toLowerCase()} at ${site.name}. Real stock counts, fair prices and free shipping on every order.`,
    path,
    nav,
    head: ld,
    body,
    scripts: ['/js/category.js'],
  });
}

// ---------- Product ----------
export function productPage({ nav, p, related }) {
  const crumbs = [{ name: 'Home', url: '/' }];
  p.categoryNodes.forEach((n) => crumbs.push({ name: n.name, url: n.url }));
  crumbs.push({ name: p.name, url: p.url });
  const images = p.images.length ? p.images : [PLACEHOLDER_IMG];
  const specs = [
    ['Part / SKU', p.sku],
    ['Brand', p.brand],
    ['Manufacturer', p.manufacturer],
    ['Model number', p.modelNumber],
    ['Condition', p.condition + (p.conditionNote ? ` (${p.conditionNote})` : '')],
    ['UPC', p.upc],
    ['Shipping weight', p.weightLb ? `${p.weightLb} lb` : ''],
    ['Fits', p.fits.join(', ')],
  ].filter(([, v]) => v);

  // Both are rendered so live stock (/js/stock.js) can switch between them.
  const buyBox = `<form class="buy" novalidate data-add-to-cart data-sku="${esc(p.sku)}" data-max="${p.qty}"${p.inStock ? '' : ' hidden'}>
        <label for="qty">Qty</label>
        <input id="qty" name="qty" type="number" min="1" max="${Math.max(1, p.qty)}" value="1" inputmode="numeric">
        <button class="btn btn-orange btn-big" type="submit">Add to cart</button>
      </form>
      <p class="oos-note" data-oos-note${p.inStock ? ' hidden' : ''}>This item is out of stock. We don't take backorders, so check back or <a href="/contact/">ask us</a> when it's coming back.</p>`;

  const body = `
<div class="wrap product">
  ${breadcrumbs(crumbs)}
  <div class="product-grid">
    <div class="gallery">
      <img class="main-img" src="${esc(images[0])}" alt="${esc(p.name)}" width="600" height="600" fetchpriority="high" data-main-img>
      ${
        images.length > 1
          ? `<ul class="thumbs">${images
              .map((src, i) => `<li><button type="button" data-thumb="${esc(src)}" aria-label="Show photo ${i + 1}"><img src="${esc(src)}" alt="" width="80" height="80" loading="lazy"></button></li>`)
              .join('')}</ul>`
          : ''
      }
    </div>
    <div class="buy-col">
      <h1>${esc(p.name)}</h1>
      <p class="sku">Part # <b>${esc(p.sku)}</b>${p.brand ? ` · ${p.brandUrl ? `<a href="${p.brandUrl}">${esc(p.brand)}</a>` : esc(p.brand)}` : ''} · ${esc(p.condition)}</p>
      <p class="price-big">${formatPrice(p.price)}${p.msrp > p.price ? ` <s>${formatPrice(p.msrp)}</s> <span class="tag-sale">Save ${formatPrice(p.msrp - p.price)}</span>` : ''}</p>
      <p>${stockBadge(p)}</p>
      <p class="ship-note">${p.inStock ? esc(shipWindow()) : 'Free shipping on every order.'} Faster shipping available at checkout.</p>
      ${p.noCA ? `<p class="ca-note"><b>Cannot ship to California.</b> <a href="/california/">Why?</a></p>` : ''}
      ${buyBox}
      <p class="cart-msg" data-cart-msg role="status"></p>
    </div>
  </div>
  <section class="details">
    <h2>About this part</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    ${p.bullets.length ? `<ul class="bullets">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    <h2>Specs</h2>
    <table class="specs">${specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  </section>
  ${related.length ? `<section><h2>More ${esc(p.categoryNodes.at(-1).name.toLowerCase())}</h2><ul class="grid">${related.map(productCard).join('')}</ul></section>` : ''}
</div>`;

  const std = shipping.methods[0];
  const offer = {
    '@type': 'Offer',
    url: site.url + p.url,
    priceCurrency: 'USD',
    price: (p.price / 100).toFixed(2),
    availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    itemCondition: p.condition === 'Used' ? 'https://schema.org/UsedCondition' : p.condition === 'Refurbished' ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', name: site.legalName },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'USD' },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: catalogCfg.handlingDays, unitCode: 'DAY' },
        transitTime: { '@type': 'QuantitativeValue', minValue: std.minDays, maxValue: std.maxDays, unitCode: 'DAY' },
      },
    },
  };
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.sku,
    mpn: p.modelNumber || p.sku,
    ...(p.upc ? { gtin: p.upc } : {}),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    description: p.description || p.name,
    image: p.images.length ? p.images : [site.url + PLACEHOLDER_IMG],
    category: p.categoryPath.join(' > '),
    offers: offer,
  });

  return layout({
    title: `${p.name} | ${site.name}`,
    description: p.metaDescription,
    path: p.url,
    nav,
    head: ld,
    ogType: 'product',
    ogImage: p.images[0],
    body,
    scripts: ['/js/product.js'],
  });
}

// ---------- Brands ----------
export function brandPage({ nav, brand }) {
  const crumbs = [{ name: 'Home', url: '/' }, { name: 'Brands', url: '/brands/' }, { name: brand.name, url: brand.url }];
  const body = `<div class="wrap">${breadcrumbs(crumbs)}<h1>${esc(brand.name)}</h1>
<p class="lead">${brand.products.length} ${esc(brand.name)} item${brand.products.length === 1 ? '' : 's'}. ${esc(shipWindow())}</p>
<div class="filters" data-filters><label><input type="checkbox" data-filter-stock> In stock only</label>
<label>Sort <select data-sort><option value="">Best match</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name</option></select></label></div>
<ul class="grid" data-grid>${brand.products.map(productCard).join('')}</ul></div>`;
  return layout({
    title: `${brand.name} Parts & Supplies | ${site.name}`,
    description: `Shop ${brand.products.length} ${brand.name} parts and supplies at ${site.name}. Real stock counts and free shipping on every order.`,
    path: brand.url,
    nav,
    head: jsonLd({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${brand.name} at ${site.name}`, url: site.url + brand.url }),
    body,
    scripts: ['/js/category.js'],
  });
}

export function brandsIndexPage({ nav, brands }) {
  const sorted = [...brands].sort((a, b) => a.name.localeCompare(b.name));
  return layout({
    title: `Shop by Brand | ${site.name}`,
    description: `Every brand we carry at ${site.name}, from Lee Precision to Glock factory parts.`,
    path: '/brands/',
    nav,
    body: `<div class="wrap">${breadcrumbs([{ name: 'Home', url: '/' }, { name: 'Brands', url: '/brands/' }])}<h1>Shop by brand</h1>
<ul class="brand-list">${sorted.map((x) => `<li><a href="${x.url}">${esc(x.name)} <small>${x.products.length}</small></a></li>`).join('')}</ul></div>`,
  });
}

// ---------- Search, cart, checkout, account ----------
export function searchPage({ nav }) {
  return layout({
    title: `Search | ${site.name}`,
    description: 'Search gun parts, reloading supplies and hunting gear by part number, gun model or name.',
    path: '/search/',
    nav,
    noindex: true,
    body: `<div class="wrap"><h1 data-search-title>Search</h1><p class="lead" data-search-summary></p><ul class="grid" data-search-results></ul>
<div class="search-help" data-search-help hidden><h2>Can't find it?</h2><p>Try just the gun model (like “870”) or the part name (like “extractor”). Or <a href="/contact/">send us the part number</a> and we'll check the shelves.</p></div></div>`,
    scripts: ['/js/search-page.js'],
  });
}

export function cartPage({ nav }) {
  return layout({
    title: `Your cart | ${site.name}`,
    description: 'Your cart.',
    path: '/cart/',
    nav,
    noindex: true,
    body: `<div class="wrap narrow"><h1>Your cart</h1><div data-cart-view><p>Loading…</p></div></div>`,
    scripts: ['/js/cart-page.js'],
  });
}

export function checkoutPage({ nav }) {
  const methods = shipping.methods
    .map(
      (m, i) => `<label class="method"><input type="radio" name="method" value="${m.id}" ${i === 0 ? 'checked' : ''}>
      <span><b>${esc(m.label)}</b> · ${m.price ? formatPrice(m.price) : 'Free'}<small>${m.minDays}–${m.maxDays} business days after it ships</small></span></label>`
    )
    .join('');
  const requestNote = `<p><b>Online payment is coming soon.</b> Place your order request now and we'll hold your parts and email you a secure payment link within one business day. Nothing is charged until you pay that link.</p>`;
  let paymentBlock;
  if (payments.enabled) paymentBlock = `<div data-payment-mount></div>`;
  else if (payments.ordersLocked || payments.mode === 'preview')
    // Mock-up of the finished payment step. Inputs are disabled and have no name
    // attributes, so they can't be typed in or submitted.
    paymentBlock = `<fieldset class="pay-preview">
      <legend>Payment</legend>
      ${payments.ordersLocked ? '' : `<div class="pay-ribbon" role="note"><b>Card payment is coming soon.</b> For now, place your order request and we'll hold your parts and email you a secure payment link within one business day. Nothing is charged until you pay that link.</div>`}
      <div class="pay-mock${payments.ordersLocked ? ' pay-final' : ''}" aria-hidden="true">
        <div class="pay-tabs"><span class="on">Credit or debit card</span><span>Bank transfer</span></div>
        <p class="pay-brands">Visa · Mastercard · American Express · Discover</p>
        <label>Card number <input disabled placeholder="1234 1234 1234 1234" autocomplete="off"></label>
        <div class="row3 pay-row"><label>Expiration <input disabled placeholder="MM / YY"></label><label>Security code <input disabled placeholder="CVC"></label><label>ZIP <input disabled placeholder="Billing ZIP"></label></div>
        <label class="method"><input type="checkbox" disabled checked> <span>Billing address same as shipping</span></label>
        <p class="fine">🔒 Payments are encrypted and handled by our payment processor. We never see or store your full card number.</p>
      </div>
    </fieldset>`;
  else paymentBlock = `<div class="payment-placeholder"><h2>Payment</h2>${requestNote}</div>`;
  return layout({
    title: `Checkout | ${site.name}`,
    description: 'Checkout.',
    path: '/checkout/',
    nav,
    noindex: true,
    body: `<div class="wrap checkout">
<h1>Checkout</h1>
<form data-checkout novalidate>
  <div class="co-cols">
  <div>
    <fieldset>
      <legend>Contact</legend>
      <label>Email <input name="email" type="email" required autocomplete="email"></label>
      <label>Phone (for shipping problems only) <input name="phone" type="tel" autocomplete="tel"></label>
    </fieldset>
    <fieldset>
      <legend>Ship to</legend>
      <label>Full name <input name="name" required autocomplete="name"></label>
      <label>Address <input name="address1" required autocomplete="address-line1"></label>
      <label>Apt, suite (optional) <input name="address2" autocomplete="address-line2"></label>
      <div class="row3">
        <label>City <input name="city" required autocomplete="address-level2"></label>
        <label>State <select name="state" required autocomplete="address-level1" data-state-select></select></label>
        <label>ZIP <input name="zip" required inputmode="numeric" pattern="\\d{5}(-\\d{4})?" autocomplete="postal-code"></label>
      </div>
      <input type="hidden" name="country" value="US">
      <p class="fine">We ship within the United States only. Some gun parts cannot ship to California.</p>
    </fieldset>
    <fieldset>
      <legend>Shipping speed</legend>
      ${methods}
    </fieldset>
    ${paymentBlock}
  </div>
  <aside class="summary" data-summary><p>Loading cart…</p></aside>
  </div>
  <div class="co-errors" data-errors role="alert"></div>
  <button class="btn btn-orange btn-big" type="submit" data-place>${payments.enabled || payments.ordersLocked ? 'Place order' : 'Place order request'}</button>
  <div class="locked-msg" data-locked-msg role="status" hidden>${esc(payments.lockedMessage)} <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a></div>
</form>
</div>`,
    scripts: ['/js/checkout.js'],
  });
}

export function orderPage({ nav }) {
  return layout({
    title: `Order received | ${site.name}`,
    description: 'Order received.',
    path: '/order/',
    nav,
    noindex: true,
    body: `<div class="wrap narrow" data-order-view><h1>Thanks!</h1><p>Loading your order…</p></div>`,
    scripts: ['/js/order-page.js'],
  });
}

export function accountPage({ nav }) {
  return layout({
    title: `Your account | ${site.name}`,
    description: 'Sign in or create an account.',
    path: '/account/',
    nav,
    noindex: true,
    body: `<div class="wrap narrow">
<h1>Your account</h1>
<div data-account-signed-in hidden>
  <p>Signed in as <b data-account-email></b>. <button type="button" class="linklike" data-logout>Sign out</button></p>
  <h2>Your orders</h2>
  <div data-orders><p>Loading…</p></div>
</div>
<div class="auth-cols" data-account-signed-out hidden>
  <form data-login>
    <h2>Sign in</h2>
    <label>Email <input name="email" type="email" required autocomplete="email"></label>
    <label>Password <input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn btn-olive" type="submit">Sign in</button>
    <p class="fine">Forgot your password? <a href="/contact/">Contact us</a> for now; self-service reset is coming.</p>
  </form>
  <form data-register>
    <h2>Create an account</h2>
    <p class="fine">Track orders and check out faster. You can also check out as a guest.</p>
    <label>Name <input name="name" autocomplete="name"></label>
    <label>Email <input name="email" type="email" required autocomplete="email"></label>
    <label>Password (10+ characters) <input name="password" type="password" minlength="10" required autocomplete="new-password"></label>
    <button class="btn btn-olive" type="submit">Create account</button>
  </form>
</div>
<p class="co-errors" data-account-msg role="alert"></p>
</div>`,
    scripts: ['/js/account-page.js'],
  });
}

// ---------- Guides and plain pages ----------
export function guidesIndexPage({ nav, guides }) {
  return layout({
    title: `Guides and How-Tos | ${site.name}`,
    description: 'Plain-spoken guides on replacing gun parts, reloading with Lee equipment, cleaning and hunting prep.',
    path: '/guides/',
    nav,
    body: `<div class="wrap narrow">${breadcrumbs([{ name: 'Home', url: '/' }, { name: 'Guides', url: '/guides/' }])}<h1>Guides and how-tos</h1>
<ul class="guide-list">${guides.map((g) => `<li><a href="${g.url}"><b>${esc(g.title)}</b></a><p>${esc(g.description)}</p></li>`).join('')}</ul></div>`,
  });
}

export function guidePage({ nav, guide }) {
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: guide.date,
    author: { '@type': 'Organization', name: site.legalName },
    publisher: { '@type': 'Organization', name: site.legalName },
    mainEntityOfPage: site.url + guide.url,
  });
  return layout({
    title: `${guide.title} | ${site.name}`,
    description: guide.description,
    path: guide.url,
    nav,
    head: ld,
    ogType: 'article',
    body: `<article class="wrap narrow prose">${breadcrumbs([
      { name: 'Home', url: '/' },
      { name: 'Guides', url: '/guides/' },
      { name: guide.title, url: guide.url },
    ])}${guide.html}</article>`,
  });
}

export function plainPage({ nav, page }) {
  return layout({
    title: `${page.title} | ${site.name}`,
    description: page.description,
    path: page.url,
    nav,
    body: `<article class="wrap narrow prose">${breadcrumbs([{ name: 'Home', url: '/' }, { name: page.title, url: page.url }])}${page.html}</article>`,
  });
}

export function notFoundPage({ nav }) {
  return layout({
    title: `Page not found | ${site.name}`,
    description: 'Page not found.',
    path: '/404.html',
    nav,
    noindex: true,
    body: `<div class="wrap narrow"><h1>That page isn't here</h1><p>The part may have sold out or moved. Try the search at the top of the page, or <a href="/">start from the home page</a>.</p></div>`,
  });
}
