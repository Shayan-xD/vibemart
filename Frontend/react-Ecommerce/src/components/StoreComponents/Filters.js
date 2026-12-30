import { useId, useState } from 'react';
import { filterProducts } from '../../app/catalog';
import Stars from './Stars';

const countBy = (products, key) =>
  products.reduce((counts, product) => {
    if (product[key]) counts[product[key]] = (counts[product[key]] || 0) + 1;
    return counts;
  }, {});

function Group({ title, children }) {
  return (
    <fieldset className="border-t-2 border-ink/15 py-5 first:border-t-0 first:pt-0">
      <legend className="display float-left mb-3 w-full text-[26px]">{title}</legend>
      <div className="clear-both space-y-0.5">{children}</div>
    </fieldset>
  );
}

function Option({ type, name, checked, onChange, count, children }) {
  return (
    <label className={`flex min-h-9 cursor-pointer items-center gap-2.5 ${checked ? 'font-semibold' : 'hover:underline'}`}>
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        className={`h-5 w-5 shrink-0 border-2 border-ink text-brand focus:ring-brand ${type === 'checkbox' ? 'rounded-sm' : ''}`}
      />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="text-[15px] font-normal text-[#6B4C8C]">{count}</span>
    </label>
  );
}

function PriceRange({ min, max, onApply }) {
  const [from, setFrom] = useState(min ?? '');
  const [to, setTo] = useState(max ?? '');

  const apply = (event) => {
    event.preventDefault();
    const swap = from !== '' && to !== '' && Number(from) > Number(to);
    onApply(swap ? { min: to, max: from } : { min: from, max: to });
  };

  const field = 'h-11 w-full min-w-0 rounded-[3px] border-2 border-ink px-2 focus:border-brand focus:ring-4 focus:ring-tape';
  return (
    <form onSubmit={apply} className="flex items-center gap-2">
      <input type="number" min="0" step="any" inputMode="decimal" placeholder="Min $" aria-label="Lowest price" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
      <span className="text-[15px]">to</span>
      <input type="number" min="0" step="any" inputMode="decimal" placeholder="Max $" aria-label="Highest price" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
      <button type="submit" className="h-11 rounded-[3px] bg-ink px-3.5 font-semibold text-white hover:bg-brand">Go</button>
    </form>
  );
}

export default function Filters({ products, filters, lookups, onChange }) {
  const group = useId();
  const without = (skip) => filterProducts(products, filters, lookups, skip);

  const allCategories = Object.keys(countBy(products, 'category')).sort();
  const categoryCounts = countBy(without('category'), 'category');
  const subCounts = countBy(without('sub').filter((p) => p.category === filters.category), 'subCategory');
  const sellerCounts = countBy(without('seller'), 'sellerEmail');
  const ratingPool = without('rating');
  const stockCount = without('stock').filter((p) => p.stockQuantity > 0).length;

  const sellerLabel = (email) => lookups.names[email] || email;
  const toggle = (list, value) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const withSelected = (counts, selected) => [...new Set([...Object.keys(counts), ...selected])];

  return (
    <div>
      <Group title="Category">
        <Option type="radio" name={`${group}-category`} checked={!filters.category} onChange={() => onChange({ category: '', sub: [] })} count={without('category').length}>
          All categories
        </Option>
        {allCategories.map((category) => (
          <Option key={category} type="radio" name={`${group}-category`} checked={filters.category === category} onChange={() => onChange({ category, sub: [] })} count={categoryCounts[category] || 0}>
            {category}
          </Option>
        ))}
      </Group>

      {filters.category && (
        <Group title="Subcategory">
          {withSelected(subCounts, filters.subs).sort().map((sub) => (
            <Option key={sub} type="checkbox" checked={filters.subs.includes(sub)} onChange={() => onChange({ sub: toggle(filters.subs, sub) })} count={subCounts[sub] || 0}>
              {sub}
            </Option>
          ))}
        </Group>
      )}

      <Group title="Price">
        <PriceRange key={`${filters.min}-${filters.max}`} min={filters.min} max={filters.max} onApply={onChange} />
      </Group>

      <Group title="Customer rating">
        {[4, 3, 2, 1].map((stars) => (
          <Option key={stars} type="radio" name={`${group}-rating`} checked={filters.rating === stars} onChange={() => onChange({ rating: stars })} count={ratingPool.filter((p) => lookups.ratings[p.id]?.average >= stars).length}>
            <span className="flex items-center gap-1.5"><Stars value={stars} /> and up</span>
          </Option>
        ))}
      </Group>

      <Group title="Availability">
        <Option type="checkbox" checked={filters.inStock} onChange={() => onChange({ stock: filters.inStock ? '' : '1' })} count={stockCount}>
          In stock
        </Option>
      </Group>

      <Group title="Seller">
        <div className="max-h-64 overflow-y-auto pr-1">
          {withSelected(sellerCounts, filters.sellers)
            .sort((a, b) => sellerLabel(a).localeCompare(sellerLabel(b)))
            .map((email) => (
              <Option key={email} type="checkbox" checked={filters.sellers.includes(email)} onChange={() => onChange({ seller: toggle(filters.sellers, email) })} count={sellerCounts[email] || 0}>
                {sellerLabel(email)}
              </Option>
            ))}
        </div>
      </Group>
    </div>
  );
}
