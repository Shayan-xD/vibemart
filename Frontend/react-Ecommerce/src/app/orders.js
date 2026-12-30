// Shared helpers for the order pages
import { cartTotals } from './cartTotals';

const OLD_TAX_RATE = 0.08; // orders from before the server saved tax and shipping

export const isPaid = (order) => Boolean(order.paymentInfo?.paid);
export const isFinished = (order) => ['delivered', 'cancelled'].includes(order.status);
export const orderNumber = (orderId) => orderId.slice(0, 8).toUpperCase();

const STATUS = {
  pending: ['Waiting for payment', 'text-amber-800'],
  requires_action: ['Waiting for your bank', 'text-amber-800'],
  failed: ['Payment failed', 'text-red-700'],
  confirmed: ['Confirmed', 'text-brand'],
  processing: ['Being prepared', 'text-brand'],
  shipped: ['Shipped', 'text-brand'],
  delivered: ['Delivered', 'text-green-800'],
  cancelled: ['Cancelled', 'text-neutral-600'],
};

export const statusLabel = (status) => STATUS[status]?.[0] || status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
export const statusColor = (status) => STATUS[status]?.[1] || 'text-neutral-900';

export const FILTERS = {
  unpaid: ['To pay', ['pending', 'requires_action', 'failed']],
  progress: ['In progress', ['confirmed', 'processing']],
  shipped: ['Shipped', ['shipped']],
  delivered: ['Delivered', ['delivered']],
  cancelled: ['Cancelled', ['cancelled']],
};

export const inFilter = (order, filter) => !FILTERS[filter] || FILTERS[filter][1].includes(order.status);

// Finds an order by its number or by the products in it
export function matchesSearch(order, text) {
  const words = text.toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean);
  const haystack = [order.orderId, ...(order.items || []).map((item) => item.name)].join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Unknown';

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString('en-US', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Unknown';

export const countItems = (order) => (order.items || []).reduce((sum, item) => sum + item.quantity, 0);

// Tax and shipping are only split for an older order when the known rules add up to what it cost
export function costs(order) {
  const { subtotal, tax, shipping, totalAmount: total } = order;
  if (subtotal != null) return { subtotal, tax, shipping, total };
  const worked = cartTotals(order.items || [], OLD_TAX_RATE);
  if (worked.total === total) return worked;
  return { subtotal: worked.subtotal, extra: Number((total - worked.subtotal).toFixed(2)), total };
}

export const paidMessage = (orderId, confirmed) =>
  confirmed ? `Order ${orderNumber(orderId)} is paid.` : 'Your payment went through. The order will show as paid in a moment.';
