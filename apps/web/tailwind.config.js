import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharedTokens = require('../../packages/shared-config/tailwind-preset.cjs');

/**
 * Learner web configuration. Design tokens live in the shared preset
 * (packages/shared-config/tailwind-preset.cjs) so both frontends stay one system.
 * @type {import('tailwindcss').Config}
 */
export default {
  presets: [sharedTokens],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
};
