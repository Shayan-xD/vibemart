import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { PERIODS, inPeriod, money, plural, sumItems, totals } from '../../app/adminStats';
import { countItems } from '../../app/orders';
import { downloadCsv } from '../../app/csv';
import { BarChart } from './charts';
import { useAdmin } from './context';
import { icons } from './icons';
import { PageHead, Segments } from './parts';
import StatCard from './StatCard';

const DELETED = 'Deleted products';
const sum = (orders, valueOf) => orders.reduce((total, order) => total + valueOf(order), 0);
const itemPrice = (item) => item.price * item.quantity;

function Bars({ title, rows, order }) {
  return (
    <section className="adm-card adm-pad adm-enter" style={{ '--order': order }}>
      <h2 style={{ marginBottom: 8 }}>{title}</h2>
      {rows.length ? (
        <>
          <ul className="adm-bars">
            {rows.map(([name, value]) => (
              <li key={name}><p><span>{name}</span><b>{money(value)}</b></p><div className="adm-bar"><i style={{ width: `${(value / rows[0][1]) * 100}%` }} /></div></li>
            ))}
          </ul>
          <small>Product prices only, without tax and shipping</small>
        </>
      ) : <p className="adm-soft">No paid orders in this period.</p>}
    </section>
  );
}

export default function Reports() {
  const orders = useSelector((state) => state.orders.allOrders);
  const loadedAt = useSelector((state) => state.orders.allOrdersAt);
  const products = useSelector((state) => state.products.productList);
  const sellers = useSelector((state) => state.sellerList.sellerList);
  const { toast } = useAdmin();
  const [period, setPeriod] = useState('month');

  const now = useMemo(() => new Date(loadedAt), [loadedAt]);
  const current = useMemo(() => inPeriod(orders, period, 0, now), [orders, period, now]);
  const previous = useMemo(() => inPeriod(orders, period, 1, now), [orders, period, now]);
  const total = totals(current);
  const before = totals(previous);

  const [byCategory, bySeller] = useMemo(() => {
    const paid = current.flatMap((slot) => slot.paid);
    const product = new Map(products.map((one) => [one.id, one]));
    const names = new Map(sellers.map((seller) => [seller.email, seller.company]));
    const sellerOf = (one) => (one ? names.get(one.sellerEmail) || one.sellerEmail || 'No seller' : DELETED);
    return [
      sumItems(paid, (item) => product.get(item.productId)?.category || DELETED, itemPrice),
      sumItems(paid, (item) => sellerOf(product.get(item.productId)), itemPrice),
    ];
  }, [current, products, sellers]);
  const rows = current.filter((slot) => slot.orders).reverse();

  const exportCsv = () => {
    const amounts = (list) => list.map(([name, value]) => [name, value.toFixed(2)]);
    downloadCsv('report', [
      ['Period', 'Paid sales', 'Paid orders', 'All orders'],
      ...current.map((slot) => [slot.name, slot.sales.toFixed(2), slot.paid.length, slot.orders]),
      [], ['Category', 'Product sales'], ...amounts(byCategory),
      [], ['Seller', 'Product sales'], ...amounts(bySeller),
    ]);
    toast(`Exported the report: ${PERIODS[period].current.toLowerCase()}`);
  };

  return (
    <>
      <PageHead
        title="Reports"
        actions={(
          <>
            <Segments className="adm-periods" label="Period" options={Object.entries(PERIODS).map(([key, { label }]) => [key, label])} value={period} onChange={setPeriod} />
            <button type="button" className="adm-button" onClick={exportCsv}>{icons.download}Export CSV</button>
          </>
        )}
      >
        Paid orders only. Tax and shipping included.
      </PageHead>

      <div className="adm-stats">
        <StatCard order={1} period={period} icon="dollar" title="Paid sales" value={total.sales} previous={before.sales} format={money} values={current.map((slot) => slot.sales)} />
        <StatCard order={2} period={period} icon="orders" title="Paid orders" value={total.paid.length} previous={before.paid.length} values={current.map((slot) => slot.paid.length)} />
        <StatCard order={3} period={period} icon="products" title="Pieces sold" value={total.pieces} previous={before.pieces} values={current.map((slot) => sum(slot.paid, countItems))} />
        <StatCard order={4} period={period} icon="receipt" title="Tax collected" value={total.tax} previous={before.tax} format={money} values={current.map((slot) => sum(slot.paid, (order) => order.tax || 0))} />
      </div>

      <div className="adm-columns">
        <section className="adm-card adm-pad adm-fill adm-enter" style={{ '--order': 5 }}>
          <div className="adm-card-head"><h2>Paid sales</h2></div>
          <BarChart
            slots={current.map((slot) => ({ label: slot.label, name: slot.name, value: slot.sales, note: `from ${plural(slot.paid.length, 'paid order')}` }))}
            format={money}
            tick={(value) => `$${value.toLocaleString('en-US')}`}
            label="Paid sales. The table below has the same figures."
          />
        </section>
        <Bars title="Sales by category" rows={byCategory} order={6} />
      </div>

      <div className="adm-columns adm-even">
        <section className="adm-card adm-clip adm-enter" style={{ '--order': 7 }}>
          <h2 className="adm-pad">The figures</h2>
          {rows.length ? (
            <div className="adm-table">
              <table>
                <thead><tr><th scope="col">Period</th><th scope="col" className="adm-right">Paid sales</th><th scope="col" className="adm-right">Paid orders</th><th scope="col" className="adm-right">All orders</th></tr></thead>
                <tbody>
                  {rows.map((slot, index) => (
                    <tr key={slot.name} style={{ '--order': index }}><td className="adm-strong">{slot.name}</td><td className="adm-right">{money(slot.sales)}</td><td className="adm-right" data-l="paid">{slot.paid.length}</td><td className="adm-right" data-l="in all">{slot.orders}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="adm-soft adm-pad">No orders in this period.</p>}
        </section>
        <Bars title="Sales by seller" rows={bySeller.slice(0, 8)} order={8} />
      </div>
    </>
  );
}
