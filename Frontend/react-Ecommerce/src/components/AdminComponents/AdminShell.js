import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { fetchAllOrders } from '../../features/orderSlice';
import { fetchSellers } from '../../features/sellerSlice';
import { usePolling } from '../../app/usePolling';
import { AdminContext } from './context';
import { Empty, Loading } from './parts';
import { OldProducts, OldSellers } from './OldScreens';
import OrderPanel from './OrderPanel';
import Orders from './Orders';
import Overview from './Overview';
import Sidebar from './Sidebar';
import Toasts from './Toasts';
import TopBar from './TopBar';

const PAGES = { '': Overview, orders: Orders, products: OldProducts, sellers: OldSellers };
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
  const [orderId, setOrderId] = useState(null);
  const [toasts, toast] = useToasts();

  useEffect(() => {
    dispatch(fetchAllOrders());
    dispatch(fetchSellers());
  }, [dispatch]);
  usePolling(() => dispatch(fetchAllOrders()), true);

  useEffect(() => {
    window.scrollTo(0, 0);
    const escape = (event) => event.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [section]);

  const context = useMemo(() => ({ theme, toast, openOrder: setOrderId }), [theme, toast]);
  const closeOrder = useCallback(() => setOrderId(null), []);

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
      {orderId && <OrderPanel key={orderId} orderId={orderId} onClose={closeOrder} />}
      <Toasts toasts={toasts} />
    </AdminContext.Provider>
  );
}
