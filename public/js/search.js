import { shelves, sections, brands, fits } from '/js/shelves.js';
import { gunFits, caliberFits } from './shelf-rules.js';

// Product search that runs in the browser. Built for how people look for a broken part:
// part numbers with or without dashes, gun models ("10/22", "870", "Glock 19"),
// and plain part names ("extractor", "mag spring").

/** Lower case, with "S&W", "S & W" and "Smith and Wesson" all written the same way. */
const plain = (s) =>
  s
    .toLowerCase()
    .replace(/\bs ?& ?w\b|\bsmith (&|and) wesson\b/g, 's&w')
    .replace(/(\w)&(\w)/g, '$1and$2')
    .replace(/&/g, ' ')
    .replace(/['’]/g, '');
const squash = (s) => s.replace(/[^a-z0-9]/g, '');
const split = (s) => s.split(/[^a-z0-9]+/).filter(Boolean);

let indexPromise;
export function loadIndex() {
  indexPromise ||= fetch('/data/search-index.json')
    .then((r) => r.json())
    .then((rows) =>
      rows.map((r) => {
        const name = plain(r.n);
        let text = `${name} ${plain(`${r.b} ${r.s} ${shelves[r.h].name} ${r.k}`)}`;
        if (text.includes('sandw')) text += ' smith wesson sw';
        if (text.includes('mandp')) text += ' mp';
        return { ...r, name, text, nameWords: split(name), words: split(text), flat: squash(text), sku: squash(plain(r.s)) };
      })
    );
  return indexPromise;
}

const SYNONYMS = {
  mag: ['magazine'],
  mags: ['magazine'],
  bcg: ['bolt', 'carrier'],
  hk: ['heckler', 'koch'],
  oil: ['lubricating', 'lube'],
  lube: ['lubricant', 'lubricating', 'grease', 'oil', 'clp'],
  ar: ['ar-15', 'ar15'],
};

// Words that help the order but never rule a product out: "spring for my glock", "1911 parts".
const SOFT = /^(a|an|and|for|gun|guns|in|my|new|of|part|parts|the|to|with)$/;

/** The words of a search: [{ raw: "10/22", flat: "1022" }]. */
function tokenize(q) {
  const all = plain(q).split(/[\s,]+/).map((raw) => ({ raw, flat: squash(raw) })).filter((t) => t.flat);
  const hard = all.filter((t) => !SOFT.test(t.flat));
  return { need: hard.length ? hard : all, soft: hard.length ? all.filter((t) => !hard.includes(t)) : [] };
}

/** True when the text has this exact run of characters as a word of its own. */
function hasWhole(text, raw) {
  for (let i = text.indexOf(raw); i >= 0; i = text.indexOf(raw, i + 1)) {
    if (!/[a-z0-9]/.test(text[i - 1] || ' ') && !/[a-z0-9]/.test(text[i + raw.length] || ' ')) return true;
  }
  return false;
}

function tokenScore({ raw, flat }, item) {
  if (item.sku === flat) return 100;
  if (flat.length >= 5 && item.sku.startsWith(flat)) return 40;
  if (item.nameWords.includes(flat)) return 10;
  if (raw !== flat && hasWhole(item.text, raw)) return 10;
  if (item.words.includes(flat)) return 7;
  if (item.words.some((w) => w.startsWith(flat))) return 6;
  // "1022" finds "10/22", "sw1911" finds "SW1911-MRS", "speedloader" finds "speed loader".
  // Short plain words have to start a word: "oil" isn't "recoil" and "ring" isn't "spring".
  if ((flat.length >= 6 || (flat.length >= 3 && /\d/.test(flat))) && item.flat.includes(flat)) return 4;
  for (const alt of SYNONYMS[flat] || []) if (item.words.some((w) => w.startsWith(squash(alt)))) return 5;
  return 0;
}

/** Letters to change to get from a to b, a swap counting as one. Gives up past max. */
function distance(a, b, max) {
  let before = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    [before, last] = [last, row];
  }
  return last[b.length];
}

/** The word somebody probably meant ("extracter"), or null. Never guesses at numbers. */
function closest(word, index) {
  if (word.length < 4 || /\d/.test(word)) return null;
  const max = word.length > 7 ? 2 : 1;
  const uses = new Map();
  for (const item of index) for (const w of item.nameWords) if (w.length > 3 && Math.abs(w.length - word.length) <= max) uses.set(w, (uses.get(w) || 0) + 1);
  let best = null;
  for (const [w, n] of uses) {
    const d = distance(word, w, max);
    if (d <= max && (!best || d < best.d || (d === best.d && n > best.n))) best = { w, d, n };
  }
  return best && best.w;
}

/**
 * Returns matching index rows, best first, with what's in stock ahead of what isn't. Every
 * word has to match something. If a word matches nothing in the store, the closest spelling
 * is used instead and the result gets `fixed`, the search as it was read.
 */
export async function search(q, limit = 500) {
  const { need, soft } = tokenize(q);
  if (!need.length) return [];
  const index = await loadIndex();
  const phrase = need.map((t) => t.raw).join(' ');
  const out = [];
  for (const item of index) {
    let total = 0;
    if (!need.every((t) => { const s = tokenScore(t, item); total += s; return s; })) continue;
    for (const t of soft) if (tokenScore(t, item)) total += 1;
    if (need.length > 1 && item.name.includes(phrase)) total += 5;
    out.push({ item, score: total + (item.q ? 50 : 0) });
  }
  if (!out.length) {
    const better = need.map((t) => (index.some((item) => tokenScore(t, item)) ? t.raw : closest(t.flat, index)));
    if (better.every(Boolean) && better.some((w, i) => w !== need[i].raw)) {
      const fixed = better.join(' ');
      return Object.assign(await search(fixed, limit), { fixed });
    }
  }
  out.sort((a, b) => b.score - a.score || a.item.n.localeCompare(b.item.n));
  return out.slice(0, limit).map((r) => r.item);
}

const stem = (w) => w.replace(/s$/, '');

/** How well a shelf or section name answers the words: 2 all of them, 1 one of them, 0 none. */
function says(name, words) {
  const have = split(plain(name)).map(stem);
  if (squash(plain(name)).includes(stem(words.join('')))) return 2;
  const hits = words.filter((w) => w.length > 2 && have.includes(stem(w))).length;
  return hits === words.length ? 2 : Math.min(hits, 1);
}

/**
 * Places worth jumping to for a search, best first: "glock spring" gives Springs for Glock,
 * Recoil Springs for Glock and so on. results: everything search() found.
 */
export function shelfJumps(q, results, limit = 3) {
  const asked = results.fixed || q;
  const words = tokenize(asked).need.map((t) => t.flat);
  const inStock = results.filter((r) => r.q);
  const jumps = [];

  // Which gun or caliber it's about: the one named in the search, or else the one that
  // nearly everything it found is for. The naming rules are the ones that sort the store.
  const tally = {};
  for (const r of results) for (const id of r.f.split(' ')) if (id) tally[id] = (tally[id] || 0) + 1;
  const most = (ids) => ids.filter((id) => fits[id] && fits[id].n).sort((a, b) => (tally[b] || 0) - (tally[a] || 0))[0];
  const named = [...gunFits, ...caliberFits].filter(([, , , t]) => (typeof t === 'function' ? t(asked) : t.test(asked))).map(([id]) => id);
  const fit = most(named) || most(Object.keys(tally).filter((id) => tally[id] >= results.length * 0.9 && results.length > 3));

  const perShelf = new Map();
  for (const r of inStock) perShelf.set(r.h, (perShelf.get(r.h) || 0) + 1);
  const onlyFit = fit && words.every((w) => squash(plain(fits[fit].label)).includes(w));
  if (onlyFit) jumps.push({ label: `Everything for ${fits[fit].label}`, url: fits[fit].url, n: fits[fit].n, photo: shelves[[...perShelf].sort((a, b) => b[1] - a[1]).map(([h]) => h)[0] || 0].photo });

  const brand = !onlyFit && brands.find((b) => b.n > 3 && words.join('').length > 2 && squash(plain(b.name)).startsWith(words.join('')));
  if (brand) jumps.push({ label: `Everything from ${brand.name}`, url: brand.url, n: brand.n, photo: brand.logo });
  const section = sections.find((s) => says(s.name, words) === 2);
  if (section) jumps.push({ label: `All ${section.name.toLowerCase()}`, url: section.url, n: section.n, photo: shelves.find((s) => s.section === section.url).photo });

  // A part number or a rare name is better served by the product itself.
  if (inStock.length < 4) return jumps;
  const best = [...perShelf]
    .map(([h, n]) => ({ shelf: shelves[h], n, says: says(shelves[h].name, words), there: fit ? shelves[h].fits[fit] : shelves[h].n }))
    .filter((x) => x.there && (x.n > 1 || x.says))
    .sort((a, b) => b.says - a.says || b.n - a.n);
  for (const { shelf, there } of best) {
    jumps.push({ label: fit ? `${shelf.name} for ${fits[fit].label}` : shelf.name, url: shelf.url + (fit ? `?for=${fit}` : ''), n: there, photo: shelf.photo });
  }
  return jumps.slice(0, limit);
}
