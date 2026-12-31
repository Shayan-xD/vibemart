import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ORDER_STEPS, statusLabel } from '../../app/orders';
import { PERIODS, clock, customersIn, inPeriod, money, plural, sumItems, totals } from '../../app/adminStats';
import { useAdmin } from './context';
import { icons } from './icons';
import { CountUp, PageHead, Photo, Segments, Table, toneOf } from './parts';
import { RingChart, TrendChart } from './charts';
import { orderColumns } from './orderColumns';
import StatCard from './StatCard';

export const LOW_STOCK = 10;
const STATUSES = [...ORDER_STEPS, 'cancelled', 'requires_action', 'failed'];
const byNewest = (a, b) => (a.createdAt < b.createdAt ? 1 : -1);

export default function Overview() {
  const orders = useSelector((state) => state.orders.allOrders);
  const loadedAt = useSelector((state) => state.orders.allOrdersAt);
  const products = useSelector((state) => state.products.productList);
  const { openOrder } = useAdmin();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('week');
  const [measure, setMeasure] = useState('sales');

  const now = useMemo(() => new Date(loadedAt), [loadedAt]);
  const current = useMemo(() => inPeriod(orders, period, 0, now), [orders, period, now]);
  const previous = useMemo(() => inPeriod(orders, period, 1, now), [orders, period, now]);
  const total = totals(current);
  const before = totals(previous);

  const count = (status) => orders.filter((order) => order.status === status).length;
  const parts = STATUSES.map((status) => ({ key: status, name: statusLabel(status), value: count(status), tone: toneOf(status).slice(4, -1) })).filter((part) => part.value);
  const showStatus = (status) => navigate(`/adminDashboard/orders?status=${status}`);
  const low = products.filter((product) => product.stockQuantity < LOW_STOCK).length;
  const best = sumItems(total.paid, (item) => item.productId, (item) => item.quantity).slice(0, 5);
  const soldItem = (id) => total.paid.flatMap((order) => order.items).find((item) => item.productId === id);

  const point = (slot) => ({ label: slot.label, name: slot.name, value: slot[measure] });
  const sales = measure === 'sales';

  const todo = [
    [count('confirmed'), 'Paid orders to prepare', () => showStatus('confirmed')],
    [count('processing'), 'Orders to ship', () => showStatus('processing')],
    [products.length ? low : '–', 'Products low in stock', () => navigate('/adminDashboard/products?stock=low')],
  ];

  return (
    <>
      <PageHead
        title="Overview"
        actions={<Segments className="adm-periods" label="Period" options={Object.entries(PERIODS).map(([key, { label }]) => [key, label])} value={period} onChange={setPeriod} />}
      >
        Updated at {clock(loadedAt)}
      </PageHead>

      <div className="adm-stats">
        <StatCard order={1} period={period} icon="dollar" title="Paid sales" value={total.sales} previous={before.sales} format={money} values={current.map((slot) => slot.sales)} />
        <StatCard order={2} period={period} icon="orders" title="Orders placed" value={total.orders} previous={before.orders} values={current.map((slot) => slot.orders)} />
        <StatCard order={3} period={period} icon="receipt" title="Average paid order" value={total.average} previous={before.average} format={money} values={current.map((slot) => (slot.paid.length ? slot.sales / slot.paid.length : 0))} />
        <StatCard order={4} period={period} icon="customers" title="Customers who ordered" value={total.customers} previous={before.customers} values={current.map((slot) => customersIn(slot.all))} />
      </div>

      <div className="adm-columns">
        <section className="adm-card adm-pad adm-fill adm-enter" style={{ '--order': 5 }}>
          <div className="adm-card-head">
            <div>
              <h2>{sales ? 'Sales' : 'Orders'} over time</h2>
              <p>{sales ? 'Paid orders only. Tax and shipping included.' : 'Every order placed, paid or not.'}</p>
            </div>
            <Segments label="What to show" options={[['sales', 'Sales'], ['orders', 'Orders']]} value={measure} onChange={setMeasure} />
          </div>
          <div className="adm-legend"><span>{PERIODS[period].current}</span><span className="is-dashed">{PERIODS[period].previous}</span></div>
          <TrendChart
            current={current.map((slot) => (slot.start > now ? { ...point(slot), value: null } : point(slot)))}
            previous={previous.map(point)}
            format={sales ? money : (value) => plural(value, 'order')}
            tick={sales ? (value) => `$${value.toLocaleString('en-US')}` : (value) => (Number.isInteger(value) ? value : null)}
            label={`${sales ? 'Paid sales' : 'Orders'}, ${PERIODS[period].current}: ${sales ? money(total.sales) : total.orders}. ${PERIODS[period].previous}: ${sales ? money(before.sales) : before.orders}.`}
          />
        </section>

        <section className="adm-card adm-pad adm-enter" style={{ '--order': 6 }}>
          <div className="adm-card-head"><div><h2>Orders by status</h2><p>{plural(orders.length, 'order')} since the shop opened</p></div></div>
          <div className="adm-status">
            <RingChart parts={parts} format={(value) => plural(value, 'order')} onPick={showStatus} label="Orders by status. The same numbers are in the list next to it.">
              <strong><CountUp value={orders.length} format={Math.round} /></strong>
              <small>{orders.length === 1 ? 'order' : 'orders'}</small>
            </RingChart>
            <div className="adm-status-list">
              {parts.map((part) => (
                <button key={part.key} type="button" onClick={() => showStatus(part.key)}><i style={{ '--tone': toneOf(part.key) }} />{part.name}<b>{part.value}</b></button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="adm-columns">
        <section className="adm-card adm-clip adm-enter" style={{ '--order': 7 }}>
          <div className="adm-card-head adm-pad" style={{ margin: 0 }}>
            <h2>Latest orders</h2>
            <button type="button" className="adm-button" onClick={() => navigate('/adminDashboard/orders')}>See all orders</button>
          </div>
          <Table columns={orderColumns.slice(0, 4)} rows={[...orders].sort(byNewest).slice(0, 8)} rowKey={(order) => order.orderId} onOpen={(order) => openOrder(order.orderId)} />
        </section>

        <div>
          <section className="adm-card adm-pad adm-enter" style={{ '--order': 8 }}>
            <h2>To do</h2>
            <ul className="adm-todo" style={{ marginTop: 8 }}>
              {todo.map(([number, text, open]) => (
                <li key={text}><button type="button" className={number > 0 ? 'has-some' : ''} onClick={open}><b>{number}</b><span>{text}</span>{icons.chevronRight}</button></li>
              ))}
            </ul>
          </section>
          <section className="adm-card adm-pad adm-enter" style={{ '--order': 9, marginTop: 20 }}>
            <h2 style={{ marginBottom: 8 }}>Best sellers</h2>
            {best.length ? (
              <ul className="adm-best">
                {best.map(([id, sold]) => (
                  <li key={id}>
                    <Photo src={soldItem(id).image} />
                    <div><b>{soldItem(id).name}</b><div className="adm-bar"><i style={{ width: `${(sold / best[0][1]) * 100}%` }} /></div></div>
                    <b>{sold} sold</b>
                  </li>
                ))}
              </ul>
            ) : <p className="adm-soft">No paid orders in this period.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
