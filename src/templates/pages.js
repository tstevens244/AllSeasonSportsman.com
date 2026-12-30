// Product, cart, checkout, account, guide and policy pages. The pages people shop from are
// in shop.js.
import { site, shipping, catalog as catalogCfg, payments } from '../../config/site.js';
import { formatPrice } from '../lib/rules.js';
import { itemTitle } from '../lib/titles.js';
import { layout, esc, jsonLd, breadcrumbs } from './layout.js';
import { diagramSpot } from './diagram.js';
import { PLACEHOLDER_IMG, productLines, stockBadge } from './parts.js';

function shipWindow() {
  const std = shipping.methods[0];
  return `Ships in ${catalogCfg.handlingDays} business day${catalogCfg.handlingDays === 1 ? '' : 's'}. ${std.label}: ${std.minDays}–${std.maxDays} business days.`;
}

// ---------- Product ----------
/** The other sizes of the same thing, so nobody has to go back to the list for the right one. */
function otherSizes(p) {
  if (!p.family) return '';
  const sizes = p.family.sizes.filter((o) => o.inStock || o === p);
  const gone = p.family.sizes.length - sizes.length;
  if (sizes.length < 2 && !gone) return '';
  return `<div class="sizes"><b>${esc(p.family.word[0].toUpperCase() + p.family.word.slice(1))}</b><ul class="chips">${sizes
    .map((o) => `<li><a class="chip" href="${o.url}"${o === p ? ' aria-current="true"' : ''}>${esc(o.variant)}</a></li>`)
    .join('')}${gone ? `<li><a class="chip chip-all" href="${p.family.url}">${gone} out of stock</a></li>` : ''}</ul></div>`;
}

export function productPage({ nav, p, related }) {
  const crumbs = [
    { name: 'Home', url: '/' },
    { name: p.section.name, url: p.section.url },
    { name: p.shelf.name, url: p.shelf.url },
    { name: p.name, url: p.url },
  ];
  const images = p.images.length ? p.images : [PLACEHOLDER_IMG];
  const gun = p.madeFor.find((f) => f.kind === 'gun' && related.some((o) => o.madeFor.includes(f)));
  const specs = [
    ['Part / SKU', p.sku],
    ['Brand', p.brand],
    ['Manufacturer', p.manufacturer],
    ['Model number', p.modelNumber],
    ['Condition', p.condition + (p.conditionNote ? ` (${p.conditionNote})` : '')],
    ['UPC', p.upc],
    ['Shipping weight', p.weightLb ? `${p.weightLb} lb` : ''],
    ['Fits', p.fits.join(', ')],
    ['For', p.fits.length ? '' : p.madeFor.map((f) => f.label).join(', ')],
  ].filter(([, v]) => v);

  // Both are rendered so live stock (/js/stock.js) can switch between them.
  const buyBox = `<form class="buy" novalidate data-add-to-cart data-sku="${esc(p.sku)}" data-max="${p.qty}"${p.inStock ? '' : ' hidden'}>
        <label for="qty">Qty</label>
        <input id="qty" name="qty" type="number" min="1" max="${Math.max(1, p.qty)}" value="1" inputmode="numeric">
        <button class="btn btn-orange btn-big" type="submit">Add to cart</button>
      </form>
      <p class="oos-note" data-oos-note${p.inStock ? ' hidden' : ''}>This item is out of stock. We don't take backorders, so check back or <a href="/contact/">ask us</a> when it's coming back.</p>`;

  const body = `
<div class="wrap wide product">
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
      ${otherSizes(p)}
      ${p.madeFor.length ? `<div class="fits"><b>Shop everything for</b> ${p.madeFor.map((f) => `<a class="chip" href="${f.url}">${esc(f.label)}</a>`).join(' ')}</div>` : ''}
      ${diagramSpot(p)}
    </div>
  </div>
  <section class="details">
    ${p.description || p.bullets.length ? '<h2>About this part</h2>' : ''}
    ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    ${p.bullets.length ? `<ul class="bullets">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    <h2>Specs</h2>
    <table class="specs">${specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  </section>
  ${related.length ? `<section><h2>${gun ? `More for ${esc(gun.label)}` : `More ${esc(p.shelf.name.toLowerCase())}`}</h2>${productLines(related)}</section>` : ''}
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
    title: `${itemTitle(p)} | ${site.name}`,
    description: p.metaDescription,
    path: p.url,
    nav,
    section: p.section.url,
    head: ld,
    ogType: 'product',
    ogImage: p.images[0],
    body,
    scripts: ['/js/product.js'],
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
    body: `<div class="wrap wide"><h1 data-search-title>Search</h1><p class="lead" data-search-summary></p><ul class="chips" data-search-jumps></ul><ul class="rows" data-search-results></ul>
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
