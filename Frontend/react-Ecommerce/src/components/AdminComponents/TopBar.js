import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { isPaid, orderNumber } from '../../app/orders';
import { useCustomers } from '../../app/customers';
import { clock, money, plural, shortDate, stockLevel } from '../../app/adminStats';
import { useAdmin } from './context';
import { icons } from './icons';
import { Avatar, Photo } from './parts';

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
  const products = useSelector((state) => state.products.productList);
  const customers = useCustomers();
  const { open } = useAdmin();
  const { box, open: isOpen, setOpen } = useMenu();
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
  const has = (...parts) => parts.join(' ').toLowerCase().includes(words);
  const groups = words ? [
    ['Orders', 'order', orders.filter((order) => has(order.orderId, order.userEmail)).slice(0, 4)
      .map((order) => [order.orderId, orderNumber(order.orderId), `${order.userEmail}, ${money(order.totalAmount)}`, <span className="adm-avatar">{icons.orders}</span>])],
    ['Products', 'product', products.filter((product) => has(product.name, product.category)).slice(0, 4)
      .map((product) => [product.id, product.name, `${money(product.price)}, ${product.stockQuantity} in stock`, <Photo src={product.image} />])],
    ['Customers', 'customer', customers.filter((customer) => has(customer.name, customer.email, customer.city)).slice(0, 3)
      .map((customer) => [customer.id, customer.name || customer.email, `${customer.email}, ${plural(customer.orders.length, 'order')}`, <Avatar name={customer.name || customer.email} />])],
  ].filter(([, , found]) => found.length) : [];
  const pick = (kind, id) => {
    setOpen(false);
    setText('');
    open(kind, id);
  };

  return (
    <div ref={box} className="adm-search" onKeyDown={moveFocus}>
      {icons.search}
      <input
        ref={input}
        type="search"
        className="adm-input"
        placeholder="Search"
        aria-label="Search orders, products and customers"
        autoComplete="off"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(event) => { setText(event.target.value); setOpen(true); }}
      />
      <kbd>Ctrl K</kbd>
      {isOpen && words && (
        <div className="adm-pop" style={{ left: 0, transformOrigin: 'top left' }}>
          {!groups.length && <h3>Nothing found</h3>}
          {groups.map(([title, kind, found]) => [
            <h3 key={title}>{title}</h3>,
            ...found.map(([id, name, details, picture]) => (
              <button key={kind + id} type="button" className="adm-item" onClick={() => pick(kind, id)}>{picture}<span><b>{name}</b><small>{details}</small></span></button>
            )),
          ])}
        </div>
      )}
    </div>
  );
}

function Alerts() {
  const orders = useSelector((state) => state.orders.allOrders);
  const products = useSelector((state) => state.products.productList);
  const { open: openPanel } = useAdmin();
  const { box, open, setOpen } = useMenu();
  const [read, setRead] = useState(loadRead);

  const orderAlerts = orders
    .filter((order) => ['confirmed', 'pending'].includes(order.status))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((order) => {
      const paid = isPaid(order);
      return {
        key: `${order.orderId}:${order.status}`, kind: 'order', id: order.orderId, icon: paid ? 'checkCircle' : 'clock',
        title: `Order ${orderNumber(order.orderId)} ${paid ? 'is paid' : "isn't paid yet"}`,
        details: `${money(order.totalAmount)}, ${shortDate(order.createdAt)}, ${clock(order.createdAt)}`,
      };
    });
  const stockAlerts = products
    .filter((product) => stockLevel(product) !== 'in')
    .map((product) => ({
      key: `stock-${product.id}:${stockLevel(product)}`, kind: 'product', id: product.id, icon: 'products',
      title: `${product.name} is ${product.stockQuantity < 1 ? 'sold out' : 'low in stock'}`,
      details: product.stockQuantity < 1 ? 'Shoppers can\'t buy it now' : `${product.stockQuantity} left`,
    }));
  const alerts = [...stockAlerts, ...orderAlerts];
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
            {alerts.length === 0 && <p className="adm-soft" style={{ padding: 12 }}>Nothing needs your attention.</p>}
            {alerts.map(({ key, kind, id, icon, title, details }) => (
              <button key={key} type="button" className={`adm-item ${read.includes(key) ? '' : 'is-unread'}`} onClick={() => { markRead([key]); setOpen(false); openPanel(kind, id); }}>
                <span className="adm-avatar">{icons[icon]}</span>
                <span><b>{title}</b><small>{details}</small></span>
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
