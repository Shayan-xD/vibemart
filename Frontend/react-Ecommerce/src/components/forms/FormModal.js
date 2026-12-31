import { useEffect, useRef } from 'react';
import { FaTimes } from 'react-icons/fa';
import Dialog from '../StoreComponents/Dialog';
import '../../style/store.css';
import '../../style/account.css';

// The shipping label on the box. It repeats what is typed in the form, so screen readers skip it.
function BoxLabel({ heading, name, lines = [] }) {
  return (
    <div className="account-label" aria-hidden="true">
      <p>{heading}</p>
      <p className={`display ${name.includes('@') ? 'is-email' : ''}`}>{name}</p>
      {lines.filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
    </div>
  );
}

// The one window for every account form: a taped box with a label next to the form.
// On phones it fills the screen and only the lid of the box stays.
export default function FormModal({ title, intro, label, other, onClose, children }) {
  const body = useRef(null);

  // Runs after the dialog has opened, and again when one form replaces another
  useEffect(() => {
    body.current?.querySelector('input:not([readonly])')?.focus();
  }, [title]);

  return (
    <Dialog open onClose={onClose} label={title} className="form-modal">
      <div className="account-window">
        <header className="account-box">
          <h2>{title}</h2>
          <BoxLabel {...label} />
        </header>
        <button type="button" aria-label="Close" onClick={onClose} className="account-close"><FaTimes aria-hidden="true" /></button>
        <div ref={body} className="account-form">
          {intro && <p className="mb-6">{intro}</p>}
          {children}
          {other && <p className="account-other">{other}</p>}
        </div>
      </div>
    </Dialog>
  );
}
