import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { FaSlidersH, FaTimes } from 'react-icons/fa';
import { PAGE_SIZE, SORTS, filterProducts, formatPrice, readFilters, sortProducts } from '../app/catalog';
import { useCatalog } from '../app/useCatalog';
import { fetchProducts } from '../features/productSlice';
import Dialog from './StoreComponents/Dialog';
import Filters from './StoreComponents/Filters';
import ProductCard, { ProductCardSkeleton } from './StoreComponents/ProductCard';
import '../style/store.css';

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6';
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

function Pagination({ page, pages, onChange }) {
  const button = 'h-10 min-w-10 rounded border px-3 text-sm disabled:cursor-default disabled:opacity-40';
  const plain = 'border-neutral-300 hover:enabled:bg-neutral-100';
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
            className={`${button} ${n === page ? 'border-brand bg-brand text-white' : plain}`}
          >
            {n}
          </button>
        </span>
      ))}
      <button type="button" disabled={page === pages} onClick={() => onChange(page + 1)} className={`${button} ${plain}`}>Next</button>
    </nav>
  );
}

export default function Products() {
  const dispatch = useDispatch();
  const navigationType = useNavigationType();
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { products, ratings, names, loading, failed } = useCatalog();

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

  const heading = filters.q ? `Results for "${filters.q}"` : filters.category || 'All products';
  const filterPanel = <Filters products={products} filters={filters} lookups={lookups} onChange={update} />;

  if (failed) {
    return (
      <main className="store store-page mx-auto min-h-screen max-w-[1400px] px-4 lg:px-8">
        <div role="alert" className="py-20">
          <h1 className="text-2xl font-medium">Products didn't load</h1>
          <p className="mt-2 text-neutral-600">The shop can't reach the server right now. Check your connection and try again.</p>
          <button type="button" onClick={() => dispatch(fetchProducts())} className="mt-6 h-11 rounded bg-brand px-6 font-medium text-white hover:bg-brand-dark">
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="store store-page mx-auto min-h-screen max-w-[1400px] px-4 pb-20 lg:px-8">
      <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-10">
        <aside aria-label="Filters" className="hidden pt-1 lg:block">
          {loading ? <div className="store-skeleton h-96 rounded" /> : filterPanel}
        </aside>

        <section aria-busy={loading}>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-neutral-200 pb-4">
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-medium leading-tight">{heading}</h1>
              <p role="status" className="mt-1 text-sm text-neutral-600">
                {loading ? 'Loading products' : `${results.length} ${results.length === 1 ? 'product' : 'products'}`}
              </p>
            </div>
            <div className="flex w-full items-center gap-3 sm:w-auto">
              <button type="button" onClick={() => setDrawerOpen(true)} className="flex h-10 flex-1 items-center justify-center gap-2 rounded border border-neutral-400 px-4 text-sm sm:flex-none lg:hidden">
                <FaSlidersH aria-hidden="true" /> Filters{chips.length > 0 && ` (${chips.length})`}
              </button>
              <label className="flex flex-1 items-center gap-2 text-sm text-neutral-600 sm:flex-none">
                <span className="sr-only whitespace-nowrap sm:not-sr-only sm:whitespace-nowrap">Sort by</span>
                <select value={filters.sort} onChange={(event) => update({ sort: event.target.value })} className="h-10 w-full rounded border-neutral-400 py-0 pl-3 pr-9 text-sm text-neutral-900 focus:border-brand focus:ring-brand">
                  {Object.entries(SORTS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map(([label, change]) => (
                <button key={label} type="button" aria-label={`Remove filter: ${label}`} onClick={() => update(change)} className="store-chip flex min-h-8 items-center gap-2 rounded border border-brand/40 bg-brand-tint px-2.5 text-sm text-brand hover:border-brand">
                  {label} <FaTimes aria-hidden="true" className="text-xs" />
                </button>
              ))}
              <button type="button" onClick={clearAll} className="min-h-8 px-2 text-sm underline hover:text-brand">Clear all</button>
            </div>
          )}

          {loading ? (
            <div className={`mt-6 ${GRID}`}>
              {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : visible.length > 0 ? (
            <ul className={`mt-6 ${GRID}`}>
              {visible.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} rating={ratings[product.id]} seller={names[product.sellerEmail]} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-16">
              <h2 className="text-lg font-medium">{chips.length ? 'No products match these filters' : 'There are no products yet'}</h2>
              {chips.length > 0 && (
                <>
                  <p className="mt-1 text-neutral-600">Remove a filter above, or start again.</p>
                  <button type="button" onClick={clearAll} className="mt-5 h-11 rounded bg-brand px-6 font-medium text-white hover:bg-brand-dark">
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
          <div className="flex items-center justify-between border-b border-neutral-200 py-3 pl-5 pr-3">
            <h2 className="text-lg font-medium">Filters</h2>
            <button type="button" aria-label="Close filters" onClick={() => setDrawerOpen(false)} className="p-3"><FaTimes /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
          <div className="border-t border-neutral-200 p-4">
            <button type="button" onClick={() => setDrawerOpen(false)} className="h-11 w-full rounded bg-brand font-medium text-white">
              Show {results.length} {results.length === 1 ? 'product' : 'products'}
            </button>
          </div>
        </div>
      </Dialog>
    </main>
  );
}
