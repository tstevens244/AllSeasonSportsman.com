// Client-side product search. Built for how people look for a broken part:
// part numbers with or without dashes, gun models ("10/22", "870", "Glock 19"),
// and plain part names ("extractor", "mag spring").
let indexPromise;
export function loadIndex() {
  indexPromise ||= fetch('/data/search-index.json')
    .then((r) => r.json())
    .then((rows) =>
      rows.map((r) => {
        const text = `${r.n} ${r.b} ${r.s} ${r.c} ${r.k}`.toLowerCase().replace(/&/g, ' and ');
        return { ...r, text, words: text.split(/[^a-z0-9]+/).filter(Boolean), flat: text.replace(/[^a-z0-9]/g, ''), sku: r.s.toLowerCase().replace(/[^a-z0-9]/g, '') };
      })
    );
  return indexPromise;
}

const SYNONYMS = {
  mag: ['magazine'],
  mags: ['magazine'],
  bcg: ['bolt', 'carrier'],
  sw: ['smith', 'wesson'],
  hk: ['heckler', 'koch'],
  oil: ['oil', 'lubricating', 'lube'],
  lube: ['lubricant', 'lubricating', 'grease', 'oil', 'clp'],
  ar: ['ar-15', 'ar15'],
};

function tokenize(q) {
  return q.toLowerCase().replace(/&/g, ' and ').replace(/s&w/g, 'smith wesson').split(/\s+/).filter(Boolean);
}

function tokenScore(tok, item) {
  const flatTok = tok.replace(/[^a-z0-9]/g, '');
  if (!flatTok) return 1;
  if (item.sku === flatTok) return 100;
  if (item.sku.startsWith(flatTok) && flatTok.length >= 3) return 40;
  if (item.words.includes(flatTok)) return 10;
  if (item.words.some((w) => w.startsWith(flatTok))) return 6;
  // "10/22" -> "1022", "sw1911" against "SW1911-MRS"
  if (flatTok.length >= 3 && item.flat.includes(flatTok)) return 4;
  for (const alt of SYNONYMS[flatTok] || []) {
    if (item.words.some((w) => w.startsWith(alt.replace(/[^a-z0-9]/g, '')))) return 5;
  }
  return 0;
}

/** Returns matching index rows, best first. Every word in the query must match something. */
export async function search(q, limit = 500) {
  const tokens = tokenize(q);
  if (!tokens.length) return [];
  const index = await loadIndex();
  const out = [];
  for (const item of index) {
    let total = 0;
    let ok = true;
    for (const t of tokens) {
      const s = tokenScore(t, item);
      if (!s) { ok = false; break; }
      total += s;
    }
    if (ok) out.push({ item, score: total + (item.q ? 3 : 0) });
  }
  out.sort((a, b) => b.score - a.score || a.item.n.localeCompare(b.item.n));
  return out.slice(0, limit).map((r) => r.item);
}
