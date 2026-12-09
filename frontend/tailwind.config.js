/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        daylight: {
          bg: '#F6F8FB',
          surface: '#FFFFFF',
          subtle: '#EFF3F8',
          border: '#E2E8F0',
        },
        cobalt: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#0F172A',
        },
        gold: {
          50: '#FBF8EE',
          100: '#F5ECCE',
          300: '#E5C97B',
          400: '#D4AF37',
          500: '#B88917',
          600: '#9A6F0D',
          700: '#7C5808',
        }
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      }
    },
  },
  plugins: [],
}
