// GET /api/stock?skus=A,B,C  ->  { live, checkedAt, stock: { A: 3, B: 0, ... } }
// Near-live stock for product, category and cart pages. Read-only; see _lib/stock.js.
import { json } from '../_lib/http.js';
import { liveStock, STOCK_TTL } from '../_lib/stock.js';

export async function onRequestGet(context) {
  const raw = new URL(context.request.url).searchParams.get('skus') || '';
  const skus = [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 200);
  if (!skus.length) return json({ error: 'Pass ?skus=SKU1,SKU2' }, 400);
  try {
    const data = await liveStock(context, skus);
    // Short browser cache so a busy page doesn't re-ask on every click.
    return json(data, 200, { 'Cache-Control': `public, max-age=${Math.min(30, STOCK_TTL)}` });
  } catch (err) {
    console.error(err);
    return json({ error: 'Stock lookup failed' }, 502);
  }
}
