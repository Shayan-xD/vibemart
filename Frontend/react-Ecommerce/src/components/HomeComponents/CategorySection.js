import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, productsUrl, subcategories } from '../../app/catalog';
import Photo, { CATEGORY_PHOTOS } from './Photo';

export default function CategorySection({ products }) {
  const [open, setOpen] = useState(CATEGORIES[0]);
  const subs = useMemo(() => subcategories(products), [products]);

  return (
    <section className="lp-section lp-wrap">
      <h2 className="lp-h2">Shop by category</h2>
      <div className="lp-categories on-dark">
        {CATEGORIES.map((category) => (
          <article key={category} className={category === open ? 'is-on' : ''} onPointerEnter={() => setOpen(category)} onFocus={() => setOpen(category)}>
            <Photo name={CATEGORY_PHOTOS[category][0]} at={CATEGORY_PHOTOS[category][1]} />
            <div>
              <h3 className="display"><Link to={productsUrl({ category })}>{category}</Link></h3>
              <ul>
                {(subs[category] || []).slice(0, 5).map((sub) => (
                  <li key={sub}><Link to={productsUrl({ category, sub })}>{sub}</Link></li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
