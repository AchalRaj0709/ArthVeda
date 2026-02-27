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
        'gold-gradient': 'linear-gradient(135deg, #B8860B 0%, #E6C371 50%, #EDD26A 100%)',
        'navy-gradient': 'linear-gradient(135deg, #060D18 0%, #0F1E35 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(15,30,53,0.8) 0%, rgba(22,39,68,0.8) 100%)',
      },
      boxShadow: {
        'gold': '0 4px 15px rgba(184, 134, 11, 0.3)',
        'gold-lg': '0 8px 30px rgba(184, 134, 11, 0.3)',
        'navy': '0 8px 32px rgba(0, 0, 0, 0.5)',
        'card': '0 2px 20px rgba(0, 0, 0, 0.4)',
      }
    },
  },
  plugins: [],
}
