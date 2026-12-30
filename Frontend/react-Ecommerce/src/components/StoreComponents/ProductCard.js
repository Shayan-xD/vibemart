import { Link } from 'react-router-dom';
import { formatPrice } from '../../app/catalog';
import ProductPhoto from './ProductPhoto';
import Stars from './Stars';

export default function ProductCard({ product, rating, seller, onAdd, adding }) {
  const soldOut = !(product.stockQuantity > 0);
  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`}>
        <span className={`product-photo ${soldOut ? 'is-sold-out' : ''}`}>
          <ProductPhoto url={product.image} />
          {soldOut && <b>Sold out</b>}
        </span>
        <span className="product-name">{product.name}</span>
      </Link>
      <p className="product-seller">{seller || product.sellerEmail}</p>
      {rating && <p className="mt-1 flex items-center gap-1.5 text-[15px]"><Stars value={rating.average} /> ({rating.count})</p>}
      <div className="product-buy">
        <span className="display">{formatPrice(product.price)}</span>
        {!soldOut && (
          <button type="button" aria-label={`Add ${product.name} to cart`} disabled={adding} onClick={(event) => onAdd(product, event)}>
            {adding ? 'Adding...' : 'Add to cart'}
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="product-card">
      <div className="product-photo store-skeleton" />
      <div className="store-skeleton mt-4 h-5 w-4/5" />
      <div className="store-skeleton mt-3 h-9 w-2/5" />
    </div>
  );
}
