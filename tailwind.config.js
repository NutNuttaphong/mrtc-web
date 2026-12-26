/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rtp: {
          maroon: '#7A1221',
          maroonDark: '#5A0C18',
          maroonLight: '#9B1B2E',
          navy: '#0F2342',
          navyLight: '#1B365D',
          gold: '#C99A2E',
          goldLight: '#E5C36A',
        },
      },
      fontFamily: {
        sans: ['"Prompt"', '"Sarabun"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Sarabun"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
