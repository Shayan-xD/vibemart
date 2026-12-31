import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { CATEGORIES } from '../../app/catalog';
import { isPaid } from '../../app/orders';
import { LOW_STOCK, money, plural, stockLevel, sumItems } from '../../app/adminStats';
import { useAdmin } from './context';
import ListPage from './ListPage';
import { Photo } from './parts';

const STOCK = { in: ['In stock', ''], low: ['Low', 'is-warn'], out: ['Sold out', 'is-down'] };

export default function Products() {
  const products = useSelector((state) => state.products.productList);
  const sellers = useSelector((state) => state.sellerList.sellerList);
  const orders = useSelector((state) => state.orders.allOrders);
  const { open } = useAdmin();

  const rows = useMemo(() => {
    const sold = new Map(sumItems(orders.filter(isPaid), (item) => item.productId, (item) => item.quantity));
    const names = new Map(sellers.map((seller) => [seller.email, seller.company]));
    return products.map((product) => ({ ...product, sold: sold.get(product.id) || 0, seller: names.get(product.sellerEmail) || product.sellerEmail || '', level: stockLevel(product) }));
  }, [products, sellers, orders]);
  const low = rows.filter((product) => product.level !== 'in').length;

  const columns = [
    {
      key: 'name', title: 'Product', sortBy: (product) => product.name,
      cell: (product) => <span className="adm-product"><Photo src={product.image} /><span><button type="button" className="adm-link">{product.name}</button><small>{product.category}, {product.subCategory}</small></span></span>,
    },
    { key: 'price', title: 'Price', right: true, sortBy: (product) => Number(product.price), cell: (product) => <span className="adm-strong">{money(product.price)}</span> },
    { key: 'seller', title: 'Seller', sortBy: (product) => product.seller, cell: (product) => product.seller },
    { key: 'stock', title: 'In stock', right: true, unit: 'left', sortBy: (product) => product.stockQuantity, cell: (product) => product.stockQuantity },
    { key: 'level', title: 'Availability', wideOnly: true, sortBy: (product) => product.stockQuantity, cell: (product) => <span className={`adm-pill ${STOCK[product.level][1]}`}>{STOCK[product.level][0]}</span> },
    { key: 'sold', title: 'Sold', right: true, wideOnly: true, sortBy: (product) => product.sold, cell: (product) => product.sold },
  ];

  return (
    <ListPage
      title="Products"
      subtitle={`${plural(products.length, 'product')}, ${low} low in stock or sold out`}
      icon="products"
      add={{ text: 'Add product', onClick: () => open('product', 'new') }}
      rows={rows}
      columns={columns}
      rowKey={(product) => product.id}
      defaultSort="name:up"
      search={{ hint: 'Name, category or seller', of: (product) => `${product.name} ${product.category} ${product.subCategory} ${product.seller}` }}
      tabs={{ name: 'category', label: 'Category', of: (product) => product.category, options: CATEGORIES.map((category) => [category, category]) }}
      filters={[
        { name: 'stock', label: 'Any stock', options: [['low', `Under ${LOW_STOCK} left`], ['out', 'Sold out']], test: (product, value) => (value === 'out' ? product.level === 'out' : product.level !== 'in') },
        { name: 'seller', label: 'All sellers', options: sellers.map((seller) => [seller.email, seller.company]), test: (product, value) => product.sellerEmail === value },
      ]}
      csv={{
        name: 'products',
        word: 'product',
        toRows: (list) => [
          ['Id', 'Name', 'Category', 'Subcategory', 'Price', 'In stock', 'Sold', 'Seller', 'Seller email'],
          ...list.map((product) => [product.id, product.name, product.category, product.subCategory, Number(product.price).toFixed(2), product.stockQuantity, product.sold, product.seller, product.sellerEmail]),
        ],
      }}
      onOpen={(product) => open('product', product.id)}
      empty={['No products yet', 'Add your first product and it appears in the shop straight away.']}
      noMatch={(list) => (list.get('stock') && !low ? ['Nothing is low in stock', `Every product has at least ${LOW_STOCK} left.`] : null)}
    />
  );
}
