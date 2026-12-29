import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Button } from 'antd';
import { FaBell, FaShoppingCart } from 'react-icons/fa';
import { productsUrl } from '../app/catalog';
import CountBadge from './CountBadge';
import NavSearch from './NavSearch';
import NotificationMenu from './NotificationMenu';
import ProfileMenu from './ProfileMenu';
import '../style/navbar2.css';
import '../style/store.css';

const MENU = [
  {
    Clothing: ['Men', 'Women', 'Kids', 'Shoes', 'Accessories'],
    Gaming: ['Consoles', 'Games', 'Accessories', 'Controllers', 'Headsets'],
    Home: ['Furniture', 'Kitchen', 'Decor', 'Bedding', 'Appliances'],
  },
  {
    Electronics: ['Mobiles', 'Laptops', 'Cameras', 'Tablets', 'Wearables'],
    Sports: ['Wearables', 'Equipment', 'Outdoor', 'Footwear', 'Accessories'],
  },
];

function Navbar({ openAccount, isLogin, showToast }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // 'notifications', 'profile' or null
  const navigate = useNavigate();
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

  // Keeps the category menu in the page until it has faded out
  useEffect(() => {
    if (isMenuOpen) {
      setShowDropdown(true);
      return undefined;
    }
    const timer = setTimeout(() => setShowDropdown(false), 300);
    return () => clearTimeout(timer);
  }, [isMenuOpen]);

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
    <div className='header' ref={headerRef}>
      <nav className='navbar'>
        <div className='left-nav'>
          <img
            className="navImage"
            alt="navLogo"
            src='/VibeMart-NavLogo.png'
            height="60px"
            width="180px"
            onClick={() => navigate('/')}
          />
          <div
            style={{ position: 'relative', display: "inline-block" }}
            onMouseEnter={() => setIsMenuOpen(true)}
            onMouseLeave={() => setIsMenuOpen(false)}
          >
            <Link className="nav-Link" to="/products">
              Categories
            </Link>

            {(isMenuOpen || showDropdown) && (
              <div className={`dropDown ${isMenuOpen ? 'show' : ''}`}>
                {MENU.map((row, index) => (
                  <div key={index} className={`drop${index + 1}`}>
                    {Object.entries(row).map(([category, subs]) => (
                      <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <b style={{ fontSize: '18px' }}>
                            <Link className="nav-Link2" to={productsUrl({ category })}>{category}</Link>
                          </b>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginLeft: '1px' }}>
                          {subs.map((sub) => (
                            <Link key={sub} className='sub-link' to={productsUrl({ category, sub })}>{sub}</Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className='right-nav'>
          {pathname === '/products' && <NavSearch />}

          <div className='icons'>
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
                <div className='loginButtons'>
                  <Button type='default' className='signUp' onClick={() => openAccount('signup')}>Sign Up</Button>
                  <Button type='primary' className='logIn' onClick={() => openAccount('login')}>
                    LogIn
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}

export default Navbar;
