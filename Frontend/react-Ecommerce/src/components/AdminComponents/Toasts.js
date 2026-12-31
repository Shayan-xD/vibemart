import { useEffect, useRef } from 'react';
import { icons } from './icons';

// A popover, so messages also show above an open panel
export default function Toasts({ toasts }) {
  const box = useRef(null);
  const newest = toasts[toasts.length - 1]?.id;
  useEffect(() => {
    const element = box.current;
    if (!newest || !element.showPopover) return;
    if (element.matches(':popover-open')) element.hidePopover();
    element.showPopover();
  }, [newest]);
  return (
    <div ref={box} className="adm-toasts" popover="manual" role="status">
      {toasts.map(({ id, message, tone, leaving }) => (
        <div key={id} className={`${tone === 'bad' ? 'is-bad-news' : ''} ${leaving ? 'is-leaving' : ''}`}>{tone === 'bad' ? icons.alert : icons.checkCircle}<span>{message}</span></div>
      ))}
    </div>
  );
}
