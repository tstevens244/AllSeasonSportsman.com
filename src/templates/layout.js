import { site, shareImage } from '../../config/site.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Where the pages get their styles and scripts: "" or a folder like /v/1a2b3c4d5e.
let assets = '';
export const useAssets = (folder) => { assets = folder; };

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
 * Tags apps read when someone shares a link. Pages that pass ogImage show that photo: an
 * address (products), or { url, width, height, alt }. Every other page shows the store's
 * share graphic.
 */
export function shareTags(opts) {
  // Apps show the store name on its own line, so it would only repeat in the title.
  const title = opts.title.replace(` | ${site.name}`, '').replace(`${site.name} | `, '');
  const image = !opts.ogImage
    ? { ...shareImage, url: shareImage.origin + shareImage.path }
    : opts.ogImage.url
      ? opts.ogImage
      : { url: opts.ogImage, alt: title };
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

// Lets photos slide from one page to the next (see "view-transition" in site.css). It has to
// be in the page itself: Chrome often decides before it has read a separate stylesheet.
const TRANSITIONS = '<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>';

// Browsers that support it load the next page while the pointer is still on its link, so
// moving around the store feels instant. Pages that depend on the shopper are left out.
const PRERENDER = `<script type="speculationrules">${JSON.stringify({
  prerender: [
    {
      where: { and: [{ href_matches: '/*' }, { not: { href_matches: ['/cart/*', '/checkout/*', '/account/*', '/order/*', '/search/*', '/admin/*', '/api/*'] } }] },
      eagerness: 'moderate',
    },
  ],
})}</script>`;

/**
 * Wraps page content in the shared header/footer.
 * opts: { title, description, path, body, head, nav, menu, section, noindex, ogType, ogImage, scripts }
 * menu: false leaves out the row of sections (the home page already shows them all).
 * section: address of the section a product belongs to, to mark it in that row.
 */
export function layout(opts) {
  const canonical = site.url + opts.path;
  // Long titles lose the store's name instead of their last words. Google reads the whole
  // title, trims it to fit and shows the store's name next to it anyway.
  const title = opts.title.length > 70 ? opts.title.replace(` | ${site.name}`, '') : opts.title;
  const nav = opts.nav || [];
  const menu = opts.menu !== false;
  const here = (url) => (opts.path.startsWith(url) || opts.section === url ? ' class="here"' : '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${TRANSITIONS}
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
<link rel="stylesheet" href="${assets}/css/site.css">
${PRERENDER}
${opts.head || ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar">Free shipping on every order<span> · Real parts, fair prices · Ships fast from our shop</span></div>
<header class="site-header">
  <div class="wrap wide header-row">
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
  ${
    menu
      ? `<nav class="cat-nav" aria-label="Sections">
    <div class="wrap wide"><ul><li class="by-gun"><a href="/for/"${here('/for/')}>By gun or caliber</a></li>${nav.map((c) => `<li><a href="${esc(c.url)}" data-menu="${esc(c.url)}"${here(c.url)}>${esc(c.name)}</a></li>`).join('')}<li><a href="/guides/"${here('/guides/')}>Guides</a></li></ul></div>
  </nav>`
      : ''
  }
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
      <ul>${nav.map((c) => `<li><a href="${esc(c.url)}">${esc(c.name)}</a></li>`).join('')}<li><a href="/for/">By gun or caliber</a></li><li><a href="/brands/">By brand</a></li></ul>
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
<script type="module" src="${assets}/js/site.js"></script>
${(opts.scripts || []).map((s) => `<script type="module" src="${esc(assets + s)}"></script>`).join('\n')}
</body>
</html>
`;
}
