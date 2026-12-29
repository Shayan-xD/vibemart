export default function CountBadge({ count }) {
  if (!count) return null;
  return <span aria-hidden="true" className="nav-count">{count > 99 ? '99+' : count}</span>;
}
