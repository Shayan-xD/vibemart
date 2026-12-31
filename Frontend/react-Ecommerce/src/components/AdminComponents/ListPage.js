import { downloadCsv } from '../../app/csv';
import { plural } from '../../app/adminStats';
import { pageOf, useListParams } from '../../app/useListParams';
import { useAdmin } from './context';
import { icons } from './icons';
import { Empty, PageHead, Pages, Table, Tabs } from './parts';

const PAGE_SIZE = 10;

const found = (text, words) => {
  const all = text.toLowerCase();
  return words.toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean).every((word) => all.includes(word));
};

// A page with a searchable table.
// tabs: { name, label, of(row), options: [key, text, rare] }, a rare tab only shows when it has rows
// filters: [{ name, label, options: [value, text], test(row, value) }]
// csv: { name, word, toRows(rows) }
export default function ListPage({ title, subtitle, icon, add, rows, columns, rowKey, defaultSort, search, tabs, filters = [], csv, onOpen, empty, noMatch }) {
  const { toast } = useAdmin();
  const list = useListParams(defaultSort);
  const text = list.get('q');
  const tab = tabs ? list.get(tabs.name) : '';

  const matching = rows.filter((row) => found(search.of(row), text) && filters.every(({ name, test }) => !list.get(name) || test(row, list.get(name))));
  const visible = tab ? matching.filter((row) => tabs.of(row) === tab) : matching;
  const { sorted, current, shown } = pageOf(visible, columns, list, PAGE_SIZE);

  const tabOptions = tabs && [['', 'All', matching.length], ...tabs.options
    .map(([key, name, rare]) => [key, name, matching.filter((row) => tabs.of(row) === key).length, rare])
    .filter(([key, , count, rare]) => !rare || count || key === tab)];

  const exportCsv = () => {
    downloadCsv(csv.name, csv.toRows(sorted));
    toast(`Exported ${plural(sorted.length, csv.word)}`);
  };

  const [emptyTitle, emptyText] = rows.length ? noMatch?.(list) || ['Nothing matches', 'Change the search or the filters.'] : empty;

  return (
    <>
      <PageHead
        title={title}
        actions={(
          <>
            <button type="button" className="adm-button" disabled={!visible.length} onClick={exportCsv}>{icons.download}Export CSV</button>
            {add && <button type="button" className="adm-button adm-main" onClick={add.onClick}>{icons.plus}{add.text}</button>}
          </>
        )}
      >
        {subtitle}
      </PageHead>

      <section className="adm-card adm-clip adm-enter" style={{ '--order': 1 }}>
        {tabs && <Tabs label={tabs.label} options={tabOptions} value={tab} onChange={(value) => list.change({ [tabs.name]: value })} />}
        <div className="adm-filters">
          <div className="adm-filter-search">
            {icons.search}
            <input type="search" className="adm-input" placeholder={search.hint} aria-label={`Search ${title.toLowerCase()}`} value={text} onChange={(event) => list.change({ q: event.target.value })} />
          </div>
          {filters.map(({ name, label, options }) => (
            <select key={name} className="adm-input" aria-label={label} value={list.get(name)} onChange={(event) => list.change({ [name]: event.target.value })}>
              <option value="">{label}</option>
              {options.map(([value, option]) => <option key={value} value={value}>{option}</option>)}
            </select>
          ))}
        </div>
        {shown.length ? (
          <>
            <Table columns={columns} rows={shown} rowKey={rowKey} onOpen={onOpen} sort={list.sort} onSort={list.sortBy} />
            <Pages page={current} size={PAGE_SIZE} total={visible.length} onChange={(page) => list.change({ page: String(page) })} />
          </>
        ) : <Empty icon={icon} title={emptyTitle} onClear={rows.length ? list.clear : undefined}>{emptyText}</Empty>}
      </section>
    </>
  );
}
