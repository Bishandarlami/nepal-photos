import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'ui-sans-serif', 'system-ui'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        serif: ['"Instrument Serif"', 'ui-serif', 'Georgia', 'serif']
      },
      // the actual values for dark and light live in globals.css
      colors: Object.fromEntries(
        ['page', 'surface', 'ink', 'muted', 'line', 'accent'].map(name => [
          name,
          `rgb(var(--${name}) / <alpha-value>)`
        ])
      )
    }
  },
  plugins: []
};
export default config;
