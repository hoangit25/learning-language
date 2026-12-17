import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharedTokens = require('../../packages/shared-config/tailwind-preset.cjs');

/**
 * Admin web configuration. Uses the same shared token preset as the learner web app
 * (docs/10 section 9: one design system, no second token set).
 * @type {import('tailwindcss').Config}
 */
export default {
  presets: [sharedTokens],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
};
