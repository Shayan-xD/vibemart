import { useEffect, useState } from 'react';
import { FREE_SHIPPING_FROM } from '../../app/cartTotals';
import { formatPrice } from '../../app/catalog';

// What the order costs. `totals` has the separate amounts, a saved order only shows its total.
export default function CartTotals({ totals, taxRate, total }) {
  return (
    <>
      {totals && (
        <dl>
          <div><dt>Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
          <div><dt>Tax ({Number((taxRate * 100).toFixed(1))}%)</dt><dd>{formatPrice(totals.tax)}</dd></div>
          <div><dt>Shipping</dt><dd>{totals.shipping ? formatPrice(totals.shipping) : 'Free'}</dd></div>
        </dl>
      )}
      <p className="cart-total"><span>Total</span> <span className="display">{formatPrice(total)}</span></p>
    </>
  );
}

// Packing tape that fills up on the way to free shipping
export function ShippingTape({ totals }) {
  const withTax = totals.subtotal + totals.tax;
  const free = totals.shipping === 0;
  const end = free ? 'calc(100% + 10px)' : `${Math.max(8, (withTax / FREE_SHIPPING_FROM) * 100)}%`;
  const [shown, setShown] = useState('0%');
  useEffect(() => {
    const timer = setTimeout(() => setShown(end), 60);
    return () => clearTimeout(timer);
  }, [end]);
  const text = free ? 'Your shipping is free' : `${formatPrice(FREE_SHIPPING_FROM - withTax)} to go for free shipping`;
  return (
    <p className="cart-tape display">
      {text}
      <span aria-hidden="true" style={{ '--end': shown }}>{text}</span>
    </p>
  );
}
