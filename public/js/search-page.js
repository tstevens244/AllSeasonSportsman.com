import { search } from './search.js';
import { esc, money, PLACEHOLDER } from './util.js';

const q = new URLSearchParams(location.search).get('q') || '';
const title = document.querySelector('[data-search-title]');
const summary = document.querySelector('[data-search-summary]');
const list = document.querySelector('[data-search-results]');
const help = document.querySelector('[data-search-help]');
for (const i of document.querySelectorAll('input[name="q"]')) i.value = q;

if (q.trim()) {
  title.textContent = `Results for “${q}”`;
  document.title = `${q} | Search | All Season Sportsman`;
  const results = await search(q);
  summary.textContent = results.length ? `${results.length} item${results.length === 1 ? '' : 's'} found.` : 'No items matched.';
  help.hidden = results.length > 0;
  list.innerHTML = results
    .map(
      (r) => `<li class="card"><a href="${esc(r.u)}"><img src="${esc(r.i || PLACEHOLDER)}" alt="${esc(r.n)}" width="300" height="300" loading="lazy"><span class="card-name">${esc(r.n)}</span></a>
<span class="card-meta">${esc(r.b)} · #${esc(r.s)}</span><span class="card-row"><b class="price">${money(r.p)}</b>${r.q ? '<span class="stock stock-in">In stock</span>' : '<span class="stock stock-out">Out of stock</span>'}</span></li>`
    )
    .join('');
} else {
  summary.textContent = 'Type a part number, gun model or part name above.';
}
