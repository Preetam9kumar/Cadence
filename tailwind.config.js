/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        cadence: {
          bg: '#0D0F12',
          card: '#16191E',
          elevated: '#1C2026',
          wishlist: '#94A3B8',
          applied: '#6366F1',
          interviewing: '#F59E0B',
          offer: '#10B981',
          closed: '#475569',
        },
      },
      boxShadow: {
        'card-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.07)',
        'card-light': '0 2px 10px -2px rgba(15, 23, 42, 0.06), 0 0 0 1px rgba(15, 23, 42, 0.08)',
        'amber-glow': '0 0 28px -4px rgba(245, 158, 11, 0.35), 0 0 0 1px rgba(245, 158, 11, 0.45)',
        'indigo-glow': '0 0 28px -4px rgba(99, 102, 241, 0.35), 0 0 0 1px rgba(99, 102, 241, 0.45)',
        'emerald-glow': '0 0 32px -4px rgba(16, 185, 129, 0.4), 0 0 0 1px rgba(16, 185, 129, 0.5)',
      },
    },
  },
  plugins: [],
};
