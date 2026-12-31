import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { addressLines } from '../../app/address';
import { formatPrice } from '../../app/catalog';
import { isPaid } from '../../app/orders';
import { fetchCartByUserEmail } from '../../features/cartSlice';
import { fetchOrder, placeOrder, startPayment } from '../../features/orderSlice';
import CartBox from './CartBox';
import CartTotals, { ShippingTape } from './CartTotals';

const stripePromise = loadStripe('pk_test_51RynqpJMgS2d0LaxZbX0K4jUXtumcFaCTq5p27LPauqs0dt6cIOXA3d68qsnTpbCImeqt5sigEJ8qZWbRMzLdG4R00CnHZGoib');

const CARD_OPTIONS = {
  hidePostalCode: true,
  style: {
    base: { fontFamily: 'Barlow, sans-serif', fontSize: '18px', color: '#2A0050', '::placeholder': { color: '#6B4C8C' } },
    invalid: { color: '#b91c1c' },
  },
};

const FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Barlow&display=swap' }];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function PaymentForm({ order, orderId, setOrderId, userEmail, busy, setBusy, onPaid }) {
  const dispatch = useDispatch();
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [cardComplete, setCardComplete] = useState(false);
  const { address, total } = order;

  const confirmCard = async (clientSecret) => {
    const { error: cardError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: {
        card: elements.getElement(CardElement),
        billing_details: {
          email: userEmail,
          address: {
            line1: address.addressLine1,
            line2: address.addressLine2 || '',
            city: address.city,
            state: address.state,
            postal_code: address.postalCode,
            country: address.country === 'Pakistan' ? 'PK' : address.country,
          },
        },
      },
    });
    if (cardError) throw new Error(cardError.message);
    if (paymentIntent.status !== 'succeeded') {
      throw new Error('Your bank has not confirmed this payment yet. Check your orders before you pay again.');
    }
  };

  const pay = async (event) => {
    event.preventDefault();
    if (!stripe || !elements || busy) return;
    if (!cardComplete) {
      setError('Enter your card number, expiry date and security code.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      // A second try, for example after a declined card, pays for the same order
      let id = orderId;
      if (!id) {
        try {
          id = (await dispatch(placeOrder(order)).unwrap()).orderId;
          setOrderId(id);
        } finally {
          dispatch(fetchCartByUserEmail(userEmail)); // the items moved to the order, or a price changed
        }
      }
      const { clientSecret } = await dispatch(startPayment(id)).unwrap();
      if (clientSecret) await confirmCard(clientSecret);

      // Stripe tells the server about the payment separately, so give the order a moment to show as paid
      let paid = false;
      for (let attempt = 0; attempt < 8 && !paid; attempt++) {
        if (attempt > 0) await wait(1000);
        const result = await dispatch(fetchOrder(id));
        paid = fetchOrder.fulfilled.match(result) && isPaid(result.payload);
      }
      onPaid(id, paid);
    } catch (reason) {
      setError((typeof reason === 'string' ? reason : reason?.message) || 'The payment did not go through. Try again.');
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={pay}>
      <p className="mb-2 font-semibold">Card details</p>
      <div className="checkout-card">
        <CardElement
          options={CARD_OPTIONS}
          onChange={(event) => {
            setError(event.error?.message || '');
            setCardComplete(event.complete);
          }}
        />
      </div>
      <p className="mt-2">Your card is handled by Stripe. VibeMart never sees the number.</p>
      {error && <p role="alert" className="store-fade checkout-error">{error}</p>}
      <button type="submit" aria-disabled={busy || !stripe} className="tape-button checkout-pay">
        {busy ? 'Processing payment...' : stripe ? `Pay ${formatPrice(total)}` : 'Loading...'}
      </button>
    </form>
  );
}

// Not a native dialog on purpose: Stripe opens the bank's check in its own layer, and a native
// dialog would cover it and block clicks.
// `order` is { items, address, total } for a new order. With an `orderId` it pays for that order.
// `totals` are the separate amounts of a new order.
// onClose gets the order id when an unpaid order was left behind.
export default function Checkout({ order, totals, taxRate, userEmail, onClose, onPaid }) {
  const panel = useRef(null);
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState(order.orderId);
  const [street, ...place] = addressLines(order.address);
  const close = () => !busy && onClose(orderId);

  useEffect(() => {
    const opener = document.activeElement;
    document.body.style.overflow = 'hidden';
    panel.current.focus();
    return () => {
      document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, []);

  const onKeyDown = (event) => {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    const stops = [...panel.current.querySelectorAll('button, input, iframe')].filter((el) => el.offsetParent && el.tabIndex >= 0);
    const [first, last] = [stops[0], stops[stops.length - 1]];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="store checkout-layer" onKeyDown={onKeyDown}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="checkout-panel">
        <div className="checkout-top"><img src="/VibeMart-NavLogo.png" alt="VibeMart" width="150" height="50" /></div>
        <div className="cart-split">
          <div className="cart-main checkout-main">
            <button type="button" onClick={close} disabled={busy} className="text-button font-semibold disabled:opacity-40">
              {order.orderId ? 'Go back' : orderId ? 'Go to your order' : 'Back to your cart'}
            </button>
            <h1 id="checkout-title">{order.orderId ? 'Pay for your order' : 'Checkout'}</h1>
            <Elements stripe={stripePromise} options={{ fonts: FONTS }}>
              <PaymentForm order={order} orderId={orderId} setOrderId={setOrderId} userEmail={userEmail} busy={busy} setBusy={setBusy} onPaid={onPaid} />
            </Elements>
            {orderId && !order.orderId && !busy && <p>Your order is saved. You can also pay for it later from your orders.</p>}
          </div>
          <CartBox items={order.items} closed={busy}>
            <div className="cart-label is-large">
              <h2>Ship to</h2>
              <address><span className="display">{street}</span>{place.map((line) => <span key={line}>{line}</span>)}</address>
            </div>
            <CartTotals totals={totals} taxRate={taxRate} total={order.total} />
            {totals && <ShippingTape totals={totals} />}
          </CartBox>
        </div>
      </div>
    </div>
  );
}
