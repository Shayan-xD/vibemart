import { useCustomers } from '../../app/customers';
import { orderNumber } from '../../app/orders';
import { money, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import { Panel, StatusBadge } from './parts';

export default function CustomerPanel({ id, onClose }) {
  const customer = useCustomers().find((one) => one.id === id);
  const { open } = useAdmin();
  if (!customer) return null;
  const orders = [...customer.orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return (
    <Panel title={customer.name || customer.email} subtitle={[customer.name && customer.email, customer.city].filter(Boolean).join(', ')} onClose={onClose}>
      <div className="adm-figures">
        <div><b>{orders.length}</b><small>{orders.length === 1 ? 'order' : 'orders'}</small></div>
        <div><b>{customer.paid}</b><small>paid</small></div>
        <div><b>{money(customer.spent)}</b><small>in total</small></div>
      </div>
      <div>
        <h3>Orders</h3>
        {orders.length ? (
          <ul className="adm-orders">
            {orders.map((order) => (
              <li key={order.orderId}>
                <button type="button" onClick={() => open('order', order.orderId)}>
                  <span><b>{orderNumber(order.orderId)}</b><small>{shortDate(order.createdAt)}, {money(order.totalAmount)}</small></span>
                  <StatusBadge status={order.status} />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="adm-soft">This customer has not ordered yet.</p>}
      </div>
    </Panel>
  );
}
