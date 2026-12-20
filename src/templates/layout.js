import { site } from '../../config/site.js';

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
 * Wraps page content in the shared header/footer.
 * opts: { title, description, path, body, head, nav, noindex, ogImage, scripts }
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
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(opts.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:type" content="${opts.ogType || 'website'}">
${opts.ogImage ? `<meta property="og:image" content="${esc(opts.ogImage)}">` : ''}
<meta name="theme-color" content="#3d4a2a">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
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
      <img src="/img/logo-mark.svg" alt="" width="40" height="40">
      <span>All Season<br><b>Sportsman</b></span>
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
