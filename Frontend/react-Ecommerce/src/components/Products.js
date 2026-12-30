import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { FaSlidersH, FaTimes } from 'react-icons/fa';
import { CATEGORIES, PAGE_SIZE, SORTS, filterProducts, formatPrice, readFilters, sortProducts, subcategories } from '../app/catalog';
import { useCatalog } from '../app/useCatalog';
import { useQuickAdd } from '../app/useQuickAdd';
import { fetchProducts } from '../features/productSlice';
import Photo, { CATEGORY_PHOTOS } from './HomeComponents/Photo';
import Dialog from './StoreComponents/Dialog';
import Filters from './StoreComponents/Filters';
import ProductCard, { ProductCardSkeleton } from './StoreComponents/ProductCard';
import '../style/store.css';
import '../style/shop.css';

const FILTER_KEYS = ['q', 'category', 'sub', 'seller', 'min', 'max', 'rating', 'stock'];

function activeChips(filters, names) {
  const chips = [];
  if (filters.q) chips.push([`"${filters.q}"`, { q: '' }]);
  if (filters.category) chips.push([filters.category, { category: '', sub: [] }]);
  filters.subs.forEach((sub) => chips.push([sub, { sub: filters.subs.filter((s) => s !== sub) }]));
  if (filters.min !== null || filters.max !== null) {
    const from = filters.min !== null && formatPrice(filters.min);
    const to = filters.max !== null && formatPrice(filters.max);
    chips.push([from && to ? `${from} to ${to}` : from ? `${from} and up` : `Up to ${to}`, { min: '', max: '' }]);
  }
  if (filters.rating) chips.push([`${filters.rating} stars and up`, { rating: '' }]);
  if (filters.inStock) chips.push(['In stock', { stock: '' }]);
  filters.sellers.forEach((email) =>
    chips.push([names[email] || email, { seller: filters.sellers.filter((s) => s !== email) }])
  );
  return chips;
}

// The page title on purple, with the category's photo and links to go one level deeper
function PageHead({ heading, count, loading, filters, subs, update }) {
  const [name, at] = filters.q || filters.sellers.length ? [] : CATEGORY_PHOTOS[filters.category] || ['clothing-rail', '60% 40%'];
  const choices = filters.category ? subs[filters.category] || [] : CATEGORIES;
  const isOn = (choice) => (filters.category ? filters.subs.length === 1 && filters.subs[0] === choice : false);
  const all = filters.category ? { sub: [] } : { category: '', sub: [] };
  return (
    <header className={`shop-head on-dark ${name ? '' : 'is-plain'}`}>
      <div className="shop-head-text">
        <h1>{heading}</h1>
        <p role="status">{loading ? 'Loading products' : `${count} ${count === 1 ? 'product' : 'products'}`}</p>
        <div className="shop-tabs">
          <button type="button" aria-pressed={filters.category ? filters.subs.length === 0 : true} onClick={() => update(all)}>All</button>
          {choices.map((choice) => (
            <button key={choice} type="button" aria-pressed={isOn(choice)} onClick={() => update(filters.category ? { sub: [choice] } : { category: choice, sub: [] })}>{choice}</button>
          ))}
        </div>
      </div>
      {name && <Photo key={name} name={name} at={at} eager className="store-fade" />}
    </header>
  );
}

function Pagination({ page, pages, onChange }) {
  const button = 'h-12 min-w-12 rounded-[3px] border-2 px-4 font-semibold disabled:cursor-default disabled:opacity-40';
  const plain = 'border-ink hover:enabled:bg-ink hover:enabled:text-white';
  // First, last, and the pages around the current one
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1
  );
  return (
    <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className={`${button} ${plain}`}>Previous</button>
      {shown.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - shown[i - 1] > 1 && <span aria-hidden="true">…</span>}
          <button
            type="button"
            aria-label={`Page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => onChange(n)}
            className={`${button} ${n === page ? 'border-tape bg-tape' : plain}`}
          >
            {n}
          </button>
        </span>
      ))}
      <button type="button" disabled={page === pages} onClick={() => onChange(page + 1)} className={`${button} ${plain}`}>Next</button>
    </nav>
  );
}

export default function Products({ openAccount, showToast }) {
  const dispatch = useDispatch();
  const navigationType = useNavigationType();
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { products, ratings, names, loading, failed } = useCatalog();
  const { add, adding } = useQuickAdd({ openAccount, showToast });
  const subs = useMemo(() => subcategories(products), [products]);

  const filters = useMemo(() => readFilters(params), [params]);
  const lookups = useMemo(() => ({ ratings, names }), [ratings, names]);
  const results = useMemo(
    () => sortProducts(filterProducts(products, filters, lookups), filters.sort, ratings),
    [products, filters, lookups, ratings]
  );

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(filters.page, pages);
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const chips = activeChips(filters, names);

  useEffect(() => {
    document.title = 'VibeMart - Products';
  }, []);

  // New page or new filters start at the top; Back keeps the browser's own scroll position
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [params, navigationType]);

  // Writes changes to the URL. Anything except a page change goes back to page 1.
  const update = (changes) => {
    const next = new URLSearchParams(params);
    if (!('page' in changes)) next.delete('page');
    Object.entries(changes).forEach(([key, value]) => {
      next.delete(key);
      [value].flat().forEach((item) => {
        if (item !== '' && item !== null) next.append(key, item);
      });
    });
    setParams(next);
  };

  const clearAll = () => update(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])));

  const heading = filters.q
    ? `Results for "${filters.q}"`
    : filters.category || (filters.sellers.length === 1 && names[filters.sellers[0]]) || 'All products';
  const filterPanel = <Filters products={products} filters={filters} lookups={lookups} onChange={update} />;

  if (failed) {
    return (
      <main className="store store-page mx-auto min-h-screen w-[min(1280px,100%-36px)]">
        <div role="alert" className="py-20">
          <h1 className="text-6xl">Products didn't load</h1>
          <p className="mt-4 text-lg">The shop can't reach the server right now. Check your connection and try again.</p>
          <button type="button" onClick={() => dispatch(fetchProducts())} className="tape-button mt-6">
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="store shop-page">
      <PageHead heading={heading} count={results.length} loading={loading} filters={filters} subs={subs} update={update} />
      <div className="shop-body">
        <aside aria-label="Filters" className="hidden lg:block">
          {loading ? <div className="store-skeleton h-96 rounded" /> : filterPanel}
        </aside>

        <section aria-busy={loading}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex w-full items-center gap-3 sm:ml-auto sm:w-auto lg:order-last">
              <button type="button" onClick={() => setDrawerOpen(true)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[3px] border-2 border-ink px-4 font-semibold sm:flex-none lg:hidden">
                <FaSlidersH aria-hidden="true" /> Filters{chips.length > 0 && ` (${chips.length})`}
              </button>
              <label className="flex flex-1 items-center gap-3 font-semibold sm:flex-none">
                <span className="sr-only whitespace-nowrap sm:not-sr-only sm:whitespace-nowrap">Sort by</span>
                <select value={filters.sort} onChange={(event) => update({ sort: event.target.value })} className="h-12 w-full rounded-[3px] border-2 border-ink py-0 pl-3 pr-9 focus:border-brand focus:ring-4 focus:ring-tape">
                  {Object.entries(SORTS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
          {chips.length > 0 && (
            <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-center gap-2">
              {chips.map(([label, change]) => (
                <button key={label} type="button" aria-label={`Remove filter: ${label}`} onClick={() => update(change)} className="store-chip flex min-h-10 items-center gap-2 rounded-[3px] bg-brand px-3 text-[15px] font-semibold text-white hover:bg-ink">
                  {label} <FaTimes aria-hidden="true" className="text-xs" />
                </button>
              ))}
              <button type="button" onClick={clearAll} className="min-h-10 px-2 text-[15px] font-semibold underline underline-offset-4">Clear all</button>
            </div>
          )}
          </div>

          {loading ? (
            <div className="shop-grid">
              {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : visible.length > 0 ? (
            <ul className="shop-grid">
              {visible.map((product, index) => (
                <li key={product.id} className={index === 0 && visible.length > 4 ? 'is-first' : ''}>
                  <ProductCard product={product} rating={ratings[product.id]} seller={names[product.sellerEmail]} onAdd={add} adding={adding === product.id} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-16">
              <h2 className="text-5xl">{chips.length ? 'No products match these filters' : 'There are no products yet'}</h2>
              {chips.length > 0 && (
                <>
                  <p className="mt-3 text-lg">Remove a filter above, or start again.</p>
                  <button type="button" onClick={clearAll} className="tape-button mt-6">
                    Clear all filters
                  </button>
                </>
              )}
            </div>
          )}

          {pages > 1 && <Pagination page={page} pages={pages} onChange={(n) => update({ page: n === 1 ? '' : n })} />}
        </section>
      </div>

      <Dialog open={drawerOpen} onClose={() => setDrawerOpen(false)} label="Filters" className="store-drawer bg-white">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between bg-tape py-3 pl-5 pr-3">
            <h2 className="pt-1 text-4xl">Filters</h2>
            <button type="button" aria-label="Close filters" onClick={() => setDrawerOpen(false)} className="p-3"><FaTimes /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
          <div className="border-t border-neutral-200 p-4">
            <button type="button" onClick={() => setDrawerOpen(false)} className="box-button w-full">
              Show {results.length} {results.length === 1 ? 'product' : 'products'}
            </button>
          </div>
        </div>
      </Dialog>
    </main>
  );
}
