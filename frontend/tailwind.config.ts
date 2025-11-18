import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rose: {
          500: '#f28da8'
        }
      },
      fontFamily: {
        sans: ['"SF Pro Display"', 'Inter', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
