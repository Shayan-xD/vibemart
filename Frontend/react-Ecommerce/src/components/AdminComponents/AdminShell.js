import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { fetchAdminReviews, fetchCustomers } from '../../features/adminSlice';
import { fetchAllOrders } from '../../features/orderSlice';
import { fetchProducts } from '../../features/productSlice';
import { fetchSellers } from '../../features/sellerSlice';
import { usePolling } from '../../app/usePolling';
import { AdminContext } from './context';
import { Empty, Loading } from './parts';
import OrderPanel from './OrderPanel';
import Customers from './Customers';
import CustomerPanel from './CustomerPanel';
import Orders from './Orders';
import Overview from './Overview';
import ProductPanel from './ProductPanel';
import Products from './Products';
import Reports from './Reports';
import ReviewPanel from './ReviewPanel';
import Reviews from './Reviews';
import SellerPanel from './SellerPanel';
import Sellers from './Sellers';
import Sidebar from './Sidebar';
import Toasts from './Toasts';
import TopBar from './TopBar';

const PANELS = { order: OrderPanel, product: ProductPanel, seller: SellerPanel, customer: CustomerPanel, review: ReviewPanel };

// Each page with the data it can't do without
const PAGES = {
  '': [Overview, 'orders'],
  orders: [Orders, 'orders'],
  products: [Products, 'products'],
  customers: [Customers, 'orders', 'customers'],
  sellers: [Sellers, 'orders', 'sellers'],
  reviews: [Reviews, 'reviews'],
  reports: [Reports, 'orders', 'products'],
};

function useData() {
  const { allOrdersAt, allOrdersError } = useSelector((state) => state.orders);
  const { customersAt, customersError, reviewsAt, reviewsError } = useSelector((state) => state.admin);
  const products = useSelector((state) => state.products);
  const sellers = useSelector((state) => state.sellerList.status);
  return {
    orders: { ready: allOrdersAt, error: allOrdersError, load: fetchAllOrders },
    customers: { ready: customersAt, error: customersError, load: fetchCustomers },
    reviews: { ready: reviewsAt, error: reviewsError, load: fetchAdminReviews },
    products: { ready: products.lastFetch, error: products.status === 'failed' && 'The products did not load. Try again.', load: fetchProducts },
    sellers: { ready: sellers === 'succeeded', error: sellers === 'failed' && 'The sellers did not load. Try again.', load: fetchSellers },
  };
}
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
  const data = useData();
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
    if (section === '' || section === 'customers') dispatch(fetchCustomers());
    if (section === 'reviews') dispatch(fetchAdminReviews());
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

  if (!PAGES[section]) return <Navigate to="/adminDashboard" replace />;
  const [Page, ...needs] = PAGES[section];
  const missing = needs.map((name) => data[name]).filter((one) => !one.ready);
  const failed = missing.filter((one) => one.error);
  const outdated = needs.map((name) => data[name]).find((one) => one.ready && one.error);

  let content = <Page key={section} />;
  if (failed.length) {
    content = (
      <section className="adm-card">
        <Empty icon="alert" title="This page did not load">
          <p>{failed[0].error}</p>
          <button type="button" className="adm-button adm-main" style={{ marginTop: 16 }} onClick={() => failed.forEach((one) => dispatch(one.load()))}>Try again</button>
        </Empty>
      </section>
    );
  } else if (missing.length) {
    content = <Loading list={section !== '' && section !== 'reports'} />;
  }

  return (
    <AdminContext.Provider value={context}>
      <div className={`adm-app ${mini ? 'is-mini' : ''} ${menuOpen ? 'is-open' : ''}`}>
        <Sidebar section={section} mini={mini} onPick={() => setMenuOpen(false)} />
        <div className="adm-veil" onClick={() => setMenuOpen(false)} />
        <div>
          <TopBar onMenu={toggleMenu} onTheme={onTheme} onLogout={onLogout} />
          {outdated && <p className="adm-alert" role="alert" style={{ margin: '14px 28px 0' }}>{outdated.error} You are looking at older data.</p>}
          <main>{content}</main>
        </div>
      </div>
      {panel && <OpenPanel key={panel.join()} id={panel[1]} onClose={closePanel} />}
      <Toasts toasts={toasts} />
    </AdminContext.Provider>
  );
}
