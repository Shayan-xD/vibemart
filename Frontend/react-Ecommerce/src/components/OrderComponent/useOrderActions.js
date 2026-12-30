import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { markJustPaid } from '../../app/justPaid';
import { orderNumber, paidMessage } from '../../app/orders';
import { addItemToCartWithNotification } from '../../features/cartSlice';
import { cancelOrder } from '../../features/orderSlice';
import { fetchProducts } from '../../features/productSlice';
import Checkout from '../CartComponents/Checkout';
import { FormMessage } from '../forms/Fields';
import Dialog from '../StoreComponents/Dialog';

export const outlineButton = 'flex h-11 items-center justify-center rounded border border-neutral-400 px-5 text-[15px] font-medium transition-colors duration-150 hover:bg-neutral-100 disabled:cursor-wait disabled:opacity-60';
export const mainButton = 'flex h-11 items-center justify-center rounded bg-brand px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60';

function CancelDialog({ order, onClose, onResult }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      onResult(await dispatch(cancelOrder(order.orderId)).unwrap());
    } catch (reason) {
      setError(typeof reason === 'string' ? reason : 'The order was not cancelled. Try again.');
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={() => !busy && onClose()} label="Cancel this order?" className="m-auto w-[min(440px,calc(100vw-32px))] rounded-lg bg-white p-6">
      <h2 className="text-xl font-medium">Cancel order {orderNumber(order.orderId)}?</h2>
      <p className="mb-5 mt-2 text-[15px] text-neutral-700">You have not been charged. You cannot undo this, but you can buy the items again later.</p>
      <FormMessage>{error}</FormMessage>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={busy} className={outlineButton}>Keep order</button>
        <button type="button" onClick={confirm} disabled={busy} className="flex h-11 items-center justify-center rounded bg-red-700 px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-red-800 disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Cancelling...' : 'Cancel order'}
        </button>
      </div>
    </Dialog>
  );
}

// Buy again, Pay now and Cancel, for both order pages. Render `windows` once on the page.
export function useOrderActions(showToast) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userEmail = useSelector((state) => state.users.logInEmail);
  const [buying, setBuying] = useState(null); // the id of the order being bought again
  const [paying, setPaying] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  // Uses today's prices and what is in stock now
  const buyAgain = async (order) => {
    if (buying) return;
    setBuying(order.orderId);
    try {
      const products = await dispatch(fetchProducts()).unwrap();
      const missed = [];
      let added = 0;
      for (const item of order.items) {
        const product = products.find((p) => p.id === item.productId);
        const quantity = Math.min(item.quantity, product?.stockQuantity || 0);
        try {
          if (quantity < 1) throw new Error('Not available');
          await dispatch(addItemToCartWithNotification({
            userEmail, productId: product.id, name: product.name, price: product.price, quantity, image: product.image,
          }));
          added += quantity;
          if (quantity < item.quantity) missed.push(item.name);
        } catch {
          missed.push(item.name);
        }
      }
      if (added === 0) {
        showToast('None of these items are available right now.', 'error');
        return;
      }
      showToast(
        missed.length ? `Added to your cart. Not all available: ${missed.join(', ')}.` : `${added} ${added === 1 ? 'item' : 'items'} added to your cart.`,
        missed.length ? 'info' : 'success'
      );
      navigate('/cart');
    } catch {
      showToast('The items were not added. Check your connection and try again.', 'error');
    } finally {
      setBuying(null);
    }
  };

  const windows = (
    <>
      {cancelling && (
        <CancelDialog
          order={cancelling}
          onClose={() => setCancelling(null)}
          onResult={(order) => {
            setCancelling(null);
            if (order.status === 'cancelled') showToast(`Order ${orderNumber(order.orderId)} is cancelled.`, 'success');
            else showToast('This order was already paid, so it was not cancelled.', 'info');
          }}
        />
      )}
      {paying && (
        <Checkout
          order={{ orderId: paying.orderId, items: paying.items, address: paying.shippingAddress, total: paying.totalAmount }}
          userEmail={userEmail}
          onClose={() => setPaying(null)}
          onPaid={(orderId, confirmed) => {
            markJustPaid(orderId);
            setPaying(null);
            showToast(paidMessage(orderId, confirmed), confirmed ? 'success' : 'info');
          }}
        />
      )}
    </>
  );

  return { buyAgain, buying, payNow: setPaying, cancel: setCancelling, windows };
}
