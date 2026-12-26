// Product names come from eBay listings, where the title has to do every job at once:
//   "Lee Pacesetter 3-Die Set~Choose Desired Cartridge Size (223 Remington~90502)"
//   "Ruger Magazine Latch Plunger Spring Ruger 10/22 & 10/22 Magnum-Ruger # B-37"
// This splits them into what a shopper needs: the name, the size and (kept elsewhere) the
// part number. Only the displayed text changes. Page addresses still use the listing name.

// Letters from other alphabets that look like ours. Some listings use them, which makes
// "Two Pack" impossible to find by typing it.
const LOOKALIKES = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', һ: 'h', і: 'i' };

/** Same text in plain letters: look-alike letters swapped, accents dropped, spaces tidied. */
export function plainText(s) {
  return String(s || '')
    .replace(/[\u0400-\u04ff]/g, (c) => LOOKALIKES[c] || c)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const reEscape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Some SKUs are words ("Crimp Die"). Those belong in the name, so they stay there. */
const isPartNumber = (sku) => /\d/.test(sku || '') && !/[a-z]{3,}\s+[a-z]{3,}/i.test(sku);

/** Takes the part number, and any "Part #" words before it, off the end or out of the middle. */
function dropPartNumber(text, sku) {
  if (!isPartNumber(sku)) return text;
  const n = reEscape(sku);
  const maker = "(?:Ruger|S&W|Smith & Wesson|Remington|Glock|Wilson Combat|Hoppe's|Marlin|Mossberg)\\s+";
  const label = String.raw`(?:(?:${maker})?(?:part\s*)?(?:#|no\.)\s*|part\s+)?`;
  return text
    .replace(new RegExp(String.raw`\s*\([a-z]{0,3}${n}\)\s*$`, 'i'), '')
    .replace(new RegExp(String.raw`\s*[-~,(]*\s*${label}${n}\s*\)?\s*$`, 'i'), '')
    .replace(new RegExp(String.raw`(^|\s)#?${n},?(?=\s|$)`, 'i'), '$1');
}

// Some listings give the colour or pack size only in the part number (MAG544-FDE, R37S-4 Pack).
const SKU_ENDINGS = [
  [/[-\d]BLK$/i, 'Black', /black/i],
  [/[-\d]FDE$/i, 'Flat Dark Earth', /dark earth|\bFDE\b/i],
  [/[-\d]GRY$/i, 'Gray', /gr[ae]y/i],
  [/[-\d]ODG$/i, 'Olive Drab Green', /olive|\bODG?\b/i],
  [/-stainless$/i, 'Stainless Steel', /stainless/i],
  [/[-_ ]\d+ ?pack$/i, (sku) => sku.match(/(\d+) ?pack$/i)[1] + ' Pack', /pack|\bset of\b|\bpkg\b/i],
];

/** The colour or pack size when only the part number has it, else ''. */
function onlyInSku(sku, title) {
  for (const [ending, words, already] of SKU_ENDINGS) {
    if (ending.test(sku || '') && !already.test(title)) return typeof words === 'string' ? words : words(sku);
  }
  return '';
}

function tidy(text) {
  return text
    .replace(/\*\s*new\s*\*|\bnew in box\b|(?<=\S)[-\s~]+new$/gi, '')
    .replace(/~\s*(factory original part|new factory original)$/i, ', factory original')
    .replace(/~\s*(MAG\d+|\d{3} \(L\d\)).*$/, '') // Magpul: a list of every size's part number
    .replace(/~\s*[A-Z]*\d[\w.-]*$/, '')
    .replace(/-(\d+-pack)\b/i, ' $1')
    .replace(/\s*~\s*/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/\(\s*\)/g, '')
    .replace(/\.{2,}\s*$/, '')
    .replace(/^[\s,~*-]+|[\s,~*-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const CHOOSER = /[\s~,*-]*\*?\b(?:choose|select)\b[^()]*$/i;

const familyKey = (head) => head.replace(CHOOSER, '').trim().toLowerCase();

/** "Name (size)" as [name, size], pairing up the last bracket with the one that opened it. */
function lastBracket(text) {
  if (!/\)\s*$/.test(text)) return null;
  const end = text.lastIndexOf(')');
  for (let i = end, depth = 0; i > 0; i--) {
    if (text[i] === ')') depth++;
    else if (text[i] === '(' && --depth === 0) return text[i - 1] === ' ' ? [text.slice(0, i - 1).trim(), text.slice(i + 1, end)] : null;
  }
  return null;
}

/**
 * Splits a listing name. Returns { title, base, variant, family }.
 *   title    what to show
 *   base     the name without the size
 *   variant  the size, or ''
 *   family   a key shared by every size of the same thing and by the listing that holds
 *            them together, or ''
 * heads: from findFamilies(). "(Blue)" is only split off when the same thing comes in
 * other colours too.
 */
export function splitName(name, sku, heads = new Set()) {
  const full = plainText(name);
  const isHead = (t) => CHOOSER.test(t) || heads.has(t.toLowerCase());
  let head = full;
  let size = '';
  if (/\)\s*$/.test(full)) {
    for (let i = full.indexOf(' ('); i > 0; i = full.indexOf(' (', i + 1)) {
      if (!isHead(full.slice(0, i))) continue;
      head = full.slice(0, i);
      size = full.slice(i + 2).replace(/\)\s*$/, '');
      break;
    }
  }
  const plain = tidy(head.replace(CHOOSER, ''));
  if (!size) {
    const base = CHOOSER.test(full) ? plain : tidy(dropPartNumber(plain, sku)) || plain;
    const extra = onlyInSku(sku, base);
    const title = extra ? `${base}, ${extra}` : base;
    return { base: title, variant: '', family: isHead(full) ? familyKey(full) : '', title };
  }
  const raw = size.replace(new RegExp(`^${reEscape(sku)}\\s*[-~]\\s*`, 'i'), '').replace(/^~/, '');
  let variant = tidy(dropPartNumber(raw, sku)) || tidy(raw.replace(/-[A-Z]*\d+$/, ''));
  variant = variant.replace(/^\(([^()]*)\)$/, '$1');
  if (/_case$/i.test(sku)) variant += ', with case';
  return { base: plain, variant, family: familyKey(head), title: `${plain}, ${variant}` };
}

/**
 * Finds the names that several sizes share. Takes [{ name, qty }]. Returns
 *   heads    lower-case names, for splitName()
 *   holders  the ones that are listings of their own with no stock ("...~Choose Size Below"),
 *            which exist only to hold the sizes. A listing with stock is a real product.
 */
export function findFamilies(items) {
  const byName = new Map(items.map((p) => [plainText(p.name).toLowerCase(), p]));
  const heads = new Set();
  const holders = new Set();
  const shared = new Map();
  for (const name of byName.keys()) {
    if (CHOOSER.test(name)) holders.add(name);
    for (let i = name.indexOf(' ('); i > 0; i = name.indexOf(' (', i + 1)) {
      const parent = byName.get(name.slice(0, i));
      if (!parent || parent.qty > 0 || !/\)$/.test(name)) continue;
      heads.add(name.slice(0, i));
      holders.add(name.slice(0, i));
    }
    const split = lastBracket(name);
    if (split) shared.set(split[0], (shared.get(split[0]) || 0) + 1);
  }
  for (const [head, n] of shared) if (n > 1 && !byName.has(head)) heads.add(head);
  return { heads, holders };
}
