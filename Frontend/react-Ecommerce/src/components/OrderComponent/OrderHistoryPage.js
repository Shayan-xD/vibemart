import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import { formatPrice } from '../../app/catalog';
import { useCutouts } from '../../app/cutout';
import { usePaidMoment } from '../../app/justPaid';
import { FILTERS, ORDER_STEPS, formatDate, inFilter, isFinished, matchesSearch, orderNames, orderNumber, orderSize, reachedStep, statusLabel } from '../../app/orders';
import { usePolling } from '../../app/usePolling';
import { fetchOrdersByUser } from '../../features/orderSlice';
import PaidTape from './PaidTape';
import Parcel from './Parcel';
import ProductRail, { alsoLike, boughtBefore } from './ProductRail';
import { mainButton, outlineButton, useOrderActions } from './useOrderActions';
import '../../style/store.css';
import '../../style/parcel.css';

const PEEKING = 4; // products that look out of an earlier order

function Message({ title, text, children }) {
  return (
    <div className="store-fade py-14 text-center sm:py-20">
      <h2 className="text-xl font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-neutral-700">{text}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

function LatestOrder({ order, actions, jump }) {
  const url = `/orders/${order.orderId}`;
  const number = orderNumber(order.orderId);
  const buying = actions.buying === order.orderId;
  return (
    <Parcel
      order={order}
      jump={jump}
      label="Latest order"
      title={<div className="parcel-top"><h1>Your orders</h1></div>}
      rows={(
        <>
          <p>Latest order</p>
          <p className="parcel-number">{number}</p>
          <dl>
            <div><dt>Placed</dt><dd>{formatDate(order.createdAt)}</dd></div>
            <div><dt>Total</dt><dd>{formatPrice(order.totalAmount)}</dd></div>
            <div><dt>Items</dt><dd>{orderSize(order)}</dd></div>
          </dl>
        </>
      )}
    >
      {order.payable && <button type="button" aria-label={`Pay for order ${number}`} onClick={() => actions.payNow(order)} className="tape-button">Pay {formatPrice(order.totalAmount)}</button>}
      <Link to={url} aria-label={`View order ${number}`} className={order.payable ? 'line-button' : 'tape-button'}>View order</Link>
      <button type="button" aria-label={`Buy the items of order ${number} again`} disabled={buying} onClick={() => actions.buyAgain(order)} className="line-button">{buying ? 'Adding...' : 'Buy again'}</button>
      {order.cancellable && <button type="button" aria-label={`Cancel order ${number}`} onClick={() => actions.cancel(order)} className="text-button">Cancel order</button>}
    </Parcel>
  );
}

function SmallParcel({ order, photos, actions }) {
  const items = order.items || [];
  const number = orderNumber(order.orderId);
  const buying = actions.buying === order.orderId;
  return (
    <li className="small-parcel">
      <div aria-hidden="true" className="small-parcel-peek">
        {items.slice(0, PEEKING).map((item, index) => photos?.[item.image]?.src && (
          <img key={index} src={photos[item.image].src} alt="" className={photos[item.image].framed ? 'is-framed' : ''} />
        ))}
        {items.length > PEEKING && <span>+{items.length - PEEKING}</span>}
      </div>
      <div className="small-parcel-front">
        <div className="small-parcel-head">
          <h3><Link to={`/orders/${order.orderId}`} aria-label={`${statusLabel(order.status)}, view order ${number}`}>{statusLabel(order.status)}</Link></h3>
          <p>{formatPrice(order.totalAmount)}</p>
        </div>
        <p>{orderNames(order)}</p>
        <p>{formatDate(order.createdAt)}, order {number}</p>
        <div className="small-parcel-actions">
          {order.payable && <button type="button" aria-label={`Pay for order ${number}`} onClick={() => actions.payNow(order)} className="tape-button">Pay now</button>}
          <button type="button" aria-label={`Buy the items of order ${number} again`} disabled={buying} onClick={() => actions.buyAgain(order)} className="line-button">{buying ? 'Adding...' : 'Buy again'}</button>
          {order.cancellable && <button type="button" aria-label={`Cancel order ${number}`} onClick={() => actions.cancel(order)} className="text-button">Cancel order</button>}
        </div>
        {order.status !== 'cancelled' && <div aria-hidden="true" className="small-parcel-tape"><span style={{ width: `${((reachedStep(order) + 1) / ORDER_STEPS.length) * 100}%` }} /></div>}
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
  const products = useSelector((state) => state.products.productList);
  const actions = useOrderActions(showToast);
  const [paidOrder, endPaidMoment] = usePaidMoment(orders);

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

  const sorted = useMemo(() => [...orders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))), [orders]);
  const latest = sorted[0];
  const found = sorted.filter((order) => matchesSearch(order, search));
  const filtering = Boolean(search || filter);
  // The latest order has the big parcel, so it is only listed when it is part of a search
  const shown = filtering ? found.filter((order) => inFilter(order, filter)) : sorted.slice(1);
  const photos = useCutouts(sorted.flatMap((order) => (order.items || []).slice(0, PEEKING).map((item) => item.image)));

  // The box of an order paid from the list is only in view at the top
  useEffect(() => {
    if (paidOrder && paidOrder === latest?.orderId) window.scrollTo(0, 0);
  }, [paidOrder, latest]);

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
        <h2 className="parcel-heading">{filtering ? 'Orders found' : 'Earlier orders'}</h2>
        <div className="flex flex-col gap-4 lg:flex-row-reverse lg:items-center lg:justify-between">
          <label className="relative block lg:w-[250px]">
            <span className="sr-only">Search your orders</span>
            <FaSearch aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500" />
            <input type="search" value={search} onChange={(event) => update('q', event.target.value)} placeholder="Product or order number" className="h-11 w-full rounded border border-neutral-400 bg-white pl-10 pr-3 text-base placeholder:text-neutral-500 focus:border-brand focus:ring-1 focus:ring-brand sm:text-[15px]" />
          </label>
          <div role="group" aria-label="Filter by status" className="store-snap -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {[['', ['All']], ...Object.entries(FILTERS)].map(([key, [label]]) => {
              const count = found.filter((order) => inFilter(order, key)).length;
              const active = key === filter;
              return (
                <button key={key} type="button" aria-pressed={active} onClick={() => update('status', key)} className={`h-10 flex-shrink-0 rounded border px-3.5 text-sm transition-colors duration-150 ${active ? 'border-brand bg-brand font-semibold text-white' : 'border-[#c9b5e6] bg-white hover:border-brand'}`}>
                  {label} <span className={active ? '' : 'text-neutral-600'}>({count})</span>
                </button>
              );
            })}
          </div>
        </div>
        <p role="status" className="sr-only">{shown.length} {shown.length === 1 ? 'order' : 'orders'} shown</p>
        {shown.length > 0 ? (
          <ul className="parcel-shelf">{shown.map((order) => <SmallParcel key={order.orderId} order={order} photos={photos} actions={actions} />)}</ul>
        ) : (
          <Message title="No orders match" text={search ? `Nothing found for "${search}"${filter ? ` in ${FILTERS[filter][0]}` : ''}.` : `You have no orders in ${FILTERS[filter][0]}.`}>
            <button type="button" onClick={() => setParams({}, { replace: true })} className={outlineButton}>Show all orders</button>
          </Message>
        )}
      </>
    );
  }

  const hasOrders = userEmail && loaded && orders.length > 0;
  return (
    <main className="store parcel-page">
      {hasOrders ? (
        <>
          <LatestOrder key={latest.orderId} order={latest} actions={actions} jump={paidOrder === latest.orderId} />
          <div className="parcel-wrap">
            {orders.length > 1 && <section aria-label="Orders" className="parcel-section">{content}</section>}
            <ProductRail title="Buy again" products={boughtBefore(sorted, products)} showToast={showToast} />
            <ProductRail title="You may also like" products={alsoLike(latest, orders, products)} showToast={showToast} />
          </div>
        </>
      ) : (
        <div className="parcel-message">
          <h1 className="parcel-heading">Your orders</h1>
          {content}
        </div>
      )}
      {paidOrder && <PaidTape onEnd={endPaidMoment} />}
      {actions.windows}
    </main>
  );
}
