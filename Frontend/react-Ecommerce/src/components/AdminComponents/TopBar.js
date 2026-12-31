import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { isPaid, orderNumber } from '../../app/orders';
import { clock, money, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import { icons } from './icons';

const READ_KEY = 'vibemart.admin.read';
const loadRead = () => {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY)) || [];
  } catch {
    return [];
  }
};

// Closes an open menu with Escape or a click outside it
function useMenu() {
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => !box.current?.contains(event.target) && setOpen(false);
    const escape = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return { box, open, setOpen };
}

// Up and down keys move through the open menu
const moveFocus = (event) => {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  const items = [...event.currentTarget.querySelectorAll('.adm-item')];
  if (!items.length) return;
  event.preventDefault();
  const at = items.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
  items[(at + items.length) % items.length].focus();
};

function Search() {
  const orders = useSelector((state) => state.orders.allOrders);
  const { openOrder } = useAdmin();
  const { box, open, setOpen } = useMenu();
  const [text, setText] = useState('');
  const input = useRef(null);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        input.current.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const words = text.trim().toLowerCase().replace(/^#/, '');
  const found = words ? orders.filter((order) => `${order.orderId} ${order.userEmail}`.toLowerCase().includes(words)).slice(0, 6) : [];
  const pick = (orderId) => {
    setOpen(false);
    setText('');
    openOrder(orderId);
  };

  return (
    <div ref={box} className="adm-search" onKeyDown={moveFocus}>
      {icons.search}
      <input
        ref={input}
        type="search"
        className="adm-input"
        placeholder="Find an order"
        aria-label="Find an order by number or email"
        autoComplete="off"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(event) => { setText(event.target.value); setOpen(true); }}
      />
      <kbd>Ctrl K</kbd>
      {open && words && (
        <div className="adm-pop" style={{ left: 0, transformOrigin: 'top left' }}>
          <h3>{found.length ? 'Orders' : 'Nothing found'}</h3>
          {found.map((order) => (
            <button key={order.orderId} type="button" className="adm-item" onClick={() => pick(order.orderId)}>
              <span className="adm-avatar">{icons.orders}</span>
              <span><b>{orderNumber(order.orderId)}</b><small>{order.userEmail}, {money(order.totalAmount)}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Alerts() {
  const orders = useSelector((state) => state.orders.allOrders);
  const { openOrder } = useAdmin();
  const { box, open, setOpen } = useMenu();
  const [read, setRead] = useState(loadRead);

  const alerts = orders
    .filter((order) => ['confirmed', 'pending'].includes(order.status))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((order) => ({ key: `${order.orderId}:${order.status}`, order, paid: isPaid(order) }));
  const unread = alerts.filter((alert) => !read.includes(alert.key));
  const markRead = (keys) => {
    const next = [...new Set([...read, ...keys])].filter((key) => alerts.some((alert) => alert.key === key));
    setRead(next);
    localStorage.setItem(READ_KEY, JSON.stringify(next));
  };

  return (
    <div ref={box} className="adm-anchor" onKeyDown={open ? moveFocus : undefined}>
      <button type="button" className="adm-icon-button" aria-expanded={open} aria-label={`Notifications, ${unread.length} new`} onClick={() => setOpen(!open)}>
        {icons.bell}
        {unread.length > 0 && <span className="adm-count">{unread.length > 99 ? '99+' : unread.length}</span>}
      </button>
      {open && (
        <div className="adm-pop adm-alerts">
          <header>
            <h2>Notifications</h2>
            {unread.length > 0 && <button type="button" className="adm-button" style={{ height: 32 }} onClick={() => markRead(alerts.map((alert) => alert.key))}>Mark all as read</button>}
          </header>
          <div className="adm-scroll">
            {alerts.length === 0 && <p className="adm-soft" style={{ padding: 12 }}>No orders need your attention.</p>}
            {alerts.map(({ key, order, paid }) => (
              <button
                key={key}
                type="button"
                className={`adm-item ${read.includes(key) ? '' : 'is-unread'}`}
                onClick={() => { markRead([key]); setOpen(false); openOrder(order.orderId); }}
              >
                <span className="adm-avatar">{paid ? icons.checkCircle : icons.clock}</span>
                <span><b>Order {orderNumber(order.orderId)} {paid ? 'is paid' : "isn't paid yet"}</b><small>{money(order.totalAmount)}, {shortDate(order.createdAt)}, {clock(order.createdAt)}</small></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminMenu({ onLogout }) {
  const { box, open, setOpen } = useMenu();
  return (
    <div ref={box} className="adm-anchor" onKeyDown={open ? moveFocus : undefined}>
      <button type="button" className="adm-me" aria-expanded={open} aria-label="Admin menu" onClick={() => setOpen(!open)}>
        <span className="adm-avatar">A</span><b>Admin</b>{icons.chevronDown}
      </button>
      {open && (
        <div className="adm-pop" style={{ width: 210 }}>
          <Link to="/" className="adm-item">{icons.shop}<span>Open the shop</span></Link>
          <button type="button" className="adm-item" onClick={onLogout}>{icons.logout}<span>Log out</span></button>
        </div>
      )}
    </div>
  );
}

export const ThemeButton = ({ onClick }) => (
  <button type="button" className="adm-icon-button adm-theme" aria-label="Switch between light and dark" onClick={onClick}>{icons.moon}{icons.sun}</button>
);

export default function TopBar({ onMenu, onTheme, onLogout }) {
  return (
    <div className="adm-top">
      <button type="button" className="adm-icon-button" aria-label="Open or close the menu" onClick={onMenu}>{icons.menu}</button>
      <Search />
      <div className="adm-spacer" />
      <ThemeButton onClick={onTheme} />
      <Alerts />
      <AdminMenu onLogout={onLogout} />
    </div>
  );
}
