// On computers, resting the pointer on a section name opens its shelves right there, so any
// shelf is one click from any page. Phones and keyboards go to the section page instead.
import { shelves } from '/js/shelves.js';
import { esc } from './util.js';

const nav = document.querySelector('.cat-nav');
const links = [...nav.querySelectorAll('[data-menu]')];
const panel = document.createElement('div');
panel.className = 'mega';
panel.hidden = true;
nav.append(panel);

let open = null;
let timer;

function show(link) {
  if (open === link) return;
  if (open) open.removeAttribute('aria-expanded');
  open = link;
  if (!link) { panel.hidden = true; return; }
  link.setAttribute('aria-expanded', 'true');
  panel.innerHTML = `<div class="wrap wide"><ul class="cab">${shelves
    .filter((s) => s.section === link.dataset.menu && s.n)
    .map((s) => `<li><a href="${esc(s.url)}"><img src="${esc(s.photo)}" alt="" width="240" height="180"><span><b>${esc(s.name)}</b></span></a></li>`)
    .join('')}</ul></div>`;
  panel.hidden = false;
}
// A short wait, so sweeping the pointer across the row doesn't flash menus.
const later = (link, ms) => { clearTimeout(timer); timer = setTimeout(() => show(link), ms); };

for (const link of links) link.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') later(link, open ? 90 : 140); });
for (const other of nav.querySelectorAll('a:not([data-menu])')) if (!panel.contains(other)) other.addEventListener('pointerenter', () => later(null, 90));
panel.addEventListener('pointerenter', () => clearTimeout(timer));
nav.addEventListener('pointerleave', () => later(null, 220));
// This file is loaded when the pointer first reaches the row, so it may be on a name already.
later(links.find((link) => link.matches(':hover')) || null, 60);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(null); });
