/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060B1A',
          900: '#0A1128',
          850: '#0E1736',
          800: '#131F46',
          700: '#1C2C5E',
          600: '#2A3F80',
        },
        gold: {
          300: '#F5E4A8',
          400: '#E6C86E',
          500: '#D4AF37',
          600: '#B89628',
          700: '#8E731C',
        }
      },
      fontFamily: {
        serif: ['Cinzel', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
