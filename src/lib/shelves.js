// Works out where a product belongs in the store: which section and shelf it sits on, and
// which guns and calibers it is for. The rules live in config/shelves.js.
import { sections, shelfRules, alsoOn, gunFits, caliberFits, fallbackShelf } from '../../config/shelves.js';
import { plainText } from './names.js';

const sectionOf = new Map(sections.flatMap((s) => s.shelves.map((shelf) => [shelf, s.name])));
const test = (rule, text) => (typeof rule === 'function' ? rule(text) : rule.test(text));
const fits = (rule, text) => rule.match.test(text) && !(rule.not && rule.not.test(text)) && !(rule.and && !rule.and.test(text));

export const sectionFor = (shelf) => sectionOf.get(shelf);

/** "shelf: Springs" among the Sellbrite tags, or null. */
function taggedShelf(tags) {
  for (const tag of tags) {
    const m = String(tag).match(/^\s*shelf\s*:\s*(.+?)\s*$/i);
    const shelf = m && [...sectionOf.keys()].find((s) => s.toLowerCase() === m[1].toLowerCase());
    if (shelf) return shelf;
  }
  return null;
}

/** Returns { section, shelf, also: [shelf], guns: [id], calibers: [id], matched }. */
export function shelve({ name: listing, brand = '', tags = [] }) {
  const name = plainText(listing);
  const text = `${brand} | ${name}`;
  const tagged = taggedShelf(tags);
  const rule = tagged ? null : shelfRules.find((r) => fits(r, text));
  const shelf = tagged || (rule ? rule.shelf : fallbackShelf);
  return {
    section: sectionOf.get(shelf),
    shelf,
    also: [...new Set(alsoOn.filter((a) => a.from.includes(shelf) && a.shelf !== shelf && fits(a, text)).map((a) => a.shelf))],
    guns: gunFits.filter(([, , , t]) => test(t, text)).map(([id]) => id),
    calibers: caliberFits.filter(([, , , t]) => test(t, name)).map(([id]) => id),
    matched: Boolean(tagged || rule),
  };
}
