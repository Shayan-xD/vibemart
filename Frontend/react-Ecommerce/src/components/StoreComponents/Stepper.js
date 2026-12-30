import { FaMinus, FaPlus } from 'react-icons/fa';

const button = 'flex h-11 w-11 items-center justify-center text-sm hover:enabled:bg-brand-tint disabled:opacity-30';

export default function Stepper({ value, max, onChange, disabled, label, labelledBy }) {
  return (
    <div role="group" aria-label={label} aria-labelledby={labelledBy} className="flex w-fit items-center rounded-[3px] border-2 border-ink">
      <button type="button" aria-label="One less" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className={button}><FaMinus /></button>
      <output aria-live="polite" className="w-10 text-center font-semibold">{value}</output>
      <button type="button" aria-label="One more" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className={button}><FaPlus /></button>
    </div>
  );
}
