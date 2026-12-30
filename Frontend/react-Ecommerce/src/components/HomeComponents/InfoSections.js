import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { filterProducts, productsUrl, readFilters } from '../../app/catalog';

const QUICK = ['Laptops', 'Shoes', 'Consoles', 'Kids', 'Wearables', 'Kitchen', 'Cameras'];

export function SearchSection({ products }) {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const quick = QUICK.map((sub) => products.find((product) => product.subCategory === sub)).filter(Boolean);

  const search = (event) => {
    event.preventDefault();
    navigate(text.trim() ? `/products?q=${encodeURIComponent(text.trim())}` : '/products');
  };

  return (
    <section className="lp-search on-dark">
      <div className="lp-wrap">
        <h2>What are you looking for?</h2>
        <form role="search" onSubmit={search}>
          <input type="search" aria-label="Search all products" placeholder="Search by name, category or shop" value={text} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className="tape-button">Search</button>
        </form>
        <ul>
          {quick.map(({ category, subCategory }) => <li key={subCategory}><Link to={productsUrl({ category, sub: subCategory })}>{subCategory}</Link></li>)}
        </ul>
      </div>
    </section>
  );
}

const PRICES = [
  { word: 'Under', price: '$10', query: 'max=10' },
  { word: 'Under', price: '$50', query: 'max=50' },
  { word: 'Under', price: '$150', query: 'max=150' },
  { word: 'Over', price: '$150', query: 'min=150' },
];

export function PriceSection({ products, ratings, names }) {
  const count = (query) => filterProducts(products, readFilters(new URLSearchParams(query)), { ratings, names }).length;
  return (
    <section className="lp-prices">
      <div className="lp-wrap">
        <h2 className="lp-h2">Shop by price</h2>
        <div>
          {PRICES.map(({ word, price, query }) => {
            const found = count(query);
            return (
              <Link key={query} to={`/products?${query}`}>
                <b>{word}</b>
                <strong className="display">{price}</strong>
                {products.length > 0 && `${found} ${found === 1 ? 'product' : 'products'}`}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ShopsSection({ products, names }) {
  const shops = [...new Set(products.map((product) => product.sellerEmail))].filter((email) => names[email]);
  if (shops.length < 2) return null;
  return (
    <section className="lp-section lp-wrap lp-shops">
      <h2 className="lp-h2">{shops.length} shops, one cart</h2>
      <ul>
        {shops.map((email) => <li key={email}><Link to={`/products?seller=${encodeURIComponent(email)}`} className="display">{names[email]}</Link></li>)}
      </ul>
    </section>
  );
}

export function WhySection() {
  return (
    <section className="lp-section lp-wrap">
      <h2 className="lp-h2">Why shop with us</h2>
      <div className="lp-why">
        <div><h3 className="display">Free shipping from $16.67</h3><p>Tax counts towards it. For smaller orders, shipping is a flat $1.67.</p></div>
        <div><h3 className="display">14 days to return</h3><p>Send back any unused item in its original packaging within 14 days of delivery.</p></div>
        <div><h3 className="display">Secure payment</h3><p>Stripe handles your payment. Your card details are never stored on our servers.</p></div>
      </div>
    </section>
  );
}

const STEPS = [
  ['Confirmed', 'Your payment went through.'],
  ['Being prepared', 'Your products are being packed.'],
  ['Shipped', 'Your parcel is on its way.'],
  ['Delivered', 'Your parcel has arrived.'],
];

// The tape rolls out once, when the steps come into view
export function OrderSteps() {
  const list = useRef(null);
  const [rolled, setRolled] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setRolled(true);
      observer.disconnect();
    }, { threshold: 0.5 });
    observer.observe(list.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="lp-steps on-dark">
      <div className="lp-wrap">
        <div className="lp-top">
          <h2 className="lp-h2">Follow your order</h2>
          <p>Every order has its own page, so you always know where it is.</p>
        </div>
        <ol ref={list} className={rolled ? 'is-rolled' : ''}>
          {STEPS.map(([title, text]) => <li key={title}><h3 className="display">{title}</h3><p>{text}</p></li>)}
        </ol>
        <Link to="/orders" className="tape-button">See your orders</Link>
      </div>
    </section>
  );
}

const QUESTIONS = [
  ['How do I pay?', 'By card. Stripe takes the payment, and you see the full total before you pay.'],
  ['Is tax included in the price?', 'No. 8% tax is added in your cart, before you pay.'],
  ['Can I pay later?', 'Yes. If you leave before paying, the order is saved in your orders and you can pay from there.'],
  ['Can I cancel an order?', 'Yes, as long as you have not paid for it. Open the order and choose cancel.'],
  ['Where do I see my order?', 'Open your orders from the profile menu. The page shows the current step.'],
  ['I forgot my password', 'Choose "Forgot your password?" when you log in. The link we send works once and expires after 15 minutes.'],
];

export function QuestionSection() {
  return (
    <section className="lp-section lp-wrap">
      <h2 className="lp-h2">Questions people ask</h2>
      <dl className="lp-questions">
        {QUESTIONS.map(([question, answer]) => <div key={question}><dt className="display">{question}</dt><dd>{answer}</dd></div>)}
      </dl>
    </section>
  );
}

export function AccountSection({ openAccount }) {
  const isLogin = useSelector((state) => state.users.isAuthenticated);
  return (
    <section className="lp-account">
      <div className="lp-wrap">
        <h2>Your next order starts here</h2>
        <div>
          <p>{isLogin ? 'Your address and orders are saved, so you can start with the products.' : 'Create an account to save your address, follow your orders and write reviews.'}</p>
          {isLogin ? (
            <div className="lp-account-buttons">
              <Link to="/products" className="box-button">Shop all products</Link>
              <Link to="/orders" className="lp-link">See your orders</Link>
            </div>
          ) : (
            <div className="lp-account-buttons">
              <button type="button" onClick={() => openAccount('signup')} className="box-button">Create an account</button>
              <button type="button" onClick={() => openAccount('login')} className="lp-link">Log in</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
