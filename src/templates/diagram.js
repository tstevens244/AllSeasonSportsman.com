// A gun's parts diagram: the numbered drawing with the list of its parts next to it, and the
// small piece of the drawing on an item's page. The numbers are links into the list, so the
// diagram works before /js/diagram.js is there. The numbers are also part of the picture
// itself, for Google Images and for anyone who saves it.
import { MODELS, lineText } from '../lib/diagram-rules.js';
import { esc } from './layout.js';
import { productRow } from './parts.js';

const TEXT = 1.42; // height of a number, of its circle's radius. The same as in the picture.
const src = (art, file) => `/img/diagrams/${file}?v=${art.v}`;
/** The picture search engines are pointed to: the largest one. Browsers choose from the srcset. */
export const mainPicture = (art) => src(art, art.wide.files.at(-1)[0]);
const srcset = (art, view) => view.files.map(([file, w]) => `${src(art, file)} ${w}w`).join(', ');

/** What's on top of the picture: every number and the outline of its part. */
function overlay(d, size) {
  const v = d.art[size];
  return `<svg class="dg-map dg-${size}" viewBox="0 0 ${v.w} ${v.h}" role="group" aria-label="Numbers on the drawing">${d.parts
    .map(({ n, name, products }) => {
      const [x, y] = v.calls[n];
      return `<a href="#part-${n}" data-n="${n}"${products.some((o) => o.p.inStock) ? '' : ' class="out"'} tabindex="-1" aria-label="${n}, ${esc(name)}"><path d="${v.shapes[n]}"/><circle class="hit" cx="${x}" cy="${y}" r="${Math.round(v.r * 1.4)}"/><circle cx="${x}" cy="${y}" r="${v.r}"/><text x="${x}" y="${Math.round((y + 0.35 * TEXT * v.r) * 10) / 10}" font-size="${Math.round(TEXT * v.r * 10) / 10}">${n}</text></a>`;
    })
    .join('')}</svg>`;
}

/** Selects above the drawing. Every option leaves something to see. */
function picks(d) {
  const select = (label, name, any, options) => `<label>${label} <select name="${name}"><option value="">${any}</option>${options.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`;
  let html = '';
  if (d.pick === 'size') html = select('Your 1911', 'size', 'Any size', [['g', 'Government, 5"'], ['c', 'Commander, 4.25"'], ['o', 'Officer or Compact']]);
  if (d.pick === 'glock') {
    const named = new Set(d.parts.flatMap((x) => x.products.flatMap((o) => o.fit.models || [])));
    const models = [...MODELS.keys()].filter((m) => named.has(m)).sort((a, b) => parseFloat(a) - parseFloat(b) || a.length - b.length || (a < b ? -1 : 1));
    html = select('Your Glock', 'model', 'Any model', models.map((m) => [m, `Glock ${m}`])) + select('Generation', 'gen', 'Any', [1, 2, 3, 4, 5].map((g) => [g, `Gen ${g}`]));
  }
  // They need the script.
  return html ? `<div class="dg-picks" data-dg-picks>${html}</div><noscript><style>.dg-picks { display: none; }</style></noscript>` : '';
}

/** One number of the list. Its price and stock are kept up to date by /js/diagram.js. */
function partLine({ n, name, products }) {
  const { price, stock } = lineText(products.filter((o) => o.p.inStock).map((o) => o.p.price), products.length);
  return `<details class="dg-part${products.some((o) => o.p.inStock) ? '' : ' out'}" name="part" id="part-${n}" data-n="${n}">
<summary><b class="dg-n">${n}</b><span class="dg-name">${esc(name)}</span><span class="dg-sum"><b data-dg-price>${price}</b><small data-dg-stock>${stock}</small></span></summary>
<ul class="rows">${products.map(({ p, fit }) => productRow(p, { data: Object.keys(fit).length ? ` data-fit="${esc(JSON.stringify(fit))}"` : '' })).join('')}</ul></details>`;
}

export function diagramSection(d) {
  const { art, fit, parts } = d;
  const { wide, tall } = art;
  const alt = `${fit.label} parts diagram: exploded view with ${parts.length} numbered parts, from the ${parts[0].name.toLowerCase()} to the ${parts.at(-1).name.toLowerCase()}`;
  return `<section class="dg" id="diagram" data-diagram aria-label="${esc(fit.label)} parts diagram">
  <div class="dg-bar"><p>Pick a number to see prices and what's in stock.</p>${picks(d)}</div>
  <div class="dg-cols">
    <figure class="dg-fig">
      <div class="dg-art" data-dg-art style="--wide:${wide.w}/${wide.h};--tall:${tall.w}/${tall.h}">
        <picture><source media="(max-width: 699px)" srcset="${srcset(art, tall)}" sizes="100vw" width="${tall.w}" height="${tall.h}"><img src="${mainPicture(art)}" srcset="${srcset(art, wide)}" sizes="(min-width: 1560px) 1090px, (min-width: 1100px) calc(100vw - 460px), 100vw" width="${wide.w}" height="${wide.h}" alt="${esc(alt)}" fetchpriority="high" decoding="async"></picture>
        ${overlay(d, 'wide')}
        ${overlay(d, 'tall')}
        <span class="dg-tip" data-dg-tip hidden></span>
      </div>
      <figcaption>${esc(d.note)} Gray numbers are out of stock.</figcaption>
    </figure>
    <div class="dg-side"><div class="dg-list" data-dg-list>
      <h2>${esc(fit.label)} parts list</h2>
      <p class="dg-for" data-dg-for hidden></p>
      ${d.groups.map((g) => `<h3>${esc(g.name)}</h3>\n${g.parts.map(partLine).join('\n')}`).join('\n')}
    </div></div>
  </div>
</section>`;
}

/** On an item's page: where the part goes, as a small piece of the drawing. */
export function diagramSpot(p) {
  if (!p.diagrams) return '';
  const [{ fit, n, name, url, art }] = p.diagrams;
  const v = art.wide;
  const [x, y] = v.calls[n];
  const [bx, by, bw, bh] = v.boxes[n];
  // The part and its number, with some room around them, in a window of 3 to 2.
  const [x0, y0, x1, y1] = [Math.min(bx, x - v.r), Math.min(by, y - v.r), Math.max(bw, x + v.r), Math.max(bh, y + v.r)];
  const w = Math.min(Math.max((x1 - x0) * 1.25, (y1 - y0) * 1.25 * 1.5, 330), v.w);
  const h = w / 1.5;
  const left = Math.min(Math.max((x0 + x1 - w) / 2, 0), v.w - w);
  const top = Math.min(Math.max((y0 + y1 - h) / 2, 0), v.h - h);
  const pct = (a) => `${Math.round(a * 1e4) / 100}%`;
  return `<a class="spot" href="${url}"><span class="spot-pic"><img src="${src(art, v.files[0][0])}" srcset="${srcset(art, v)}" sizes="${Math.round((150 * v.w) / w)}px" style="width:${pct(v.w / w)};left:${pct(-left / w)};top:${pct(-top / h)}" width="${v.w}" height="${v.h}" alt="" loading="lazy" decoding="async"><svg viewBox="${[left, top, w, h].map(Math.round).join(' ')}" aria-hidden="true"><path d="${v.shapes[n]}"/></svg></span><span><b>See where it goes</b> Number ${n}, ${esc(name.toLowerCase())}, on the ${esc(fit.label)} parts diagram</span></a>`;
}
