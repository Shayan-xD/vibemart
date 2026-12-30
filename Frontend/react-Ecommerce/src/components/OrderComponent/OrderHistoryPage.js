import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import { formatPrice, photo } from '../../app/catalog';
import { FILTERS, formatDate, inFilter, isFinished, isPaid, matchesSearch, orderNumber, statusColor, statusLabel } from '../../app/orders';
import { usePolling } from '../../app/usePolling';
import { fetchOrdersByUser } from '../../features/orderSlice';
import { TextButton } from '../forms/Fields';
import { mainButton, outlineButton, useOrderActions } from './useOrderActions';
import '../../style/store.css';

const SHOWN_ITEMS = 3;

function Message({ title, text, children }) {
  return (
    <div className="store-fade py-14 text-center sm:py-20">
      <h2 className="text-xl font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-neutral-700">{text}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

function OrderCard({ order, actions }) {
  const url = `/orders/${order.orderId}`;
  const items = order.items || [];
  const hidden = items.length - SHOWN_ITEMS;
  const number = orderNumber(order.orderId);
  return (
    <li className="store-fade overflow-hidden rounded border border-neutral-300">
      <dl className="grid grid-cols-2 gap-x-10 gap-y-2 border-b border-neutral-300 bg-neutral-50 px-4 py-3 text-sm sm:flex sm:px-6">
        <div><dt className="text-neutral-600">Order placed</dt><dd className="mt-0.5">{formatDate(order.createdAt)}</dd></div>
        <div><dt className="text-neutral-600">Total</dt><dd className="mt-0.5">{formatPrice(order.totalAmount)}</dd></div>
        <div className="col-span-2 flex gap-2 sm:ml-auto sm:block sm:text-right"><dt className="text-neutral-600">Order number</dt><dd className="sm:mt-0.5">{number}</dd></div>
      </dl>
      <div className="gap-8 px-4 py-5 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_190px]">
        <div>
          <h2 className={`text-lg font-medium ${statusColor(order.status)}`}>{statusLabel(order.status)}</h2>
          <p className="mt-0.5 text-sm text-neutral-600">{isPaid(order) ? 'Paid by card' : order.status === 'cancelled' ? 'You were not charged' : 'Not paid yet'}</p>
          <ul className="mt-4 space-y-4">
            {items.slice(0, SHOWN_ITEMS).map((item, index) => (
              <li key={index} className="flex gap-4">
                <img src={photo(item.image, 160)} alt="" loading="lazy" className="h-[72px] w-[72px] flex-shrink-0 rounded bg-neutral-100 object-contain mix-blend-multiply" />
                <div className="min-w-0 pt-1">
                  <Link to={`/product/${item.productId}`} className="line-clamp-2 text-[15px] font-medium hover:text-brand hover:underline">{item.name}</Link>
                  <p className="mt-0.5 text-sm text-neutral-600">Quantity {item.quantity}</p>
                </div>
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <Link to={url} className="mt-4 inline-block text-sm font-medium text-brand hover:underline">
              See {hidden} more {hidden === 1 ? 'product' : 'products'}
            </Link>
          )}
        </div>
        <div className="mt-5 flex flex-col gap-2.5 md:mt-0">
          {order.payable && <button type="button" aria-label={`Pay now for order ${number}`} onClick={() => actions.payNow(order)} className={mainButton}>Pay now</button>}
          <Link to={url} aria-label={`View details of order ${number}`} className={outlineButton}>View details</Link>
          <button type="button" aria-label={`Buy the items of order ${number} again`} disabled={actions.buying === order.orderId} onClick={() => actions.buyAgain(order)} className={outlineButton}>
            {actions.buying === order.orderId ? 'Adding...' : 'Buy again'}
          </button>
          {order.cancellable && <TextButton aria-label={`Cancel order ${number}`} onClick={() => actions.cancel(order)} className="h-11">Cancel order</TextButton>}
        </div>
      </div>
    </li>
  );
}

export default function OrderHistoryPage({ openAccount, showToast }) {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const userEmail = useSelector((state) => state.users.logInEmail);
  const loaded = useSelector((state) => state.orders.ordersOf === state.users.logInEmail);
  const orders = useSelector((state) => state.orders.orders);
  const error = useSelector((state) => state.orders.ordersError);
  const actions = useOrderActions(showToast);

  const search = params.get('q') || '';
  const filter = FILTERS[params.get('status')] ? params.get('status') : '';

  const load = () => userEmail && dispatch(fetchOrdersByUser(userEmail));

  useEffect(() => {
    document.title = 'Your orders | VibeMart';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (userEmail) dispatch(fetchOrdersByUser(userEmail));
  }, [dispatch, userEmail]);

  usePolling(load, Boolean(userEmail) && loaded && orders.some((order) => !isFinished(order)));

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const found = orders.filter((order) => matchesSearch(order, search));
  const shown = found.filter((order) => inFilter(order, filter)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  let content;
  if (!userEmail) {
    content = (
      <Message title="Log in to see your orders" text="Your orders are saved to your account.">
        <button type="button" onClick={() => openAccount('login')} className={mainButton}>Log in</button>
      </Message>
    );
  } else if (!loaded && error) {
    content = (
      <Message title="Your orders did not load" text={error}>
        <button type="button" onClick={load} className={mainButton}>Try again</button>
      </Message>
    );
  } else if (!loaded) {
    content = (
      <div role="status" aria-label="Loading your orders" className="mt-6 space-y-5">
        {[0, 1, 2].map((row) => <div key={row} className="store-skeleton h-56 rounded" />)}
      </div>
    );
  } else if (orders.length === 0) {
    content = (
      <Message title="You have no orders yet" text="When you buy something, you can follow it here.">
        <Link to="/products" className={mainButton}>Browse products</Link>
      </Message>
    );
  } else {
    content = (
      <>
        <div className="mt-5 flex flex-col gap-4 lg:flex-row-reverse lg:items-center lg:justify-between">
          <label className="relative block lg:w-[250px]">
            <span className="sr-only">Search your orders</span>
            <FaSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500" />
            <input type="search" value={search} onChange={(event) => update('q', event.target.value)} placeholder="Product or order number" className="h-11 w-full rounded border border-neutral-400 pl-10 pr-3 text-base placeholder:text-neutral-500 focus:border-brand focus:ring-1 focus:ring-brand sm:text-[15px]" />
          </label>
          <div role="group" aria-label="Filter by status" className="store-snap -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {[['', ['All']], ...Object.entries(FILTERS)].map(([key, [label]]) => {
              const count = found.filter((order) => inFilter(order, key)).length;
              const active = key === filter;
              return (
                <button key={key} type="button" aria-pressed={active} onClick={() => update('status', key)} className={`h-10 flex-shrink-0 rounded border px-3.5 text-sm transition-colors duration-150 ${active ? 'border-brand bg-brand-tint font-medium text-brand' : 'border-neutral-300 hover:bg-neutral-100'}`}>
                  {label} <span className={active ? '' : 'text-neutral-600'}>({count})</span>
                </button>
              );
            })}
          </div>
        </div>
        <p role="status" className="sr-only">{shown.length} {shown.length === 1 ? 'order' : 'orders'} shown</p>
        {shown.length > 0 ? (
          <ul className="mt-6 space-y-5">{shown.map((order) => <OrderCard key={order.orderId} order={order} actions={actions} />)}</ul>
        ) : (
          <Message title="No orders match" text={search ? `Nothing found for "${search}"${filter ? ` in ${FILTERS[filter][0]}` : ''}.` : `You have no orders in ${FILTERS[filter][0]}.`}>
            <button type="button" onClick={() => setParams({}, { replace: true })} className={outlineButton}>Show all orders</button>
          </Message>
        )}
      </>
    );
  }

  return (
    <main className="store store-page">
      <div className="mx-auto min-h-[60vh] max-w-[1000px] px-4 pb-16 sm:px-8 lg:pb-20">
        <h1 className="text-2xl font-medium">Your orders</h1>
        {content}
      </div>
      {actions.windows}
    </main>
  );
}
