// Everything that happens once an order is paid. Call this from the payment processor's
// webhook when there is one, and from POST /api/admin/order-paid for emailed payment links.
//
// Lowers the sold items' stock in Sellbrite (Tyler, 2026-12-25: "after each paid order"),
// so eBay and Amazon stop offering those units. Unpaid orders never touch Sellbrite.
import { adjustSellbriteStock } from './sellbrite-stock-write.js';

export async function markOrderPaid(env, orderId) {
  const row = await env.DB.prepare('SELECT data, status FROM orders WHERE id = ?').bind(orderId).first();
  if (!row) return { error: 'Order not found', status: 404 };
  const order = JSON.parse(row.data);
  // Idempotent: a second call (webhook retry, double click) never lowers stock twice.
  if (row.status === 'paid' || (order.stockSync && order.stockSync.ok)) return { order: { ...order, status: row.status } };

  let stockSync;
  try {
    stockSync = { ok: true, ...(await adjustSellbriteStock(env, order.lines, order.id, -1)) };
  } catch (err) {
    console.error('Sellbrite stock write failed for', order.id, err.message);
    stockSync = { ok: false, error: err.message };
  }
  const now = new Date().toISOString();
  order.status = 'paid';
  order.paidAt = now;
  order.stockSync = { ...stockSync, at: now };
  await env.DB.prepare('UPDATE orders SET status = ?, data = ?, updated_at = ? WHERE id = ?').bind('paid', JSON.stringify(order), now, order.id).run();
  if (!stockSync.ok && env.ORDER_NOTIFY_WEBHOOK) {
    const text = `Order ${order.id} is paid but its stock could NOT be lowered in Sellbrite (${stockSync.error}). Lower it by hand now so eBay/Amazon don't sell it.`;
    await fetch(env.ORDER_NOTIFY_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text, text }) }).catch(() => {});
  }
  // Next, once Veeqo is set up: sendOrderToVeeqo(env, order) from ./veeqo.js.
  return { order };
}
