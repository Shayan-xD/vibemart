import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const POLICIES = [
  { id: 'privacy', title: 'Privacy policy', image: '/Privacy.avif', text: 'We collect only the data required to process your order: name, address and email. Payments are handled by Stripe, and no card details are stored on our servers. We never sell or share your personal information with third parties.' },
  { id: 'terms', title: 'Terms of service', image: '/TermsPolicy.avif', text: 'By placing an order you confirm you are at least 18 years old. Prices displayed include VAT where applicable. We may cancel orders suspected of fraud or if stock is unavailable. Digital content is non-refundable once downloaded.' },
  { id: 'shipping', title: 'Shipping and handling', image: '/Shipping.avif', text: 'Orders of $16.67 or more, tax included, ship free. Smaller orders ship for a flat $1.67.' },
  { id: 'returns', title: 'Returns and refunds', image: '/Returns.avif', text: 'You have 14 calendar days from delivery to return any item. It must be unused and in its original packaging. Refunds are issued within 5 business days after we receive and inspect the return. You pay for return shipping unless the item is faulty.' },
];

// The footer links open one policy, for example /#returns
export default function PolicyStrip() {
  const location = useLocation();
  const section = useRef(null);
  const [active, setActive] = useState(0);
  const policy = POLICIES[active];

  useEffect(() => {
    const index = POLICIES.findIndex(({ id }) => `#${id}` === location.hash);
    if (index < 0) return;
    setActive(index);
    section.current.scrollIntoView();
  }, [location]);

  return (
    <section ref={section} className="lp-policies">
      <div className="lp-wrap">
        <h2 className="lp-h2">Our policies</h2>
        <div>
          <div className="lp-policy-list">
            {POLICIES.map(({ id, title }, index) => (
              <button key={id} type="button" aria-pressed={index === active} onClick={() => setActive(index)} className="display">{title}</button>
            ))}
          </div>
          <div aria-live="polite">
            <div key={policy.id} className="store-fade">
              <img src={policy.image} alt="" loading="lazy" />
              <p>{policy.text}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
