import { AddressForm, LoginForm, NameForm, SignUpForm } from './AccountForms';

const FORMS = { login: LoginForm, signup: SignUpForm, name: NameForm, address: AddressForm };

// `account` is { form, ...options }, or null when nothing is open
export default function AccountModal({ account, setAccount, ...shared }) {
  if (!account) return null;
  const { form, ...options } = account;
  const Form = FORMS[form];
  return (
    <Form
      key={form}
      onClose={() => setAccount(null)}
      onOpen={(next, nextOptions) => setAccount({ form: next, ...nextOptions })}
      {...shared}
      {...options}
    />
  );
}
