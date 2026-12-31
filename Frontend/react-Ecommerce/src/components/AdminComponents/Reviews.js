import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { plural, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import ListPage from './ListPage';
import { icons } from './icons';
import { Photo } from './parts';

export const Rating = ({ value }) => <span className="adm-rating"><span className="adm-strong">{value}</span>{icons.reviews}<span className="adm-hidden-text"> of 5 stars</span></span>;
export const Visibility = ({ hidden }) => <span className={`adm-pill ${hidden ? 'is-even' : ''}`}>{hidden ? 'Hidden' : 'In the shop'}</span>;

const DELETED = 'Deleted product';

const columns = [
  { key: 'review', title: 'Review', sortBy: (review) => review.title, cell: (review) => <span className="adm-text"><button type="button" className="adm-link">{review.title}</button><small>{review.content}</small></span> },
  { key: 'rating', title: 'Rating', right: true, sortBy: (review) => review.rating, cell: (review) => <Rating value={review.rating} /> },
  { key: 'customer', title: 'Customer', sortBy: (review) => review.author, cell: (review) => <>{review.author}<small>{review.userEmail}</small></> },
  { key: 'hidden', title: 'Status', sortBy: (review) => Number(review.hidden), cell: (review) => <Visibility hidden={review.hidden} /> },
  { key: 'product', title: 'Product', wideOnly: true, sortBy: (review) => review.product?.name || DELETED, cell: (review) => <span className="adm-product"><Photo src={review.product?.image} />{review.product?.name || DELETED}</span> },
  { key: 'date', title: 'Date', wideOnly: true, sortBy: (review) => `${review.date} ${String(review.id).padStart(9, '0')}`, cell: (review) => shortDate(`${review.date}T00:00`) },
];

export default function Reviews() {
  const reviews = useSelector((state) => state.admin.reviews);
  const products = useSelector((state) => state.products.productList);
  const { open } = useAdmin();
  const rows = useMemo(() => reviews.map((review) => ({ ...review, product: products.find((product) => product.id === review.productId) })), [reviews, products]);
  const hidden = reviews.filter((review) => review.hidden).length;
  return (
    <ListPage
      title="Reviews"
      subtitle={reviews.length ? `${plural(reviews.length, 'review')}, ${hidden} hidden` : 'Hide or delete reviews that break your rules'}
      icon="reviews"
      rows={rows}
      columns={columns}
      rowKey={(review) => review.id}
      defaultSort="date:down"
      search={{ hint: 'Text, product or customer', of: (review) => `${review.title} ${review.content} ${review.author} ${review.userEmail} ${review.product?.name || ''}` }}
      tabs={{ name: 'status', label: 'Review status', of: (review) => (review.hidden ? 'hidden' : 'shown'), options: [['shown', 'In the shop'], ['hidden', 'Hidden']] }}
      filters={[{ name: 'stars', label: 'All ratings', options: [5, 4, 3, 2, 1].map((stars) => [String(stars), plural(stars, 'star')]), test: (review, value) => review.rating === Number(value) }]}
      csv={{
        name: 'reviews',
        word: 'review',
        toRows: (list) => [['Date', 'Product', 'Rating', 'Title', 'Review', 'Customer', 'Email', 'Hidden'], ...list.map((review) => [review.date, review.product?.name || DELETED, review.rating, review.title, review.content, review.author, review.userEmail, review.hidden ? 'Yes' : 'No'])],
      }}
      onOpen={(review) => open('review', review.id)}
      empty={['No reviews yet', 'New customer reviews will appear here with their product and rating.']}
    />
  );
}
