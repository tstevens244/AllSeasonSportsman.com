import { site, shareImage } from '../../config/site.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** JSON for <script type="application/ld+json">, safe against </script> in data. */
export const jsonLd = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

export function breadcrumbs(items) {
  // items: [{ name, url }], last one is the current page.
  const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items
    .map((it, i) =>
      i === items.length - 1 ? `<li aria-current="page">${esc(it.name)}</li>` : `<li><a href="${esc(it.url)}">${esc(it.name)}</a></li>`
    )
    .join('')}</ol></nav>`;
  const ld = jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site.url + it.url })),
  });
  return html + ld;
}

/**
 * Tags apps read when someone shares a link. Pages that pass ogImage (products) show that
 * photo; every other page shows the store's share graphic.
 */
export function shareTags(opts) {
  // Apps show the store name on its own line, so it would only repeat in the title.
  const title = opts.title.replace(` | ${site.name}`, '').replace(`${site.name} | `, '');
  const image = opts.ogImage
    ? { url: opts.ogImage, alt: title }
    : { ...shareImage, url: shareImage.origin + shareImage.path };
  return [
    ['property', 'og:site_name', site.name],
    ['property', 'og:title', title],
    ['property', 'og:description', opts.description],
    ['property', 'og:url', site.url + opts.path],
    ['property', 'og:type', opts.ogType || 'website'],
    ['property', 'og:image', image.url],
    ['property', 'og:image:width', image.width],
    ['property', 'og:image:height', image.height],
    ['property', 'og:image:alt', image.alt],
    ['name', 'twitter:card', 'summary_large_image'],
  ]
    .filter(([, , value]) => value)
    .map(([attr, key, value]) => `<meta ${attr}="${key}" content="${esc(value)}">`)
    .join('\n');
}

/**
 * Wraps page content in the shared header/footer.
 * opts: { title, description, path, body, head, nav, noindex, ogType, ogImage, scripts }
 */
export function layout(opts) {
  const canonical = site.url + opts.path;
  const title = opts.title.length > 70 ? opts.title.slice(0, 67).trimEnd() + '…' : opts.title;
  const nav = opts.nav || [];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(opts.description)}">
<link rel="canonical" href="${esc(canonical)}">
${opts.noindex ? '<meta name="robots" content="noindex">' : ''}
${shareTags(opts)}
<meta name="theme-color" content="#3d4a2a">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://images.unsplash.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Source+Sans+3:wght@400;600&display=swap">
<link rel="stylesheet" href="/css/site.css">
${opts.head || ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar">Free shipping on every order · Real parts, fair prices · Ships fast from our shop</div>
<header class="site-header">
  <div class="wrap header-row">
    <a class="logo" href="/" aria-label="${esc(site.name)} home">
      <img src="/img/logo.svg" alt="${esc(site.name)}" width="168" height="48">
    </a>
    <form class="search" action="/search/" method="get" role="search">
      <label class="visually-hidden" for="q">Search parts</label>
      <svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <input id="q" name="q" type="search" autocomplete="off" placeholder="Search part #, gun model or part" data-search-input>
      <div class="suggest" data-suggest hidden></div>
    </form>
    <nav class="header-links" aria-label="Account and cart">
      <a href="/account/">Account</a>
      <a href="/cart/" class="cart-link">Cart <span class="cart-count" data-cart-count>0</span></a>
    </nav>
  </div>
  <nav class="cat-nav" aria-label="Categories">
    <div class="wrap"><ul>${nav.map((c) => `<li><a href="${esc(c.url)}">${esc(c.name)}</a></li>`).join('')}<li><a href="/guides/">Guides</a></li></ul></div>
  </nav>
</header>
<main id="main">
${opts.body}
</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="footer-brand">${esc(site.name)}</p>
      <p>${esc(site.tagline)}</p>
      <p><a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a></p>
    </div>
    <div>
      <p class="footer-h">Shop</p>
      <ul>${nav.map((c) => `<li><a href="${esc(c.url)}">${esc(c.name)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <p class="footer-h">Help</p>
      <ul>
        <li><a href="/shipping/">Shipping</a></li>
        <li><a href="/returns/">Returns</a></li>
        <li><a href="/california/">California restrictions</a></li>
        <li><a href="/guides/">Guides and how-tos</a></li>
        <li><a href="/contact/">Contact</a></li>
      </ul>
    </div>
    <div>
      <p class="footer-h">Legal</p>
      <ul><li><a href="/privacy/">Privacy</a></li><li><a href="/terms/">Terms</a></li></ul>
    </div>
  </div>
  <p class="wrap fine">© ${new Date().getFullYear()} ${esc(site.legalName)}. All rights reserved.</p>
</footer>
<script type="module" src="/js/site.js"></script>
${(opts.scripts || []).map((s) => `<script type="module" src="${esc(s)}"></script>`).join('\n')}
</body>
</html>
`;
}
