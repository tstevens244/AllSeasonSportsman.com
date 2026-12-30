// Puts the store's listings under the numbers of the parts diagrams (config/diagrams.js) and
// reads from each listing's name which size or model it's for.
import { readFileSync } from 'node:fs';
import { diagrams as config } from '../../config/diagrams.js';
import { MODELS } from './diagram-rules.js';

const allParts = (d) => d.groups.flatMap(([, parts]) => parts);
/** What's in stock first, the lowest price on top, like the "from $9.19" on the closed line. */
const byPrice = (a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price || a.name.localeCompare(b.name, 'en', { numeric: true });

/** The numbers a listing goes under. Part numbers named in the config win over its name. */
export function numbersFor(d, { sku, listingName }) {
  const named = allParts(d).filter((x) => x.skus && x.skus.includes(sku));
  return (named.length ? named : allParts(d).filter((x) => x.match.test(listingName))).map((x) => x.n);
}

/**
 * 1911 sizes in a name: "g" Government (5"), "c" Commander (4.25"), "o" Officer or Compact.
 * Empty when it doesn't say. A Commander has the same frame as a Government, so grips and
 * other parts of the frame that say Government or "full size" are for both.
 */
export function sizesIn(name, frame = false) {
  const sizes = [
    ['g', /government|full[- ]?size|\b5"/i],
    ['c', /commander|\b4\.25"/i],
    ['o', /officer|compact/i],
  ].filter(([, re]) => re.test(name)).map(([id]) => id);
  if (frame && sizes.includes('g') && !sizes.includes('c')) sizes.push('c');
  return sizes;
}

// Numbers in a Glock listing that aren't a model: calibers, trigger weights, sight heights...
const CALIBER_WORDS = [
  ['9mm', /(?<![\d.])9 ?mm\b/gi],
  ['.40', /\.40\b|\b40 ?(s ?& ?w|sw|cal)\b/gi],
  ['.357', /\.357\b|\b357 ?sig\b/gi],
  ['.45', /\.45\b|\b45 ?a\.?c\.?p?\b/gi],
  ['10mm', /\b10 ?mm\b/gi],
  ['.22', /\.22\b|\b22 ?lr\b/gi],
  ['.380', /\.380\b|\b380 ?(acp|auto)\b/gi],
];
const NOT_A_MODEL = /\d+(\.\d+)?[- ]?(mm|lb|pound|pack|rd|round|pin)s?\b|\bpart ?#? ?#?\w+|\b(sp|ap|pg-?|mf|mag)\d[\w-]*|\b\d{3,}[\w-]*/gi;
const GENS = /\bgen(?:eration)?s? ?([1-5](?!\d)(?: ?(?:-|,|&|\/|and) ?(?:gen ?)?[1-5](?!\d))*)(?:-(?=\d))?/gi;
const MODEL = new RegExp(`(?<![\\w.#-])g?(${[...MODELS.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\\w#])`, 'gi');
const modelsIn = (text) => [...new Set([...text.matchAll(MODEL)].map((m) => m[1].toUpperCase()))];

/** 17, 19, 20, 21 ... with none left out: a list that was going to name every model. */
function everyModelSoFar(models) {
  const known = [...new Set([...MODELS.keys()].map(parseFloat))].filter((n) => n !== 18);
  const named = [...new Set(models.map(parseFloat))];
  return named.length >= 8 && named.every((n, i) => n === known[i]);
}

/**
 * What a Glock listing's name says it's for:
 *   models    named models      except  models it says it doesn't fit
 *   all       "for all Glocks"  open    the list of models is cut short with "..."
 *   calibers  only when it names no model
 *   gens      generations       more    "includes Gen 4": the others may fit too
 */
export function glockIn(name) {
  const gens = new Set();
  let text = name.replace(GENS, (_, list) => {
    const range = list.match(/^([1-5]) ?- ?([1-5])$/);
    if (range) for (let g = Number(range[1]); g <= Number(range[2]); g++) gens.add(g);
    else for (const g of list.match(/[1-5]/g)) gens.add(Number(g));
    return ' ; ';
  });
  const calibers = CALIBER_WORDS.filter(([, re]) => text.search(re) >= 0).map(([id]) => id);
  for (const [, re] of CALIBER_WORDS) text = text.replace(re, ' ; ');
  text = text.replace(NOT_A_MODEL, ' ; ');
  const [fits, except = ''] = text.split(/\bexcept\b/i);
  const models = modelsIn(fits);
  const all = /\ball (glocks|models)\b/i.test(name);
  return {
    models,
    except: modelsIn(except),
    all,
    open: models.length > 0 && (/\.\.|…|,\s*$/.test(name) || everyModelSoFar(models)),
    calibers: models.length || all ? [] : calibers,
    gens: [...gens].sort(),
    more: /includes gen/i.test(name),
  };
}

/** What a list line tells the browser about a product, for the picks above the drawing. */
function fitData(d, part, p) {
  if (part.any) return {};
  if (d.pick === 'size') return { size: sizesIn(p.listingName, part.frame) };
  if (d.pick === 'glock') return glockIn(p.listingName);
  return {};
}

/**
 * The diagram for a gun, or null. Adds to every product on it: diagrams, a list of
 * { fit, art, n, name, url } with its main number first.
 * rest: the gun's products that have no number.
 */
export function buildDiagram(fit) {
  const d = config[fit.id];
  if (!d) return null;
  const art = JSON.parse(readFileSync(new URL(`../../data/diagrams/${fit.id}.json`, import.meta.url), 'utf8'));
  const under = new Map(allParts(d).map((x) => [x.n, []]));
  const rest = [];
  for (const p of fit.products) {
    const numbers = numbersFor(d, p);
    if (!numbers.length) rest.push(p);
    for (const n of numbers) under.get(n).push(p);
    if (numbers.length) p.diagrams = [...(p.diagrams || []), ...numbers.map((n) => ({ fit, art, n, name: allParts(d).find((x) => x.n === n).name, url: `${fit.url}#part-${n}` }))];
  }
  const groups = d.groups.map(([name, parts]) => ({
    name,
    parts: parts.map((x) => ({
      n: x.n,
      name: x.name,
      products: under.get(x.n).sort(byPrice).map((p) => ({ p, fit: fitData(d, x, p) })),
    })),
  }));
  return { fit, note: d.note, pick: d.pick || '', groups, parts: groups.flatMap((g) => g.parts), rest, art };
}
