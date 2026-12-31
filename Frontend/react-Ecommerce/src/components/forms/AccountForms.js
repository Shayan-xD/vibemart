import { useState } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { RegisterUser, login, saveProfile } from '../../features/userSlice';
import { apiError } from '../../app/apiError';
import FormModal from './FormModal';
import { Field, FormMessage, PasswordField, SubmitButton, TextButton } from './Fields';
import useForm from './useForm';
import { email as emailRule, newPassword, personName, required } from './rules';

export function LoginForm({ notice, onClose, onOpen, showToast }) {
  const dispatch = useDispatch();
  const { field, handleSubmit, busy, formError } = useForm({
    initial: { email: '', password: '' },
    rules: { email: emailRule, password: (value) => (value ? undefined : 'Enter your password.') },
    onSubmit: async ({ email, password }) => {
      const { user } = await dispatch(login({ email: email.trim(), password })).unwrap();
      onClose();
      showToast(`Welcome back, ${user.name}!`, 'success');
    },
  });

  return (
    <FormModal
      title="Log in"
      label={{ heading: 'Welcome back', name: 'Your cart and orders', lines: ['are where you left them.'] }}
      other={<>New to VibeMart? <TextButton onClick={() => onOpen('signup')}>Create an account</TextButton></>}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {notice && <FormMessage tone="success">{notice}</FormMessage>}
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <div>
          <PasswordField label="Password" autoComplete="current-password" {...field('password')} />
          <TextButton onClick={() => onOpen('forgot', { email: field('email').value })} className="mt-2">Forgot your password?</TextButton>
        </div>
        <FormMessage>{formError}</FormMessage>
        <SubmitButton busy={busy} busyText="Logging in...">Log in</SubmitButton>
      </form>
    </FormModal>
  );
}

export function SignUpForm({ onClose, onOpen, showToast }) {
  const dispatch = useDispatch();
  const { field, values, handleSubmit, busy, formError } = useForm({
    initial: { name: '', email: '', password: '' },
    rules: { name: personName, email: emailRule, password: newPassword },
    onSubmit: async (values) => {
      const account = { name: values.name.trim(), email: values.email.trim(), password: values.password };
      await dispatch(RegisterUser(account)).unwrap();
      try {
        await dispatch(login(account)).unwrap();
      } catch {
        onOpen('login', { notice: 'Your account is ready. Log in to continue.' });
        return;
      }
      onClose();
      showToast(`Welcome to VibeMart, ${account.name}!`, 'success');
    },
  });

  return (
    <FormModal
      title="Create an account"
      label={{ heading: 'Deliver to', name: values.name || 'Your name', lines: [values.email || 'Your email'] }}
      other={<>Already have an account? <TextButton onClick={() => onOpen('login')}>Log in</TextButton></>}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <Field label="Name" autoComplete="name" {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters." {...field('password')} />
        <FormMessage>{formError}</FormMessage>
        <SubmitButton busy={busy} busyText="Creating your account...">Create account</SubmitButton>
      </form>
    </FormModal>
  );
}

const resetRequest = (path, body) => axios.post(`http://localhost:8080/api/password-reset/${path}`, body);

export function ForgotPasswordForm({ email = '', onClose, onOpen }) {
  const [sentTo, setSentTo] = useState('');
  const { field, values, handleSubmit, busy, formError } = useForm({
    initial: { email },
    rules: { email: emailRule },
    onSubmit: async (values) => {
      try {
        await resetRequest('request', { email: values.email.trim() });
      } catch (error) {
        throw apiError(error, 'The link was not sent. Try again.');
      }
      setSentTo(values.email.trim());
    },
  });

  return (
    <FormModal
      title="Forgot your password?"
      intro={sentTo ? undefined : 'Enter the email you use for VibeMart. We will send you a link to choose a new password.'}
      label={{ heading: sentTo ? 'Link sent to' : 'Send the link to', name: sentTo || values.email || 'Your email' }}
      other={<><TextButton onClick={() => onOpen('login')}>Back to log in</TextButton></>}
      onClose={onClose}
    >
      {sentTo ? (
        <div className="store-fade space-y-5">
          <FormMessage tone="success">
            If <strong className="break-words font-medium">{sentTo}</strong> has an account, a link is on its way. It works once and expires in 15 minutes.
          </FormMessage>
          <p className="text-sm text-neutral-700">Nothing after a minute? Check your spam folder, then <TextButton onClick={() => setSentTo('')}>send it again</TextButton>.</p>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <Field label="Email" type="email" autoComplete="email" {...field('email')} />
          <FormMessage>{formError}</FormMessage>
          <SubmitButton busy={busy} busyText="Sending...">Send link</SubmitButton>
        </form>
      )}
    </FormModal>
  );
}

export function ResetPasswordForm({ token, onClose, onOpen }) {
  const { field, handleSubmit, busy, formError } = useForm({
    initial: { password: '' },
    rules: { password: newPassword },
    onSubmit: async ({ password }) => {
      try {
        await resetRequest('confirm', { token, password });
      } catch (error) {
        throw apiError(error, 'Your password was not changed. Try again.');
      }
      onOpen('login', { notice: 'Your password is changed. Log in with the new one.' });
    },
  });

  return (
    <FormModal
      title="Choose a new password"
      label={{ heading: 'After this', name: 'Log in with the new password', lines: ['The old one stops working.'] }}
      other={<>Link not working? <TextButton onClick={() => onOpen('forgot')}>Send a new one</TextButton></>}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters." {...field('password')} />
        <FormMessage>{formError}</FormMessage>
        <SubmitButton busy={busy} busyText="Saving...">Save new password</SubmitButton>
      </form>
    </FormModal>
  );
}

const useCurrentUser = () =>
  useSelector((state) => state.users.users.find((user) => user.email === state.users.logInEmail));

const addressLines = ({ addressLine1, addressLine2, city, state, postalCode, country }) => [
  [addressLine1, addressLine2].filter(Boolean).join(', '),
  [city, state, postalCode].filter(Boolean).join(', '),
  country,
];

export function NameForm({ onClose, showToast }) {
  const dispatch = useDispatch();
  const name = useSelector((state) => state.users.logInName);
  const address = useCurrentUser()?.shippingAddress;
  const { field, values, handleSubmit, busy, formError } = useForm({
    initial: { name },
    rules: { name: personName },
    onSubmit: async (values) => {
      await dispatch(saveProfile({ name: values.name.trim() })).unwrap();
      onClose();
      showToast('Your name is saved.', 'success');
    },
  });

  return (
    <FormModal
      title="Edit name"
      label={{ heading: 'Deliver to', name: values.name || 'Your name', lines: address ? addressLines(address) : [] }}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <Field label="Name" autoComplete="name" {...field('name')} />
        <FormMessage>{formError}</FormMessage>
        <SubmitButton busy={busy} busyText="Saving...">Save name</SubmitButton>
      </form>
    </FormModal>
  );
}

const ADDRESS_FIELDS = ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country'];

// autoComplete tells the browser which line is which, so autofill does not repeat the street in line 2
export function AddressForm({ onClose, showToast, onSaved }) {
  const dispatch = useDispatch();
  const saved = useCurrentUser()?.shippingAddress;
  const name = useSelector((state) => state.users.logInName);
  const { field, values, handleSubmit, busy, formError } = useForm({
    initial: {
      ...Object.fromEntries(ADDRESS_FIELDS.map((name) => [name, saved?.[name] || ''])),
      country: saved?.country || 'Pakistan',
    },
    rules: {
      addressLine1: required('Enter your street address.'),
      city: required('Enter your city.'),
      state: required('Enter your province or state.'),
      postalCode: required('Enter your postal code.'),
      country: required('Enter your country.'),
    },
    onSubmit: async (values) => {
      const shippingAddress = Object.fromEntries(ADDRESS_FIELDS.map((name) => [name, values[name].trim()]));
      if (shippingAddress.addressLine2 === shippingAddress.addressLine1) shippingAddress.addressLine2 = '';
      await dispatch(saveProfile({ shippingAddress })).unwrap();
      onClose();
      if (onSaved) onSaved();
      else showToast('Your address is saved.', 'success');
    },
  });

  return (
    <FormModal
      title="Shipping address"
      label={{ heading: 'Deliver to', name, lines: values.addressLine1 || values.city ? addressLines(values) : ['Your address'] }}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <Field label="Street address" autoComplete="address-line1" {...field('addressLine1')} />
        <Field label="Apartment, suite or floor" optional autoComplete="address-line2" {...field('addressLine2')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City" autoComplete="address-level2" {...field('city')} />
          <Field label="Province or state" autoComplete="address-level1" {...field('state')} />
          <Field label="Postal code" autoComplete="postal-code" {...field('postalCode')} />
          <Field label="Country" autoComplete="country-name" {...field('country')} />
        </div>
        <FormMessage>{formError}</FormMessage>
        <SubmitButton busy={busy} busyText="Saving...">Save address</SubmitButton>
      </form>
    </FormModal>
  );
}
