import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaCheck, FaMinus, FaPlus } from 'react-icons/fa';
import { formatPrice } from '../../app/catalog';
import { addItemToCartWithNotification } from '../../features/cartSlice';

export default function BuyBox({ product, seller, onLogin }) {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.users.isAuthenticated);
  const email = useSelector((state) => state.users.logInEmail);
  const [quantity, setQuantity] = useState(1);
  const [state, setState] = useState('idle'); // idle | adding | added
  const [error, setError] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const [everAdded, setEverAdded] = useState(false);
  const busy = useRef(false); // blocks a second click before React re-renders

  const stock = product.stockQuantity || 0;
  const amount = Math.min(quantity, Math.max(stock, 1));

  useEffect(() => {
    if (state !== 'added') return undefined;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const addToCart = async () => {
    if (busy.current) return;
    setError('');
    setNeedsLogin(!isAuthenticated);
    if (!isAuthenticated) return;

    busy.current = true;
    setState('adding');
    try {
      await dispatch(
        addItemToCartWithNotification({
          userEmail: email,
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: amount,
          image: product.image,
        })
      );
      setState('added');
      setEverAdded(true);
      setQuantity(1);
    } catch (reason) {
      setState('idle');
      setError(reason?.message || reason || 'This was not added to your cart. Try again.');
    } finally {
      busy.current = false;
    }
  };

  const stepper = 'flex h-11 w-11 items-center justify-center text-sm hover:enabled:bg-neutral-100 disabled:text-neutral-300';

  return (
    <div className="rounded border border-neutral-300 p-5">
      <p className="text-3xl font-medium text-brand">{formatPrice(product.price)}</p>
      <p className={`mt-2 text-sm font-medium ${stock > 0 ? 'text-green-800' : 'text-red-700'}`}>
        {stock > 0 ? `In stock: ${stock} available` : 'Out of stock'}
      </p>

      {stock > 0 && (
        <>
          <div className="mt-5 flex items-center justify-between">
            <span id="quantity-label" className="text-sm">Quantity</span>
            <div role="group" aria-labelledby="quantity-label" className="flex items-center rounded border border-neutral-400">
              <button type="button" aria-label="One less" disabled={amount <= 1} onClick={() => setQuantity(amount - 1)} className={stepper}><FaMinus /></button>
              <output aria-live="polite" className="w-10 text-center font-medium">{amount}</output>
              <button type="button" aria-label="One more" disabled={amount >= stock} onClick={() => setQuantity(amount + 1)} className={stepper}><FaPlus /></button>
            </div>
          </div>

          <button
            type="button"
            onClick={addToCart}
            aria-disabled={state === 'adding'}
            className={`mt-5 flex h-12 w-full items-center justify-center rounded font-medium text-white transition-colors duration-150 ${
              state === 'added' ? 'bg-green-800' : state === 'adding' ? 'cursor-wait bg-brand/70' : 'bg-brand hover:bg-brand-dark'
            }`}
          >
            <span key={state} aria-live="polite" className="store-fade flex items-center gap-2">
              {state === 'added' && <FaCheck aria-hidden="true" />}
              {{ idle: 'Add to Cart', adding: 'Adding...', added: 'Added to cart' }[state]}
            </span>
          </button>
        </>
      )}

      {needsLogin && !isAuthenticated && (
        <p role="alert" className="store-fade mt-3 text-sm">
          <button type="button" onClick={onLogin} className="font-medium text-brand underline">Log in</button> to add this to your cart.
        </p>
      )}
      {error && <p role="alert" className="store-fade mt-3 text-sm text-red-700">{error}</p>}
      {everAdded && isAuthenticated && (
        <Link to="/cart" className="store-fade mt-3 flex h-11 items-center justify-center rounded border border-brand text-sm font-medium text-brand hover:bg-brand-tint">
          View cart
        </Link>
      )}

      <dl className="mt-5 border-t border-neutral-200 pt-4 text-sm">
        <dt className="text-neutral-600">Sold by</dt>
        <dd className="mt-0.5 break-words font-medium">
          <Link to={`/products?seller=${encodeURIComponent(product.sellerEmail)}`} className="text-brand hover:underline">
            {seller || product.sellerEmail}
          </Link>
        </dd>
      </dl>
    </div>
  );
}
