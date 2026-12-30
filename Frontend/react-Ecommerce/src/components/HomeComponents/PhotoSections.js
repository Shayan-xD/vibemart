import { useState } from 'react';
import { Link } from 'react-router-dom';
import { productsUrl } from '../../app/catalog';
import Photo from './Photo';

const FEATURED = [
  { label: 'Consoles', category: 'Gaming', sub: 'Consoles', photo: 'console-wide', at: '72% 50%', size: 'is-big' },
  { label: 'Kids', category: 'Clothing', sub: 'Kids', photo: 'kids', at: '50% 40%', size: 'is-tall' },
  { label: 'Wearables', category: 'Electronics', sub: 'Wearables', photo: 'watch', at: '45% 30%' },
  { label: 'Gaming', category: 'Gaming', photo: 'headphones', at: '50% 40%' },
  { label: 'Sports', category: 'Sports', photo: 'training', at: '50% 62%', size: 'is-wide' },
  { label: 'Electronics', category: 'Electronics', photo: 'tv', at: '50% 78%' },
  { label: 'Kitchen', category: 'Home', sub: 'Kitchen', photo: 'kitchen-jars', at: '50% 60%' },
];

export function FeaturedSection() {
  return (
    <section className="lp-section lp-wrap">
      <div className="lp-top">
        <h2 className="lp-h2">Featured</h2>
        <Link to="/products" className="lp-link">See all products</Link>
      </div>
      <div className="lp-mosaic">
        {FEATURED.map(({ label, category, sub, photo, at, size = '' }) => (
          <Link key={label} to={productsUrl({ category, sub })} className={size}>
            <Photo name={photo} at={at} />
            <span className="display">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function LatestSection() {
  return (
    <section className="lp-latest">
      <Photo name="clothing-rail" at="50% 40%" />
      <div>
        <h2>Discover our latest collection</h2>
        <p>Whether you are upgrading your space or refreshing your style, start with what has just arrived.</p>
        <Link to="/products?sort=newest" className="box-button">Shop the newest</Link>
      </div>
    </section>
  );
}

const FAMILY = [
  { sub: 'Men', photo: 'men', at: '60% 30%', ratio: '4 / 5' },
  { sub: 'Women', photo: 'women', at: '50% 50%', ratio: '4 / 5' },
  { sub: 'Kids', photo: 'kids', at: '50% 40%', ratio: '3 / 4.6' },
  { sub: 'Shoes', photo: 'shoes', at: '60% 60%', ratio: '1' },
];

export function FamilySection() {
  return (
    <section className="lp-section lp-wrap">
      <div className="lp-top">
        <h2 className="lp-h2">Dress the whole family</h2>
        <Link to={productsUrl({ category: 'Clothing' })} className="lp-link">See all clothing</Link>
      </div>
      <div className="lp-family">
        {FAMILY.map(({ sub, photo, at, ratio }) => (
          <Link key={sub} to={productsUrl({ category: 'Clothing', sub })}>
            <span className="lp-crop" style={{ aspectRatio: ratio }}><Photo name={photo} at={at} /></span>
            <span className="display">{sub}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const DESK = [
  { sub: 'Laptops', left: 49.5, top: 54 },
  { sub: 'Tablets', left: 11.2, top: 60.7 },
  { sub: 'Mobiles', left: 31, top: 63 },
  { sub: 'Wearables', left: 67, top: 54.5 },
];

export function DeskSection() {
  return (
    <section className="lp-desk">
      <div className="lp-desk-photo">
        <Photo name="desk" />
        {DESK.map(({ sub, left, top }) => (
          <Link key={sub} to={productsUrl({ category: 'Electronics', sub })} aria-label={sub} className="lp-spot" style={{ left: `${left}%`, top: `${top}%` }}>
            <i aria-hidden="true" />
            <span className="display">{sub}</span>
          </Link>
        ))}
      </div>
      <div className="lp-desk-text">
        <h2>Set up your desk</h2>
        <p>Pick a spot on the photo to see that part of the shop.</p>
      </div>
      {/* On phones the spots are too close together for names */}
      <ul>
        {DESK.map(({ sub }) => <li key={sub}><Link to={productsUrl({ category: 'Electronics', sub })} className="display">{sub}</Link></li>)}
      </ul>
    </section>
  );
}

export function HomewareSection() {
  return (
    <section className="lp-section lp-wrap lp-homeware">
      <Link to={productsUrl({ category: 'Home', sub: 'Kitchen' })} className="lp-homeware-photo is-big">
        <Photo name="kitchen" at="60% 50%" /><span className="display">Kitchen</span>
      </Link>
      <div>
        <h2>Make yourself at home</h2>
        <p>Warm light for the living room and a tidier kitchen sink.</p>
        <Link to={productsUrl({ category: 'Home' })} className="box-button">Shop home</Link>
      </div>
      <Link to={productsUrl({ category: 'Home', sub: 'Decor' })} className="lp-homeware-photo">
        <Photo name="lamp" at="50% 40%" /><span className="display">Decor</span>
      </Link>
    </section>
  );
}

const GAMING = [
  { sub: 'Consoles', photo: 'console', at: '40% 50%' },
  { sub: 'Controllers', photo: 'controller', at: '50% 60%' },
  { sub: 'Accessories', photo: 'vr-headset', at: '50% 50%' },
];

export function GamingSection() {
  const [active, setActive] = useState(0);
  return (
    <section className="lp-gaming on-dark">
      <div className="lp-gaming-text">
        <div>
          <h2 className="lp-h2">Your next game night</h2>
          <p>Start with the console, then add a second controller.</p>
        </div>
        <ul>
          {GAMING.map(({ sub }, index) => (
            <li key={sub}>
              <Link to={productsUrl({ category: 'Gaming', sub })} onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} className={`display ${index === active ? 'is-on' : ''}`}>{sub}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="lp-gaming-photos">
        {GAMING.map(({ sub, photo, at }, index) => <Photo key={sub} name={photo} at={at} className={index === active ? 'is-on' : ''} />)}
      </div>
    </section>
  );
}

export function SportsSection() {
  return (
    <section className="lp-sports">
      <Photo name="training" />
      <div className="lp-wrap">
        <h2>Keep moving</h2>
        <ul>
          {['Footwear', 'Wearables', 'Accessories'].map((sub) => (
            <li key={sub}><Link to={productsUrl({ category: 'Sports', sub })} className="lp-link">{sub}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
