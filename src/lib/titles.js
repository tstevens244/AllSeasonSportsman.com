// The title of an item's page in Google results and browser tabs. People who need a part
// often search for its number, so the number goes right after the brand, where Google is
// least likely to trim it:
//   "Ruger 10/22 Sear Spring For 10/22, 10/22 Magnum"  (B-24)
//   "Ruger B-24 Sear Spring for 10/22, 10/22 Magnum"
// The name shown on the page itself doesn't change.

const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// What the marketplaces and our own bundles add to a part number: "14706~3-PACK",
// "587-A_2 PACK", "25-5_2 PACK_Case", "C-83-Stainless".
const OUR_ENDINGS = /(?:[-_~,/ ]+\d+[- ]?pack(?: bundle)?)?(?:[-_~ ]+(?:case|stainless))?$/i;
// Made up by a marketplace, not by the maker: "7N-METR-K7QQ", "kZvYROEj27ZDQZ9r".
const MADE_UP = /^[A-Z0-9]{2}-[A-Z0-9]{4}-[A-Z0-9]{4}$|^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z0-9]{14,}$/;
// The second kind has no leading digits: "PG-FI30S", "DS-A".
const ONE_NUMBER = /^[a-z]{0,5}[-. ]?\d[\w.-]*$|^[A-Z]{2,4}-[A-Z0-9.]{1,8}$/i;
// Maker's numbers that sometimes lose their first letters: "510ODG" is MAG510-ODG to
// everyone else. Other letters in front (LP90292, WV49040) are a distributor's.
const FULL_NUMBER = /^(?:MAG|SP)\d/i;

const isPartNumber = (s) =>
  s.length <= 24 && !MADE_UP.test(s) && !/[a-z]{5,}/i.test(s) && s.split(/\s*[/&]\s*/).every((n) => ONE_NUMBER.test(n));

/** The number a shopper would search for, or '' when all we have is a code of our own. */
export function searchNumber({ sku, modelNumber, brand }) {
  let own = String(sku || '').trim().replace(OUR_ENDINGS, '').replace(/^[\d.]+mm-/i, '');
  const maker = String(brand || '').split(/\s/)[0];
  if (maker && own.toLowerCase().startsWith(`${maker.toLowerCase()}-`)) own = own.slice(maker.length + 1);
  const model = String(modelNumber || '').trim().replace(OUR_ENDINGS, '');
  const modelOk = isPartNumber(model);
  if (!isPartNumber(own)) return modelOk ? model : '';
  return modelOk && FULL_NUMBER.test(model) && plain(model).endsWith(plain(own)) ? model : own;
}

/** "LEE PRECISION" as "Lee Precision". Short ones (RCBS, HKS, CVA) are initials. */
const calm = (brand) => (/^[A-Z ]{6,}$/.test(brand) ? brand.replace(/[A-Z]+/g, (w) => w[0] + w.slice(1).toLowerCase()) : brand);

/** Splits "Lee Pacesetter Dies" (Lee Precision) into ["Lee", "Pacesetter Dies"]. */
function splitBrand(name, brand) {
  const words = name.split(' ');
  const [thompson] = name.match(/^Thompson[ /]Center(?: Arms| Accessories)?(?= )/i) || [];
  if (thompson) return [thompson, name.slice(thompson.length + 1)];
  const full = plain(brand);
  if (!full) return ['', name];
  for (let n = Math.min(words.length - 1, 5); n > 0; n--) {
    if (plain(words.slice(0, n).join('')) === full) return [calm(words.slice(0, n).join(' ')), words.slice(n).join(' ')];
  }
  const first = plain(brand.split(/[\s/]/)[0]);
  return first.length > 2 && plain(words[0]) === first ? [words[0], words.slice(1).join(' ')] : ['', name];
}

/** "10/22 Sear Spring For 10/22, 10/22 Magnum" says 10/22 once too often. */
function dropRepeat(text) {
  const [first, ...rest] = text.split(' ');
  const after = rest.join(' ').split(/ for /i)[1];
  const again = /\d/.test(first) && after && after.split(/[\s,]+/).includes(first);
  return again && !/^for /i.test(rest.join(' ')) ? rest.join(' ') : text;
}

/** True when the name already has the number, or every number of a bundle ("B-36 & B-37"). */
const says = (name, number) =>
  number.split(/\s*[/&]\s*/).every((n) => new RegExp(`(?<![a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`, 'i').test(name));

/** The page title for one item, without the store's name. */
export function itemTitle(p) {
  const number = searchNumber(p);
  let name = p.name.replace(/ (For|With|And) /g, (w) => w.toLowerCase());
  // Sizes that share a name already end in their number.
  if (number && name.endsWith(` (${p.sku})`)) name = name.slice(0, -p.sku.length - 3);
  const [brand, rest] = splitBrand(name, p.brand || '');
  const what = dropRepeat(rest);
  if (!number || says(name, number)) return [brand, what].filter(Boolean).join(' ');
  // No brand to put it after, so it goes last.
  return brand ? `${brand.replace(/,$/, '')} ${number} ${what}` : `${what} #${number}`;
}
