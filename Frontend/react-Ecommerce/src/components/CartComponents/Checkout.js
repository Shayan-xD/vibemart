import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { FaTimes } from 'react-icons/fa';
import { addressLines } from '../../app/address';
import { formatPrice } from '../../app/catalog';
import { clearCart } from '../../features/cartSlice';
import { fetchOrdersByUser, placeOrderAndNotify } from '../../features/orderSlice';
import { FormMessage, SubmitButton } from '../forms/Fields';

const stripePromise = loadStripe('pk_test_51RynqpJMgS2d0LaxZbX0K4jUXtumcFaCTq5p27LPauqs0dt6cIOXA3d68qsnTpbCImeqt5sigEJ8qZWbRMzLdG4R00CnHZGoib');

const CARD_OPTIONS = {
  hidePostalCode: true,
  style: {
    base: { fontSize: '16px', color: '#171717', '::placeholder': { color: '#737373' } },
    invalid: { color: '#b91c1c' },
  },
};

function PaymentForm({ order, userEmail, busy, setBusy, onDone }) {
  const dispatch = useDispatch();
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [cardComplete, setCardComplete] = useState(false);
  const { items, address, total } = order;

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
      const { clientSecret, orderId } = await dispatch(
        placeOrderAndNotify({
          userEmail,
          cartItems: items,
          totalAmount: total,
          currency: 'USD',
          shippingAddress: address,
        })
      ).unwrap();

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

      await dispatch(clearCart(userEmail)).unwrap();

      // Stripe tells the server about the payment separately, so give the order a moment to show as paid
      await new Promise((resolve) => setTimeout(resolve, 3000));
      for (let attempt = 1; attempt <= 3; attempt++) {
        const orders = await dispatch(fetchOrdersByUser(userEmail)).unwrap();
        const placed = orders.find((o) => o.orderId === orderId);
        if (placed?.status === 'confirmed' && placed.paymentInfo.paid) break;
        if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      onDone(orderId);
    } catch (reason) {
      setError((typeof reason === 'string' ? reason : reason?.message) || 'The payment did not go through. Try again.');
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={pay} className="space-y-5">
      <div>
        <p className="mb-1 text-sm font-medium">Card details</p>
        <div className="rounded border border-neutral-400 px-3 py-3 focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
          <CardElement
            options={CARD_OPTIONS}
            onChange={(event) => {
              setError(event.error?.message || '');
              setCardComplete(event.complete);
            }}
          />
        </div>
        <p className="mt-1 text-[13px] text-neutral-600">Your card is handled by Stripe. VibeMart never sees the number.</p>
      </div>
      <FormMessage>{error}</FormMessage>
      <SubmitButton busy={busy || !stripe} busyText={busy ? 'Processing payment...' : 'Loading...'}>Pay {formatPrice(total)}</SubmitButton>
    </form>
  );
}

// Not a native dialog on purpose: Stripe opens the bank's check in its own layer, and a native
// dialog would cover it and block clicks.
export default function Checkout({ order, userEmail, onClose, showToast }) {
  const navigate = useNavigate();
  const panel = useRef(null);
  const [busy, setBusy] = useState(false);
  const close = () => !busy && onClose();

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

  const done = (orderId) => {
    showToast(`Order ${orderId.slice(0, 8).toUpperCase()} is placed.`, 'success');
    onClose();
    navigate('/orders');
  };

  return (
    <div className="store checkout-layer" onKeyDown={onKeyDown} onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="checkout-panel px-5 pb-8 pt-4 outline-none sm:px-8 sm:pt-7">
        <header className="flex items-center justify-between">
          <h2 id="checkout-title" className="text-2xl font-medium">Checkout</h2>
          <button type="button" aria-label="Close" onClick={close} disabled={busy} className="-mr-3 flex h-11 w-11 items-center justify-center rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-40">
            <FaTimes aria-hidden="true" />
          </button>
        </header>
        <dl className="mb-6 mt-3 divide-y divide-neutral-200 border-y border-neutral-200 text-[15px]">
          <div className="py-3">
            <dt className="text-sm text-neutral-600">Ship to</dt>
            <dd className="mt-0.5 break-words">{addressLines(order.address).join(', ')}</dd>
          </div>
          <div className="flex justify-between py-3 text-lg font-medium">
            <dt>Total</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>
        <Elements stripe={stripePromise}>
          <PaymentForm order={order} userEmail={userEmail} busy={busy} setBusy={setBusy} onDone={done} />
        </Elements>
      </div>
    </div>
  );
}
