import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigationType, useParams } from 'react-router-dom';
import { productsUrl, similarProducts } from '../../app/catalog';
import { useCatalog } from '../../app/useCatalog';
import { useQuickAdd } from '../../app/useQuickAdd';
import { fetchProducts } from '../../features/productSlice';
import BuyBox from '../StoreComponents/BuyBox';
import ProductCard from '../StoreComponents/ProductCard';
import ProductGallery from '../StoreComponents/ProductGallery';
import ProductReviews from '../StoreComponents/ProductReviews';
import Stars from '../StoreComponents/Stars';
import '../../style/store.css';
import '../../style/shop.css';

function ProductRow({ title, products, ratings, names, add, adding }) {
  if (products.length === 0) return null;
  return (
    <section className="detail-wrap detail-row">
      <h2>{title}</h2>
      <ul className="store-snap">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} rating={ratings[product.id]} seller={names[product.sellerEmail]} onAdd={add} adding={adding === product.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-label="Loading product" className="detail-top">
      <div className="detail-wrap detail-grid pt-12">
        <div className="stage opacity-50" />
        <div>
          <div className="store-skeleton h-16 w-4/5" />
          <div className="store-skeleton mt-8 h-80" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({ openAccount, showToast }) {
  const onLogin = () => openAccount('login');
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigationType = useNavigationType();
  const { products, ratings, names, loading, failed } = useCatalog();
  const { add, adding } = useQuickAdd({ openAccount, showToast });
  const cards = { ratings, names, add, adding };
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
      <div role={failed ? 'alert' : undefined} className="detail-wrap py-24">
        <h1 className="text-6xl">{failed ? "This product didn't load" : 'This product is not available'}</h1>
        <p className="mt-4 text-lg">
          {failed ? "The shop can't reach the server right now. Check your connection and try again." : 'It may have been removed from the shop.'}
        </p>
        {failed ? (
          <button type="button" onClick={() => dispatch(fetchProducts())} className="tape-button mt-6">Try again</button>
        ) : (
          <Link to="/products" className="tape-button mt-6">See all products</Link>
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
        {/* key: a different product starts with a fresh gallery, quantity and review form */}
        <section key={product.id} className="detail-top">
          <nav aria-label="Breadcrumb" className="detail-wrap">
            <ol className="flex flex-wrap gap-x-2 font-semibold">
              <li><Link to="/products" className="hover:underline">Products</Link></li>
              <li><span aria-hidden="true">/ </span><Link to={productsUrl({ category: product.category })} className="hover:underline">{product.category}</Link></li>
              <li><span aria-hidden="true">/ </span><Link to={productsUrl({ category: product.category, sub: product.subCategory })} className="hover:underline">{product.subCategory}</Link></li>
            </ol>
          </nav>
          <div className="detail-wrap detail-grid">
            <ProductGallery images={images} name={product.name} />
            <div>
              <h1 className="break-words">{product.name}</h1>
              <a href="#reviews" className="mt-4 inline-flex items-center gap-2 font-semibold underline underline-offset-4">
                {rating ? <><Stars value={rating.average} className="text-xl" /> {rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? 'review' : 'reviews'}</> : 'No reviews yet'}
              </a>
              <BuyBox product={product} seller={seller} onLogin={onLogin} />
            </div>
          </div>
        </section>

        {(product.description || features.length > 0) && (
          <section className="detail-wrap detail-about">
            <div>
              <h2>About it</h2>
              {product.description && <p>{product.description}</p>}
            </div>
            {features.length > 0 && (
              <ul aria-label="Features">
                {features.map((feature) => <li key={feature} className="display">{feature}</li>)}
              </ul>
            )}
          </section>
        )}

        <div className="detail-facts">
          <ul className="detail-wrap">
            <li>Free shipping from $16.67, tax included. Below that it is $1.67.</li>
            <li>14 days to return an unused item.</li>
            <li>Stripe handles your payment.</li>
          </ul>
        </div>

        <div id="reviews" key={`reviews-${product.id}`} className="detail-reviews">
          <div className="detail-wrap"><ProductReviews productId={product.id} rating={rating} onLogin={onLogin} /></div>
        </div>
        <ProductRow title={`More from ${seller || 'this seller'}`} products={fromSeller} {...cards} />
        <ProductRow title="Similar products" products={similar} {...cards} />
      </>
    );
  }

  return <main className="store detail-page">{content}</main>;
}
