import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigationType, useParams } from 'react-router-dom';
import { productsUrl, similarProducts } from '../../app/catalog';
import { useCatalog } from '../../app/useCatalog';
import { fetchProducts } from '../../features/productSlice';
import BuyBox from '../StoreComponents/BuyBox';
import ProductCard from '../StoreComponents/ProductCard';
import ProductGallery from '../StoreComponents/ProductGallery';
import ProductReviews from '../StoreComponents/ProductReviews';
import Stars from '../StoreComponents/Stars';
import '../../style/store.css';

function ProductRow({ title, products, ratings, names }) {
  if (products.length === 0) return null;
  return (
    <section>
      <h2 className="text-xl font-medium">{title}</h2>
      <ul className="store-snap mt-5 flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-6 lg:gap-6">
        {products.map((product) => (
          <li key={product.id} className="w-40 shrink-0 snap-start sm:w-48 lg:w-auto">
            <ProductCard product={product} rating={ratings[product.id]} seller={names[product.sellerEmail]} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-label="Loading product" className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_300px]">
      <div className="store-skeleton aspect-square rounded" />
      <div>
        <div className="store-skeleton h-8 w-4/5 rounded" />
        <div className="store-skeleton mt-4 h-4 w-1/3 rounded" />
        <div className="store-skeleton mt-8 h-24 rounded" />
      </div>
      <div className="store-skeleton h-72 rounded" />
    </div>
  );
}

export default function ProductDetailPage({ onLogin }) {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigationType = useNavigationType();
  const { products, ratings, names, loading, failed } = useCatalog();
  const product = products.find((item) => String(item.id) === id);
  const name = product?.name;

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [id, navigationType]);

  useEffect(() => {
    document.title = name ? `${name} - VibeMart` : 'VibeMart';
  }, [name]);

  let content;
  if (loading) {
    content = <Skeleton />;
  } else if (!product) {
    content = (
      <div role={failed ? 'alert' : undefined} className="py-16">
        <h1 className="text-2xl font-medium">{failed ? "This product didn't load" : 'This product is not available'}</h1>
        <p className="mt-2 text-neutral-600">
          {failed ? "The shop can't reach the server right now. Check your connection and try again." : 'It may have been removed from the shop.'}
        </p>
        {failed ? (
          <button type="button" onClick={() => dispatch(fetchProducts())} className="mt-6 h-11 rounded bg-brand px-6 font-medium text-white hover:bg-brand-dark">Try again</button>
        ) : (
          <Link to="/products" className="mt-6 inline-flex h-11 items-center rounded bg-brand px-6 font-medium text-white hover:bg-brand-dark">See all products</Link>
        )}
      </div>
    );
  } else {
    const rating = ratings[product.id];
    const seller = names[product.sellerEmail];
    const images = [...new Set([product.image, ...(product.lifestyleImages || [])].filter(Boolean))];
    const features = (product.feature || '').split('|').map((text) => text.trim()).filter(Boolean);
    const fromSeller = products.filter((item) => item.id !== product.id && item.sellerEmail === product.sellerEmail).slice(0, 6);
    const similar = similarProducts(products.filter((item) => !fromSeller.includes(item)), product);

    content = (
      <>
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-neutral-600">
          <ol className="flex flex-wrap gap-x-2">
            <li><Link to="/products" className="hover:text-brand hover:underline">Products</Link></li>
            <li><span aria-hidden="true">/ </span><Link to={productsUrl({ category: product.category })} className="hover:text-brand hover:underline">{product.category}</Link></li>
            <li><span aria-hidden="true">/ </span><Link to={productsUrl({ category: product.category, sub: product.subCategory })} className="hover:text-brand hover:underline">{product.subCategory}</Link></li>
          </ol>
        </nav>

        {/* key: a different product starts with a fresh gallery, quantity and review form */}
        <div key={product.id} className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_300px]">
          <ProductGallery images={images} name={product.name} />

          <div className="contents lg:block">
            <div>
              <h1 className="break-words text-[26px] font-medium leading-tight">{product.name}</h1>
              <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-brand">
                {rating ? <><Stars value={rating.average} className="text-base" /> {rating.average.toFixed(1)} ({rating.count} {rating.count === 1 ? 'review' : 'reviews'})</> : 'No reviews yet'}
              </a>
            </div>
            <div className="order-last lg:mt-6 lg:border-t lg:border-neutral-200 lg:pt-6">
              {product.description && <p className="max-w-[65ch] leading-relaxed">{product.description}</p>}
              {features.length > 0 && (
                <>
                  <h2 className="mt-5 font-medium">Features</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {features.map((feature) => <li key={feature}>{feature}</li>)}
                  </ul>
                </>
              )}
            </div>
          </div>

          <BuyBox product={product} seller={seller} onLogin={onLogin} />
        </div>

        <div className="mt-14 space-y-14">
          <div id="reviews" key={product.id} style={{ scrollMarginTop: 'calc(var(--navbar-height, 120px) + 16px)' }} className="border-t border-neutral-200 pt-10">
            <ProductReviews productId={product.id} rating={rating} onLogin={onLogin} />
          </div>
          <ProductRow title={`More from ${seller || 'this seller'}`} products={fromSeller} ratings={ratings} names={names} />
          <ProductRow title="Similar products" products={similar} ratings={ratings} names={names} />
        </div>
      </>
    );
  }

  return <main className="store store-page mx-auto min-h-screen max-w-[1400px] px-4 pb-20 lg:px-8">{content}</main>;
}
