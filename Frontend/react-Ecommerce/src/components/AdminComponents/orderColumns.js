import { countItems, isPaid, orderNumber } from '../../app/orders';
import { clock, money, plural, shortDate } from '../../app/adminStats';
import { Photo, StatusBadge } from './parts';

export const orderColumns = [
  { key: 'number', title: 'Order', sortBy: (order) => orderNumber(order.orderId), cell: (order) => <><button type="button" className="adm-link">{orderNumber(order.orderId)}</button><small>{order.userEmail}</small></> },
  { key: 'total', title: 'Total', right: true, sortBy: (order) => order.totalAmount, cell: (order) => <><span className="adm-strong">{money(order.totalAmount)}</span><small>{isPaid(order) ? 'Paid' : 'Not paid'}</small></> },
  { key: 'placed', title: 'Placed', sortBy: (order) => order.createdAt, cell: (order) => <>{shortDate(order.createdAt)}<small>{clock(order.createdAt)}</small></> },
  { key: 'status', title: 'Status', sortBy: (order) => order.status, cell: (order) => <StatusBadge status={order.status} /> },
  {
    key: 'items',
    title: 'Items',
    wideOnly: true,
    sortBy: countItems,
    cell: ({ items = [], ...order }) => (
      <div className="adm-stack" title={plural(countItems({ ...order, items }), 'piece')}>
        {items.slice(0, 3).map((item) => <Photo key={item.productId} src={item.image} />)}
        {items.length > 3 && <span className="adm-photo adm-more">+{items.length - 3}</span>}
      </div>
    ),
  },
];
