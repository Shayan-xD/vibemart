import { useEffect, useRef } from 'react';

const EVERY_MS = 15000;
const FIRST_MS = 3000; // Stripe's answer often arrives just after the page opens

// Calls `refresh` while `active`. Pauses when the tab is hidden and catches up when it is shown again.
export function usePolling(refresh, active) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!active) return undefined;
    let timer;
    const first = setTimeout(() => !document.hidden && latest.current(), FIRST_MS);
    const stop = () => clearInterval(timer);
    const start = () => {
      stop();
      timer = setInterval(() => latest.current(), EVERY_MS);
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        latest.current();
        start();
      }
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(first);
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active]);
}
