import { defineConfig } from 'vitest/config';
import { apiResolveAlias, swcPlugin } from './vitest.shared.js';

export default defineConfig({
  plugins: [swcPlugin],
  resolve: {
    alias: apiResolveAlias,
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/main.ts', 'src/vercel.ts'],
      reportsDirectory: './coverage',
    },
  },
});
