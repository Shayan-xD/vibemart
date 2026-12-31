import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { saveSeller } from '../../features/sellerSlice';
import { fetchProducts } from '../../features/productSlice';
import { plural } from '../../app/adminStats';
import useForm from '../forms/useForm';
import { useAdmin } from './context';
import { Field, Panel } from './parts';

const RULES = {
  company: (value) => (value.trim() ? undefined : 'Enter the company name.'),
  email: (value) => (/^\S+@\S+\.\S+$/.test(value.trim()) ? undefined : 'Enter an email such as name@shop.com.'),
};

function SellerForm({ seller, close }) {
  const dispatch = useDispatch();
  const { toast } = useAdmin();
  const { field, handleSubmit, busy, formError } = useForm({
    initial: { company: seller?.company || '', email: seller?.email || '', status: seller?.status || 'active' },
    rules: RULES,
    onSubmit: async ({ company, email, status }) => {
      const saved = await dispatch(saveSeller({ id: seller?.id, company: company.trim(), email: email.trim(), status })).unwrap();
      if (seller && saved.email !== seller.email) dispatch(fetchProducts(true)); // its products now have the new email
      toast(`${saved.company} saved`);
      close();
    },
  });
  return (
    <form id="seller-form" className="adm-form" noValidate onSubmit={handleSubmit}>
      {formError && <p className="adm-alert adm-wide" role="alert">{formError}</p>}
      <Field label="Company" field={field('company')} wide maxLength={255} />
      <Field label="Email" field={field('email')} wide type="email" maxLength={255} />
      <Field label="Status" field={field('status')} wide as="select"><option value="active">Active</option><option value="inactive">Inactive</option></Field>
      <p className="adm-soft adm-wide">You can&apos;t add new products for an inactive seller. The products it already has stay in the shop.</p>
      <button type="submit" hidden disabled={busy} />
    </form>
  );
}

export default function SellerPanel({ id, onClose }) {
  const [seller] = useState(useSelector((state) => state.sellerList.sellerList.find((one) => one.id === id)));
  const count = useSelector((state) => state.products.productList.filter((product) => product.sellerEmail === seller?.email).length);
  if (id !== 'new' && !seller) return null;
  return (
    <Panel
      form
      title={seller ? 'Edit seller' : 'Add seller'}
      subtitle={seller ? plural(count, 'product') : 'You can add products for this seller next.'}
      onClose={onClose}
      footer={(close) => (
        <>
          <button type="submit" form="seller-form" className="adm-button adm-main">Save seller</button>
          <button type="button" className="adm-button" onClick={close}>Cancel</button>
        </>
      )}
    >
      {(close) => <SellerForm seller={seller} close={close} />}
    </Panel>
  );
}
