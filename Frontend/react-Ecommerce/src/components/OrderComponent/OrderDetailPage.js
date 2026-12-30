import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { FaChevronLeft } from 'react-icons/fa';
import { addressLines } from '../../app/address';
import { formatPrice, photo } from '../../app/catalog';
import { costs, countItems, formatDateTime, isFinished, isPaid, orderNumber, statusColor, statusLabel } from '../../app/orders';
import { usePolling } from '../../app/usePolling';
import { fetchOrder } from '../../features/orderSlice';
import { TextButton } from '../forms/Fields';
import OrderTimeline from './OrderTimeline';
import { mainButton, outlineButton, useOrderActions } from './useOrderActions';
import '../../style/store.css';

const NOTES = {
  pending: 'We start on your order as soon as it is paid.',
  requires_action: 'Your bank has to approve this payment. Pay again if you closed its window.',
  failed: 'Your card was not charged. Try again, or use another card.',
  cancelled: 'This order was cancelled, so nothing will be sent.',
};
const OLD_ORDER_NOTE = 'This order is too old to pay for. Buy the items again to order them at today\'s prices.';

function Row({ label, children, className = '' }) {
  return <div className={`flex justify-between gap-4 ${className}`}><dt>{label}</dt><dd>{children}</dd></div>;
}

function Order({ order, actions }) {
  const { subtotal, tax, shipping, extra, total } = costs(order);
  const paid = isPaid(order);
  const count = countItems(order);
  const note = order.cancellable && !order.payable ? OLD_ORDER_NOTE : NOTES[order.status];
  const reference = order.paymentInfo?.paymentIntentId;
  const buying = actions.buying === order.orderId;

  return (
    <>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-2xl font-medium">Order {orderNumber(order.orderId)}</h1>
          <p className="mt-1 text-[15px] text-neutral-600">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="no-print flex w-full gap-3 sm:w-auto">
          <button type="button" onClick={() => window.print()} className={`${outlineButton} flex-1 sm:flex-none`}>Print {paid ? 'receipt' : 'order'}</button>
          <button type="button" disabled={buying} onClick={() => actions.buyAgain(order)} className={`${outlineButton} flex-1 sm:flex-none`}>{buying ? 'Adding...' : 'Buy again'}</button>
        </div>
      </div>

      <section aria-label="Status" className="mt-6 rounded border border-neutral-300 px-5 py-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p role="status" className={`text-xl font-medium ${statusColor(order.status)}`}>{statusLabel(order.status)}</p>
            {note && <p className="mt-1 max-w-xl text-[15px] text-neutral-700">{note}</p>}
          </div>
          {order.cancellable && (
            <div className="no-print flex flex-shrink-0 flex-col gap-2 sm:flex-row-reverse sm:items-center sm:gap-5">
              {order.payable && <button type="button" onClick={() => actions.payNow(order)} className={mainButton}>Pay {formatPrice(total)}</button>}
              <TextButton onClick={() => actions.cancel(order)} className="h-11">Cancel order</TextButton>
            </div>
          )}
        </div>
        {order.status !== 'cancelled' && <div className="no-print mt-7"><OrderTimeline order={order} /></div>}
      </section>

      <div className="mt-8 gap-12 lg:grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="order-items">
          <h2 id="order-items" className="text-lg font-medium">{count} {count === 1 ? 'item' : 'items'}</h2>
          <ul className="mt-2 border-t border-neutral-200">
            {(order.items || []).map((item, index) => (
              <li key={index} className="flex gap-4 border-b border-neutral-200 py-5 sm:gap-6">
                <Link to={`/product/${item.productId}`} tabIndex={-1} aria-hidden="true" className="flex-shrink-0">
                  <img src={photo(item.image, 200)} alt="" className="h-20 w-20 rounded bg-neutral-100 object-contain mix-blend-multiply sm:h-24 sm:w-24" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${item.productId}`} className="line-clamp-2 text-[17px] font-medium hover:text-brand hover:underline">{item.name}</Link>
                  <p className="mt-1 text-sm text-neutral-600">{formatPrice(item.price)} each</p>
                  <p className="text-sm text-neutral-600">Quantity {item.quantity}</p>
                </div>
                <p className="text-[17px] font-medium">{formatPrice(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
        </section>

        <aside aria-label="Order summary" className="mt-8 h-fit rounded border border-neutral-300 p-5 lg:mt-0">
          <h2 className="font-medium">Price</h2>
          <dl className="mt-3 space-y-2 text-[15px]">
            <Row label="Subtotal">{formatPrice(subtotal)}</Row>
            {extra === undefined ? (
              <>
                <Row label="Tax">{formatPrice(tax)}</Row>
                <Row label="Shipping">{shipping ? formatPrice(shipping) : 'Free'}</Row>
              </>
            ) : (
              <Row label="Tax and shipping">{formatPrice(extra)}</Row>
            )}
            <Row label={paid ? 'Total paid' : 'Total'} className="border-t border-neutral-200 pt-3 text-xl font-medium">{formatPrice(total)}</Row>
          </dl>

          <h2 className="mt-6 border-t border-neutral-200 pt-5 font-medium">Payment</h2>
          <p className="mt-1 text-[15px] text-neutral-700">
            {paid ? 'Paid by card through Stripe' : order.status === 'cancelled' ? 'You were not charged' : 'Not paid yet'}
          </p>
          {reference && (
            <>
              <details className="no-print mt-1 text-[13px] text-neutral-600">
                <summary className="w-fit cursor-pointer py-1">Payment reference</summary>
                <p className="select-all break-all">{reference}</p>
              </details>
              <p className="print-only text-[13px]">Payment reference: {reference}</p>
            </>
          )}

          <h2 className="mt-6 border-t border-neutral-200 pt-5 font-medium">Shipping address</h2>
          <address className="mt-1 break-words text-[15px] not-italic leading-6 text-neutral-700">
            {order.shippingAddress ? addressLines(order.shippingAddress).map((line, index) => <span key={index} className="block">{line}</span>) : 'No address saved'}
          </address>
          <p className="print-only mt-4 text-[13px]">Ordered by {order.userEmail}</p>
        </aside>
      </div>
    </>
  );
}

export default function OrderDetailPage({ openAccount, showToast }) {
  const { orderId } = useParams();
  const dispatch = useDispatch();
  const userEmail = useSelector((state) => state.users.logInEmail);
  const order = useSelector((state) =>
    state.orders.orders.find((o) => o.orderId === orderId && o.userEmail.toLowerCase() === state.users.logInEmail.toLowerCase())
  );
  const [problem, setProblem] = useState(null); // { missing, message }
  const actions = useOrderActions(showToast);

  const load = async () => {
    setProblem(null);
    const result = await dispatch(fetchOrder(orderId));
    if (fetchOrder.rejected.match(result)) setProblem(result.payload || {});
  };

  useEffect(() => {
    document.title = `Order ${orderNumber(orderId)} | VibeMart`;
    window.scrollTo(0, 0);
  }, [orderId]);

  useEffect(() => {
    if (!userEmail) return undefined;
    let current = true;
    setProblem(null);
    dispatch(fetchOrder(orderId)).then((result) => {
      if (current && fetchOrder.rejected.match(result)) setProblem(result.payload || {});
    });
    return () => {
      current = false;
    };
  }, [dispatch, orderId, userEmail]);

  usePolling(() => dispatch(fetchOrder(orderId)), Boolean(order) && !isFinished(order));

  let content;
  if (!userEmail) {
    content = (
      <div className="py-16">
        <h1 className="text-2xl font-medium">Log in to see this order</h1>
        <button type="button" onClick={() => openAccount('login')} className={`${mainButton} mt-6`}>Log in</button>
      </div>
    );
  } else if (order) {
    content = <Order order={order} actions={actions} />;
  } else if (problem) {
    content = (
      <div role="alert" className="py-16">
        <h1 className="text-2xl font-medium">{problem.missing ? 'We could not find this order' : 'This order did not load'}</h1>
        <p className="mt-2 text-neutral-700">{problem.missing ? 'Check the link, or look for it in your orders.' : problem.message || 'Check your connection and try again.'}</p>
        {!problem.missing && <button type="button" onClick={load} className={`${mainButton} mt-6`}>Try again</button>}
      </div>
    );
  } else {
    content = (
      <div role="status" aria-label="Loading your order" className="mt-4 space-y-6">
        <div className="store-skeleton h-14 max-w-sm rounded" />
        <div className="store-skeleton h-44 rounded" />
        <div className="store-skeleton h-64 rounded" />
      </div>
    );
  }

  return (
    <main className="store store-page">
      <div className="mx-auto min-h-[60vh] max-w-[1200px] px-4 pb-16 sm:px-8 lg:pb-20">
        <p className="print-only mb-4 text-xl font-medium">VibeMart</p>
        <Link to="/orders" className="no-print inline-flex min-h-8 items-center gap-2 text-[15px] font-medium text-brand hover:underline">
          <FaChevronLeft aria-hidden="true" className="text-xs" /> Your orders
        </Link>
        {content}
      </div>
      {actions.windows}
    </main>
  );
}
