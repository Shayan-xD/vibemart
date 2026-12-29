import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

// Product search. The query lives in the URL as ?q=, next to the filters.
export default function NavSearch() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [text, setText] = useState(query);

  useEffect(() => setText(query), [query]);

  const search = (value) => {
    if (value.trim() === query) return;
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value.trim()) next.set('q', value.trim());
    else next.delete('q');
    setParams(next);
  };

  return (
    <form
      role="search"
      className='search-bar'
      onSubmit={(event) => {
        event.preventDefault();
        search(text);
      }}
    >
      <input
        type="search"
        placeholder="Search"
        aria-label="Search products"
        className='navSearch'
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (!event.target.value) search('');
        }}
      />
      <button type="submit" className='navSearchButton'>Search</button>
    </form>
  );
}
