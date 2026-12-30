import { search, shelfJumps } from './search.js';
import { badge, refreshPageStock } from './stock.js';
import { esc, money, PLACEHOLDER } from './util.js';

const q = new URLSearchParams(location.search).get('q') || '';
const title = document.querySelector('[data-search-title]');
const summary = document.querySelector('[data-search-summary]');
const list = document.querySelector('[data-search-results]');
const help = document.querySelector('[data-search-help]');
const jumps = document.querySelector('[data-search-jumps]');
for (const i of document.querySelectorAll('input[name="q"]')) i.value = q;

if (q.trim()) {
  title.textContent = `Results for “${q}”`;
  document.title = `${q} | Search | All Season Sportsman`;
  const results = await search(q);
  const inStock = results.filter((r) => r.q).length;
  summary.textContent = results.length
    ? `${results.fixed ? `Showing “${results.fixed}”. ` : ''}${inStock} in stock${results.length > inStock ? `, ${results.length - inStock} out of stock` : ''}.`
    : 'No items matched.';
  help.hidden = results.length > 0;
  jumps.innerHTML = shelfJumps(q, results, 6).map((j) => `<li><a class="chip" href="${esc(j.url)}">${esc(j.label)} <i>${j.n}</i></a></li>`).join('');
  // Same markup as productRow() in src/templates/parts.js.
  list.innerHTML = results
    .map(
      (r) => `<li class="row" data-instock="${r.q ? 1 : 0}"><a class="row-main" href="${esc(r.u)}"><img src="${esc(r.i || PLACEHOLDER)}" alt="" width="96" height="96" loading="lazy" decoding="async"><span class="row-text"><b>${esc(r.n)}</b><small>#${esc(r.s)}${r.b ? ` · ${esc(r.b)}` : ''}</small></span></a>
<span class="row-buy"><b class="price">${money(r.p)}</b><span data-stock-sku="${esc(r.s)}">${badge(r.q)}</span>${r.q ? `<button type="button" class="btn-add" data-add="${esc(r.s)}" data-max="${r.q}" aria-label="Add ${esc(r.n)} to cart">Add</button>` : ''}</span></li>`
    )
    .join('');
  refreshPageStock();
} else {
  summary.textContent = 'Type a part number, gun model or part name above.';
}
