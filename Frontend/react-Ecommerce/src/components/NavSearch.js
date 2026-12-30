import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';

// Product search. On the products page the query joins the filters in the URL as ?q=.
// From any other page it opens the products page.
export default function NavSearch({ onProductsPage }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = onProductsPage ? params.get('q') || '' : '';
  const [text, setText] = useState(query);

  useEffect(() => setText(query), [query]);

  const search = (value) => {
    if (value.trim() === query) return;
    if (!onProductsPage) {
      if (value.trim()) navigate(`/products?q=${encodeURIComponent(value.trim())}`);
      return;
    }
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value.trim()) next.set('q', value.trim());
    else next.delete('q');
    setParams(next);
  };

  return (
    <form
      role="search"
      className={`nav-search ${onProductsPage ? 'is-always' : ''}`}
      onSubmit={(event) => {
        event.preventDefault();
        search(text);
      }}
    >
      <input
        type="search"
        placeholder="Search products"
        aria-label="Search products"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (!event.target.value) search('');
        }}
      />
      <button type="submit" aria-label="Search"><FaSearch aria-hidden="true" /></button>
    </form>
  );
}
