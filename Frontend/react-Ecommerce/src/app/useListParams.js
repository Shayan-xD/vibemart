import { useSearchParams } from 'react-router-dom';

// Keeps a list's search, filters, sorting and page in the address, so refresh and Back work.
export function useListParams(defaultSort) {
  const [params, setParams] = useSearchParams();
  const get = (name) => params.get(name) || '';
  const [key, direction] = (get('sort') || defaultSort).split(':');
  const change = (changes) => setParams((current) => {
    const next = new URLSearchParams(current);
    Object.entries({ page: '', ...changes }).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)));
    return next;
  }, { replace: true });
  return {
    get,
    change,
    clear: () => setParams({}, { replace: true }),
    page: Math.max(1, Number(get('page')) || 1),
    sort: [key, direction === 'up' ? 1 : -1],
    sortBy: (column) => change({ sort: `${column}:${column === key && direction === 'up' ? 'down' : 'up'}` }),
  };
}

// Sorts and cuts the rows to one page. `columns` tell how to compare, see parts.js.
export function pageOf(rows, columns, { sort, page }, size) {
  const valueOf = columns.find((column) => column.key === sort[0])?.sortBy || (() => 0);
  const sorted = [...rows].sort((a, b) => {
    const [x, y] = [valueOf(a), valueOf(b)];
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sort[1];
  });
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
  return { sorted, current, shown: sorted.slice((current - 1) * size, current * size) };
}
