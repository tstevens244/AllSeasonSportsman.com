// Runs on every page: cart badge, the Add buttons in product lists and search-as-you-type.
import { addToCart, cartCount } from './cart.js';
import { esc, money, PLACEHOLDER } from './util.js';
import { refreshPageStock } from './stock.js';

// The browser may prepare a page before it's opened. Stock is looked up once it really is.
if (document.prerendering) document.addEventListener('prerenderingchange', refreshPageStock, { once: true });
else refreshPageStock();

function updateBadge() {
  for (const el of document.querySelectorAll('[data-cart-count]')) el.textContent = cartCount();
}
updateBadge();
document.addEventListener('cart:change', updateBadge);
window.addEventListener('storage', updateBadge);
window.addEventListener('pageshow', updateBadge);
document.addEventListener('prerenderingchange', updateBadge);

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  const before = cartCount();
  addToCart(btn.dataset.add, 1, Number(btn.dataset.max));
  btn.textContent = cartCount() > before ? 'Added' : 'All in cart';
  btn.classList.add('done');
  clearTimeout(btn.timer);
  btn.timer = setTimeout(() => { btn.textContent = 'Add'; btn.classList.remove('done'); }, 1600);
});

// The menu under the section names is only for a mouse, so only a mouse loads it.
const sections = document.querySelector('.cat-nav');
if (sections && matchMedia('(hover: hover) and (min-width: 861px)').matches) {
  sections.addEventListener('pointerenter', () => import('./menu.js'), { once: true });
}

for (const input of document.querySelectorAll('[data-search-input]')) {
  const box = input.closest('form').querySelector('[data-suggest]');
  if (!box) continue;
  let seq = 0;
  let active = -1;
  // Fetched when somebody goes to the search box, so it's ready by the time they've typed.
  const loadSearch = () => import('./search.js');
  input.addEventListener('focus', () => loadSearch().then((m) => m.loadIndex()), { once: true });
  const close = () => { box.hidden = true; active = -1; };
  input.addEventListener('input', async () => {
    const q = input.value.trim();
    const mine = ++seq;
    if (q.length < 2) return close();
    const { search, shelfJumps } = await loadSearch();
    const all = await search(q);
    if (mine !== seq) return;
    const jumps = shelfJumps(q, all);
    const results = all.slice(0, 8 - jumps.length);
    if (!results.length && !jumps.length) {
      box.innerHTML = `<a class="s-all" href="/search/?q=${encodeURIComponent(q)}">No quick matches. See all results for “${esc(q)}”</a>`;
    } else {
      box.innerHTML =
        jumps.map((j) => `<a class="s-jump" href="${esc(j.url)}">${j.photo ? `<img src="${esc(j.photo)}" alt="">` : ''}<span class="s-name">${esc(j.label)}</span><small>${j.n} in stock</small></a>`).join('') +
        results
          .map((r) => `<a href="${esc(r.u)}"><img src="${esc(r.i || PLACEHOLDER)}" alt="" loading="lazy"><span class="s-name">${esc(r.n)}<br><small>#${esc(r.s)}${r.q ? '' : ' · out of stock'}</small></span><span class="s-price">${money(r.p)}</span></a>`)
          .join('') + `<a class="s-all" href="/search/?q=${encodeURIComponent(q)}">See all results</a>`;
    }
    box.hidden = false;
    active = -1;
  });
  input.addEventListener('keydown', (e) => {
    const links = [...box.querySelectorAll('a')];
    if (box.hidden || !links.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links.forEach((l, i) => l.setAttribute('aria-selected', i === active));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      location.href = links[active].href;
    } else if (e.key === 'Escape') close();
  });
  input.addEventListener('blur', () => setTimeout(close, 150));
}
