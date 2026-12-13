/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        's16': ['1rem',     { lineHeight: '1.5' }],
        's18': ['1.125rem', { lineHeight: '1.6' }],
        's20': ['1.25rem',  { lineHeight: '1.5' }],
        's24': ['1.5rem',   { lineHeight: '1.3' }],
        's30': ['1.875rem', { lineHeight: '1.25' }],
        's36': ['2.25rem',  { lineHeight: '1.15' }],
        's48': ['3rem',     { lineHeight: '1.08' }],
        's60': ['3.75rem',  { lineHeight: '1.05' }],
      },
      colors: {
        pine: '#0F2E30',
        'deep-pine': '#1A4A4D',
        paper: '#F4EFE6',
        sand: '#E2D6BF',
        sage: '#A8BDA6',
        'muted-ink': '#51615D',
        flamboyan: '#E2512F',
      },
      borderRadius: {
        container: '28px',
      },
    },
  },
  plugins: [],
};
