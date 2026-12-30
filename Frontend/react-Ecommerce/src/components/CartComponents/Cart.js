import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { addressLines, cleanAddress, isCompleteAddress } from '../../app/address';
import { cartTotals } from '../../app/cartTotals';
import { formatPrice } from '../../app/catalog';
import { markJustPaid } from '../../app/justPaid';
import { orderNumber, paidMessage } from '../../app/orders';
import { fetchCartByUserEmail, restoreCartItem } from '../../features/cartSlice';
import { fetchProducts } from '../../features/productSlice';
import { TextButton } from '../forms/Fields';
import CartItem from './CartItem';
import Checkout from './Checkout';
import '../../style/store.css';

const UNDO_MS = 8000;
const primary = 'flex h-12 items-center justify-center rounded bg-brand px-6 font-medium text-white transition-colors duration-150 hover:bg-brand-dark';
const secondary = 'flex h-12 items-center justify-center rounded border border-neutral-400 px-6 font-medium hover:bg-neutral-100';

function Message({ title, text, children }) {
  return (
    <div className="store-fade py-14 text-center sm:py-20">
      <h2 className="text-xl font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-neutral-700">{text}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

function UndoBar({ item, onUndo, onExpire }) {
  const [state, setState] = useState('ready'); // ready | working | failed

  useEffect(() => {
    if (state !== 'ready') return undefined;
    const timer = setTimeout(onExpire, UNDO_MS);
    return () => clearTimeout(timer);
  }, [state, onExpire]);

  const undo = async () => {
    setState('working');
    try {
      await onUndo(item);
    } catch {
      setState('failed');
    }
  };

  return (
    <p role="status" className="store-fade flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded bg-neutral-100 px-4 py-3 text-[15px]">
      <span className="min-w-0 break-words">
        {state === 'failed' ? `${item.name} could not be put back. Try again.` : `${item.name} was removed.`}
      </span>
      <TextButton onClick={undo} disabled={state === 'working'} className="py-1 text-[15px]">{state === 'working' ? 'Putting it back...' : 'Undo'}</TextButton>
    </p>
  );
}

export default function CartPage({ openAccount, showToast }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userEmail = useSelector((state) => state.users.logInEmail);
  const user = useSelector((state) => state.users.users.find((u) => u.email === state.users.logInEmail));
  const cart = useSelector((state) => state.cart.cartItemList.find((c) => c.userEmail === state.users.logInEmail));
  const status = useSelector((state) => state.cart.status);
  const taxRate = useSelector((state) => state.cart.taxRate);
  const products = useSelector((state) => state.products.productList);
  const [removed, setRemoved] = useState(null); // the last removed item, while it can be undone
  const [order, setOrder] = useState(null); // what is being paid for, fixed when checkout opens
  const [wantsCheckout, setWantsCheckout] = useState(false); // continue after the address is saved

  useEffect(() => {
    document.title = 'Your cart | VibeMart';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!userEmail) return;
    dispatch(fetchCartByUserEmail(userEmail));
    dispatch(fetchProducts({ forceFetch: true })); // fresh stock numbers
  }, [dispatch, userEmail]);

  // Keeps the order steady, also when a removed item comes back
  const items = useMemo(() => [...(cart?.cart || [])].sort((a, b) => a.addedAt.localeCompare(b.addedAt)), [cart]);
  const totals = cartTotals(items, taxRate);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const address = cleanAddress(user?.shippingAddress);
  const hasAddress = isCompleteAddress(address);

  const openCheckout = () => setOrder({ items, address, total: totals.total });

  useEffect(() => {
    if (!wantsCheckout || !hasAddress) return;
    setWantsCheckout(false);
    setOrder({ items, address, total: totals.total });
  }, [wantsCheckout, hasAddress, items, address, totals.total]);

  const checkOut = () => {
    if (hasAddress) openCheckout();
    else openAccount('address', { onSaved: () => setWantsCheckout(true) });
  };

  const closeCheckout = (unpaidOrderId) => {
    setOrder(null);
    if (!unpaidOrderId) return;
    showToast(`Order ${orderNumber(unpaidOrderId)} is saved but not paid. You can pay for it here.`, 'info');
    navigate(`/orders/${unpaidOrderId}`);
  };

  const paid = (orderId, confirmed) => {
    markJustPaid(orderId);
    setOrder(null);
    showToast(paidMessage(orderId, confirmed), confirmed ? 'success' : 'info');
    navigate(`/orders/${orderId}`);
  };

  const undo = async (item) => {
    await dispatch(restoreCartItem({ userEmail, item }));
    setRemoved(null);
  };
  const [forgetRemoved] = useState(() => () => setRemoved(null));

  let content;
  if (!userEmail) {
    content = (
      <Message title="Log in to see your cart" text="Your cart is saved to your account, so it is there on every device.">
        <button type="button" onClick={() => openAccount('login')} className={primary}>Log in</button>
        <Link to="/products" className={secondary}>Browse products</Link>
      </Message>
    );
  } else if (!cart && (status === 'idle' || status === 'loading')) {
    content = (
      <div aria-label="Loading your cart" role="status" className="mt-6 space-y-5 lg:w-2/3">
        {[0, 1].map((row) => <div key={row} className="store-skeleton h-32 rounded" />)}
      </div>
    );
  } else if (!cart && status === 'failed') {
    content = (
      <Message title="Your cart did not load" text="Check your connection and try again.">
        <button type="button" onClick={() => dispatch(fetchCartByUserEmail(userEmail))} className={primary}>Try again</button>
      </Message>
    );
  } else if (items.length === 0) {
    content = (
      <>
        {removed && <div className="mt-6"><UndoBar key={removed.productId} item={removed} onUndo={undo} onExpire={forgetRemoved} /></div>}
        <Message title="Your cart is empty" text="Products you add will wait for you here.">
          <Link to="/products" className={primary}>Browse products</Link>
          <Link to="/orders" className={secondary}>See your orders</Link>
        </Message>
      </>
    );
  } else {
    content = (
      <div className="mt-2 gap-12 lg:grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          {removed && <div className="mt-4"><UndoBar key={removed.productId} item={removed} onUndo={undo} onExpire={forgetRemoved} /></div>}
          <ul>
            {items.map((item) => (
              <CartItem
                key={item.productId}
                item={item}
                stock={products.find((product) => Number(product.id) === item.productId)?.stockQuantity ?? 0}
                userEmail={userEmail}
                onRemoved={setRemoved}
              />
            ))}
          </ul>
        </div>

        <aside aria-label="Order summary" className="mt-8 h-fit lg:sticky lg:top-[calc(var(--navbar-height,120px)+16px)] lg:mt-5">
          <div className="rounded border border-neutral-300 p-5">
            <section>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-medium">Shipping address</h2>
                {hasAddress && <TextButton onClick={() => openAccount('address')} aria-label="Edit shipping address">Edit</TextButton>}
              </div>
              {hasAddress ? (
                <address className="mt-2 break-words text-[15px] not-italic leading-6 text-neutral-700">
                  {addressLines(address).map((line, index) => <span key={index} className="block">{line}</span>)}
                </address>
              ) : (
                <p className="mt-1 text-[15px] text-neutral-700">
                  No address yet. <TextButton onClick={() => openAccount('address')} className="text-[15px]">Add one</TextButton>
                </p>
              )}
            </section>

            <dl className="mt-5 space-y-2 border-t border-neutral-200 pt-5 text-[15px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Tax ({Number((taxRate * 100).toFixed(1))}%)</dt><dd>{formatPrice(totals.tax)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{totals.shipping ? formatPrice(totals.shipping) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-xl font-medium"><dt>Total</dt><dd>{formatPrice(totals.total)}</dd></div>
            </dl>
            <button type="button" onClick={checkOut} className={`${primary} mt-5 hidden w-full lg:flex`}>Checkout</button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <main className="store store-page">
      <div className="mx-auto min-h-[60vh] max-w-[1200px] px-4 pb-10 sm:px-8 lg:pb-20">
        <h1 className="text-2xl font-medium">Your cart{count > 0 && <span className="font-normal text-neutral-600"> ({count} {count === 1 ? 'item' : 'items'})</span>}</h1>
        {content}
      </div>

      {/* Phones and tablets: the total and the button stay in reach */}
      {userEmail && items.length > 0 && (
        <div className="sticky bottom-0 z-10 flex items-center justify-between gap-4 border-t border-neutral-300 bg-white px-4 py-3 sm:px-8 lg:hidden">
          <p><span className="block text-[13px] text-neutral-600">Total</span><span className="text-xl font-medium">{formatPrice(totals.total)}</span></p>
          <button type="button" onClick={checkOut} className={`${primary} w-full max-w-[220px]`}>Checkout</button>
        </div>
      )}

      {order && <Checkout order={order} userEmail={userEmail} onClose={closeCheckout} onPaid={paid} />}
    </main>
  );
}
