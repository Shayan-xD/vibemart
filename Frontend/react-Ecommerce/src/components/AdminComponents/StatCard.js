import { PERIODS } from '../../app/adminStats';
import { icons } from './icons';
import { CountUp } from './parts';
import { Sparkline } from './charts';

function Trend({ value, previous, format, before }) {
  if (value === previous) return <><span className="adm-pill is-even">No change</span> also {format(previous)} {before}</>;
  if (!previous) return <><span className="adm-pill">{icons.up}New</span> {format(0)} {before}</>;
  const change = ((value - previous) / previous) * 100;
  return (
    <>
      <span className={`adm-pill ${change < 0 ? 'is-down' : ''}`}>
        {change < 0 ? icons.down : icons.up}
        {Math.abs(change).toFixed(Number.isInteger(change) ? 0 : 1)}%
      </span>
      from {format(previous)} {before}
    </>
  );
}

const whole = (value) => Math.round(value).toLocaleString('en-US');

export default function StatCard({ icon, title, value, previous, format = whole, values, period, order }) {
  return (
    <article className="adm-card adm-stat adm-enter" style={{ '--order': order }}>
      <div className="adm-stat-title"><i>{icons[icon]}</i>{title}</div>
      <div className="adm-stat-value"><strong><CountUp value={value} format={format} /></strong><Sparkline values={values} /></div>
      <footer><Trend value={value} previous={previous} format={format} before={PERIODS[period].before} /></footer>
    </article>
  );
}
