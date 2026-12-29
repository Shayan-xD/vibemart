// tailwind.config.js
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/flowbite/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4B0082', dark: '#380062', tint: '#F5F1F9' },
      },
    },
  },
  plugins: [
    require('flowbite/plugin')
  ],
};
