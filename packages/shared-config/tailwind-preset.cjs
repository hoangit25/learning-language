/*
 * Shared design tokens for the Polyglot Academy frontends (docs/10-UI-UX-GUIDELINES.md).
 *
 * Both apps/web and apps/admin consume this preset, so colours, typography, radius,
 * shadow, z-index and breakpoints stay one system instead of two copies.
 * The CJK font stack is intentional (docs/10 section 6).
 */
module.exports = {
  theme: {
    extend: {
      colors: {
        canvas: '#f5f7fa',
        surface: '#ffffff',
        ink: {
          DEFAULT: '#0f172a',
          muted: '#475569',
          subtle: '#64748b',
        },
        primary: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#bcd3ff',
          300: '#8fb5ff',
          400: '#5b8cf7',
          500: '#3a6fe0',
          600: '#254fbf',
          700: '#1e3f99',
          800: '#1c376f',
          900: '#1a2f57',
        },
        accent: {
          100: '#fbf1da',
          400: '#e0b352',
          500: '#c99a34',
          600: '#a87c22',
        },
        success: '#15803d',
        warning: '#b45309',
        danger: '#b91c1c',
      },
      fontFamily: {
        sans: [
          'Inter',
          'Segoe UI',
          'Noto Sans',
          'Noto Sans JP',
          'Noto Sans SC',
          'Noto Sans KR',
          'Malgun Gothic',
          'Microsoft YaHei',
          'Yu Gothic',
          'system-ui',
          'sans-serif',
        ],
      },
      borderRadius: {
        sm: '0.25rem',
        md: '0.375rem',
        lg: '0.75rem',
        xl: '1rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.06), 0 8px 24px -16px rgba(15, 23, 42, 0.28)',
      },
      zIndex: {
        header: '30',
        overlay: '40',
        modal: '50',
      },
      screens: {
        xs: '420px',
      },
    },
  },
};
