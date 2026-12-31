import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCutouts } from '../../app/cutout';
import '../../style/cart.css';

const MOST = 8; // products that are drawn, the rest is counted
const SINK_MS = 500;

// Works out where every product stands: one row, or two with the tall ones at the back
function pack(items, cuts, width, height, hole) {
  const extra = items.length > MOST ? items.length - MOST + 1 : 0;
  const things = items.slice(0, extra ? MOST - 1 : MOST).filter((item) => cuts[item.image]).map((item) => {
    const cut = cuts[item.image];
    const ratio = Math.min(2.4, Math.max(0.4, cut.ratio));
    return { id: item.productId, item, cut, wide: Math.sqrt(ratio), high: 1 / Math.sqrt(ratio) };
  });
  const deep = things.length > 4;
  let rows = [things];
  if (deep) {
    const byHeight = [...things].sort((a, b) => b.high - a.high);
    const half = Math.ceil(things.length / 2);
    rows = [byHeight.slice(0, half), byHeight.slice(half)];
  }
  if (extra) rows[rows.length - 1].push({ id: 'more', extra, wide: 0.8, high: 0.5 });

  return rows.flatMap((row, index) => {
    if (row.length === 0) return [];
    const back = deep && index === 0;
    const across = row.reduce((sum, thing) => sum + thing.wide, 0) + 0.05 * (row.length - 1);
    const tallest = !deep ? height * 0.94 : back ? height - hole * 0.7 : height * 0.52;
    const size = Math.min((width * (back ? 0.8 : 0.86)) / across, tallest / Math.max(...row.map((thing) => thing.high)));
    let x = (width - size * across) / 2;
    return row.map((thing) => {
      const style = { left: x, width: thing.wide * size, height: thing.high * size, bottom: back ? hole * 0.7 : 0, zIndex: back ? 0 : 1 };
      x += (thing.wide + 0.05) * size;
      return { ...thing, back, style };
    });
  });
}

function Thing({ thing, sinking }) {
  const { item, cut, extra, back, style } = thing;
  return (
    <div className={`cart-thing ${back ? 'is-back' : ''} ${sinking ? 'is-sinking' : ''}`} style={style}>
      {extra ? <strong>+{extra} more</strong> : cut.src ? <img src={cut.src} alt="" className={cut.framed ? 'is-scene' : ''} /> : <span>{item.name}</span>}
      {item?.quantity > 1 && <b>×{item.quantity}</b>}
    </div>
  );
}

// The purple side of the cart and the checkout: the products stand in an open box, `children` is printed on its front.
// `closed` folds the box shut while a payment is checked.
export default function CartBox({ items = [], closed, children }) {
  const stage = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0, hole: 44 });
  const cuts = useRef({});
  const ready = useCutouts(items.map((item) => item.image));
  if (ready) Object.assign(cuts.current, ready); // keeps what stands in the box while a new photo loads

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height), hole: stage.current.firstChild.offsetHeight });
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const placed = size.width ? pack(items, cuts.current, size.width, size.height + 20, size.hole) : [];

  // A removed product sinks into the box before it is gone
  const before = useRef([]);
  const [sinking, setSinking] = useState([]);
  const ids = placed.map((thing) => thing.id).join();
  useEffect(() => {
    const now = ids.split(',');
    const gone = before.current.filter((thing) => !now.includes(String(thing.id)));
    if (gone.length === 0) return undefined;
    setSinking(gone);
    const timer = setTimeout(() => setSinking([]), SINK_MS);
    return () => clearTimeout(timer);
  }, [ids]);
  useEffect(() => {
    before.current = placed;
  });

  return (
    <div className="cart-side on-dark">
      <div className="cart-stand">
        <div className={`cart-box ${closed ? 'is-closed' : ''}`}>
          <div ref={stage} role="img" aria-label={items.length ? `In the box: ${items.map((item) => item.name).join(', ')}` : 'An empty box'} className="cart-stage">
            <div className="cart-hole" />
            <div className="cart-things">
              {placed.map((thing) => <Thing key={thing.id} thing={thing} />)}
              {sinking.filter((thing) => !placed.some((other) => other.id === thing.id)).map((thing) => <Thing key={thing.id} thing={thing} sinking />)}
            </div>
            <div className="cart-flap is-left" />
            <div className="cart-flap is-right" />
          </div>
          <div className={`cart-front ${children ? '' : 'is-plain'}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}
