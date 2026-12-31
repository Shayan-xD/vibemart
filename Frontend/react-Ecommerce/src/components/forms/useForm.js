import { useRef, useState } from 'react';

// Shared form logic: checks a field when it is left, then the whole form on submit.
// `rules` maps a field name to a function that returns an error message or undefined.
export default function useForm({ initial, rules = {}, onSubmit }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false); // blocks a second submit before React re-renders

  const check = (name, value) => rules[name]?.(value);

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      if (errors[name]) setErrors((current) => ({ ...current, [name]: check(name, value) }));
    },
    onBlur: () => {
      if (values[name]) setErrors((current) => ({ ...current, [name]: check(name, values[name]) }));
    },
  });

  const setValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: check(name, value) }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const found = {};
    Object.keys(rules).forEach((name) => {
      const message = check(name, values[name]);
      if (message) found[name] = message;
    });
    setErrors(found);
    setFormError('');
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.elements[firstInvalid]?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (reason) {
      setFormError(typeof reason === 'string' ? reason : reason?.message || 'Something went wrong. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return { field, values, errors, setValue, handleSubmit, busy, formError };
}
