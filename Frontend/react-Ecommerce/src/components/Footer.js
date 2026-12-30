import { Link } from 'react-router-dom';
import { CATEGORIES, productsUrl } from '../app/catalog';

const link = 'inline-block py-1.5 text-[#EDE0FF] hover:text-tape';

function Column({ title, children }) {
  return (
    <div>
      <h2 className="mb-3 text-[26px]">{title}</h2>
      <ul>{children}</ul>
    </div>
  );
}

export default function Footer({ openAccount, isLogin }) {
  return (
    <footer className="store">
      <div className="on-dark bg-ink text-white">
        <div className="mx-auto grid w-[min(1280px,100%-36px)] grid-cols-2 gap-10 pb-10 pt-14 md:grid-cols-[1.7fr_1fr_1fr_1fr] md:pb-14 md:pt-[72px]">
          <div className="col-span-2 md:col-span-1">
            <p className="display text-6xl">VibeMart</p>
            <p className="mt-4 max-w-[32ch] text-[#DCCBEF]">Clothing, electronics, gaming, home and sports in one store.</p>
          </div>
          <Column title="Shop">
            {CATEGORIES.map((category) => (
              <li key={category}><Link to={productsUrl({ category })} className={link}>{category}</Link></li>
            ))}
          </Column>
          <Column title="Your account">
            <li><Link to="/orders" className={link}>Orders</Link></li>
            <li><Link to="/cart" className={link}>Cart</Link></li>
            <li>
              <button type="button" onClick={() => openAccount(isLogin ? 'address' : 'login')} className={link}>
                {isLogin ? 'Shipping address' : 'Log in'}
              </button>
            </li>
          </Column>
          <Column title="Policies">
            {['Privacy', 'Terms', 'Shipping', 'Returns'].map((name) => (
              <li key={name}><Link to={`/#${name.toLowerCase()}`} className={link}>{name}</Link></li>
            ))}
          </Column>
        </div>
        <div className="mx-auto w-[min(1280px,100%-36px)] border-t border-white/20 pb-7 pt-5 text-[15px] text-[#DCCBEF]">
          © {new Date().getFullYear()} VibeMart. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
