/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: {
          50: '#f7f7f8',
          100: '#eeeef0',
          200: '#d9d9dd',
          300: '#b8b8bf',
          400: '#8e8e98',
          500: '#6b6b75',
          600: '#4f4f58',
          700: '#3a3a42',
          800: '#23232a',
          900: '#141418',
          950: '#0a0a0d',
        },
        viled: {
          purple: '#6b4ea8',
          plum: '#4a2f6b',
          coral: '#d87466',
          gold: '#c9a96e',
          ivory: '#f4efe6',
        },
      },
    },
  },
  plugins: [],
}
