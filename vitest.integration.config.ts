import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include:
      process.env.FOUNDATION_FORCE_FAILURE === '1'
        ? ['tests/support/injected-failure.test.ts']
        : ['packages/*/tests/*.integration.test.ts', 'tests/*.integration.test.ts'],
    setupFiles: ['tests/support/setup.ts'],
    env: { FOUNDATION_SUITE: 'integration' },
    passWithNoTests: false,
    fileParallelism: false,
    maxWorkers: 1,
    isolate: false,
    testTimeout: 180000,
    hookTimeout: 30000,
  },
});
