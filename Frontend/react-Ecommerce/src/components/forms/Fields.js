import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const inputClass = (error) =>
  `block h-11 w-full rounded border bg-white px-3 text-base text-neutral-900 focus:border-brand focus:ring-1 focus:ring-brand read-only:bg-neutral-100 sm:text-[15px] ${
    error ? 'border-red-700' : 'border-neutral-400'
  }`;

export function Field({ label, hint, error, name, optional, className = '', children, ...input }) {
  const id = `field-${name}`;
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-neutral-600"> (optional)</span>}
      </label>
      <div className="relative">
        <input id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={described} className={`${inputClass(error)} ${children ? 'pr-12' : ''}`} {...input} />
        {children}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-[13px] text-neutral-600">{hint}</p>}
      {error && <p id={`${id}-error`} className="store-fade mt-1 text-[13px] text-red-700">{error}</p>}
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
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded text-neutral-600 hover:text-neutral-900"
      >
        {shown ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
      </button>
    </Field>
  );
}

export function FormMessage({ children, tone = 'error' }) {
  if (!children) return null;
  const look = tone === 'error' ? 'border-red-700 bg-red-50 text-red-800' : 'border-green-800 bg-green-50 text-green-900';
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`store-fade rounded border px-3 py-2.5 text-sm ${look}`}>{children}</p>;
}

export function SubmitButton({ busy, busyText, children }) {
  return (
    <button
      type="submit"
      aria-disabled={busy}
      className={`h-12 w-full rounded font-medium text-white transition-colors duration-150 ${busy ? 'cursor-wait bg-brand/70' : 'bg-brand hover:bg-brand-dark'}`}
    >
      {busy ? busyText : children}
    </button>
  );
}

export function TextButton({ children, className = '', ...button }) {
  return (
    <button type="button" className={`rounded text-sm font-medium text-brand hover:underline ${className}`} {...button}>
      {children}
    </button>
  );
}
