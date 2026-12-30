import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatPrice, photo } from '../../app/catalog';
import { addItemToCartWithNotification } from '../../features/cartSlice';

const LIMIT = 5;
const inStock = (product) => product?.stockQuantity > 0;

// Products from these orders that can still be bought
export function boughtBefore(orders, products) {
  const ids = [...new Set(orders.flatMap((order) => (order.items || []).map((item) => item.productId)))];
  return ids.map((id) => products.find((product) => product.id === id)).filter(inStock).slice(0, LIMIT);
}

// Products the shopper has not bought, the categories of this order first
export function alsoLike(order, orders, products) {
  const bought = new Set([order, ...orders].flatMap((o) => (o.items || []).map((item) => item.productId)));
  const categories = new Set((order.items || []).map((item) => products.find((product) => product.id === item.productId)?.category));
  const rest = products.filter((product) => inStock(product) && !bought.has(product.id));
  return [...rest.filter((product) => categories.has(product.category)), ...rest.filter((product) => !categories.has(product.category))].slice(0, LIMIT);
}

export default function ProductRail({ title, products, showToast }) {
  const dispatch = useDispatch();
  const userEmail = useSelector((state) => state.users.logInEmail);
  const [adding, setAdding] = useState(null);

  const add = async (product) => {
    if (adding) return;
    setAdding(product.id);
    try {
      await dispatch(addItemToCartWithNotification({
        userEmail, productId: product.id, name: product.name, price: product.price, quantity: 1, image: product.image,
      }));
      showToast(`${product.name} is in your cart.`, 'success');
    } catch (reason) {
      showToast(reason?.message || (typeof reason === 'string' ? reason : 'This was not added to your cart. Try again.'), 'error');
    } finally {
      setAdding(null);
    }
  };

  if (products.length === 0) return null;
  return (
    <section aria-label={title} className="parcel-section no-print">
      <h2 className="parcel-heading">{title}</h2>
      <ul className="rail">
        {products.map((product) => (
          <li key={product.id} className="rail-card">
            <Link to={`/product/${product.id}`}>
              <span className="rail-photo"><img src={photo(product.image, 400)} alt="" loading="lazy" /></span>
              <span className="rail-name">{product.name}</span>
            </Link>
            <span className="rail-price">{formatPrice(product.price)}</span>
            <button type="button" aria-label={`Add ${product.name} to cart`} disabled={adding === product.id} onClick={() => add(product)}>
              {adding === product.id ? 'Adding...' : 'Add to cart'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
