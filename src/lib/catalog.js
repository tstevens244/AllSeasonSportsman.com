// Turns raw Sellbrite-shaped records into the store's product model.
import { computeNoCA } from './rules.js';

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

/** Letters and digits only, lower case. Lets "SW-1911 MRS" match "sw1911mrs". */
export function compact(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function decodeEntities(str) {
  return String(str || '')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Sellbrite names sometimes end in "~<SKU>" (an eBay listing habit). Drop it for display. */
export function cleanName(name, sku) {
  let n = decodeEntities(name).trim();
  n = n.replace(/\s*~\s*[\w.-]+$/, '');
  if (sku) n = n.replace(new RegExp(`\\s*[-~]\\s*${String(sku).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '');
  return n.trim() || String(sku || '');
}

function toCents(v) {
  const n = Number(String(v ?? '').replace(/[$,]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function toList(v) {
  if (Array.isArray(v)) return v.filter(Boolean).map(String);
  if (typeof v === 'string') return v.split(/[,|]/).map((s) => s.trim()).filter(Boolean);
  return [];
}

/** eBay makes sellers write something, so "Does not apply" and "N/A" mean the field is empty. */
const realValue = (v) => { const s = String(v || '').trim(); return /^(does ?n[o']t apply|n\/?a|none|unknown|-+)$/i.test(s) ? '' : s; };

/**
 * raw: one record from data/products.json (written by scripts/sync-sellbrite.mjs) or the sample file.
 * copy: optional site-side copy for this SKU from data/copy/<SKU>.json.
 */
export function normalizeProduct(raw, { californiaRule, copy }) {
  const name = cleanName(raw.name || raw.sku, raw.sku);
  const features = toList(raw.features).filter((f) => f.trim());
  const product = {
    sku: String(raw.sku).trim(),
    name,
    brand: decodeEntities(raw.brand).trim(),
    manufacturer: realValue(raw.manufacturer),
    modelNumber: realValue(raw.model_number),
    upc: /^\d{8,14}$/.test(String(raw.upc || '').trim()) ? String(raw.upc).trim() : '',
    condition: /used|pre-?owned/i.test(raw.condition || '') ? 'Used' : /refurb/i.test(raw.condition || '') ? 'Refurbished' : 'New',
    conditionNote: String(raw.condition_note || '').trim(),
    price: toCents(raw.price),
    msrp: toCents(raw.msrp),
    qty: Math.max(0, Math.floor(Number(raw.available) || 0)),
    weightLb: Number(raw.package_weight) || 0,
    sourceDescription: String(raw.description || '').trim(),
    features,
    tags: toList(raw.tags),
    attributes: raw.custom_attributes && typeof raw.custom_attributes === 'object' ? raw.custom_attributes : {},
    images: toList(raw.image_list),
    // Only used when the name doesn't say what the product is. See src/lib/shelves.js.
    sourceCategory: decodeEntities(raw.category_name).trim(),
  };
  // SKU always kept at the end so long names can't collide.
  product.slug = `${slugify(name).slice(0, 60).replace(/-+$/, '')}-${slugify(product.sku)}`;
  product.url = `/p/${product.slug}/`;
  product.noCA = computeNoCA(product, californiaRule);
  product.inStock = product.qty > 0;

  // Site-side copy (AI-written or hand-written) wins over Sellbrite's thin text.
  const c = copy || {};
  product.description = c.description || product.sourceDescription;
  product.bullets = c.bullets && c.bullets.length ? c.bullets : features;
  product.metaDescription = (c.metaDescription || product.description || name).slice(0, 158);
  product.fits = c.fits || [];
  product.keywords = c.keywords || [];
  return product;
}
