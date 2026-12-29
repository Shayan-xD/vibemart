const PATH = 'M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z';

function Row({ className }) {
  return (
    <span className={`flex w-max ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 20 20" className="h-[1em] w-[1em] shrink-0 fill-current">
          <path d={PATH} />
        </svg>
      ))}
    </span>
  );
}

export default function Stars({ value, className = '' }) {
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className={`relative inline-block ${className}`}>
      <Row className="text-neutral-300" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
        <Row className="text-amber-600" />
      </span>
    </span>
  );
}
