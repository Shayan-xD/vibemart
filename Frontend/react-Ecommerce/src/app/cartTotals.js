// The one place that works out what an order costs. The cart, the checkout and the charge all use it.
export const FREE_SHIPPING_FROM = 16.67;
const SHIPPING = 1.67;

export function cartTotals(items, taxRate) {
  const sum = items.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);
  const subtotal = Number(sum.toFixed(2));
  const tax = Number((sum * taxRate).toFixed(2));
  const beforeShipping = Number((subtotal + tax).toFixed(2));
  const shipping = beforeShipping >= FREE_SHIPPING_FROM ? 0 : SHIPPING;
  return { subtotal, tax, shipping, total: Number((beforeShipping + shipping).toFixed(2)) };
}
