import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../app/catalog';
import { removeCartItem, setCartItemQuantity } from '../../features/cartSlice';
import ProductPhoto from '../StoreComponents/ProductPhoto';
import Stepper from '../StoreComponents/Stepper';

// `stock` is what is left in the shop. The items in this cart are already taken out of it.
export default function CartItem({ item, stock, userEmail, onRemoved }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const url = `/product/${item.productId}`;

  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await dispatch(action);
      return true;
    } catch (message) {
      setError(typeof message === 'string' ? message : 'This was not saved. Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (await run(removeCartItem({ userEmail, item }))) onRemoved(item);
  };

  return (
    <li aria-busy={busy} className="store-fade">
      <Link to={url} tabIndex={-1} aria-hidden="true" className="cart-photo"><ProductPhoto url={item.image} /></Link>
      <div className="min-w-0">
        <Link to={url} className="cart-name">{item.name}</Link>
        <p>{formatPrice(item.price)} each</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Stepper
            label={`Quantity of ${item.name}`}
            value={item.quantity}
            max={item.quantity + stock}
            disabled={busy}
            onChange={(quantity) => run(setCartItemQuantity({ userEmail, item, quantity }))}
          />
          <button type="button" aria-label={`Remove ${item.name}`} disabled={busy} onClick={remove} className="text-button font-semibold disabled:opacity-60">Remove</button>
        </div>
        {stock <= 0 && <p className="mt-2 text-[15px]">You have all we have in stock.</p>}
        {error && <p role="alert" className="store-fade mt-2 font-semibold text-red-700">{error}</p>}
      </div>
      <p className="cart-price display">{formatPrice(item.price * item.quantity)}</p>
    </li>
  );
}
