import { useSelector } from 'react-redux';
import { ORDER_STEPS, costs, countItems, isPaid, statusLabel } from '../../app/orders';
import { plural } from '../../app/adminStats';
import { useAdmin } from './context';
import ListPage from './ListPage';
import { orderColumns } from './orderColumns';

const RARE = ['requires_action', 'failed'];

const startOf = (days) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
};

const searchText = (order) => [order.orderId, order.userEmail, order.shippingAddress?.city, order.shippingAddress?.country, ...(order.items || []).map((item) => item.name)].join(' ');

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
  const { open } = useAdmin();
  const toPrepare = orders.filter((order) => order.status === 'confirmed').length;
  return (
    <ListPage
      title="Orders"
      subtitle={toPrepare ? `${plural(toPrepare, 'paid order')} to prepare` : 'No paid orders are waiting'}
      icon="orders"
      rows={orders}
      columns={orderColumns}
      rowKey={(order) => order.orderId}
      defaultSort="placed:down"
      search={{ hint: 'Order number, customer or product', of: searchText }}
      tabs={{ name: 'status', label: 'Order status', of: (order) => order.status, options: [...ORDER_STEPS, 'cancelled', ...RARE].map((key) => [key, statusLabel(key), RARE.includes(key)]) }}
      filters={[
        { name: 'paid', label: 'Any payment', options: [['yes', 'Paid'], ['no', 'Not paid']], test: (order, value) => isPaid(order) === (value === 'yes') },
        { name: 'days', label: 'Any date', options: [['1', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days']], test: (order, value) => new Date(order.createdAt) >= startOf(Number(value)) },
      ]}
      csv={{ name: 'orders', word: 'order', toRows: toCsv }}
      onOpen={(order) => open('order', order.orderId)}
      empty={['No orders yet', 'New orders appear here as soon as a shopper places one.']}
    />
  );
}
