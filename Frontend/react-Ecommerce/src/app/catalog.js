// Shared helpers for the products and product pages.

export const PAGE_SIZE = 12;

export const CATEGORIES = ['Clothing', 'Electronics', 'Gaming', 'Home', 'Sports'];

// { category: [subcategories that have products] }
export function subcategories(products) {
  const subs = {};
  products.forEach(({ category, subCategory }) => {
    const list = (subs[category] ??= []);
    if (subCategory && !list.includes(subCategory)) list.push(subCategory);
  });
  return subs;
}

export const SORTS = {
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  rating: 'Highest rated',
};

// Prices are stored as text such as "1,299.99"
export function parsePrice(price) {
  const value = parseFloat(String(price ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(value) ? value : 0;
}

export function formatPrice(price) {
  return parsePrice(price).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

// Asks Cloudinary for a right-sized, compressed copy of the photo
export function photo(url, width) {
  if (!url) return undefined;
  return url
    .replace(/^http:\/\/res\.cloudinary\.com/, 'https://res.cloudinary.com')
    .replace(/(res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d)/, `$1c_limit,w_${width},q_auto,f_auto/`);
}

// { productId: { average, count, stars: { 1..5: count } } }
export function summarizeRatings(reviews) {
  const summary = {};
  reviews.forEach(({ productId, rating }) => {
    if (!(rating >= 1 && rating <= 5)) return;
    const entry = (summary[productId] ??= { total: 0, count: 0, stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
    entry.total += rating;
    entry.count += 1;
    entry.stars[rating] += 1;
    entry.average = entry.total / entry.count;
  });
  return summary;
}

export function sellerNames(sellers) {
  return Object.fromEntries(sellers.map((seller) => [seller.email, seller.company]));
}

const toNumber = (text) => {
  const value = parseFloat(text);
  return Number.isFinite(value) && value >= 0 ? value : null;
};

export function readFilters(params) {
  return {
    q: (params.get('q') || '').trim(),
    category: params.get('category') || '',
    subs: params.getAll('sub'),
    sellers: params.getAll('seller'),
    min: toNumber(params.get('min')),
    max: toNumber(params.get('max')),
    rating: Math.min(5, toNumber(params.get('rating')) || 0),
    inStock: params.get('stock') === '1',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'newest',
    page: Math.max(1, parseInt(params.get('page'), 10) || 1),
  };
}

export function productsUrl({ category, sub }) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (sub) params.set('sub', sub);
  return `/products?${params}`;
}

// "skip" leaves one filter out, so each filter can show how many products its options would give
export function filterProducts(products, filters, { ratings, names }, skip) {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    const price = parsePrice(product.price);
    if (words.length) {
      const text = [product.name, product.category, product.subCategory, names[product.sellerEmail], product.sellerEmail]
        .join(' ')
        .toLowerCase();
      if (!words.every((word) => text.includes(word))) return false;
    }
    if (skip !== 'category' && filters.category && product.category !== filters.category) return false;
    if (skip !== 'category' && skip !== 'sub' && filters.subs.length && !filters.subs.includes(product.subCategory)) return false;
    if (skip !== 'seller' && filters.sellers.length && !filters.sellers.includes(product.sellerEmail)) return false;
    if (filters.min !== null && price < filters.min) return false;
    if (filters.max !== null && price > filters.max) return false;
    if (skip !== 'rating' && filters.rating && !(ratings[product.id]?.average >= filters.rating)) return false;
    if (skip !== 'stock' && filters.inStock && !(product.stockQuantity > 0)) return false;
    return true;
  });
}

export function sortProducts(products, sort, ratings) {
  const newestFirst = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || b.id - a.id;
  const compare = {
    newest: newestFirst,
    'price-asc': (a, b) => parsePrice(a.price) - parsePrice(b.price),
    'price-desc': (a, b) => parsePrice(b.price) - parsePrice(a.price),
    rating: (a, b) =>
      (ratings[b.id]?.average || 0) - (ratings[a.id]?.average || 0) ||
      (ratings[b.id]?.count || 0) - (ratings[a.id]?.count || 0),
  }[sort];
  return [...products].sort((a, b) => compare(a, b) || newestFirst(a, b));
}

// Same subcategory first, then same category; other sellers before the current one
export function similarProducts(products, current, limit = 6) {
  const score = (product) =>
    (product.subCategory === current.subCategory ? 0 : 2) + (product.sellerEmail === current.sellerEmail ? 1 : 0);
  return products
    .filter((product) => product.id !== current.id && product.category === current.category)
    .sort((a, b) => score(a) - score(b))
    .slice(0, limit);
}
