// Shared by the build and the browser (it's copied to /js/diagram-rules.js): what the picks
// above a parts diagram hide, and what a closed line of its list says.
import { formatPrice } from './rules.js';

/** Glock models and what they shoot. Letters behind a number are a variation of that model. */
export const MODELS = new Map(Object.entries({
  17: '9mm', '17L': '9mm', 18: '9mm', 19: '9mm', '19X': '9mm', 20: '10mm', '20SF': '10mm', 21: '.45', '21SF': '.45', 22: '.40', 23: '.40', 24: '.40', 25: '.380', 26: '9mm', 27: '.40', 28: '.380',
  29: '10mm', '29SF': '10mm', 30: '.45', '30S': '.45', '30SF': '.45', 31: '.357', 32: '.357', 33: '.357', 34: '9mm', 35: '.40', 36: '.45', 37: '.45 GAP', 38: '.45 GAP', 39: '.45 GAP', 40: '10mm', 41: '.45',
  42: '.380', 43: '9mm', '43X': '9mm', 44: '.22', 45: '9mm', 48: '9mm',
}));
const SLIM = ['42', '43', '43X', '48'];

/**
 * Does a product go with the picks? "yes", "no", or what its name leaves out: "size",
 * "model", "generation" or "both". Names get cut short at 80 letters on eBay, so anything
 * a name doesn't rule out stays in the list.
 * fit: from src/lib/diagrams.js. picks: { size, model, gen }, empty when nothing is picked.
 */
export function goesWith(fit, { size = '', model = '', gen = '' }) {
  if (fit.size) return !size || !fit.size.length || fit.size.includes(size) ? 'yes' : 'no';
  if (!fit.models) return 'yes';
  let unsaid = '';
  if (model) {
    const base = model.replace(/\D+$/, '');
    if (fit.except.includes(model)) return 'no';
    // "All except 42 and 43" was often written before the 43X and 48, which share their parts.
    if (fit.all) unsaid = SLIM.includes(model) && fit.except.some((m) => SLIM.includes(m)) ? 'model' : '';
    else if (fit.models.includes(model)) unsaid = '';
    else if (fit.models.length) {
      // The lists go up by number, so one that is cut short after 27 did say no to a 21.
      const cutOff = fit.open && Number(base) > Math.max(...fit.models.map(parseFloat));
      if (!cutOff && (base === model || !fit.models.includes(base))) return 'no';
      unsaid = 'model';
    } else {
      if (fit.calibers.length && !fit.calibers.includes(MODELS.get(model))) return 'no';
      unsaid = 'model';
    }
  }
  if (gen && !fit.gens.includes(Number(gen)) && !(fit.all && !fit.gens.length)) {
    if (fit.gens.length && !fit.more) return 'no';
    unsaid = unsaid ? 'both' : 'generation';
  }
  return unsaid || 'yes';
}

export const UNSAID = {
  model: "Doesn't name your model. Check its page first.",
  generation: "Doesn't name a generation. Check its page first.",
  both: "Doesn't name your model or generation. Check its page first.",
};

/** The right side of a closed line: { price, stock }. prices: of what's in stock. shown: how many products are listed. */
export function lineText(prices, shown) {
  if (!shown) return { price: '', stock: 'No match' };
  if (!prices.length) return { price: '', stock: 'Out of stock' };
  const low = Math.min(...prices);
  return { price: `${low === Math.max(...prices) ? '' : 'from '}${formatPrice(low)}`, stock: prices.length === 1 ? 'In stock' : `${prices.length} choices` };
}
