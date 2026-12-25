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

/**
 * Maps a Sellbrite category to a store menu path.
 * Rules are tried in order. A string rule matches a path prefix and keeps the rest as
 * sub-categories. A RegExp rule is tested against the whole path; the last segment becomes
 * the sub-category (unless it is the same as the target).
 */
export function mapCategory(path, categoryMap) {
  const parts = decodeEntities(path)
    .split('>')
    .map((p) => p.trim())
    .filter(Boolean);
  const joined = parts.join(' > ');
  for (const [rule, target] of categoryMap) {
    if (typeof rule === 'string') {
      if (joined === rule || joined.startsWith(rule + ' > ')) {
        const rest = joined.slice(rule.length).split('>').map((p) => p.trim()).filter(Boolean);
        return [target, ...rest];
      }
    } else if (rule.test(joined || '(none)')) {
      let leaf = parts[parts.length - 1] || '';
      // Skip channel junk ("SportAndRecreationOther", "Other ...") and vague leaves.
      if (!leaf || /other|^(parts|weapons)$/i.test(leaf) || /[a-z][A-Z]/.test(leaf)) return [target];
      leaf = leaf.charAt(0).toUpperCase() + leaf.slice(1);
      return leaf.toLowerCase() !== target.toLowerCase() ? [target, leaf] : [target];
    }
  }
  const trimmed = parts[0] === 'Sporting Goods' ? parts.slice(1) : parts;
  return trimmed.length ? trimmed : ['Other'];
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

/**
 * raw: one record from data/products.json (written by scripts/sync-sellbrite.mjs) or the sample file.
 * copy: optional site-side copy for this SKU from data/copy/<SKU>.json.
 */
export function normalizeProduct(raw, { categoryMap, californiaRule, copy }) {
  const name = cleanName(raw.name || raw.sku, raw.sku);
  const categoryPath = mapCategory(raw.category_name, categoryMap);
  const features = toList(raw.features).filter((f) => f.trim());
  const product = {
    sku: String(raw.sku).trim(),
    name,
    brand: decodeEntities(raw.brand).trim(),
    manufacturer: String(raw.manufacturer || '').trim(),
    modelNumber: String(raw.model_number || '').trim(),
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
    categoryPath,
    category: categoryPath[0],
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

/** Category tree: { name, slug, url, path[], children: Map, products: [] } */
export function buildCategoryTree(products) {
  const root = { name: 'All', path: [], children: new Map(), products: [] };
  for (const p of products) {
    let node = root;
    const path = [];
    for (const part of p.categoryPath) {
      path.push(part);
      if (!node.children.has(part)) {
        node.children.set(part, {
          name: part,
          path: [...path],
          url: '/c/' + path.map(slugify).join('/') + '/',
          children: new Map(),
          products: [],
        });
      }
      node = node.children.get(part);
      node.products.push(p);
    }
  }
  return root;
}

export function categoryUrl(path) {
  return '/c/' + path.map(slugify).join('/') + '/';
}
