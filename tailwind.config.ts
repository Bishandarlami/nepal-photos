import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'ui-sans-serif', 'system-ui'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
        serif: ['"Cormorant Garamond"', 'ui-serif', 'Georgia', 'serif']
      },
      // the actual values for dark and light live in globals.css
      colors: {
        page: 'rgb(var(--page) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)'
      }
    }
  },
  plugins: []
};
export default config;
