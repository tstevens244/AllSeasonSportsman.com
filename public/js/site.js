// Runs on every page: cart badge and search-as-you-type.
import { cartCount } from './cart.js';
import { search } from './search.js';
import { esc, money, PLACEHOLDER } from './util.js';
import { refreshPageStock } from './stock.js';

refreshPageStock();

function updateBadge() {
  for (const el of document.querySelectorAll('[data-cart-count]')) el.textContent = cartCount();
}
updateBadge();
document.addEventListener('cart:change', updateBadge);
window.addEventListener('storage', updateBadge);

for (const input of document.querySelectorAll('[data-search-input]')) {
  const box = input.closest('form').querySelector('[data-suggest]');
  if (!box) continue;
  let seq = 0;
  let active = -1;
  const close = () => { box.hidden = true; active = -1; };
  input.addEventListener('input', async () => {
    const q = input.value.trim();
    const mine = ++seq;
    if (q.length < 2) return close();
    const results = await search(q, 8);
    if (mine !== seq) return;
    if (!results.length) {
      box.innerHTML = `<a class="s-all" href="/search/?q=${encodeURIComponent(q)}">No quick matches. See all results for “${esc(q)}”</a>`;
    } else {
      box.innerHTML =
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
