import { useEffect, useRef, useState } from 'react';
import { adminApi, setAdminToken, useAdminToken } from '../../app/adminApi';
import AdminLogin from './AdminLogin';
import AdminShell from './AdminShell';
import '../../style/admin.css';

const THEME_KEY = 'vibemart.admin.theme';

export default function AdminPanel() {
  const token = useAdminToken();
  const root = useRef(null);
  const [theme, setTheme] = useState(() => (localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'));

  // Checks a saved login after a refresh. adminApi goes back to the login page if the server refuses it.
  useEffect(() => {
    if (token) adminApi.get('/admin/me').catch(() => {});
  }, [token]);

  const switchTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const element = root.current;
    element.classList.add('is-switching'); // colours fade for a moment
    setTimeout(() => element.classList.remove('is-switching'), 350);
    localStorage.setItem(THEME_KEY, next);
    setTheme(next);
  };

  return (
    <div ref={root} className="adm" data-theme={theme}>
      {token ? <AdminShell theme={theme} onTheme={switchTheme} onLogout={() => setAdminToken(null)} /> : <AdminLogin onTheme={switchTheme} />}
    </div>
  );
}
