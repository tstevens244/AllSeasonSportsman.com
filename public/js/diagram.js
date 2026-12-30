// The parts diagram on a gun's page. A number on the drawing opens its part: in the list next
// to the drawing on a computer, at the bottom of the screen on anything smaller. The picks
// above it (size, or model and generation) take what doesn't fit out of every list.
import { goesWith, lineText, UNSAID } from './diagram-rules.js';

const box = document.querySelector('[data-diagram]');
const art = box.querySelector('[data-dg-art]');
const list = box.querySelector('[data-dg-list]');
const tip = box.querySelector('[data-dg-tip]');
const picks = [...box.querySelectorAll('[data-dg-picks] select')];
const forLine = box.querySelector('[data-dg-for]');
const parts = new Map([...list.querySelectorAll('.dg-part')].map((el) => [el.dataset.n, el]));
const marks = new Map([...parts.keys()].map((n) => [n, [...art.querySelectorAll(`[data-n="${n}"]`)]]));
const beside = matchMedia('(min-width: 1100px)'); // the list is next to the drawing
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.site-header'); // stays at the top of the screen

// ----- Prices, stock and picks -----
function update() {
  const picked = Object.fromEntries(picks.map((s) => [s.name, s.value]));
  const some = picks.some((s) => s.value);
  for (const [n, el] of parts) {
    const prices = [];
    let shown = 0;
    for (const row of el.querySelectorAll('.row')) {
      row.fit ??= JSON.parse(row.dataset.fit || '{}');
      const fits = goesWith(row.fit, picked);
      row.hidden = fits === 'no';
      row.style.order = fits === 'yes' ? '' : 1;
      let note = row.querySelector('.dg-unsaid');
      if (UNSAID[fits] && !note) {
        note = document.createElement('small');
        note.className = 'dg-unsaid';
        row.querySelector('.row-text').append(note);
      }
      if (note) note.textContent = UNSAID[fits] || '';
      if (row.hidden) continue;
      shown++;
      if (row.dataset.instock === '1') prices.push(Number(row.dataset.price));
    }
    const { price, stock } = lineText(prices, shown);
    el.querySelector('[data-dg-price]').textContent = price;
    el.querySelector('[data-dg-stock]').textContent = stock;
    for (const x of [el, ...marks.get(n)]) x.classList.toggle('out', !prices.length);
  }
  forLine.hidden = !some;
  if (some) forLine.textContent = `For ${picks.filter((s) => s.value).map((s) => s.selectedOptions[0].text).join(', ')}. Parts named for ${picks[0].name === 'size' ? 'another size' : 'other Glocks'} are left out.`;
}
for (const s of picks) {
  // The pick is kept in the address, so it can be shared and survives Back.
  s.value = new URLSearchParams(location.search).get(s.name) || '';
  if (s.selectedIndex < 0) s.value = '';
  s.addEventListener('change', () => {
    const url = new URL(location.href);
    if (s.value) url.searchParams.set(s.name, s.value);
    else url.searchParams.delete(s.name);
    history.replaceState(null, '', url);
    update();
  });
}
document.addEventListener('stock:change', update);
if (picks.some((s) => s.value)) update();

// ----- One part at a time -----
let current = '';
let opener = null; // the number that opened the sheet, to give the focus back

function mark(n) {
  for (const x of marks.get(current) || []) x.classList.remove('on');
  current = n;
  for (const x of marks.get(n) || []) x.classList.add('on');
  const url = new URL(location.href);
  url.hash = n;
  history.replaceState(null, '', n ? url : url.pathname + url.search);
}

function close() {
  const el = parts.get(current);
  if (el) { el.open = false; el.classList.remove('sheet'); }
  mark('');
  if (opener) opener.focus({ preventScroll: true });
  opener = null;
}

/** Opens a part from the drawing. jump: be there at once, for someone who just came to the page. */
function show(n, jump = false) {
  for (const [k, el] of parts) {
    el.open = k === n;
    el.classList.toggle('sheet', k === n && !beside.matches);
  }
  mark(n);
  const el = parts.get(n);
  const behavior = jump || calm.matches ? 'auto' : 'smooth';
  const spot = marks.get(n).map((x) => x.querySelector('circle').getBoundingClientRect()).find((r) => r.width);
  const top = 16 + Math.max(0, header.getBoundingClientRect().bottom);
  if (beside.matches) {
    // The number in sight, enough of the list too, and its line on top of what shows of the
    // list. The last lines can't get that high, so the page moves for them.
    const { top: at, bottom: end } = list.getBoundingClientRect();
    let by = spot.top < top ? spot.top - top : Math.max(0, spot.bottom + 16 - innerHeight);
    by = Math.min(by, end - 260 - top);
    const most = list.scrollHeight - list.clientHeight;
    const to = () => Math.min(most, el.offsetTop - Math.max(8, top + by - at));
    by += Math.max(0, at - by + el.offsetTop - to() + Math.min(el.offsetHeight, 160) - innerHeight);
    if (by) scrollBy({ top: by, behavior });
    list.scrollTo({ top: to(), behavior });
    return;
  }
  el.scrollTop = 0;
  // The number in sight between the store's header and the sheet.
  const bottom = innerHeight - el.offsetHeight - 16; // not where the sheet is now: it's still sliding in
  if (spot.bottom > bottom || spot.top < top) scrollBy({ top: (spot.top + spot.bottom - top - bottom) / 2, behavior });
}

art.addEventListener('click', (e) => {
  const a = e.target.closest('[data-n]');
  if (!a) return;
  e.preventDefault();
  if (a.dataset.n === current && parts.get(current).open) return close();
  show(a.dataset.n);
  if (beside.matches) return;
  opener = a;
  parts.get(current).querySelector('summary').focus({ preventScroll: true });
});

// Opening or closing a line in the list itself.
list.addEventListener('toggle', (e) => {
  const el = e.target;
  if (!el.dataset.n) return;
  if (el.open && el.dataset.n !== current) mark(el.dataset.n);
  if (!el.open) {
    el.classList.remove('sheet');
    if (el.dataset.n === current) mark('');
  }
}, true);

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) close(); });
document.addEventListener('click', (e) => {
  if (list.querySelector('.sheet') && !e.target.closest('.sheet, [data-dg-art] [data-n]')) { opener = null; close(); }
});
beside.addEventListener('change', () => { for (const el of parts.values()) el.classList.remove('sheet'); });

// ----- Names while the mouse moves over the drawing, and the other way around -----
const hot = (n, on) => { for (const x of marks.get(n) || []) x.classList.toggle('hot', on); };
art.addEventListener('pointerover', (e) => {
  const a = e.pointerType === 'mouse' && e.target.closest('[data-n]');
  tip.hidden = !a;
  if (!a) return;
  const el = parts.get(a.dataset.n);
  const price = el.querySelector('[data-dg-price]').textContent;
  tip.textContent = `${el.querySelector('.dg-name').textContent}, ${price || el.querySelector('[data-dg-stock]').textContent.toLowerCase()}`;
  const spot = a.querySelector('circle').getBoundingClientRect();
  const all = art.getBoundingClientRect();
  const half = tip.offsetWidth / 2 + 4;
  tip.style.left = `${Math.min(Math.max(spot.left + spot.width / 2 - all.left, half), all.width - half)}px`;
  tip.style.top = `${spot.top - all.top}px`;
});
art.addEventListener('pointerleave', () => { tip.hidden = true; });
for (const [n, el] of parts) {
  el.firstElementChild.addEventListener('pointerenter', () => hot(n, true));
  el.firstElementChild.addEventListener('pointerleave', () => hot(n, false));
}

// ----- Coming from an item's page: /for/1911/#12 -----
// Not #part-12, the line itself: the browser would scroll to that, past the drawing.
function fromAddress() {
  const n = (location.hash.match(/^#(?:part-)?(\d+)$/) || [])[1];
  if (!parts.has(n) || n === current) return;
  box.scrollIntoView({ block: 'start' });
  show(n, true);
}
addEventListener('hashchange', fromAddress);
fromAddress();
if (current) {
  // The store's fonts change the height of what's above the drawing. Line it up again once
  // they're there, unless the page has moved or another part was picked by then.
  const [n, y] = [current, scrollY];
  document.fonts.ready.then(() => {
    if (n !== current || y !== scrollY) return;
    box.scrollIntoView({ block: 'start' });
    show(n, true);
  });
}
