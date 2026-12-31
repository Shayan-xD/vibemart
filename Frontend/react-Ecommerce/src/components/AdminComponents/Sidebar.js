import { useLayoutEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { icons } from './icons';

const GROUPS = [
  ['Shop', [['', 'Overview', 'overview'], ['orders', 'Orders', 'orders'], ['products', 'Products', 'products']]],
  ['People', [['customers', 'Customers', 'customers'], ['sellers', 'Sellers', 'sellers'], ['reviews', 'Reviews', 'reviews']]],
  ['Figures', [['reports', 'Reports', 'reports']]],
];

export default function Sidebar({ section, mini, onPick }) {
  const navigate = useNavigate();
  const waiting = useSelector((state) => state.orders.allOrders.filter((order) => order.status === 'confirmed').length);
  const nav = useRef(null);
  const [marker, setMarker] = useState(0);
  const [tip, setTip] = useState(null);

  useLayoutEffect(() => {
    const active = nav.current.querySelector('[aria-current]');
    if (active) setMarker(active.closest('li').offsetTop);
  }, [section]);

  const showTip = (event, text) => {
    if (!mini || window.innerWidth <= 900) return;
    const place = event.currentTarget.getBoundingClientRect();
    setTip({ text, left: place.right + 12, top: place.top + 7 });
  };

  return (
    <aside>
      <div className="adm-brand"><span><img src="/VibeMart-NavLogo.png" alt="VibeMart" /></span></div>
      <nav ref={nav} aria-label="Admin">
        <div className="adm-indicator" style={{ transform: `translateY(${marker}px)` }} />
        {GROUPS.map(([group, items]) => [
          <p key={group}>{group}</p>,
          <ul key={`${group}-list`}>
            {items.map(([path, text, icon]) => (
              <li key={path}>
                <button
                  type="button"
                  aria-label={path === 'orders' && waiting ? `${text}, ${waiting} to prepare` : text}
                  aria-current={path === section ? 'page' : undefined}
                  onClick={() => { setTip(null); onPick(); navigate(`/adminDashboard/${path}`); }}
                  onMouseEnter={(event) => showTip(event, text)}
                  onMouseLeave={() => setTip(null)}
                >
                  {icons[icon]}
                  <span>{text}</span>
                  {path === 'orders' && waiting > 0 && <em>{waiting}</em>}
                </button>
              </li>
            ))}
          </ul>,
        ])}
      </nav>
      {tip && <div className="adm-tip" style={{ left: tip.left, top: tip.top }}>{tip.text}</div>}
    </aside>
  );
}
