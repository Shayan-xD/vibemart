// Figures for the admin panel, worked out from the real orders
import { countItems, isPaid } from './orders';

export const LOW_STOCK = 10;
export const stockLevel = ({ stockQuantity }) => (stockQuantity < 1 ? 'out' : stockQuantity < LOW_STOCK ? 'low' : 'in');

export const PERIODS = {
  day: { label: 'Today', current: 'Today', previous: 'Yesterday', before: 'all day yesterday' },
  week: { label: '7 days', current: 'Last 7 days', previous: 'Period before', before: 'in the 7 days before', days: 7 },
  month: { label: '30 days', current: 'Last 30 days', previous: 'Period before', before: 'in the 30 days before', days: 30 },
  year: { label: '12 months', current: 'Last 12 months', previous: 'Period before', before: 'in the 12 months before' },
};

export const money = (value) => Number(value || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export const shortDate = (value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const clock = (value) => new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// The hours, days or months of a period. `back` 0 is the current period, 1 the one before it.
function slots(period, back, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'day') {
    return Array.from({ length: 24 }, (_, hour) => {
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back, hour);
      const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back, hour + 1);
      return { start, end, label: start.toLocaleTimeString('en-US', { hour: 'numeric' }), name: `${shortDate(start)}, ${clock(start)}` };
    });
  }
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const start = new Date(today.getFullYear(), today.getMonth() - 11 + i - back * 12, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return { start, end, label: start.toLocaleDateString('en-US', { month: 'short' }), name: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
    });
  }
  const { days } = PERIODS[period];
  return Array.from({ length: days }, (_, i) => {
    const day = today.getDate() - days + 1 + i - back * days;
    const start = new Date(today.getFullYear(), today.getMonth(), day);
    const end = new Date(today.getFullYear(), today.getMonth(), day + 1);
    return { start, end, label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), name: shortDate(start) };
  });
}

export function inPeriod(orders, period, back = 0, now = new Date()) {
  return slots(period, back, now).map((slot) => {
    const all = orders.filter((order) => {
      const at = new Date(order.createdAt);
      return at >= slot.start && at < slot.end;
    });
    const paid = all.filter(isPaid);
    return { ...slot, all, paid, orders: all.length, sales: paid.reduce((sum, order) => sum + order.totalAmount, 0) };
  });
}

export const customersIn = (orders) => new Set(orders.map((order) => order.userEmail.toLowerCase())).size;

export function totals(slotsOfPeriod) {
  const all = slotsOfPeriod.flatMap((slot) => slot.all);
  const paid = slotsOfPeriod.flatMap((slot) => slot.paid);
  const sales = paid.reduce((sum, order) => sum + order.totalAmount, 0);
  return {
    all, paid, sales,
    orders: all.length,
    average: paid.length ? sales / paid.length : 0,
    customers: customersIn(all),
    pieces: paid.reduce((sum, order) => sum + countItems(order), 0),
    tax: paid.reduce((sum, order) => sum + (order.tax || 0), 0),
  };
}

// Adds up something of every sold item under a name or id, highest first
export function sumItems(orders, keyOf, valueOf) {
  const sums = new Map();
  orders.forEach((order) => (order.items || []).forEach((item) => {
    const key = keyOf(item);
    if (key != null) sums.set(key, (sums.get(key) || 0) + valueOf(item));
  }));
  return [...sums].sort((a, b) => b[1] - a[1]);
}
