import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { adminApi, setAdminToken } from '../../app/adminApi';
import { apiError } from '../../app/apiError';
import useForm from '../forms/useForm';
import { ThemeButton } from './TopBar';

export default function AdminLogin({ onTheme }) {
  const [shown, setShown] = useState(false);
  const { field, handleSubmit, busy, formError } = useForm({
    initial: { email: '', password: '' },
    rules: {
      email: (value) => (value.trim() ? undefined : 'Enter your email.'),
      password: (value) => (value ? undefined : 'Enter your password.'),
    },
    onSubmit: async ({ email, password }) => {
      try {
        const { data } = await adminApi.post('/admin/login', { email, password });
        setAdminToken(data.token);
      } catch (error) {
        throw new Error(apiError(error, 'We could not log you in. Try again.'));
      }
    },
  });
  const { error: emailError, ...email } = field('email');
  const { error: passwordError, ...password } = field('password');

  return (
    <main className="adm-login">
      <ThemeButton onClick={onTheme} />
      <form noValidate onSubmit={handleSubmit} className="adm-card adm-enter">
        <img src="/VibeMart-NavLogo.png" alt="VibeMart" className="adm-logo" />
        <h1>Admin login</h1>
        <p className="adm-soft">For shop staff only.</p>

        <label className="adm-field">
          Email
          <input {...email} type="email" autoComplete="username" className="adm-input" aria-invalid={Boolean(emailError)} aria-describedby="adm-email-error" />
        </label>
        <p id="adm-email-error" className="adm-error" role="alert">{emailError}</p>

        <label className="adm-field" htmlFor="adm-password">Password</label>
        <div className="adm-password">
          <input {...password} id="adm-password" type={shown ? 'text' : 'password'} autoComplete="current-password" className="adm-input" aria-invalid={Boolean(passwordError)} aria-describedby="adm-password-error" />
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'}>
            {shown ? <FiEyeOff size={20} /> : <FiEye size={20} />}
          </button>
        </div>
        <p id="adm-password-error" className="adm-error" role="alert">{passwordError}</p>

        {formError && <p className="adm-alert" role="alert">{formError}</p>}
        <button type="submit" className="adm-button adm-main" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <Link to="/" className="adm-back">Back to the shop</Link>
      </form>
    </main>
  );
}
