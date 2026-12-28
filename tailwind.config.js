/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rtp: {
          brand: '#131D42',
          navy: '#131D42',
          navyLight: '#1E2C5E',
          darkBg: '#101736',
          darkCard: '#162049',
          darkBorder: '#2E3D70',
          darkInput: '#35477F',
          blue: '#0083FF',
          blueHover: '#006FD6',
          primary: '#214B9E',
          primaryDark: '#66A3F0',
          maroon: '#731B2F',
          maroonDark: '#5A1323',
          maroonLight: '#B03553',
          gold: '#C99A2E',
          goldLight: '#E5C36A',
        },
      },
      fontFamily: {
        sans: ['"Sarabun"', '"Prompt"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        brand: ['"Prompt"', '"Sarabun"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Sarabun"', 'Georgia', 'serif'],
      },
      boxShadow: {
        auth: '0 1px 2px rgba(8,31,75,0.06), 0 16px 40px -18px rgba(8,31,75,0.3)',
        authDark: '0 24px 60px -24px rgba(0,0,0,0.85)',
      },
    },
  },
  plugins: [],
};
