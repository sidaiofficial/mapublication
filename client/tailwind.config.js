/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0b1b3a',
          deep: '#060d1c',
          soft: '#132a5c',
        },
        gold: {
          DEFAULT: '#c9a24b',
          light: '#e5c878',
          dark: '#a5802e',
        },
        royal: '#1d4ed8',
        paper: '#f7f6f2',
      },
      fontFamily: {
        serif: ['"Playfair Display"', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        devanagari: ['"Noto Serif Devanagari"', 'serif'],
      },
      boxShadow: {
        editorial: '0 14px 34px -10px rgba(11, 27, 58, 0.16)',
        gold: '0 10px 24px -6px rgba(201, 162, 75, 0.45)',
      },
    },
  },
  plugins: [],
};
