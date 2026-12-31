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
import CartBox from './CartBox';
import CartItem from './CartItem';
import CartTotals, { ShippingTape } from './CartTotals';
import Checkout from './Checkout';
import '../../style/store.css';

const UNDO_MS = 8000;

function Message({ title, text, children }) {
  return (
    <div className="store-fade cart-message">
      <h1>{title}</h1>
      <p>{text}</p>
      <div>{children}</div>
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
    <p role="status" className="store-fade cart-undo">
      <span className="min-w-0 break-words">
        {state === 'failed' ? `${item.name} could not be put back. Try again.` : `${item.name} was removed.`}
      </span>
      <button type="button" onClick={undo} disabled={state === 'working'} className="text-button font-semibold">{state === 'working' ? 'Putting it back...' : 'Undo'}</button>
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

  const undoBar = removed && <UndoBar key={removed.productId} item={removed} onUndo={undo} onExpire={forgetRemoved} />;
  const filled = Boolean(userEmail) && items.length > 0;

  let content;
  if (!userEmail) {
    content = (
      <Message title="Your cart" text="Log in to see it. Your cart is saved to your account, so it is there on every device.">
        <button type="button" onClick={() => openAccount('login')} className="tape-button">Log in</button>
        <Link to="/products" className="text-button font-semibold">Browse products</Link>
      </Message>
    );
  } else if (!cart && (status === 'idle' || status === 'loading')) {
    content = (
      <div aria-label="Loading your cart" role="status">
        <h1>Your cart</h1>
        {[0, 1].map((row) => <div key={row} className="store-skeleton mt-8 h-36" />)}
      </div>
    );
  } else if (!cart && status === 'failed') {
    content = (
      <Message title="Your cart did not load" text="Check your connection and try again.">
        <button type="button" onClick={() => dispatch(fetchCartByUserEmail(userEmail))} className="tape-button">Try again</button>
      </Message>
    );
  } else if (!filled) {
    content = (
      <>
        {undoBar}
        <Message title="Your cart is empty" text="Products you add will wait for you here.">
          <Link to="/products" className="tape-button">Browse products</Link>
          <Link to="/orders" className="text-button font-semibold">See your orders</Link>
        </Message>
      </>
    );
  } else {
    content = (
      <>
        <h1>Your cart</h1>
        <p className="mt-2 text-[19px]">{count} {count === 1 ? 'item' : 'items'}</p>
        {undoBar}
        <ul className="cart-list">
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
      </>
    );
  }

  return (
    <main className="store cart-page">
      <div className="cart-split">
        <div className="cart-main">{content}</div>
        <CartBox items={filled ? items : []}>
          {filled && (
            <section aria-label="Order summary">
              <div className="cart-label">
                <div className="min-w-0">
                  <h2>Ship to</h2>
                  {hasAddress ? <address>{addressLines(address).join(', ')}</address> : <p>No address yet.</p>}
                </div>
                <button type="button" onClick={() => openAccount('address')} aria-label={hasAddress ? 'Edit shipping address' : 'Add shipping address'}>{hasAddress ? 'Edit' : 'Add one'}</button>
              </div>
              <CartTotals totals={totals} taxRate={taxRate} total={totals.total} />
              <button type="button" onClick={checkOut} className="tape-button cart-checkout">Checkout</button>
              <ShippingTape totals={totals} />
            </section>
          )}
        </CartBox>
      </div>

      {/* Phones and tablets: the total and the button stay in reach */}
      {filled && (
        <div className="cart-bar">
          <p><span className="sr-only">Total </span><span className="display">{formatPrice(totals.total)}</span></p>
          <button type="button" onClick={checkOut} className="tape-button">Checkout</button>
        </div>
      )}

      {order && <Checkout order={order} totals={cartTotals(order.items, taxRate)} taxRate={taxRate} userEmail={userEmail} onClose={closeCheckout} onPaid={paid} />}
    </main>
  );
}
