import type { Config } from 'tailwindcss';

/** Motion + design tokens mirror src/lib/motion.ts and src/styles/globals.css. Do not invent new ones. */
const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { primary: 'var(--brand-primary)', accent: 'var(--brand-accent)' },
        income: 'var(--income)',
        expense: 'var(--expense)',
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        text: 'var(--text)',
        muted: 'var(--text-muted)',
        border: 'var(--border)',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Noto Sans Bengali"', 'sans-serif'],
        body: ['Inter', '"Noto Sans Bengali"', 'sans-serif'],
        bn: ['"Noto Sans Bengali"', 'sans-serif'],
        num: ['Inter', 'sans-serif'],
      },
      spacing: { unit: '4px' },
      borderRadius: { card: '16px', btn: '12px', sheet: '24px' },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,0.06), 0 8px 24px -8px rgba(15,23,42,0.12)',
        'soft-dark': '0 1px 2px rgba(0,0,0,0.4), 0 8px 24px -8px rgba(0,0,0,0.6)',
      },
      transitionDuration: { instant: '100ms', micro: '180ms', standard: '280ms', hero: '360ms' },
      transitionTimingFunction: {
        'ease-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
        'ease-in': 'cubic-bezier(0.55, 0, 1, 0.45)',
        'ease-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
