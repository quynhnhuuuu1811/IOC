// ATIN AIOC Design System — Tailwind CSS Preset (v1.0.0)
//
// Usage in any Tailwind CSS 3.x project (`tailwind.config.js`):
//   import aiocPreset from './docs/design-system/tailwind.preset.js';
//   export default {
//     presets: [aiocPreset],
//     content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
//   };
import colors from 'tailwindcss/colors';

const rgbVar = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        // Numeric tabular alignment using Inter (no monospaced fallback mismatch)
        mono: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      colors: {
        // Brand palette mapping: blue -> sky (#0284c7 at blue-600), emerald-600/green-500 -> #0f8540
        blue: colors.sky,
        emerald: {
          ...colors.emerald,
          50: colors.green[50],
          100: colors.green[100],
          300: colors.green[300],
          400: colors.green[400],
          600: '#0f8540',
        },
        green: {
          ...colors.green,
          500: '#0f8540',
        },
        brand: {
          DEFAULT: rgbVar('brand'),
          hover: rgbVar('brand-hover'),
          ink: '#0044a4',
          amber: '#f6931d',
        },
        'brand-primary': 'rgb(3 105 161 / <alpha-value>)',
        bg: {
          DEFAULT: rgbVar('bg'),
          card: rgbVar('card'),
          muted: rgbVar('card-muted'),
        },
        line: {
          DEFAULT: rgbVar('line'),
          strong: rgbVar('line-strong'),
        },
        ink: {
          DEFAULT: rgbVar('ink'),
          soft: rgbVar('ink-soft'),
          mute: rgbVar('ink-mute'),
        },
        ioc: {
          bg: 'var(--ioc-bg)',
          panel: 'var(--ioc-panel)',
          panel2: 'var(--ioc-panel2)',
          border: 'var(--ioc-border)',
          border2: 'var(--ioc-border2)',
          text: 'var(--ioc-text)',
          muted: 'var(--ioc-muted)',
          dim: 'var(--ioc-dim)',
          accent: 'var(--ioc-accent)',
          'accent-bg': 'var(--ioc-accent-bg)',
          'accent-ink': 'var(--ioc-accent-ink)',
          'brand-1': 'var(--ioc-brand-1)',
          'brand-2': 'var(--ioc-brand-2)',
          'brand-hover': 'var(--ioc-brand-hover)',
          ok: 'var(--ioc-ok)',
          'ok-bg': 'var(--ioc-ok-bg)',
          warn: 'var(--ioc-warn)',
          'warn-bg': 'var(--ioc-warn-bg)',
          danger: 'var(--ioc-danger)',
          'danger-bg': 'var(--ioc-danger-bg)',
          off: 'var(--ioc-off)',
          'cat-traffic': 'var(--ioc-cat-traffic)',
          'cat-environment': 'var(--ioc-cat-environment)',
          'cat-security': 'var(--ioc-cat-security)',
          'cat-fire': 'var(--ioc-cat-fire)',
          'chart-hair': 'var(--ioc-chart-hair)',
          'chart-tick': 'var(--ioc-chart-tick)',
          'chart-grid': 'var(--ioc-chart-grid)',
          'chart-avg': 'var(--ioc-chart-avg)',
        },
        success: '#0f8540',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#3b82f6',
      },
      borderRadius: {
        xl: '0.875rem',
      },
      boxShadow: {
        '2xs': '0 1px rgb(0 0 0 / 0.05)',
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 1px 3px rgb(15 23 42 / 0.06)',
      },
    },
  },
};
