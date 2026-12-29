/* UrgencyBanner.jsx */
export default function UrgencyBanner() {
  return (
    <section className="w-full bg-white py-12 overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">

        {/* Left content */}
        <div className="lg:w-3/5">
          <h2 className="text-5xl md:text-7xl font-extrabold text-black leading-tight">
            Discover our <span className="text-[#4B0082]">latest collection</span>
          </h2>
          <p className="mt-6 text-xl text-gray-700 leading-relaxed">
            Crafted with care and inspired by timeless design, our collection is made to elevate 
            your everyday experience. Whether you’re upgrading your space or refreshing your style, 
            each piece is built to last and designed to inspire. 
          </p>

          <div className="mt-8 grid sm:grid-cols-2 gap-6 text-gray-600">
            <div>
              <div className="text-2xl font-bold text-[#4B0082]">Premium Quality</div>
              <div className="text-sm">Materials that stand the test of time</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#4B0082]">Thoughtful Design</div>
              <div className="text-sm">Made to bring beauty and function together</div>
            </div>
          </div>

          <p className="mt-6 text-gray-700">
            Explore with confidence — this is more than just a product, it’s a statement of style 
            and craftsmanship, ready to be part of your story.
          </p>
        </div>

        {/* Right animated circle */}
        <div className="lg:w-2/5 flex items-center justify-center">
          <div className="relative w-56 h-56 rounded-full border-8 border-[#4B0082]/20 flex items-center justify-center">
            <span
              className="absolute inset-0 rounded-full border-8 border-transparent border-t-[#4B0082] animate-spin"
              style={{ animationDuration: '2s' }}
            />
            <div className="text-center">
              <div className="text-4xl font-bold text-black">New</div>
              <div className="text-sm text-gray-600 mt-1">Collection Launch</div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
