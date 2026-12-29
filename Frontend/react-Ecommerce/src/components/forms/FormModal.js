import { useEffect, useRef } from 'react';
import { FaTimes } from 'react-icons/fa';
import Dialog from '../StoreComponents/Dialog';
import '../../style/store.css';

// The one modal for every account form: centred on desktop, full screen on mobile
export default function FormModal({ title, intro, onClose, children }) {
  const body = useRef(null);

  // Runs after the dialog has opened, and again when one form replaces another
  useEffect(() => {
    body.current?.querySelector('input:not([readonly])')?.focus();
  }, [title]);

  return (
    <Dialog open onClose={onClose} label={title} className="form-modal">
      <div className="flex max-h-full flex-col sm:max-h-[90dvh]">
        <header className="flex items-center justify-between gap-4 px-5 pt-4 sm:px-8 sm:pt-7">
          <h2 className="text-2xl font-medium">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-3 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
            <FaTimes aria-hidden="true" />
          </button>
        </header>
        <div ref={body} className="overflow-y-auto px-5 pb-8 pt-2 sm:px-8">
          {intro && <p className="mb-5 text-[15px] text-neutral-700">{intro}</p>}
          {children}
        </div>
      </div>
    </Dialog>
  );
}
