import { useEffect, useState } from 'react';

const LASTS_MS = 2500;
const COLOURS = ['#FFD21F', '#4B0082', '#ffffff', '#8B4BE0', '#FF7AB6'];

const makePieces = () =>
  Array.from({ length: 70 }, (_, index) => {
    const angle = -Math.PI * (0.08 + 0.84 * Math.random());
    const speed = 260 + Math.random() * 520;
    const size = 8 + Math.random() * 12;
    return {
      width: size,
      height: size * (0.5 + Math.random()),
      background: COLOURS[index % COLOURS.length],
      '--x': `${Math.cos(angle) * speed}px`,
      '--y': `${Math.sin(angle) * speed}px`,
      '--turn': `${(Math.random() - 0.5) * 1100}deg`,
      animationDuration: `${1500 + Math.random() * 600}ms`,
    };
  });

// Tape with "Paid" runs across the screen once. The toast says the same in words, so this is hidden from screen readers.
export default function PaidTape({ onEnd }) {
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [pieces] = useState(makePieces);

  useEffect(() => {
    const timer = setTimeout(onEnd, calm ? 0 : LASTS_MS);
    return () => clearTimeout(timer);
  }, [calm, onEnd]);

  if (calm) return null;
  return (
    <div aria-hidden="true" className="paid-moment">
      <div className="paid-tape">{Array.from({ length: 9 }, (_, index) => <span key={index}>Paid</span>)}</div>
      {pieces.map((style, index) => <i key={index} style={style} />)}
    </div>
  );
}
