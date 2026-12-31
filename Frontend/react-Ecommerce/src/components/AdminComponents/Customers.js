import { useCustomers } from '../../app/customers';
import { money, plural, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import ListPage from './ListPage';
import { Avatar } from './parts';

const columns = [
  {
    key: 'customer', title: 'Customer', sortBy: (customer) => customer.name || customer.email,
    cell: (customer) => <span className="adm-product"><Avatar name={customer.name || customer.email} /><span><button type="button" className="adm-link">{customer.name || customer.email}</button><small>{customer.name ? customer.email : 'Account deleted'}</small></span></span>,
  },
  { key: 'spent', title: 'Paid in total', right: true, sortBy: (customer) => customer.spent, cell: (customer) => <span className="adm-strong">{money(customer.spent)}</span> },
  { key: 'city', title: 'City', sortBy: (customer) => customer.city, cell: (customer) => customer.city || 'Not given' },
  { key: 'orders', title: 'Orders', right: true, unit: (customer) => (customer.orders.length === 1 ? 'order' : 'orders'), sortBy: (customer) => customer.orders.length, cell: (customer) => customer.orders.length },
  { key: 'last', title: 'Last order', wideOnly: true, sortBy: (customer) => customer.last, cell: (customer) => (customer.last ? shortDate(customer.last) : 'None yet') },
];

export default function Customers() {
  const customers = useCustomers();
  const { open } = useAdmin();
  return (
    <ListPage
      title="Customers"
      subtitle={`${plural(customers.length, 'customer')}, ${customers.filter((customer) => customer.orders.length).length} with orders`}
      icon="customers"
      rows={customers}
      columns={columns}
      rowKey={(customer) => customer.id}
      defaultSort="spent:down"
      search={{ hint: 'Name, email or city', of: (customer) => `${customer.name} ${customer.email} ${customer.city}` }}
      filters={[{
        name: 'orders', label: 'With and without orders', options: [['paid', 'Has paid for an order'], ['unpaid', 'Ordered, never paid'], ['none', 'No orders yet']],
        test: (customer, value) => (value === 'none' ? !customer.orders.length : customer.orders.length > 0 && (customer.paid > 0) === (value === 'paid')),
      }]}
      csv={{
        name: 'customers',
        word: 'customer',
        toRows: (list) => [['Name', 'Email', 'City', 'Orders', 'Paid orders', 'Paid in total', 'Last order'], ...list.map((customer) => [customer.name, customer.email, customer.city, customer.orders.length, customer.paid, customer.spent.toFixed(2), customer.last.slice(0, 10)])],
      }}
      onOpen={(customer) => open('customer', customer.id)}
      empty={['No customers yet', 'Everyone who makes an account or places an order appears here.']}
    />
  );
}
