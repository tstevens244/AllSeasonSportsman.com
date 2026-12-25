// Tells the shop a new order or order request came in.
// Set ORDER_NOTIFY_WEBHOOK to a Discord, Slack or ntfy.sh webhook URL. Optional.
import { formatPrice } from '../../src/lib/rules.js';

export async function notifyNewOrder(env, order) {
  if (!env.ORDER_NOTIFY_WEBHOOK) return;
  const text = `New ${order.status === 'awaiting_payment' ? 'order request (send payment link)' : 'order'} ${order.id}: ${formatPrice(order.total)} from ${order.email}, ${order.lines.length} item(s), ship to ${order.address.state}.`
    + (order.stockSync && order.stockSync.ok === false ? ` WARNING: could not lower stock in Sellbrite (${order.stockSync.error}). Lower it by hand now.` : '');
  try {
    await fetch(env.ORDER_NOTIFY_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text, text }),
    });
  } catch (err) {
    console.error('notify failed', err);
  }
}
