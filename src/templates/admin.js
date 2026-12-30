// Pages for running the store. Nothing on them is private, but they stay out of the menus and
// out of search engines (see /admin/* in public/_headers).
import { site } from '../../config/site.js';
import { formatPrice } from '../lib/rules.js';
import { byDefault } from '../lib/store.js';
import { layout, esc } from './layout.js';
import { count } from './parts.js';

/** What decided the section, for an item no shelf rule knows. */
const WHY = {
  word: 'a word in its name',
  gun: 'the gun in its name',
  category: 'its Sellbrite category',
  brand: 'what the brand usually makes',
  nothing: 'a guess: its name and category say nothing',
};

/** The items that are on a general shelf because no rule knows them, and the shelves they could go on. */
export function placingPage({ nav, products, store }) {
  const loose = products.filter((p) => !p.isHolder && !p.placing.matched).sort(byDefault);
  const misspelled = products.filter((p) => p.placing.unknown);
  const row = (p) => `<tr><td><a href="${p.url}">${esc(p.name)}</a></td><td>${esc(p.sku)}</td><td>${esc(p.brand)}</td><td>${formatPrice(p.price)}</td><td>${p.inStock ? p.qty : 'Out'}</td><td><a href="${p.shelf.url}">${esc(p.shelf.name)}</a></td><td>${WHY[p.placing.why]}</td></tr>`;
  return layout({
    title: `Items to place | ${site.name}`,
    description: 'Items without a shelf of their own.',
    path: '/admin/shelves/',
    nav,
    noindex: true,
    body: `<div class="wrap wide"><h1>Items to place</h1>
<p>New products sort themselves by their brand and name. ${
      loose.length
        ? `The store doesn't know what ${loose.length === 1 ? 'this one is' : `these ${loose.length} are`}, so ${loose.length === 1 ? "it's" : "they're"} on a general shelf in the section that fits best. To move one, add its part number to <code>placed</code> in <code>config/shelves.js</code>.`
        : 'Every product has a shelf right now, so there is nothing to do.'
    }</p>
${misspelled.map((p) => `<p><b>${esc(p.name)}</b> (${esc(p.sku)}) asks for a shelf called “${esc(p.placing.unknown)}”, and there isn't one.</p>`).join('')}
${loose.length ? `<div class="scroll-x"><table class="orders-table"><thead><tr><th>Item</th><th>Part number</th><th>Brand</th><th>Price</th><th>Stock</th><th>Where it is now</th><th>Section chosen by</th></tr></thead><tbody>${loose.map(row).join('')}</tbody></table></div>` : ''}
${store.fits.filter((f) => f.diagram).map((f) => {
      const parts = f.diagram.rest.filter((p) => p.section.name === 'Gun Parts');
      return `<h2>${esc(f.label)} parts without a number</h2><p>${parts.length ? 'These are on the page of this gun, below its diagram. To give one a number, change <code>config/diagrams.js</code>.' : 'Every gun part is on the diagram.'}</p>${parts.length ? `<ul>${parts.map((p) => `<li><a href="${p.url}">${esc(p.name)}</a> (${esc(p.sku)}), ${p.inStock ? `${p.qty} in stock` : 'out of stock'}</li>`).join('')}</ul>` : ''}`;
    }).join('')}
<h2>Every shelf</h2>
${store.sections.map((s) => `<p><b>${esc(s.name)}</b><br>${s.shelves.map((x) => `${esc(x.name)} (${count(x.products.length, 'item')}, ${x.inStock} in stock)`).join('<br>')}</p>`).join('')}</div>`,
  });
}
