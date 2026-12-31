// Building blocks shared by the admin pages
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { photo } from '../../app/catalog';
import { useMediaQuery } from '../../app/useMediaQuery';
import { statusLabel } from '../../app/orders';
import { icons } from './icons';

const TONES = { requires_action: 'pending', failed: 'cancelled' }; // statuses without a colour of their own
export const toneOf = (status) => `var(--status-${TONES[status] || status})`;
export const useCalm = () => useMediaQuery('(prefers-reduced-motion: reduce)');

export const PageHead = ({ title, children, actions }) => (
  <div className="adm-head adm-enter">
    <div>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
    <div className="adm-actions">{actions}</div>
  </div>
);

export const StatusBadge = ({ status }) => <span className="adm-badge" style={{ '--tone': toneOf(status) }}>{statusLabel(status)}</span>;
export const Avatar = ({ name }) => <span className="adm-avatar" aria-hidden="true">{(name || '?')[0].toUpperCase()}</span>;
export const Photo = ({ src }) => <span className="adm-photo">{src && <img src={photo(src, 160)} alt="" loading="lazy" />}</span>;

export function Empty({ icon, title, children, onClear }) {
  return (
    <div className="adm-empty">
      <i>{icons[icon]}</i>
      <b>{title}</b>
      {children}
      {onClear && <div><button type="button" className="adm-button" style={{ marginTop: 16 }} onClick={onClear}>Clear filters</button></div>}
    </div>
  );
}

// Counts up to the new value
export function CountUp({ value, format = String }) {
  const calm = useCalm();
  const [shown, setShown] = useState(calm ? value : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (calm) {
      from.current = value;
      setShown(value);
      return undefined;
    }
    const start = from.current;
    const began = performance.now();
    let frame;
    const step = (now) => {
      const part = Math.min(1, Math.max(0, (now - began) / 850));
      from.current = start + (value - start) * (1 - (1 - part) ** 4);
      setShown(part === 1 ? value : from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, calm]);
  return format(shown);
}

// Moves a bar or pill under the pressed button
function useMarker(selected, inset = 0) {
  const box = useRef(null);
  const [marker, setMarker] = useState({ opacity: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const button = box.current?.querySelector('[aria-pressed=true]');
      if (button) setMarker({ width: button.offsetWidth - inset * 2, transform: `translateX(${button.offsetLeft + inset}px)` });
    };
    place();
    const watcher = new ResizeObserver(place); // the font arrives later, and counts change
    box.current.querySelectorAll('button').forEach((button) => watcher.observe(button));
    return () => watcher.disconnect();
  }, [selected, inset]);
  return [box, marker];
}

export function Segments({ options, value, onChange, label, className = '' }) {
  const [box, marker] = useMarker(value);
  return (
    <div ref={box} className={`adm-segments ${className}`} role="group" aria-label={label}>
      <i style={marker} />
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

export function Tabs({ options, value, onChange, label }) {
  const [box, marker] = useMarker(value, 12);
  return (
    <div ref={box} className="adm-tabs" role="group" aria-label={label}>
      {options.map(([key, text, count]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}<small>{count}</small></button>
      ))}
      <i style={marker} />
    </div>
  );
}

// columns: { key, title, cell(row), right, wideOnly, unit }. `sort` is [key, 1 or -1].
export function Table({ columns, rows, rowKey, onOpen, sort, onSort }) {
  const classes = ({ right, wideOnly }) => [right && 'adm-right', wideOnly && 'adm-wide-only'].filter(Boolean).join(' ') || undefined;
  return (
    <div className="adm-table">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={classes(column)} aria-sort={sort?.[0] === column.key ? (sort[1] > 0 ? 'ascending' : 'descending') : undefined}>
                {sort ? <button type="button" onClick={() => onSort(column.key)}>{column.title}{icons.chevronDown}</button> : column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row)} className="adm-row" style={{ '--order': index }} onClick={() => onOpen(row)}>
              {columns.map((column) => <td key={column.key} className={classes(column)} data-l={typeof column.unit === 'function' ? column.unit(row) : column.unit}>{column.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pages({ page, size, total, onChange }) {
  const pages = Math.ceil(total / size);
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) < 2);
  return (
    <div className="adm-pages">
      <span>{(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}</span>
      {pages > 1 && (
        <div>
          <button type="button" className="adm-button" aria-label="Previous page" disabled={page === 1} onClick={() => onChange(page - 1)}>{icons.chevronLeft}</button>
          {near.map((n) => (
            <button key={n} type="button" className="adm-button" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>{n}</button>
          ))}
          <button type="button" className="adm-button" aria-label="Next page" disabled={page === pages} onClick={() => onChange(page + 1)}>{icons.chevronRight}</button>
        </div>
      )}
    </div>
  );
}

// The browser's own dialog keeps the focus inside and closes with Escape
function useDialog(onClose) {
  const dialog = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const calm = useCalm();

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    if (!element.open) element.showModal();
    return () => {
      element.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(onClose, calm ? 0 : 210);
    return () => clearTimeout(timer);
  }, [leaving, calm, onClose]);

  const close = useCallback(() => setLeaving(true), []);
  const onCancel = (event) => {
    if (event.target !== dialog.current) return; // for example a closed file picker
    event.preventDefault();
    close();
  };
  return { dialog, leaving, close, onCancel };
}

// Slides in from the right. `children` and `footer` can be functions that get close().
// A panel with a form does not close by a click beside it, so nothing typed is lost by accident.
export function Panel({ title, subtitle, footer, form, onClose, children }) {
  const { dialog, leaving, close, onCancel } = useDialog(onClose);
  const show = (part) => (typeof part === 'function' ? part(close) : part);
  return (
    <dialog
      ref={dialog}
      className={`adm-panel ${leaving ? 'is-leaving' : ''}`}
      aria-label={title}
      onCancel={onCancel}
      onMouseDown={(event) => { if (!form && event.target === dialog.current && event.clientX < dialog.current.getBoundingClientRect().left) close(); }}
    >
      <header>
        <div><h2>{title}</h2><small>{subtitle}</small></div>
        <button type="button" className="adm-icon-button" aria-label="Close" onClick={close}>{icons.close}</button>
      </header>
      <div className="adm-panel-body">{show(children)}</div>
      {footer && <footer>{show(footer)}</footer>}
    </dialog>
  );
}

// Asks before something is deleted. `onConfirm` returns a promise.
export function Confirm({ title, children, action, keep, onConfirm, onClose }) {
  const { dialog, leaving, close, onCancel } = useDialog(onClose);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    if (!(await onConfirm())) setBusy(false);
  };
  return (
    <dialog ref={dialog} className={`adm-confirm ${leaving ? 'is-leaving' : ''}`} aria-label={title} onCancel={onCancel}>
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="adm-actions">
        <button type="button" className="adm-button" onClick={close}>{keep}</button>
        <button type="button" className="adm-button adm-danger" disabled={busy} onClick={confirm}>{icons.trash}{action}</button>
      </div>
    </dialog>
  );
}

// `field` comes from useForm
export function Field({ label, field, wide, as: Tag = 'input', children, ...props }) {
  const { error, ...input } = field;
  return (
    <label className={`${wide ? 'adm-wide' : ''} ${error ? 'is-bad' : ''}`}>
      {label}
      <Tag className="adm-input" aria-invalid={Boolean(error)} {...input} {...props}>{children}</Tag>
      <span className="adm-error" role={error ? 'alert' : undefined}>{error}</span>
    </label>
  );
}

const Bone = ({ width, height, style }) => <div className="adm-skeleton" style={{ width, height, ...style }} />;

export function Loading({ list }) {
  return (
    <div role="status" aria-label="Loading">
      <div className="adm-head">
        <div><Bone width={170} height={28} /><Bone width={230} height={16} style={{ marginTop: 8 }} /></div>
        <Bone width={250} height={42} />
      </div>
      {list ? (
        <div className="adm-card adm-pad">
          <Bone width="60%" height={30} />
          {[1, 2, 3, 4, 5, 6, 7].map((n) => <Bone key={n} width="100%" height={44} style={{ marginTop: 18 }} />)}
        </div>
      ) : (
        <>
          <div className="adm-stats">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="adm-card adm-pad"><Bone width="60%" height={34} /><Bone width="45%" height={30} style={{ margin: '16px 0 12px' }} /><Bone width="75%" height={18} /></div>
            ))}
          </div>
          <div className="adm-columns">
            <div className="adm-card adm-pad"><Bone width="35%" height={22} /><Bone width="100%" height={290} style={{ marginTop: 22 }} /></div>
            <div className="adm-card adm-pad"><Bone width="55%" height={22} /><Bone width={190} height={190} style={{ margin: '22px auto', borderRadius: '50%' }} /><Bone width="100%" height={60} /></div>
          </div>
        </>
      )}
    </div>
  );
}
