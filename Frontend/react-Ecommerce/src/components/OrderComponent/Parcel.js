import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { photo } from '../../app/catalog';
import { useCutouts } from '../../app/cutout';
import { ORDER_STEPS, orderNames, orderNote, reachedStep, statusLabel, stepLabel } from '../../app/orders';

const COPIES = 3; // copies of one product that are drawn, the badge shows the real number
const LABEL_PHOTOS = 12;

// Works out where every product stands: one row for small orders, two rows with the tall ones at the back for bigger ones
function pack(items, photos, width) {
  const phone = width < 700;
  const max = phone ? 8 : 12;
  const extra = items.length > max ? items.length - max + 1 : 0;
  const things = items.slice(0, extra ? max - 1 : max).map((item) => {
    const cut = photos[item.image] || { framed: true, ratio: 1 };
    const ratio = Math.min(3, Math.max(0.3, cut.ratio));
    const copies = Math.min(item.quantity, COPIES);
    return { item, cut, copies, own: Math.sqrt(ratio), wide: Math.sqrt(ratio) * (1 + 0.3 * (copies - 1)), high: 1 / Math.sqrt(ratio) };
  });
  const deep = things.length > (phone ? 3 : 5);
  let rows = [things];
  if (deep) {
    const byHeight = [...things].sort((a, b) => b.high - a.high);
    const half = Math.ceil(things.length / 2);
    rows = [byHeight.slice(0, half), byHeight.slice(half)];
  }
  if (extra) rows[rows.length - 1].push({ extra, wide: 0.8, high: 0.62 });

  const hole = deep ? (phone ? 84 : 100) : 54;
  const room = phone ? 270 : deep ? 330 : 340;
  const placed = [];
  rows.forEach((row, rowIndex) => {
    const back = deep && rowIndex === 0;
    const tallest = !deep ? room : back ? room - hole * 0.8 : room * (phone ? 0.42 : 0.5);
    const across = width * (back ? 0.84 : 0.9);
    const sum = row.reduce((total, thing) => total + thing.wide, 0) + 0.06 * (row.length - 1);
    const size = Math.min((across * (deep ? 1.06 : 1)) / sum, tallest / Math.max(...row.map((thing) => thing.high)));
    const space = deep ? Math.max(-size * 0.1, Math.min((across - size * sum) / row.length, size * 0.35)) : 0;
    let x = (width - size * sum - space * (row.length - 1)) / 2;
    row.forEach((thing) => {
      placed.push({
        ...thing,
        back,
        ownWidth: thing.own * size,
        style: {
          left: x,
          width: thing.wide * size,
          height: thing.high * size,
          bottom: back ? hole * 0.72 : 0,
          '--delay': `${Math.round((placed.length + 1) * Math.min(60, 480 / items.length))}ms`,
        },
      });
      x += (thing.wide + 0.06) * size + space;
    });
  });
  return { deep, hole, placed };
}

function Thing({ thing }) {
  const { item, cut, copies, extra, back, ownWidth, style } = thing;
  if (extra) return <div className="parcel-thing parcel-extra" style={style}>+{extra}<br />more</div>;
  return (
    <div className={`parcel-thing ${back ? 'is-back' : ''}`} style={style}>
      {Array.from({ length: copies }, (_, index) => copies - 1 - index).map((copy) => {
        const place = { left: copy * 0.3 * ownWidth, width: ownWidth, height: `${100 - copy * 5}%`, bottom: `${copy * 3}%` };
        return cut.src
          ? <img key={copy} src={cut.src} alt="" className={cut.framed ? 'is-framed' : ''} style={place} />
          : <span key={copy} className="is-framed" style={place}>{item.name}</span>;
      })}
      {item.quantity > 1 && <b>×{item.quantity}</b>}
    </div>
  );
}

// The order as a parcel. The products stand in the box, sink in while it is prepared, and the box is closed once it is shipped.
export default function Parcel({ order, title, label, rows, jump, children }) {
  const scene = useRef(null);
  const [width, setWidth] = useState(0);
  const items = order.items || [];
  const photos = useCutouts(items.map((item) => item.image));
  const ready = Boolean(photos) && width > 0;
  // The status on screen follows the real one a moment later, so the change can be seen
  const [shown, setShown] = useState(null);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(scene.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => setShown(order.status), 60);
    return () => clearTimeout(timer);
  }, [ready, order.status]);

  const { deep, hole, placed } = pack(items, photos || {}, width || 1000);
  const reached = reachedStep(order);
  const note = orderNote(order);
  const thumbs = items.slice(0, items.length > LABEL_PHOTOS ? LABEL_PHOTOS - 1 : LABEL_PHOTOS);
  const names = <div className="parcel-steps">{ORDER_STEPS.map((step) => <span key={step}>{stepLabel(step)}</span>)}</div>;

  return (
    <section aria-label={label} className="parcel no-print">
      {title}
      <div ref={scene} className={`parcel-scene ${jump ? 'is-jumping' : ''}`} data-status={shown || 'none'}>
        <div role="img" aria-label={`In the box: ${orderNames(order)}`} className={`parcel-stage ${deep ? 'is-deep' : ''}`} style={{ '--hole': `${hole}px` }}>
          <div className="parcel-hole" />
          {ready && placed.map((thing, index) => <Thing key={index} thing={thing} />)}
          <div className="parcel-flap is-left" />
          <div className="parcel-flap is-right" />
        </div>
        <div className="parcel-front">
          <div>
            <h2 className="parcel-status"><span role="status">{statusLabel(order.status)}</span></h2>
            {note && <p className="parcel-note">{note}</p>}
            <div className="parcel-actions">{children}</div>
          </div>
          <div className="parcel-label">
            {rows}
            <div aria-hidden="true" className="parcel-photos">
              {thumbs.map((item, index) => <img key={index} src={photo(item.image, 120)} alt="" />)}
              {items.length > thumbs.length && <span>+{items.length - thumbs.length}</span>}
            </div>
          </div>
          {order.status !== 'cancelled' && (
            <div role="img" aria-label={`Step ${reached + 1} of ${ORDER_STEPS.length}: ${stepLabel(ORDER_STEPS[reached])}`} className="parcel-tape">
              {names}
              <div aria-hidden="true" className="parcel-tape-fill" style={{ '--reached': shown ? reached : -1 }}>{names}</div>
            </div>
          )}
        </div>
      </div>
      <div className="parcel-ground" />
    </section>
  );
}
