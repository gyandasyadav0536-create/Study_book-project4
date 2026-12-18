/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          blue: '#2563EB',
          purple: '#7C3AED',
          indigo: '#4F46E5',
        },
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(15, 23, 42, 0.06), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 14px 30px -6px rgba(37, 99, 235, 0.16), 0 4px 12px -2px rgba(124, 58, 237, 0.08)',
      },
    },
  },
  plugins: [],
};
