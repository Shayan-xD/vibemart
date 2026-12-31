import { useEffect, useRef } from 'react';

// A navbar button with a panel under it. The navbar keeps the name of the open menu,
// so opening one closes the other. Closes on Escape and on a press anywhere outside.
export default function NavMenu({ name, open, setOpen, buttonLabel, button, buttonClass = '', panelLabel, panelClass = '', children }) {
  const wrapper = useRef(null);
  const trigger = useRef(null);
  const isOpen = open === name;

  useEffect(() => {
    if (!isOpen) return undefined;
    const close = () => setOpen((current) => (current === name ? null : current));
    const onPointerDown = (event) => !wrapper.current.contains(event.target) && close();
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      close();
      trigger.current.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, name, setOpen]);

  // Below 1024px the wrapper is not positioned, so the panel lines up with the whole navbar
  return (
    <div ref={wrapper} className="lg:relative">
      <button
        ref={trigger}
        type="button"
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        aria-controls={`menu-${name}`}
        onClick={() => setOpen(isOpen ? null : name)}
        className={buttonClass}
      >
        {button}
      </button>
      {isOpen && (
        <section
          id={`menu-${name}`}
          aria-label={panelLabel}
          className={`nav-panel absolute inset-x-0 top-full border-y-4 border-tape bg-white shadow-[0_14px_30px_rgb(28_0_54/0.25)] lg:left-auto lg:right-0 lg:top-[calc(100%+14px)] lg:border-b-0 ${panelClass}`}
        >
          {children}
        </section>
      )}
    </div>
  );
}
