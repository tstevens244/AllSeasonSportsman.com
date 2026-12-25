// Filters and sorting for the products on this category page.
const grid = document.querySelector('[data-grid]');
const stock = document.querySelector('[data-filter-stock]');
const brand = document.querySelector('[data-filter-brand]');
const sort = document.querySelector('[data-sort]');
const cards = grid ? [...grid.children] : [];

function apply() {
  const b = brand ? brand.value : '';
  for (const c of cards) {
    c.hidden = (stock && stock.checked && c.dataset.instock !== '1') || (b && c.dataset.brand !== b);
  }
  const s = sort ? sort.value : '';
  const sorted = [...cards];
  if (s === 'price-asc') sorted.sort((a, z) => a.dataset.price - z.dataset.price);
  if (s === 'price-desc') sorted.sort((a, z) => z.dataset.price - a.dataset.price);
  if (s === 'name') sorted.sort((a, z) => a.dataset.name.localeCompare(z.dataset.name));
  grid.append(...sorted);
}
[stock, brand, sort].forEach((el) => el && el.addEventListener('change', apply));
// Live stock can change which cards count as in stock.
document.addEventListener('stock:change', () => { if (stock && stock.checked) apply(); });
