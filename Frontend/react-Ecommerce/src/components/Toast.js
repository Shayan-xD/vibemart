import { useEffect, useState } from 'react';
import { FaTimes } from 'react-icons/fa';

// The bar on the left says what kind of message it is, and errors also have a red background
const TONES = {
  success: 'bg-ink border-tape',
  info: 'bg-ink border-lilac',
  warning: 'bg-ink border-tape',
  error: 'bg-[#9B1130] border-white',
};

export default function Toast({ message, type = 'success', isVisible, onClose, duration = 4000 }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!isVisible) return undefined;
    setShown(true);
    const timers = [setTimeout(() => setShown(false), duration), setTimeout(onClose, duration + 250)];
    return () => timers.forEach(clearTimeout);
    // A new message starts the time again. onClose changes on every render of the app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, message, type, duration]);

  if (!isVisible) return null;
  return (
    <div className="store fixed inset-x-4 bottom-4 z-[9999] sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md">
      <div
        role={type === 'error' ? 'alert' : 'status'}
        className={`on-dark flex items-center gap-3 rounded-[3px] border-l-[10px] py-2 pl-5 pr-2 text-white shadow-xl transition duration-200 ${TONES[type] || TONES.info} ${shown ? '' : 'translate-y-4 opacity-0'}`}
      >
        <p className="min-w-0 flex-1 break-words font-semibold">{message}</p>
        <button type="button" aria-label="Close message" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center hover:text-tape"><FaTimes aria-hidden="true" /></button>
      </div>
    </div>
  );
}
