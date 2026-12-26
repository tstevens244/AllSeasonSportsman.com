// Works out where a product belongs in the store: which section and shelf it sits on, and
// which guns and calibers it is for. The rules live in config/shelves.js.
import { sections, placed, shelfRules, alsoOn, sectionWords, sectionCategories, gunFits, caliberFits } from '../../config/shelves.js';
import { plainText } from './names.js';

const sectionOf = new Map(sections.flatMap((s) => s.shelves.map((shelf) => [shelf, s.name])));
const generalShelf = new Map(sections.map((s) => [s.name, s.general]));
/** Where something goes that nothing at all is known about: Knives, Mugs & More. */
const LAST_RESORT = 'Range & Hunting';

const test = (rule, text) => (typeof rule === 'function' ? rule(text) : rule.test(text));
const fits = (rule, text) => rule.match.test(text) && !(rule.not && rule.not.test(text)) && !(rule.and && !rule.and.test(text));
const firstMatch = (list, text) => (list.find(([, re]) => re.test(text)) || [])[0];

/** "Springs", "spring" and "SPRINGS " are the same shelf. */
const loosely = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '').replace(/s$/, '');

/**
 * A shelf somebody asked for: `placed` in the config, a Sellbrite custom field called "Shelf",
 * or a Sellbrite tag like "shelf: Springs". Returns { shelf }, { unknown } when there is no
 * shelf with that name, or {}.
 */
function askedFor({ sku, tags, attributes }) {
  const field = Object.keys(attributes).find((k) => k.trim().toLowerCase() === 'shelf');
  const tag = tags.map((t) => String(t).match(/^\s*shelf\s*:\s*(.+?)\s*$/i)).find(Boolean);
  const name = placed[sku] || (field && String(attributes[field] ?? '').trim()) || (tag && tag[1]);
  if (!name) return {};
  const shelf = [...sectionOf.keys()].find((s) => loosely(s) === loosely(name));
  return shelf ? { shelf } : { unknown: name };
}

/**
 * brandSection: the section most of this brand's products are in, for when nothing else says.
 *
 * Returns { section, shelf, also: [shelf], guns: [id], calibers: [id], why, matched, unknown }.
 * why: 'asked', 'rule', or what picked the section when no rule knew the item: 'word', 'gun',
 * 'category', 'brand' or 'nothing'. matched is false for those.
 */
export function shelve({ sku = '', name: listing, brand = '', tags = [], attributes = {}, category = '' }, brandSection) {
  const name = plainText(listing);
  const text = `${brand} | ${name}`;
  const guns = gunFits.filter(([, , , t]) => test(t, text)).map(([id]) => id);
  const asked = askedFor({ sku, tags, attributes });
  const rule = asked.shelf ? null : shelfRules.find((r) => fits(r, text));

  let shelf = asked.shelf || (rule && rule.shelf);
  let why = asked.shelf ? 'asked' : 'rule';
  if (!shelf) {
    const [section, reason] = [
      [firstMatch(sectionWords, name), 'word'],
      [guns.length ? 'Gun Parts' : '', 'gun'],
      [firstMatch(sectionCategories, category), 'category'],
      [brandSection, 'brand'],
      [LAST_RESORT, 'nothing'],
    ].find(([s]) => s);
    shelf = generalShelf.get(section);
    why = reason;
  }
  return {
    section: sectionOf.get(shelf),
    shelf,
    also: [...new Set(alsoOn.filter((a) => a.from.includes(shelf) && a.shelf !== shelf && fits(a, text)).map((a) => a.shelf))],
    guns,
    calibers: caliberFits.filter(([, , , t]) => test(t, name)).map(([id]) => id),
    why,
    matched: why === 'asked' || why === 'rule',
    unknown: asked.unknown,
  };
}
