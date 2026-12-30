import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addItemToCartWithNotification, holdCartCount } from '../features/cartSlice';
import { flyToCart } from './flyToCart';

// "Add to cart" on a product card. `adding` is the id of the product being saved.
export function useQuickAdd({ openAccount, showToast }) {
  const dispatch = useDispatch();
  const isLogin = useSelector((state) => state.users.isAuthenticated);
  const userEmail = useSelector((state) => state.users.logInEmail);
  const [adding, setAdding] = useState(null);
  const busy = useRef(false); // blocks a second click before React re-renders

  const add = async (product, event) => {
    if (busy.current) return;
    if (!isLogin) {
      openAccount('login');
      return;
    }
    const button = event.currentTarget;
    const ownPhoto = button.closest('.product-card')?.querySelector('.product-photo img');
    busy.current = true;
    setAdding(product.id);
    dispatch(holdCartCount(true));
    try {
      await dispatch(addItemToCartWithNotification({
        userEmail, productId: product.id, name: product.name, price: product.price, quantity: 1, image: product.image,
      }));
      setAdding(null);
      showToast(`${product.name} is in your cart.`, 'success');
      if (ownPhoto) await flyToCart(button, ownPhoto);
    } catch (reason) {
      showToast(reason?.message || (typeof reason === 'string' ? reason : 'This was not added to your cart. Try again.'), 'error');
    } finally {
      dispatch(holdCartCount(false));
      setAdding(null);
      busy.current = false;
    }
  };

  return { add, adding };
}
