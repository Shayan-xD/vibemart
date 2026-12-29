import { useEffect, useRef } from 'react';

// Native dialog: keeps focus inside, closes with Escape, and closes when the backdrop is clicked
export default function Dialog({ open, onClose, label, className, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!open) return undefined;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={`store ${className}`}
    >
      {open && children}
    </dialog>
  );
}
