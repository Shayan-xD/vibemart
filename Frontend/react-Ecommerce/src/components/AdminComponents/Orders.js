import { useSelector } from 'react-redux';
import { ORDER_STEPS, costs, countItems, isPaid, statusLabel } from '../../app/orders';
import { plural } from '../../app/adminStats';
import { downloadCsv } from '../../app/csv';
import { pageOf, useListParams } from '../../app/useListParams';
import { useAdmin } from './context';
import { icons } from './icons';
import { Empty, PageHead, Pages, Table, Tabs } from './parts';
import { orderColumns } from './orderColumns';

const PAGE_SIZE = 10;
const RARE = ['requires_action', 'failed']; // only shown when there are any
const DAYS = { 1: 'Today', 7: 'Last 7 days', 30: 'Last 30 days' };

const startOf = (days) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
};

const matches = (order, text) => {
  const words = text.toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean);
  const address = order.shippingAddress || {};
  const all = [order.orderId, order.userEmail, address.city, address.country, ...(order.items || []).map((item) => item.name)].join(' ').toLowerCase();
  return words.every((word) => all.includes(word));
};

const toCsv = (orders) => [
  ['Order', 'Customer', 'Placed', 'Status', 'Paid', 'Pieces', 'Items', 'Subtotal', 'Tax', 'Shipping', 'Total', 'City', 'Country'],
  ...orders.map((order) => {
    const { subtotal, tax, shipping } = costs(order);
    const amount = (value) => (value == null ? '' : value.toFixed(2));
    return [
      order.orderId, order.userEmail, order.createdAt?.slice(0, 19).replace('T', ' '), statusLabel(order.status), isPaid(order) ? 'Yes' : 'No', countItems(order),
      (order.items || []).map((item) => `${item.quantity} x ${item.name}`).join(', '),
      amount(subtotal), amount(tax), amount(shipping), amount(order.totalAmount), order.shippingAddress?.city, order.shippingAddress?.country,
    ];
  }),
];

export default function Orders() {
  const orders = useSelector((state) => state.orders.allOrders);
  const { openOrder, toast } = useAdmin();
  const list = useListParams('placed:down');
  const status = list.get('status');
  const text = list.get('q');
  const paid = list.get('paid');
  const days = Number(list.get('days'));

  const found = orders.filter((order) => (!text || matches(order, text))
    && (!paid || isPaid(order) === (paid === 'yes'))
    && (!days || new Date(order.createdAt) >= startOf(days)));
  const rows = status ? found.filter((order) => order.status === status) : found;
  const { sorted, current, shown } = pageOf(rows, orderColumns, list, PAGE_SIZE);
  const toPrepare = orders.filter((order) => order.status === 'confirmed').length;

  const tabs = [...ORDER_STEPS, 'cancelled', ...RARE]
    .map((key) => [key, statusLabel(key), found.filter((order) => order.status === key).length])
    .filter(([key, , count]) => !RARE.includes(key) || count || key === status);

  const exportCsv = () => {
    downloadCsv('orders', toCsv(sorted));
    toast(`Exported ${plural(sorted.length, 'order')}`);
  };

  return (
    <>
      <PageHead
        title="Orders"
        actions={<button type="button" className="adm-button" disabled={!rows.length} onClick={exportCsv}>{icons.download}Export CSV</button>}
      >
        {toPrepare ? `${plural(toPrepare, 'paid order')} to prepare` : 'No paid orders are waiting'}
      </PageHead>

      <section className="adm-card adm-clip adm-enter" style={{ '--order': 1 }}>
        <Tabs label="Order status" options={[['', 'All', found.length], ...tabs]} value={status} onChange={(value) => list.change({ status: value })} />
        <div className="adm-filters">
          <div className="adm-filter-search">
            {icons.search}
            <input type="search" className="adm-input" placeholder="Order number, customer or product" aria-label="Search orders" value={text} onChange={(event) => list.change({ q: event.target.value })} />
          </div>
          <select className="adm-input" aria-label="Payment" value={paid} onChange={(event) => list.change({ paid: event.target.value })}>
            <option value="">Any payment</option>
            <option value="yes">Paid</option>
            <option value="no">Not paid</option>
          </select>
          <select className="adm-input" aria-label="Date" value={days || ''} onChange={(event) => list.change({ days: event.target.value })}>
            <option value="">Any date</option>
            {Object.entries(DAYS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </div>
        {shown.length ? (
          <>
            <Table columns={orderColumns} rows={shown} rowKey={(order) => order.orderId} onOpen={(order) => openOrder(order.orderId)} sort={list.sort} onSort={list.sortBy} />
            <Pages page={current} size={PAGE_SIZE} total={rows.length} onChange={(page) => list.change({ page: String(page) })} />
          </>
        ) : orders.length ? (
          <Empty icon="orders" title="No orders match" onClear={list.clear}>Change the search or the filters.</Empty>
        ) : (
          <Empty icon="orders" title="No orders yet">New orders appear here as soon as a shopper places one.</Empty>
        )}
      </section>
    </>
  );
}
