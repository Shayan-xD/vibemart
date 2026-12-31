import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { deleteProduct, saveProduct } from '../../features/productSlice';
import { photo as sized } from '../../app/catalog';
import { isPaid } from '../../app/orders';
import { sumItems } from '../../app/adminStats';
import useForm from '../forms/useForm';
import { useAdmin } from './context';
import { icons } from './icons';
import { Confirm, Field, Panel } from './parts';

const SUBCATEGORIES = {
  Clothing: ['Men', 'Women', 'Kids', 'Shoes', 'Accessories'],
  Electronics: ['Mobiles', 'Laptops', 'Cameras', 'Tablets', 'Wearables'],
  Gaming: ['Consoles', 'Games', 'Accessories', 'Controllers', 'Headsets'],
  Home: ['Furniture', 'Kitchen', 'Decor', 'Bedding', 'Appliances'],
  Sports: ['Wearables', 'Equipment', 'Outdoor', 'Footwear', 'Accessories'],
};
const MAX_PHOTO = 10 * 1024 * 1024;

const RULES = {
  image: (value) => (value ? undefined : 'Add a photo.'),
  name: (value) => (value.trim() ? undefined : 'Enter a name.'),
  price: (value) => (/^\d{1,6}(\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0 ? undefined : 'Enter a price such as 29.99.'),
  stock: (value) => (/^\d{1,6}$/.test(value.trim()) ? undefined : 'Enter a whole number.'),
  category: (value) => (value ? undefined : 'Choose a category.'),
  subCategory: (value) => (value ? undefined : 'Choose a subcategory.'),
  seller: (value) => (value ? undefined : 'Choose a seller.'),
  features: (value) => (value.length > 200 ? 'Keep the features under 200 characters together.' : undefined),
};

const readPhoto = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

function Photos({ label, photos, error, button, multiple, onAdd, onRemove }) {
  const [problem, setProblem] = useState('');
  const choose = async (event) => {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.some((file) => !/^image\/(jpeg|png|webp|gif)$/.test(file.type))) return setProblem('Choose a JPG, PNG, WebP or GIF file.');
    if (files.some((file) => file.size > MAX_PHOTO)) return setProblem('Choose a photo smaller than 10 MB.');
    try {
      onAdd(await Promise.all(files.map(readPhoto)));
      return setProblem('');
    } catch {
      return setProblem("This photo can't be read. Choose another one.");
    }
  };
  const message = problem || error;
  return (
    <div className={`adm-wide ${message ? 'is-bad' : ''}`}>
      <span className="adm-strong">{label}</span>
      <div className="adm-photos">
        {photos.map((src, index) => (
          <div key={src.slice(-60) + index} className="adm-photo">
            <img src={sized(src, 200)} alt={`${label} ${index + 1}`} />
            {onRemove && <button type="button" className="adm-icon-button" aria-label={`Remove photo ${index + 1}`} onClick={() => onRemove(index)}>{icons.close}</button>}
          </div>
        ))}
        <label>{icons.upload}<span>{button}</span><input type="file" name={multiple ? undefined : 'image'} accept="image/jpeg,image/png,image/webp,image/gif" multiple={multiple} onChange={choose} /></label>
      </div>
      <span className="adm-error" role={message ? 'alert' : undefined}>{message}</span>
    </div>
  );
}

const Choices = ({ options }) => <><option value="">Choose</option>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</>;

function ProductForm({ product, close }) {
  const dispatch = useDispatch();
  const { toast } = useAdmin();
  const sellers = useSelector((state) => state.sellerList.sellerList);
  const { field, values, errors, setValue, handleSubmit, busy, formError } = useForm({
    initial: {
      image: product?.image || '',
      more: product?.lifestyleImages || [],
      name: product?.name || '',
      price: product ? Number(product.price).toFixed(2) : '',
      stock: product ? String(product.stockQuantity) : '',
      category: product?.category || '',
      subCategory: product?.subCategory || '',
      seller: product?.sellerEmail || '',
      features: (product?.feature || '').split('|').map((text) => text.trim()).filter(Boolean).join('\n'),
      description: product?.description || '',
    },
    rules: RULES,
    onSubmit: async (form) => {
      const saved = await dispatch(saveProduct({
        id: product?.id,
        name: form.name.trim(),
        category: form.category,
        subCategory: form.subCategory,
        price: Number(form.price).toFixed(2),
        image: form.image,
        lifestyleImages: form.more,
        stockQuantity: Number(form.stock),
        stockBefore: product?.stockQuantity,
        feature: form.features.split('\n').map((line) => line.trim()).filter(Boolean).join(' | '),
        description: form.description.trim(),
        sellerEmail: form.seller,
      })).unwrap();
      toast(`${saved.name} saved`);
      close();
    },
  });

  const category = field('category');
  const subs = SUBCATEGORIES[values.category] || [];
  const known = !values.subCategory || subs.includes(values.subCategory) ? subs : [...subs, values.subCategory];
  // Inactive sellers can't get new products, but a product keeps the seller it has
  const choices = sellers.filter((seller) => seller.status === 'active' || seller.email === product?.sellerEmail);

  return (
    <form id="product-form" className="adm-form" noValidate onSubmit={handleSubmit}>
      {formError && <p className="adm-alert adm-wide" role="alert">{formError}</p>}
      <Photos label="Main photo" photos={values.image ? [values.image] : []} error={errors.image} button={values.image ? 'Replace the photo' : 'Choose a photo'} onAdd={([src]) => src && setValue('image', src)} />
      <Photos label="More photos" photos={values.more} button="Add photos" multiple onAdd={(added) => setValue('more', [...values.more, ...added])} onRemove={(index) => setValue('more', values.more.filter((_, i) => i !== index))} />
      <Field label="Name" field={field('name')} wide maxLength={255} />
      <Field label="Price in USD" field={field('price')} inputMode="decimal" />
      <Field label="In stock" field={field('stock')} inputMode="numeric" />
      <Field label="Category" field={{ ...category, onChange: (event) => { category.onChange(event); setValue('subCategory', ''); } }} as="select">
        <Choices options={Object.keys(SUBCATEGORIES).map((name) => [name, name])} />
      </Field>
      <Field label="Subcategory" field={field('subCategory')} as="select" disabled={!values.category}><Choices options={known.map((name) => [name, name])} /></Field>
      <Field label="Seller" field={field('seller')} wide as="select"><Choices options={choices.map((seller) => [seller.email, seller.company])} /></Field>
      <Field label="Features, one per line" field={field('features')} wide as="textarea" />
      <Field label="Description" field={field('description')} wide as="textarea" />
      <button type="submit" hidden disabled={busy} />
      {busy && <p className="adm-soft adm-wide" role="status">Saving the product...</p>}
    </form>
  );
}

export default function ProductPanel({ id, onClose }) {
  const dispatch = useDispatch();
  const { toast } = useAdmin();
  const [product] = useState(useSelector((state) => state.products.productList.find((one) => one.id === id)));
  const orders = useSelector((state) => state.orders.allOrders);
  const [asking, setAsking] = useState(false);
  const stopAsking = useCallback(() => setAsking(false), []);
  if (id !== 'new' && !product) return null;

  const sold = product ? sumItems(orders.filter(isPaid), (item) => (item.productId === id ? id : null), (item) => item.quantity)[0]?.[1] || 0 : 0;

  const remove = async () => {
    try {
      await dispatch(deleteProduct(id)).unwrap();
      toast(`${product.name} deleted`);
      onClose();
      return true;
    } catch (message) {
      toast(message, 'bad');
      return false;
    }
  };

  return (
    <Panel
      form
      title={product ? 'Edit product' : 'Add product'}
      subtitle={product ? `${sold} sold, ${product.stockQuantity} in stock` : 'It appears in the shop as soon as you save it.'}
      onClose={onClose}
      footer={(close) => (
        <>
          <button type="submit" form="product-form" className="adm-button adm-main">Save product</button>
          {product
            ? <button type="button" className="adm-button adm-danger" onClick={() => setAsking(true)}>{icons.trash}Delete</button>
            : <button type="button" className="adm-button" onClick={close}>Cancel</button>}
        </>
      )}
    >
      {(close) => (
        <>
          <ProductForm product={product} close={close} />
          {asking && (
            <Confirm title={`Delete ${product.name}?`} action="Delete product" keep="Keep it" onConfirm={remove} onClose={stopAsking}>
              It disappears from the shop straight away. This can&apos;t be undone.
            </Confirm>
          )}
        </>
      )}
    </Panel>
  );
}
