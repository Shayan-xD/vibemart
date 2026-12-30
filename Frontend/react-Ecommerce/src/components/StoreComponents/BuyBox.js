import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import { formatPrice } from '../../app/catalog';
import { flyToCart } from '../../app/flyToCart';
import { addItemToCartWithNotification, holdCartCount } from '../../features/cartSlice';
import Stepper from './Stepper';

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

  const addToCart = async (event) => {
    const button = event.currentTarget;
    if (busy.current) return;
    setError('');
    setNeedsLogin(!isAuthenticated);
    if (!isAuthenticated) return;

    busy.current = true;
    setState('adding');
    dispatch(holdCartCount(true));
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
      await flyToCart(button); // only after the server has saved it
    } catch (reason) {
      setState('idle');
      setError(reason?.message || reason || 'This was not added to your cart. Try again.');
    } finally {
      dispatch(holdCartCount(false));
      busy.current = false;
    }
  };

  return (
    <div className="buy-box">
      <p className="display buy-price">{formatPrice(product.price)}</p>
      <p className={`mt-3 font-semibold ${stock > 0 ? '' : 'text-red-700'}`}>
        {stock > 0 ? `In stock: ${stock} available` : 'Out of stock'}
      </p>

      {stock > 0 && (
        <>
          <div className="mt-5 flex items-center justify-between">
            <span id="quantity-label" className="font-semibold">Quantity</span>
            <Stepper labelledBy="quantity-label" value={amount} max={stock} onChange={setQuantity} />
          </div>

          <button
            type="button"
            onClick={addToCart}
            aria-disabled={state === 'adding'}
            className={`tape-button buy-button ${
              state === 'added' ? 'is-added' : state === 'adding' ? 'cursor-wait opacity-70' : ''
            }`}
          >
            <span key={state} aria-live="polite" className="store-fade flex items-center gap-2">
              {state === 'added' && <FaCheck aria-hidden="true" />}
              {{ idle: 'Add to cart', adding: 'Adding...', added: 'Added to cart' }[state]}
            </span>
          </button>
        </>
      )}

      {needsLogin && !isAuthenticated && (
        <p role="alert" className="store-fade mt-3">
          <button type="button" onClick={onLogin} className="font-semibold underline">Log in</button> to add this to your cart.
        </p>
      )}
      {error && <p role="alert" className="store-fade mt-3 font-semibold text-red-700">{error}</p>}
      {everAdded && isAuthenticated && (
        <Link to="/cart" className="store-fade mt-3 flex h-[52px] items-center justify-center rounded-[3px] border-2 border-ink font-semibold hover:bg-ink hover:text-white">
          View cart
        </Link>
      )}

      <dl className="mt-6 flex justify-between gap-4 border-t-2 border-ink/15 pt-4">
        <dt>Sold by</dt>
        <dd className="min-w-0 break-words text-right font-semibold">
          <Link to={`/products?seller=${encodeURIComponent(product.sellerEmail)}`} className="underline underline-offset-4">
            {seller || product.sellerEmail}
          </Link>
        </dd>
      </dl>
    </div>
  );
}
