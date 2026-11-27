import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        papel: {
          50: '#FDFBF9',
          100: '#FAF7F4',
          200: '#F3EAE1',
          300: '#E4D2C3',
        },
        barro: {
          300: '#CFAF97',
          400: '#AE8669',
          500: '#8C6146',
          600: '#7A4E34',
          700: '#6E4029',
          800: '#57301F',
          900: '#3F2318',
        },
        tinta: {
          DEFAULT: '#2B1B12',
          suave: '#4A3528',
        },
      },
      fontFamily: {
        serif: ['Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        tarjeta: '0 1px 2px rgba(63, 35, 24, 0.06), 0 12px 32px rgba(63, 35, 24, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
