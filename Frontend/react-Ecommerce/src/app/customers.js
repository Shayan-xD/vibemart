import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { isPaid } from './orders';

// Accounts together with their orders. Someone who ordered and later deleted the account stays in the list.
export function useCustomers() {
  const accounts = useSelector((state) => state.admin.customers);
  const orders = useSelector((state) => state.orders.allOrders);
  return useMemo(() => {
    const all = new Map();
    const find = (email) => {
      const key = email.toLowerCase();
      if (!all.has(key)) all.set(key, { id: key, email, name: '', city: '', orders: [], paid: 0, spent: 0, last: '' });
      return all.get(key);
    };
    accounts.forEach(({ email, name, city }) => Object.assign(find(email), { name, city: city || '' }));
    orders.forEach((order) => {
      const customer = find(order.userEmail);
      customer.orders.push(order);
      if (isPaid(order)) {
        customer.paid += 1;
        customer.spent += order.totalAmount;
      }
      if (order.createdAt > customer.last) {
        customer.last = order.createdAt;
        customer.city = order.shippingAddress?.city || customer.city;
      }
    });
    return [...all.values()];
  }, [accounts, orders]);
}
