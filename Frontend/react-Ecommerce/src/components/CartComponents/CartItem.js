import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatPrice, photo } from '../../app/catalog';
import { removeCartItem, setCartItemQuantity } from '../../features/cartSlice';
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
    <li aria-busy={busy} className="store-fade grid grid-cols-[88px_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-neutral-200 py-5 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:gap-x-6">
      <Link to={url} tabIndex={-1} aria-hidden="true" className="row-span-2 sm:row-span-1">
        <img src={photo(item.image, 240)} alt="" loading="lazy" className="aspect-square w-full rounded bg-neutral-100 object-contain mix-blend-multiply" />
      </Link>
      <div className="min-w-0">
        <Link to={url} className="line-clamp-2 text-[17px] font-medium hover:text-brand hover:underline">{item.name}</Link>
        <p className="mt-1 text-sm text-neutral-600">{formatPrice(item.price)} each</p>
        <p className="mt-2 text-lg font-medium sm:hidden">{formatPrice(item.price * item.quantity)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Stepper
            label={`Quantity of ${item.name}`}
            value={item.quantity}
            max={item.quantity + stock}
            disabled={busy}
            onChange={(quantity) => run(setCartItemQuantity({ userEmail, item, quantity }))}
          />
          <button type="button" aria-label={`Remove ${item.name}`} disabled={busy} onClick={remove} className="h-11 rounded text-sm font-medium text-brand hover:underline disabled:opacity-60">Remove</button>
        </div>
        {stock <= 0 && <p className="mt-2 text-[13px] text-neutral-600">You have all we have in stock.</p>}
        {error && <p role="alert" className="store-fade mt-2 text-sm text-red-700">{error}</p>}
      </div>
      <p className="hidden text-lg font-medium sm:block">{formatPrice(item.price * item.quantity)}</p>
    </li>
  );
}
