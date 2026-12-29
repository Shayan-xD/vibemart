// /* WhyUsBlock.jsx */
// export default function WhyUsBlock() {
//   return (
//     <section className="w-full bg-white py-24 px-6">
//       <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12 text-center">

//         {/* Card 1 */}
//         <div
//           className="rounded-3xl border border-gray-200 p-10 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500"
//           style={{ animation: 'fadeInUp 0.7s both' }}
//         >
//           <div className="w-20 h-20 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-6">
//             <span className="text-4xl text-[#4B0082]">✓</span>
//           </div>
//           <h3 className="text-2xl font-extrabold text-black mb-3">Ethically Sourced</h3>
//           <p className="text-gray-700">
//             Every product is verified for quality, sustainability and fair-trade practices before it reaches you.
//           </p>
//         </div>

//         {/* Card 2 */}
//         <div
//           className="rounded-3xl border border-gray-200 p-10 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500"
//           style={{ animation: 'fadeInUp 0.7s 0.15s both' }}
//         >
//           <div className="w-20 h-20 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-6">
//             <span className="text-4xl text-[#4B0082]">€</span>
//           </div>
//           <h3 className="text-2xl font-extrabold text-black mb-3">Free Shipping ≥ €16.67</h3>
//           <p className="text-gray-700">
//             Spend the price of a coffee and we cover the courier. Otherwise a flat €1.67 shipping fee applies.
//           </p>
//         </div>

//         {/* Card 3 */}
//         <div
//           className="rounded-3xl border border-gray-200 p-10 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500"
//           style={{ animation: 'fadeInUp 0.7s 0.3s both' }}
//         >
//           <div className="w-20 h-20 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-6">
//             <span className="text-4xl text-[#4B0082]">↩</span>
//           </div>
//           <h3 className="text-2xl font-extrabold text-black mb-3">14-Day Returns</h3>
//           <p className="text-gray-700">
//             Changed your mind? Return any item within 14 days—no questions asked—and get a full refund.
//           </p>
//         </div>
//       </div>

//       <style jsx>{`
//         @keyframes fadeInUp {
//           from { opacity: 0; transform: translateY(50px); }
//           to { opacity: 1; transform: translateY(0); }
//         }
//       `}</style>
//     </section>
//   );
// }

import { motion } from 'framer-motion';

export default function WhyUsBlock() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.5,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 100 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 60,
        damping: 25,
        duration: 1.4,
      },
    },
    hover: {
      boxShadow: '0 10px 20px rgba(0,0,0,0.08)',
      transition: {
        duration: 0.4,
        ease: 'easeOut',
      },
    },
  };

  const iconVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 100,
        damping: 30,
        duration: 1.2,
      },
    },
  };

  return (
    <section className="w-full bg-white py-16">
      <motion.h2
        className="text-6xl font-extrabold text-black text-center mb-20"
        style={{ letterSpacing: '-0.03em', lineHeight: '1.2' }}
        initial={{ opacity: 0, y: -60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
      >
        Why We're Your Best Choice
      </motion.h2>
      <motion.div
        className="max-w-7xl mx-auto grid md:grid-cols-3 gap-16 text-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Card 1 */}
        <motion.div
          className="rounded-3xl border border-gray-200 p-12 bg-white"
          variants={cardVariants}
          whileHover="hover"
        >
          <motion.div
            className="w-28 h-28 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-8"
            variants={iconVariants}
          >
            <span className="text-5xl text-[#4B0082]">✓</span>
          </motion.div>
          <h3 className="text-3xl font-extrabold text-black mb-5">Ethically Sourced Products</h3>
          <p className="text-lg text-gray-700 leading-relaxed">
            We ensure every product meets the highest standards of quality, sustainability, and fair-trade practices. Shop with confidence knowing your purchase supports ethical producers and eco-friendly methods.
          </p>
        </motion.div>

        {/* Card 2 */}
        <motion.div
          className="rounded-3xl border border-gray-200 p-12 bg-white"
          variants={cardVariants}
          whileHover="hover"
        >
          <motion.div
            className="w-28 h-28 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-8"
            variants={iconVariants}
          >
            <span className="text-5xl text-[#4B0082]">€</span>
          </motion.div>
          <h3 className="text-3xl font-extrabold text-black mb-5">Free Shipping on Orders ≥ €16.67</h3>
          <p className="text-lg text-gray-700 leading-relaxed">
            Spend the equivalent of a coffee, and we’ll handle the shipping costs. For smaller orders, enjoy a flat €1.67 shipping fee, making delivery affordable and hassle-free.
          </p>
        </motion.div>

        {/* Card 3 */}
        <motion.div
          className="rounded-3xl border border-gray-200 p-12 bg-white"
          variants={cardVariants}
          whileHover="hover"
        >
          <motion.div
            className="w-28 h-28 mx-auto rounded-full bg-[#4B0082]/10 flex items-center justify-center mb-8"
            variants={iconVariants}
          >
            <span className="text-5xl text-[#4B0082]">↩</span>
          </motion.div>
          <h3 className="text-3xl font-extrabold text-black mb-5">Hassle-Free 14-Day Returns</h3>
          <p className="text-lg text-gray-700 leading-relaxed">
            Not satisfied? Return any item within 14 days—no questions asked. Our straightforward refund process ensures your peace of mind with every purchase.
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}