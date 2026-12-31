import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { fetchAllOrders } from '../../features/orderSlice';
import { fetchProducts } from '../../features/productSlice';
import { fetchSellers } from '../../features/sellerSlice';
import { usePolling } from '../../app/usePolling';
import { AdminContext } from './context';
import { Empty, Loading } from './parts';
import OrderPanel from './OrderPanel';
import Orders from './Orders';
import Overview from './Overview';
import ProductPanel from './ProductPanel';
import Products from './Products';
import SellerPanel from './SellerPanel';
import Sellers from './Sellers';
import Sidebar from './Sidebar';
import Toasts from './Toasts';
import TopBar from './TopBar';

const PAGES = { '': Overview, orders: Orders, products: Products, sellers: Sellers };
const PANELS = { order: OrderPanel, product: ProductPanel, seller: SellerPanel };
const MINI_KEY = 'vibemart.admin.mini';

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const lastId = useRef(0);
  const toast = useCallback((message, tone) => {
    lastId.current += 1;
    const id = lastId.current;
    setToasts((current) => [...current, { id, message, tone }]);
    setTimeout(() => setToasts((current) => current.map((one) => (one.id === id ? { ...one, leaving: true } : one))), 3600);
    setTimeout(() => setToasts((current) => current.filter((one) => one.id !== id)), 3850);
  }, []);
  return [toasts, toast];
}

export default function AdminShell({ theme, onTheme, onLogout }) {
  const dispatch = useDispatch();
  const section = useLocation().pathname.replace(/^\/adminDashboard\/?/, '').replace(/\/$/, '');
  const loadedAt = useSelector((state) => state.orders.allOrdersAt);
  const error = useSelector((state) => state.orders.allOrdersError);
  const [mini, setMini] = useState(() => localStorage.getItem(MINI_KEY) === 'yes');
  const [menuOpen, setMenuOpen] = useState(false); // small screens only
  const [panel, setPanel] = useState(null); // [kind, id]
  const [toasts, toast] = useToasts();

  useEffect(() => {
    dispatch(fetchAllOrders());
    dispatch(fetchSellers());
  }, [dispatch]);
  useEffect(() => {
    if (section === '' || section === 'products') dispatch(fetchProducts());
  }, [dispatch, section]);
  usePolling(() => dispatch(fetchAllOrders()), true);

  useEffect(() => {
    window.scrollTo(0, 0);
    const escape = (event) => event.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [section]);

  const context = useMemo(() => ({ theme, toast, open: (kind, id) => setPanel([kind, id]) }), [theme, toast]);
  const closePanel = useCallback(() => setPanel(null), []);
  const OpenPanel = panel && PANELS[panel[0]];

  const toggleMenu = () => {
    if (window.innerWidth <= 900) {
      setMenuOpen(!menuOpen);
      return;
    }
    setMini(!mini);
    localStorage.setItem(MINI_KEY, mini ? 'no' : 'yes');
  };

  const Page = PAGES[section];
  if (!Page) return <Navigate to="/adminDashboard" replace />;
  const needsOrders = section === '' || section === 'orders';

  let content = <Page key={section} />;
  if (needsOrders && !loadedAt) {
    content = error ? (
      <section className="adm-card">
        <Empty icon="alert" title="The orders did not load">
          <p>{error}</p>
          <button type="button" className="adm-button adm-main" style={{ marginTop: 16 }} onClick={() => dispatch(fetchAllOrders())}>Try again</button>
        </Empty>
      </section>
    ) : <Loading list={section === 'orders'} />;
  }

  return (
    <AdminContext.Provider value={context}>
      <div className={`adm-app ${mini ? 'is-mini' : ''} ${menuOpen ? 'is-open' : ''}`}>
        <Sidebar section={section} mini={mini} onPick={() => setMenuOpen(false)} />
        <div className="adm-veil" onClick={() => setMenuOpen(false)} />
        <div>
          <TopBar onMenu={toggleMenu} onTheme={onTheme} onLogout={onLogout} />
          {needsOrders && loadedAt && error && <p className="adm-alert" role="alert" style={{ margin: '14px 28px 0' }}>{error} You are looking at older orders.</p>}
          <main>{content}</main>
        </div>
      </div>
      {panel && <OpenPanel key={panel.join()} id={panel[1]} onClose={closePanel} />}
      <Toasts toasts={toasts} />
    </AdminContext.Provider>
  );
}
