import { useLayoutEffect, useRef } from 'react';

// Native dialog: keeps focus inside, closes with Escape, and closes when the backdrop is clicked
export default function Dialog({ open, onClose, label, className, children }) {
  const ref = useRef(null);
  const pressedBackdrop = useRef(false); // dragging a text selection outside must not close it

  // Layout effect: it closes before the element is removed, so focus goes back to the opener
  useLayoutEffect(() => {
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
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => event.target === event.currentTarget && pressedBackdrop.current && onClose()}
      className={`store ${className}`}
    >
      {open && children}
    </dialog>
  );
}
