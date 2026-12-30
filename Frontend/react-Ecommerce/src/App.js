import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Home from './components/Home';
import Products from './components/Products';
import './App.css';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AccountModal from './components/forms/AccountModal';
import Toast from './components/Toast';
import { useEffect, useState } from 'react';
import ProductDetailPage from './components/ProductComponents/ProductDetail';
import CartPage from './components/CartComponents/Cart';
import OrderHistoryPage from './components/OrderComponent/OrderHistoryPage';
import OrderDetailPage from './components/OrderComponent/OrderDetailPage';
import AdminDashboard from './components/AdminComponents/AdminDashboard';
import { useSelector } from 'react-redux';
import { useDispatch } from 'react-redux';
import { fetchProducts } from './features/productSlice'
import { restoreSession } from './features/userSlice';
import { fetchCartByUserEmail } from './features/cartSlice';
import { fetchUserNotifications } from './features/notificationSlice';

// Create a wrapper component to handle conditional rendering
function AppContent() {
  const [account, setAccount] = useState(null); // the open account form, see AccountModal
  const openAccount = (form, options) => setAccount({ form, ...options });
  const isLogin = useSelector(store => store.users.isAuthenticated);
  const logInEmail = useSelector(store => store.users.logInEmail);
  const [toast, setToast] = useState({
    isVisible: false,
    message: '',
    type: 'success',
  });
  const [adminLogin, setAdminLogin] = useState(false);

  const location = useLocation(); // Get the current route
  const isAdminDashboard = location.pathname === '/adminDashboard'; // Check if the route is /adminDashboard

  const showToast = (message, type = 'success') => {
    setToast({
      isVisible: true,
      message,
      type,
    });
  };

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // The link in the reset email opens /reset-password#token=...
  useEffect(() => {
    if (location.pathname !== '/reset-password') return;
    const token = new URLSearchParams(location.hash.slice(1)).get('token');
    setAccount(token ? { form: 'reset', token } : { form: 'forgot' });
    navigate('/products', { replace: true }); // also takes the token out of the address bar
  }, [location, navigate]);

  // Restore the login after a refresh
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  // Load the shopper's saved data after login or refresh
  useEffect(() => {
    if (!logInEmail) return;
    dispatch(fetchCartByUserEmail(logInEmail));
    dispatch(fetchUserNotifications(logInEmail));
  }, [dispatch, logInEmail]);

  const status = useSelector(store => store.products?.status || 'idle');
  useEffect(() => {
    // Only fetch if we haven't loaded products yet or if status is idle
    if (status === 'idle') {
      dispatch(fetchProducts());
      console.log("Products Fetched")
    }
  }, [dispatch, status]);
  

  const hideToast = () => {
    setToast((prev) => ({
      ...prev,
      isVisible: false,
    }));
  };

  const favicon = document.getElementById('favicon');
  if (favicon) {
    favicon.href = '/VibeMart3.png';
  }

  return (
    <div>
      {/* Conditionally render Navbar */}
      {!isAdminDashboard && (
        <Navbar
          openAccount={openAccount}
          isLogin={isLogin}
          showToast={showToast}
        />
      )}

      <Routes>
        <Route path="/" element={<Home openAccount={openAccount} />} />
        <Route path="/products" element={<Products openAccount={openAccount} showToast={showToast} />} />
        <Route path="/reset-password" element={null} />
        <Route path="/product/:id" element={<ProductDetailPage openAccount={openAccount} showToast={showToast} />} />
        <Route path="/cart" element={<CartPage openAccount={openAccount} showToast={showToast} />} />
        <Route path="/orders" element={<OrderHistoryPage openAccount={openAccount} showToast={showToast} />} />
        <Route path="/orders/:orderId" element={<OrderDetailPage openAccount={openAccount} showToast={showToast} />} />
        <Route path="/adminDashboard" element={<AdminDashboard setAdminLogin={setAdminLogin} adminLogin={adminLogin} />} />
      </Routes>

      {/* Conditionally render Footer */}
      {!isAdminDashboard && <Footer openAccount={openAccount} isLogin={isLogin} />}

      <AccountModal account={account} setAccount={setAccount} showToast={showToast} setAdminLogin={setAdminLogin} />

      {/* Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;