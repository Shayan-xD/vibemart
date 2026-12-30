import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { likeReview, markHelpful } from '../../features/reviewSlice';
import Stars from '../StoreComponents/Stars';

const FIRST = 6;
const newest = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;
const ORDERS = {
  'Most recent': newest,
  'Top rated': (a, b) => b.rating - a.rating || newest(a, b),
  'Most helpful': (a, b) => (b.helpful || 0) - (a.helpful || 0) || newest(a, b),
};

export default function ReviewSection({ products, onLogin }) {
  const dispatch = useDispatch();
  const reviews = useSelector((state) => state.reviews.reviews);
  const isLogin = useSelector((state) => state.users.isAuthenticated);
  const email = useSelector((state) => state.users.logInEmail);
  const [order, setOrder] = useState('Most recent');
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState('');

  const vote = async (action) => {
    setError('');
    if (!isLogin) {
      onLogin();
      return;
    }
    try {
      await dispatch(action).unwrap();
    } catch (message) {
      setError(typeof message === 'string' ? message : 'Your vote was not saved. Try again.');
    }
  };

  if (reviews.length === 0) {
    return (
      <section className="lp-section lp-wrap lp-no-reviews">
        <h2 className="lp-h2">What our customers say</h2>
        <div>
          <p>No reviews yet. If you have bought something from us, open its page and write the first one.</p>
          <Link to="/orders" className="lp-link">Go to your orders</Link>
        </div>
      </section>
    );
  }

  const sorted = [...reviews].sort(ORDERS[order]);
  const average = reviews.reduce((total, review) => total + review.rating, 0) / reviews.length;
  return (
    <section className="lp-section lp-wrap">
      <div className="lp-top">
        <div>
          <h2 className="lp-h2">What our customers say</h2>
          <p className="mt-4 flex items-center gap-2"><Stars value={average} className="text-xl" /> {average.toFixed(1)} from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>
        </div>
        <div className="lp-review-order">
          {Object.keys(ORDERS).map((name) => <button key={name} type="button" aria-pressed={name === order} onClick={() => setOrder(name)}>{name}</button>)}
        </div>
      </div>
      {error && <p role="alert" className="mb-4 font-semibold text-red-700">{error}</p>}
      <ul className="lp-reviews">
        {sorted.slice(0, showAll ? undefined : FIRST).map((review) => {
          const product = products.find((item) => item.id === review.productId);
          return (
            <li key={review.id}>
              <Stars value={review.rating} className="text-xl" />
              <h3 className="display">{review.title}</h3>
              <p className="whitespace-pre-line break-words">{review.content}</p>
              <p className="lp-review-by">
                {review.author || 'Anonymous'}{review.verified && ', verified'}
                {product && <> on <Link to={`/product/${product.id}#reviews`} className="underline">{product.name}</Link></>}
              </p>
              <div>
                <button type="button" aria-pressed={(review.markedHelpfulBy || []).includes(email)} onClick={() => vote(markHelpful({ id: review.id, userEmail: email }))}>Helpful ({review.helpful || 0})</button>
                <button type="button" aria-pressed={(review.likedBy || []).includes(email)} onClick={() => vote(likeReview({ id: review.id, userEmail: email }))}>Like ({review.likes || 0})</button>
              </div>
            </li>
          );
        })}
      </ul>
      {reviews.length > FIRST && (
        <button type="button" onClick={() => setShowAll(!showAll)} className="lp-link mt-8">{showAll ? 'Show fewer reviews' : `Show all ${reviews.length} reviews`}</button>
      )}
    </section>
  );
}
