// Remembers the order that was just paid in this tab, so its "Paid" moment plays once.
// Stripe has taken the payment when it is marked. It plays when the server also shows the order as paid.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { isPaid } from './orders';

const KEY = 'vibemart.justPaid';
const listeners = new Set();

const read = () => sessionStorage.getItem(KEY);
const write = (orderId) => {
  if (orderId) sessionStorage.setItem(KEY, orderId);
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const markJustPaid = write;

// The id of the order whose moment is playing, and a function to call when it has ended
export function usePaidMoment(orders) {
  const marked = useSyncExternalStore(subscribe, read);
  const [playing, setPlaying] = useState(null);
  const ready = Boolean(marked) && orders.some((order) => order.orderId === marked && isPaid(order));

  useEffect(() => {
    if (!ready) return;
    setPlaying(marked);
    write(null);
  }, [ready, marked]);

  return [playing, useCallback(() => setPlaying(null), [])];
}
