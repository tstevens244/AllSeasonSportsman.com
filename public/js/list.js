// A shelf page: pick a gun, caliber or brand and the whole list narrows on the spot.
// The pick is kept in the address (?for=1911&brand=Ruger) so it can be shared and survives Back.
import { fits } from '/js/shelves.js';

const box = document.querySelector('[data-list]');
const main = box.querySelector('.rows:not(.oos .rows)');
const oos = box.querySelector('[data-oos]');
const chips = [...box.querySelectorAll('[data-pick]')];
const brandPick = box.querySelector('[data-brand-pick]');
const sortPick = box.querySelector('[data-sort]');
const none = box.querySelector('[data-none]');
const also = box.querySelector('[data-also]');
const count = document.querySelector('[data-count]');
const countFor = document.querySelector('[data-count-for]');
const rows = main ? [...main.children] : [];
const gone = oos ? [...oos.querySelectorAll('.row')] : [];

const url = new URL(location.href);
let pick = url.searchParams.get('for') || '';
if (!chips.some((c) => c.dataset.pick === pick)) pick = '';
if (brandPick) brandPick.value = url.searchParams.get('brand') || '';
if (brandPick && brandPick.selectedIndex < 0) brandPick.value = '';

const matches = (row) =>
  (!pick || row.dataset.for.split(' ').includes(pick)) && (!brandPick || !brandPick.value || row.dataset.brand === brandPick.value);

function apply() {
  let shown = 0;
  for (const row of rows) {
    // With a gun or caliber picked, show the exact sizes. Without one, show the group.
    const wrongKind = pick ? 'family' in row.dataset : 'size' in row.dataset;
    row.hidden = wrongKind || !matches(row);
    // Count products, not lines: a group stands for all its sizes.
    if (!('family' in row.dataset) && matches(row) && row.dataset.instock === '1') shown++;
  }
  let missing = 0;
  for (const row of gone) {
    row.hidden = !matches(row);
    if (!row.hidden) missing++;
  }
  if (oos) {
    oos.hidden = !missing;
    oos.querySelector('[data-oos-count]').textContent = missing;
  }
  for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.pick === pick));
  if (count) count.textContent = shown;
  if (countFor) countFor.textContent = pick ? ` for ${fits[pick].label}` : '';
  if (main) main.hidden = !shown;
  none.hidden = shown > 0 || !rows.length;
  also.hidden = !pick;
  if (pick) also.innerHTML = `<a href="${fits[pick].url}"></a>`;
  if (pick) also.firstChild.textContent = `See everything for ${fits[pick].label} (${fits[pick].n})`;

  url.searchParams.delete('for');
  url.searchParams.delete('brand');
  if (pick) url.searchParams.set('for', pick);
  if (brandPick && brandPick.value) url.searchParams.set('brand', brandPick.value);
  history.replaceState(null, '', url);
}

function sort() {
  const by = sortPick.value;
  const price = (r) => Number(r.dataset.price);
  const order = [...rows].sort((a, b) =>
    by === 'price-asc' ? price(a) - price(b) : by === 'price-desc' ? price(b) - price(a) : rows.indexOf(a) - rows.indexOf(b)
  );
  main.append(...order);
}

/** Lets the list glide to its new state where the browser can. */
function update(change) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(change);
  else change();
}

for (const chip of chips) {
  chip.setAttribute('role', 'button');
  chip.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pick = pick === chip.dataset.pick ? '' : chip.dataset.pick;
    update(apply);
  });
}
if (brandPick) brandPick.addEventListener('change', () => update(apply));
if (sortPick && main) sortPick.addEventListener('change', () => update(sort));
box.querySelector('[data-clear]').addEventListener('click', () => {
  pick = '';
  if (brandPick) brandPick.value = '';
  update(apply);
});
document.addEventListener('stock:change', apply);

apply();
if (pick) chips.find((c) => c.dataset.pick === pick).scrollIntoView({ block: 'nearest', inline: 'center' });
