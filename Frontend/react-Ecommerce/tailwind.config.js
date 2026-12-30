// tailwind.config.js
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/flowbite/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4B0082', dark: '#380062', tint: '#F6F0FF' },
        ink: '#2A0050',
        tape: '#FFD21F',
        lilac: '#C7A8FF',
      },
      fontFamily: {
        display: ["'Barlow Condensed'", "'Arial Narrow'", 'sans-serif'],
      },
    },
  },
  plugins: [
    require('flowbite/plugin')
  ],
};
