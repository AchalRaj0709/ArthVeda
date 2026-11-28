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
          950: '#060D18',
          900: '#0A1525',
          800: '#0F1E35',
          700: '#162744',
          600: '#1E3358',
          500: '#264472',
          400: '#3A5F96',
        },
        gold: {
          300: '#F5E99B',
          400: '#EDD26A',
          500: '#E6C371',
          600: '#D4A843',
          700: '#B8860B',
          800: '#8B6508',
        },
        slate: {
          100: '#E8F0FF',
          200: '#C8D8F0',
          300: '#A8B8D8',
          400: '#8898B8',
          500: '#6878A0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'navy-gradient': 'linear-gradient(135deg, #060D18 0%, #0F1E35 100%)',
      },
    },
  },
  plugins: [],
}
