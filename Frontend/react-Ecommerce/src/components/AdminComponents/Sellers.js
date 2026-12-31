import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { isPaid } from '../../app/orders';
import { money, sumItems } from '../../app/adminStats';
import { useAdmin } from './context';
import ListPage from './ListPage';
import { Avatar } from './parts';

export default function Sellers() {
  const sellers = useSelector((state) => state.sellerList.sellerList);
  const products = useSelector((state) => state.products.productList);
  const orders = useSelector((state) => state.orders.allOrders);
  const { open } = useAdmin();

  const rows = useMemo(() => {
    const sellerOf = new Map(products.map((product) => [product.id, product.sellerEmail]));
    const sales = new Map(sumItems(orders.filter(isPaid), (item) => sellerOf.get(item.productId), (item) => item.price * item.quantity));
    return sellers.map((seller) => ({ ...seller, sales: sales.get(seller.email) || 0, products: products.filter((product) => product.sellerEmail === seller.email).length }));
  }, [sellers, products, orders]);

  const columns = [
    { key: 'company', title: 'Company', sortBy: (seller) => seller.company, cell: (seller) => <span className="adm-product"><Avatar name={seller.company} /><button type="button" className="adm-link">{seller.company}</button></span> },
    { key: 'sales', title: 'Paid sales', right: true, sortBy: (seller) => seller.sales, cell: (seller) => <span className="adm-strong">{money(seller.sales)}</span> },
    { key: 'email', title: 'Email', sortBy: (seller) => seller.email, cell: (seller) => seller.email },
    { key: 'products', title: 'Products', right: true, unit: (seller) => (seller.products === 1 ? 'product' : 'products'), sortBy: (seller) => seller.products, cell: (seller) => seller.products },
    { key: 'status', title: 'Status', wideOnly: true, sortBy: (seller) => seller.status, cell: (seller) => <span className={`adm-pill ${seller.status === 'active' ? '' : 'is-even'}`}>{seller.status === 'active' ? 'Active' : 'Inactive'}</span> },
  ];

  return (
    <ListPage
      title="Sellers"
      subtitle={`${sellers.filter((seller) => seller.status === 'active').length} active. Sales are product prices, without tax and shipping.`}
      icon="sellers"
      add={{ text: 'Add seller', onClick: () => open('seller', 'new') }}
      rows={rows}
      columns={columns}
      rowKey={(seller) => seller.id}
      defaultSort="sales:down"
      search={{ hint: 'Company or email', of: (seller) => `${seller.company} ${seller.email}` }}
      tabs={{ name: 'status', label: 'Seller status', of: (seller) => seller.status, options: [['active', 'Active'], ['inactive', 'Inactive']] }}
      csv={{ name: 'sellers', word: 'seller', toRows: (list) => [['Company', 'Email', 'Products', 'Paid sales', 'Status'], ...list.map((seller) => [seller.company, seller.email, seller.products, seller.sales.toFixed(2), seller.status])] }}
      onOpen={(seller) => open('seller', seller.id)}
      empty={['No sellers yet', 'Add a seller first, then add products for it.']}
    />
  );
}
