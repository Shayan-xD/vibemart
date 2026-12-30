import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FaBell, FaShoppingCart } from 'react-icons/fa';
import { CATEGORIES, productsUrl, subcategories } from '../app/catalog';
import CountBadge from './CountBadge';
import NavSearch from './NavSearch';
import NotificationMenu from './NotificationMenu';
import ProfileMenu from './ProfileMenu';
import '../style/navbar2.css';
import '../style/store.css';

// The category links. Pointing at one, or tabbing to it, shows its subcategories.
function CategoryLinks() {
  const products = useSelector((state) => state.products.productList);
  const subs = useMemo(() => subcategories(products), [products]);
  const [open, setOpen] = useState(null);

  return (
    <ul className="nav-categories" onKeyDown={(event) => event.key === 'Escape' && setOpen(null)}>
      {CATEGORIES.map((category) => (
        <li
          key={category}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(category)}
          onPointerLeave={() => setOpen(null)}
          onFocus={(event) => event.target.matches(':focus-visible') && setOpen(category)}
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(null)}
          onClick={() => setOpen(null)}
        >
          <Link to={productsUrl({ category })} className="nav-category">{category}</Link>
          {open === category && subs[category]?.length > 0 && (
            <div className="nav-subs">
              <ul>
                {subs[category].map((sub) => (
                  <li key={sub}><Link to={productsUrl({ category, sub })}>{sub}</Link></li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Navbar({ openAccount, isLogin, showToast }) {
  const [openMenu, setOpenMenu] = useState(null); // 'notifications', 'profile' or null
  const { pathname } = useLocation();
  const headerRef = useRef(null);

  // Pages below the fixed navbar use this height as their top spacing
  useEffect(() => {
    const header = headerRef.current;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--navbar-height', `${header.offsetHeight}px`);
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => setOpenMenu(null), [pathname, isLogin]);

  // While a product photo flies to the cart, the number waits for it to land
  const latestCartCount = useSelector((state) =>
    (state.cart.cartItemList.find((cart) => cart.userEmail === state.users.logInEmail)?.cart || []).reduce((total, item) => total + item.quantity, 0)
  );
  const cartCountHeld = useSelector((state) => state.cart.countHeld);
  const [cartCount, setCartCount] = useState(latestCartCount);
  useEffect(() => {
    if (!cartCountHeld) setCartCount(latestCartCount);
  }, [cartCountHeld, latestCartCount]);

  return (
    <header className="header store" ref={headerRef}>
      <nav aria-label="Main" className="navbar">
        <Link to="/" className="nav-logo"><img src="/VibeMart-NavLogo.png" alt="VibeMart home" width="150" height="50" /></Link>
        <CategoryLinks />
        <NavSearch onProductsPage={pathname === '/products'} />
        <div className="nav-icons">
          <Link to="/cart" aria-label={cartCount ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}` : 'Cart'} className="nav-icon">
            <FaShoppingCart data-cart-icon aria-hidden="true" />
            <CountBadge count={cartCount} />
          </Link>
          {isLogin ? (
            <>
              <NotificationMenu open={openMenu} setOpen={setOpenMenu} showToast={showToast} />
              <ProfileMenu open={openMenu} setOpen={setOpenMenu} openAccount={openAccount} showToast={showToast} />
            </>
          ) : (
            <>
              <button type="button" aria-label="Notifications" onClick={() => openAccount('login')} className="nav-icon">
                <FaBell aria-hidden="true" />
              </button>
              <button type="button" className="nav-signup" onClick={() => openAccount('signup')}>Sign up</button>
              <button type="button" className="nav-login" onClick={() => openAccount('login')}>Log in</button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
