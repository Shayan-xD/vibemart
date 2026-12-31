import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { hideReview, removeReview } from '../../features/adminSlice';
import { money, shortDate } from '../../app/adminStats';
import { useAdmin } from './context';
import { icons } from './icons';
import { Avatar, Confirm, Panel, Photo } from './parts';
import { Rating, Visibility } from './Reviews';

export default function ReviewPanel({ id, onClose }) {
  const dispatch = useDispatch();
  const { toast } = useAdmin();
  const review = useSelector((state) => state.admin.reviews.find((one) => one.id === id));
  const product = useSelector((state) => state.products.productList.find((one) => one.id === review?.productId));
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const stopAsking = useCallback(() => setAsking(false), []);
  if (!review) return null;

  const run = async (action, done) => {
    try {
      await dispatch(action).unwrap();
      toast(done);
      return true;
    } catch (message) {
      toast(message, 'bad');
      return false;
    }
  };
  const toggle = async () => {
    setSaving(true);
    await run(hideReview({ id, hidden: !review.hidden }), review.hidden ? 'The review is back in the shop' : 'The review is hidden');
    setSaving(false);
  };
  const remove = async () => {
    const done = await run(removeReview(id), 'The review is deleted');
    if (done) onClose();
    return done;
  };

  const footer = (
    <>
      <button type="button" className="adm-button adm-main" disabled={saving} onClick={toggle}>{review.hidden ? 'Show in the shop' : 'Hide review'}</button>
      <button type="button" className="adm-button adm-danger" onClick={() => setAsking(true)}>{icons.trash}Delete</button>
    </>
  );

  return (
    <Panel title="Review" subtitle={shortDate(`${review.date}T00:00`)} footer={footer} onClose={onClose}>
      <div className="adm-pair"><Rating value={review.rating} /><Visibility hidden={review.hidden} /></div>
      <div>
        <h3>{review.title}</h3>
        <p className="adm-review">{review.content}</p>
      </div>
      <div>
        <h3>Customer</h3>
        <div className="adm-line"><Avatar name={review.author} /><span className="adm-strong">{review.author}<small>{review.userEmail}</small></span></div>
      </div>
      <div>
        <h3>Product</h3>
        <div className="adm-line"><Photo src={product?.image} /><span className="adm-strong">{product?.name || 'Deleted product'}{product && <small>{money(product.price)}</small>}</span></div>
      </div>
      <p className="adm-soft" style={{ marginTop: 20 }}>A hidden review doesn&apos;t show in the shop and doesn&apos;t count in the product&apos;s rating.</p>
      {asking && (
        <Confirm title="Delete this review?" action="Delete review" keep="Keep it" onConfirm={remove} onClose={stopAsking}>
          It is removed for good, and the customer can write a new one. To only take it out of the shop, hide it instead.
        </Confirm>
      )}
    </Panel>
  );
}
