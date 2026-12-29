import { defineConfig } from 'vitest/config';
import { apiResolveAlias, swcPlugin } from './vitest.shared.js';

// E2E suites share one PostgreSQL test database, so they run sequentially
// in a single fork (equivalent to Jest's --runInBand).
export default defineConfig({
  plugins: [swcPlugin],
  resolve: {
    alias: apiResolveAlias,
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['test/**/*.e2e-spec.ts'],
    setupFiles: ['./test/vitest-e2e.setup.ts'],
    fileParallelism: false,
    pool: 'forks',
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
