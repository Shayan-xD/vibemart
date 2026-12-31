// The earlier product and seller screens, until their new pages are built
import { useState } from 'react';
import ProductForm from './ProductForm';
import SellerForm from './SellerForm';
import ViewProducts from './ViewProducts';
import ViewSellers from './ViewSellers';
import { PageHead, Panel, Segments } from './parts';

function OldScreen({ title, one, List, Form, editProp }) {
  const [view, setView] = useState('list');
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageHead title={title} actions={<Segments label={title} options={[['list', `All ${title.toLowerCase()}`], ['add', `Add ${one}`]]} value={view} onChange={setView} />} />
      <section className="adm adm-card adm-old adm-enter" data-theme="light" style={{ '--order': 1 }}>{view === 'add' ? <Form /> : <List onEdit={setEditing} />}</section>
      {editing && (
        <Panel title={`Edit ${one}`} onClose={() => setEditing(null)}>
          <div className="adm adm-old" data-theme="light"><Form {...{ [editProp]: editing }} onClose={() => setEditing(null)} /></div>
        </Panel>
      )}
    </>
  );
}

export const OldProducts = () => <OldScreen title="Products" one="product" List={ViewProducts} Form={ProductForm} editProp="productToEdit" />;
export const OldSellers = () => <OldScreen title="Sellers" one="seller" List={ViewSellers} Form={SellerForm} editProp="sellerToEdit" />;
