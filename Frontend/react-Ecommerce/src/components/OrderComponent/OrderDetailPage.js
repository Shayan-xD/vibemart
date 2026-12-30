import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { addressLines } from '../../app/address';
import { formatPrice, photo } from '../../app/catalog';
import { usePaidMoment } from '../../app/justPaid';
import { costs, formatDate, formatDateTime, isFinished, isPaid, orderNumber, orderSize, statusLabel } from '../../app/orders';
import { usePolling } from '../../app/usePolling';
import { fetchOrder } from '../../features/orderSlice';
import PaidTape from './PaidTape';
import Parcel from './Parcel';
import ProductRail, { alsoLike } from './ProductRail';
import { mainButton, useOrderActions } from './useOrderActions';
import '../../style/store.css';
import '../../style/parcel.css';

const COMPACT_FROM = 6;

function Row({ label, children, className }) {
  return <div className={className}><dt>{label}</dt><dd>{children}</dd></div>;
}

function PackingSlip({ order }) {
  const { subtotal, tax, shipping, extra, total } = costs(order);
  const paid = isPaid(order);
  const items = order.items || [];
  const reference = order.paymentInfo?.paymentIntentId;
  return (
    <section aria-labelledby="slip-title" className="slip">
      <div className="slip-head">
        <h2 id="slip-title" className="parcel-heading">Packing slip</h2>
        {items.length > 1 && <span>{orderSize(order)}</span>}
      </div>
      <p className="print-only">Order {orderNumber(order.orderId)}, placed on {formatDateTime(order.createdAt)}. {statusLabel(order.status)}. Ordered by {order.userEmail}.</p>
      <ul className={`slip-lines ${items.length >= COMPACT_FROM ? 'is-compact' : ''}`}>
        {items.map((item, index) => (
          <li key={index}>
            <Link to={`/product/${item.productId}`} tabIndex={-1} aria-hidden="true"><img src={photo(item.image, 220)} alt="" /></Link>
            <div>
              <Link to={`/product/${item.productId}`} className="slip-name">{item.name}</Link>
              <p>{item.quantity > 1 ? <><span className="slip-count">{item.quantity} ×</span> {formatPrice(item.price)} each</> : 'Quantity 1'}</p>
            </div>
            <b>{formatPrice(item.price * item.quantity)}</b>
          </li>
        ))}
      </ul>
      <div className="slip-foot">
        <div>
          <h3>Ship to</h3>
          <address>
            {order.shippingAddress ? addressLines(order.shippingAddress).map((line, index) => <span key={index}>{line}</span>) : 'No address saved'}
          </address>
          <h3>Payment</h3>
          <p>{paid ? 'Paid by card through Stripe' : order.status === 'cancelled' ? 'You were not charged' : 'Not paid yet'}</p>
          {reference && (
            <>
              <details className="no-print">
                <summary>Payment reference</summary>
                <p>{reference}</p>
              </details>
              <p className="print-only">Payment reference: {reference}</p>
            </>
          )}
        </div>
        <dl>
          <Row label="Subtotal">{formatPrice(subtotal)}</Row>
          {extra === undefined ? (
            <>
              <Row label="Tax">{formatPrice(tax)}</Row>
              <Row label="Shipping">{shipping ? formatPrice(shipping) : 'Free'}</Row>
            </>
          ) : (
            <Row label="Tax and shipping">{formatPrice(extra)}</Row>
          )}
          <Row label={paid ? 'You paid' : 'Total'} className="slip-total">{formatPrice(total)}</Row>
        </dl>
      </div>
    </section>
  );
}

function Order({ order, actions, jump }) {
  const paid = isPaid(order);
  const buying = actions.buying === order.orderId;
  return (
    <>
      <Parcel
        order={order}
        jump={jump}
        label="Status"
        title={(
          <div className="parcel-top">
            <h1>Order {orderNumber(order.orderId)}</h1>
            <Link to="/orders">All orders</Link>
          </div>
        )}
        rows={(
          <>
            <p>Order</p>
            <p className="parcel-number">{orderNumber(order.orderId)}</p>
            <dl>
              <Row label="Placed">{formatDate(order.createdAt)}</Row>
              <Row label="Total">{formatPrice(order.totalAmount)}</Row>
              <Row label="Items">{orderSize(order)}</Row>
            </dl>
          </>
        )}
      >
        {order.payable && <button type="button" onClick={() => actions.payNow(order)} className="tape-button">Pay {formatPrice(order.totalAmount)}</button>}
        <button type="button" disabled={buying} onClick={() => actions.buyAgain(order)} className={order.payable ? 'line-button' : 'tape-button'}>{buying ? 'Adding...' : 'Buy again'}</button>
        <button type="button" onClick={() => window.print()} className="line-button">Print {paid ? 'receipt' : 'order'}</button>
        {order.cancellable && <button type="button" onClick={() => actions.cancel(order)} className="text-button">Cancel order</button>}
      </Parcel>
      <p className="print-only mb-4 text-xl font-medium">VibeMart</p>
      <PackingSlip order={order} />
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
  const orders = useSelector((state) => state.orders.orders);
  const products = useSelector((state) => state.products.productList);
  const actions = useOrderActions(showToast);
  const [paidOrder, endPaidMoment] = usePaidMoment(useMemo(() => (order ? [order] : []), [order]));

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
      <div className="parcel-message">
        <h1 className="text-2xl font-medium">Log in to see this order</h1>
        <button type="button" onClick={() => openAccount('login')} className={`${mainButton} mt-6`}>Log in</button>
      </div>
    );
  } else if (order) {
    content = (
      <>
        <Order order={order} actions={actions} jump={paidOrder === orderId} />
        <div className="parcel-wrap">
          <ProductRail title="You may also like" products={alsoLike(order, orders, products)} showToast={showToast} />
        </div>
      </>
    );
  } else if (problem) {
    content = (
      <div role="alert" className="parcel-message">
        <h1 className="text-2xl font-medium">{problem.missing ? 'We could not find this order' : 'This order did not load'}</h1>
        <p className="mt-2 text-neutral-700">{problem.missing ? 'Check the link, or look for it in your orders.' : problem.message || 'Check your connection and try again.'}</p>
        {!problem.missing && <button type="button" onClick={load} className={`${mainButton} mt-6`}>Try again</button>}
      </div>
    );
  } else {
    content = (
      <div role="status" aria-label="Loading your order" className="parcel-message space-y-6">
        <div className="store-skeleton h-14 max-w-sm rounded" />
        <div className="store-skeleton h-44 rounded" />
        <div className="store-skeleton h-64 rounded" />
      </div>
    );
  }

  return (
    <main className="store parcel-page">
      {content}
      {paidOrder && <PaidTape onEnd={endPaidMoment} />}
      {actions.windows}
    </main>
  );
}
