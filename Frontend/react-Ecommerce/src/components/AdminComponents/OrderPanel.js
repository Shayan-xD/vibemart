import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { updateOrderStatus } from '../../features/orderSlice';
import { ORDER_STEPS, costs, countItems, isPaid, orderNumber, reachedStep, statusLabel } from '../../app/orders';
import { clock, money, plural, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import { icons } from './icons';
import { Avatar, Panel, Photo, StatusBadge } from './parts';

// The same order as on the server, which only lets a paid order move one step at a time
const NEXT = {
  pending: ['confirmed', 'Confirm order'],
  confirmed: ['processing', 'Start preparing'],
  processing: ['shipped', 'Mark as shipped'],
  shipped: ['delivered', 'Mark as delivered'],
};

const STEP_TEXT = { pending: 'Order placed', confirmed: 'Payment confirmed' };
const when = (value) => `${shortDate(value)}, ${clock(value)}`;

function Address({ address }) {
  if (!address) return null;
  const { addressLine1, addressLine2, city, state, postalCode, country } = address;
  return (
    <address>
      {[addressLine1, addressLine2, [city, state, postalCode].filter(Boolean).join(', '), country].filter(Boolean).map((line) => <div key={line}>{line}</div>)}
    </address>
  );
}

function PackingSlip({ order, onDone }) {
  useEffect(() => {
    window.addEventListener('afterprint', onDone);
    window.print();
    return () => window.removeEventListener('afterprint', onDone);
  }, [onDone]);
  return createPortal(
    <div className="adm-slip">
      <h1>VibeMart packing slip</h1>
      <p>Order {orderNumber(order.orderId)}, {when(order.createdAt)}</p>
      <h2>Send to</h2>
      <Address address={order.shippingAddress} />
      <p>{order.userEmail}</p>
      <table>
        <thead><tr><th>Item</th><th>Pieces</th></tr></thead>
        <tbody>{order.items.map((item) => <tr key={item.productId}><td>{item.name}</td><td>{item.quantity}</td></tr>)}</tbody>
        <tfoot><tr><th>Total pieces</th><th>{countItems(order)}</th></tr></tfoot>
      </table>
    </div>,
    document.body,
  );
}

export default function OrderPanel({ id: orderId, onClose }) {
  const dispatch = useDispatch();
  const { toast } = useAdmin();
  const order = useSelector((state) => state.orders.allOrders.find((one) => one.orderId === orderId));
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const printed = useRef(() => setPrinting(false));
  if (!order) return null;

  const paid = isPaid(order);
  const next = paid && NEXT[order.status];
  const reached = reachedStep(order);
  const cancelled = order.status === 'cancelled';
  const cost = costs(order);
  const number = orderNumber(orderId);

  const moveOn = async () => {
    setSaving(true);
    try {
      await dispatch(updateOrderStatus({ orderId, status: next[0] })).unwrap();
      toast(`Order ${number} is now: ${statusLabel(next[0])}`);
    } catch (message) {
      toast(message, 'bad');
    } finally {
      setSaving(false);
    }
  };

  const footer = (
    <>
      {next && <button type="button" className="adm-button adm-main" disabled={saving} onClick={moveOn}>{saving ? 'Saving...' : next[1]}</button>}
      <button type="button" className="adm-button" onClick={() => setPrinting(true)}>Print packing slip</button>
    </>
  );

  return (
    <Panel title={`Order ${number}`} subtitle={when(order.createdAt)} footer={footer} onClose={onClose}>
      <div>
        <StatusBadge status={order.status} />{' '}
        <span className={`adm-pill ${paid ? '' : cancelled ? 'is-even' : 'is-warn'}`}>{paid ? 'Paid with Stripe' : 'Not paid'}</span>
      </div>

      {cancelled ? (
        <p style={{ marginTop: 14 }}>This order was cancelled{paid ? '.' : ' before it was paid.'}</p>
      ) : (
        <div>
          <h3>Progress</h3>
          <ul className="adm-steps">
            {ORDER_STEPS.map((step, index) => {
              const current = index === reached;
              const time = index === 0 ? order.createdAt : current && order.updatedAt;
              return (
                <li key={step} className={`${index <= reached ? 'is-done' : ''} ${index < reached ? 'is-past' : ''}`} aria-current={current ? 'step' : undefined}>
                  <i>{icons.check}</i>
                  <span>{STEP_TEXT[step] || statusLabel(step)}{time && <small>{when(time)}</small>}</span>
                </li>
              );
            })}
          </ul>
          {!paid && <p className="adm-soft" style={{ marginTop: 14 }}>You can prepare this order once Stripe confirms the payment.</p>}
        </div>
      )}

      <div>
        <h3>{plural(countItems(order), 'piece')}</h3>
        {order.items.map((item) => (
          <div key={item.productId} className="adm-line">
            <Photo src={item.image} />
            <span className="adm-strong">{item.name}<small>{item.quantity} at {money(item.price)}</small></span>
            <b>{money(item.price * item.quantity)}</b>
          </div>
        ))}
      </div>

      <div>
        <h3>Payment</h3>
        <dl>
          <div><dt>Subtotal</dt><dd>{money(cost.subtotal)}</dd></div>
          {cost.extra != null ? <div><dt>Tax and shipping</dt><dd>{money(cost.extra)}</dd></div> : (
            <>
              <div><dt>Tax</dt><dd>{money(cost.tax)}</dd></div>
              <div><dt>Shipping</dt><dd>{cost.shipping ? money(cost.shipping) : 'Free'}</dd></div>
            </>
          )}
          <div className="adm-stat-title"><dt>Total</dt><dd>{money(cost.total)}</dd></div>
        </dl>
      </div>

      <div>
        <h3>Customer</h3>
        <div className="adm-line"><Avatar name={order.userEmail} /><span className="adm-strong">{order.userEmail}</span></div>
        <Address address={order.shippingAddress} />
      </div>
      {printing && <PackingSlip order={order} onDone={printed.current} />}
    </Panel>
  );
}
