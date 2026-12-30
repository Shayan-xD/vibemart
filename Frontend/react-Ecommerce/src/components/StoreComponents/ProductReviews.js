import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addReview, deleteReview, likeReview, markHelpful, updateReview } from '../../features/reviewSlice';
import Stars from './Stars';

const EMPTY = { title: '', content: '', rating: 0 };
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

function ReviewForm({ review, onSave, onCancel }) {
  const [draft, setDraft] = useState(review || EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Waits for the server. On failure the form stays open with the shopper's text in it.
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (!draft.rating) {
      setError('Choose a rating from 1 to 5 stars.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ title: draft.title.trim(), content: draft.content.trim(), rating: draft.rating });
    } catch (message) {
      setError(message);
      setSaving(false);
    }
  };

  const field = 'mt-1.5 w-full rounded-[3px] border-2 border-ink font-normal focus:border-brand focus:ring-4 focus:ring-tape';
  return (
    <form onSubmit={submit} className="store-fade mb-10 max-w-2xl bg-white p-6 sm:p-8">
      <h3 className="display text-4xl">{review ? 'Edit your review' : 'Write a review'}</h3>
      <fieldset className="mt-4">
        <legend className="font-semibold">Rating</legend>
        <div className="mt-1 flex items-center">
          {[1, 2, 3, 4, 5].map((stars) => (
            <label key={stars} className="cursor-pointer rounded p-1 focus-within:outline focus-within:outline-2 focus-within:outline-brand">
              <input type="radio" name="review-rating" value={stars} checked={draft.rating === stars} onChange={() => setDraft({ ...draft, rating: stars })} className="sr-only" />
              <span className="sr-only">{stars} {stars === 1 ? 'star' : 'stars'}</span>
              <span aria-hidden="true" className={`text-3xl leading-none ${stars <= draft.rating ? 'text-brand' : 'text-[#D9CBE8]'}`}>★</span>
            </label>
          ))}
          <span className="ml-3 font-semibold">{RATING_WORDS[draft.rating]}</span>
        </div>
      </fieldset>
      <label className="mt-5 block font-semibold">
        Title
        <input id="title" type="text" required maxLength={255} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} />
      </label>
      <label className="mt-5 block font-semibold">
        Review
        <textarea id="content" required maxLength={2000} rows={5} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className={field} />
      </label>
      {error && <p role="alert" className="mt-3 font-semibold text-red-700">{error}</p>}
      <div className="mt-5 flex gap-3">
        <button type="submit" disabled={saving} className="tape-button disabled:opacity-60">
          {saving ? 'Saving...' : review ? 'Save changes' : 'Submit review'}
        </button>
        <button type="button" onClick={onCancel} className="px-4 font-semibold underline underline-offset-4">Cancel</button>
      </div>
    </form>
  );
}

export default function ProductReviews({ productId, rating, onLogin }) {
  const dispatch = useDispatch();
  const allReviews = useSelector((state) => state.reviews.reviews);
  const loadFailed = useSelector((state) => state.reviews.status === 'failed' && !state.reviews.lastFetch);
  const isAuthenticated = useSelector((state) => state.users.isAuthenticated);
  const email = useSelector((state) => state.users.logInEmail);
  const name = useSelector((state) => state.users.logInName);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(null);

  const reviews = allReviews
    .filter((review) => review.productId === productId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const mine = isAuthenticated ? reviews.find((review) => review.userEmail === email) : undefined;

  const save = async (draft) => {
    const action = mine
      ? updateReview({ ...draft, id: mine.id, userEmail: email })
      : addReview({ ...draft, productId, userEmail: email, author: name, verified: false });
    await dispatch(action).unwrap();
    setEditing(false);
    setNotice({ text: mine ? 'Your changes are saved.' : 'Your review is published.' });
  };

  const run = async (action, success) => {
    if (!isAuthenticated) {
      setNotice({ login: true });
      return;
    }
    try {
      await dispatch(action).unwrap();
      setNotice(success ? { text: success } : null);
    } catch (message) {
      setNotice({ text: message, error: true });
    }
  };

  const vote = 'rounded-[3px] px-3 py-2 text-[15px] font-semibold';
  const voteState = (active) => (active ? 'bg-brand text-white' : 'bg-white hover:bg-brand hover:text-white');

  return (
    <section aria-labelledby="reviews-heading" className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-20">
      <div>
        <h2 id="reviews-heading" className="text-5xl lg:text-6xl">Customer reviews</h2>
        {rating ? (
          <>
            <p className="mt-3 flex items-center gap-3">
              <span className="display text-7xl">{rating.average.toFixed(1)}</span>
              <span>
                <Stars value={rating.average} className="text-lg" />
                <span className="block">{rating.count} {rating.count === 1 ? 'review' : 'reviews'}</span>
              </span>
            </p>
            <ul className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((stars) => (
                <li key={stars} className="flex items-center gap-3">
                  <span className="w-12 shrink-0">{stars} star</span>
                  <span aria-hidden="true" className="h-3 flex-1 overflow-hidden bg-white">
                    <span className="block h-full bg-brand" style={{ width: `${(rating.stars[stars] / rating.count) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right">{rating.stars[stars]}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-4 text-lg">{loadFailed ? "Reviews didn't load. Refresh the page to try again." : 'No reviews yet.'}</p>
        )}
        {!editing && (
          <button
            type="button"
            onClick={() => (isAuthenticated ? (setNotice(null), setEditing(true)) : setNotice({ login: true }))}
            className="box-button mt-6"
          >
            {mine ? 'Edit your review' : 'Write a review'}
          </button>
        )}
        {notice && (
          <p role={notice.error || notice.login ? 'alert' : 'status'} className={`store-fade mt-4 font-semibold ${notice.error ? 'text-red-700' : ''}`}>
            {notice.login ? (
              <><button type="button" onClick={onLogin} className="underline">Log in</button> to review or rate reviews.</>
            ) : notice.text}
          </p>
        )}
      </div>

      <div>
        {editing && <ReviewForm key={mine?.id || 'new'} review={mine} onSave={save} onCancel={() => setEditing(false)} />}
        <ul className="divide-y-2 divide-ink/15">
          {reviews.map((review) => (
            <li key={review.id} className="py-6 first:pt-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={review.rating} />
                <h3 className="display break-words text-3xl">{review.title}</h3>
              </div>
              <p className="mt-1.5 text-[15px]">{review.author || 'Anonymous'} on {formatDate(review.date)}</p>
              <p className="mt-2 max-w-[70ch] whitespace-pre-line break-words leading-relaxed">{review.content}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={(review.markedHelpfulBy || []).includes(email)} onClick={() => run(markHelpful({ id: review.id, userEmail: email }))} className={`${vote} ${voteState((review.markedHelpfulBy || []).includes(email))}`}>
                  Helpful ({review.helpful || 0})
                </button>
                <button type="button" aria-pressed={(review.likedBy || []).includes(email)} onClick={() => run(likeReview({ id: review.id, userEmail: email }))} className={`${vote} ${voteState((review.likedBy || []).includes(email))}`}>
                  Like ({review.likes || 0})
                </button>
                {review === mine && (
                  <button
                    type="button"
                    onClick={() => window.confirm('Delete your review?') && run(deleteReview({ id: review.id, userEmail: email }), 'Your review is deleted.')}
                    className="px-2 py-2 text-[15px] font-semibold text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
