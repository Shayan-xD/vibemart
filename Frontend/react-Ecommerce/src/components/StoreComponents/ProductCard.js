import { Link } from 'react-router-dom';
import { formatPrice, photo } from '../../app/catalog';
import Stars from './Stars';

export default function ProductCard({ product, rating, seller }) {
  const soldOut = !(product.stockQuantity > 0);
  return (
    <Link to={`/product/${product.id}`} className="group flex h-full flex-col rounded focus-visible:outline-offset-4">
      <span className="block aspect-square overflow-hidden rounded bg-neutral-100 p-3">
        <img
          src={photo(product.image, 480)}
          alt=""
          loading="lazy"
          className={`h-full w-full object-contain mix-blend-multiply ${soldOut ? 'opacity-50' : ''}`}
        />
      </span>
      <span className="mt-3 line-clamp-2 text-[15px] leading-snug text-neutral-900 group-hover:text-brand group-hover:underline">
        {product.name}
      </span>
      <span className="mt-1 flex items-center gap-1.5 text-[13px] text-neutral-600">
        {rating ? (
          <>
            <Stars value={rating.average} />
            <span>({rating.count})</span>
          </>
        ) : (
          'No reviews yet'
        )}
      </span>
      <span className="mt-1.5 text-xl font-medium text-brand">{formatPrice(product.price)}</span>
      <span className="mt-1 truncate text-[13px] text-neutral-600">{seller || product.sellerEmail}</span>
      {soldOut && <span className="mt-1 text-[13px] font-medium text-red-700">Out of stock</span>}
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="store-skeleton aspect-square rounded" />
      <div className="store-skeleton mt-3 h-4 w-4/5 rounded" />
      <div className="store-skeleton mt-2 h-3 w-2/5 rounded" />
      <div className="store-skeleton mt-3 h-5 w-1/3 rounded" />
    </div>
  );
}
