import { useState } from 'react';

const policies = [
  {
    title: 'Privacy Policy',
    img: 'Privacy.avif',
    content: (
      <>
        <h3 className="text-3xl font-extrabold text-[#4B0082] mb-4">Privacy Policy</h3>
        <p className="text-lg text-gray-700 leading-relaxed">
          We collect only the data required to process your order: name, address, and email. All data is encrypted at rest and transmitted over TLS. Payments are handled by Stripe — no card details are stored on our servers. We never sell or share your personal information with third parties.
        </p>
      </>
    ),
  },
  {
    title: 'Terms of Service',
    img: 'TermsPolicy.avif',
    content: (
      <>
        <h3 className="text-3xl font-extrabold text-[#4B0082] mb-4">Terms of Service</h3>
        <p className="text-lg text-gray-700 leading-relaxed">
          By placing an order you confirm you are at least 18 years old. Prices displayed include VAT where applicable. We may cancel orders suspected of fraud or if stock is unavailable. Digital content is non-refundable once downloaded.
        </p>
      </>
    ),
  },
  {
    title: 'Shipping & Handling',
    img: 'Shipping.avif',
    content: (
      <>
        <h3 className="text-3xl font-extrabold text-[#4B0082] mb-4">Shipping & Handling</h3>
        <p className="text-lg text-gray-700 leading-relaxed">
          Orders are processed within 24 hours and shipped via carbon-neutral couriers. Domestic delivery: 2–5 business days; international: 5–10 days. Free shipping on basket totals ≥ €16.67; otherwise a flat €1.67 fee. All parcels are plastic-free.
        </p>
      </>
    ),
  },
  {
    title: 'Returns & Refunds',
    img: 'Returns.avif',
    content: (
      <>
        <h3 className="text-3xl font-extrabold text-[#4B0082] mb-4">Returns & Refunds</h3>
        <p className="text-lg text-gray-700 leading-relaxed">
          You have 14 calendar days from delivery to return any item. Product must be unused and in original packaging. Refunds are issued within 5 business days after we receive and inspect the return. Return shipping cost is covered by the customer unless the item is faulty.
        </p>
      </>
    ),
  },
];

export default function PolicySelector() {
  const [active, setActive] = useState(0);

  return (
    <section className="w-full bg-white py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-5xl font-extrabold text-[#4B0082] text-center mb-16">
          Our Policies
        </h2>

        {/* 4-column button row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {policies.map((p, i) => (
            <button
              key={p.title}
              onClick={() => setActive(i)}
              className={`rounded-2xl px-6 py-4 text-center transition-all duration-300 ${
                active === i
                  ? 'bg-[#4B0082] text-white shadow-xl scale-105'
                  : 'bg-gray-100 text-black hover:bg-gray-200'
              }`}
            >
              <div className="text-lg font-bold">{p.title}</div>
            </button>
          ))}
        </div>

        {/* Content area with image + text */}
        <div
          key={active}
          className="rounded-3xl border border-gray-200 overflow-hidden bg-white animate-fadeIn"
        >
          <img
            src={policies[active].img}
            alt={policies[active].title}
            className="w-full h-64 object-cover"
          />
          <div className="p-10">
            {policies[active].content}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out;
        }
      `}</style>
    </section>
  );
}