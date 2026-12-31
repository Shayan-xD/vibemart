import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

export function Field({ label, hint, error, name, optional, className = '', children, ...input }) {
  const id = `field-${name}`;
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-ink/75"> (optional)</span>}
      </label>
      <div className="relative">
        <input id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={described} className={`account-field ${children ? 'pr-12' : ''}`} {...input} />
        {children}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-ink/75">{hint}</p>}
      {error && <p id={`${id}-error`} className="store-fade mt-1.5 text-[15px] font-semibold text-red-700">{error}</p>}
    </div>
  );
}

export function PasswordField(props) {
  const [shown, setShown] = useState(false);
  return (
    <Field {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" spellCheck={false}>
      <button
        type="button"
        aria-label={shown ? 'Hide password' : 'Show password'}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-[3px] text-xl text-ink/75 hover:text-ink"
      >
        {shown ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
      </button>
    </Field>
  );
}

export function FormMessage({ children, tone = 'error' }) {
  if (!children) return null;
  const look = tone === 'error' ? 'border-red-700 bg-[#FDECEC] text-red-900' : 'border-green-800 bg-green-50 text-green-900';
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`store-fade break-words border-l-8 px-4 py-3 ${look}`}>{children}</p>;
}

export function SubmitButton({ busy, busyText, children }) {
  return (
    <button
      type="submit"
      aria-disabled={busy}
      className="tape-button account-submit"
    >
      {busy ? busyText : children}
    </button>
  );
}

export function TextButton({ children, className = '', ...button }) {
  return (
    <button type="button" className={`rounded-[3px] font-semibold text-brand underline decoration-2 underline-offset-4 hover:decoration-4 ${className}`} {...button}>
      {children}
    </button>
  );
}
