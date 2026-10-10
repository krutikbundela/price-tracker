import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include:
      process.env.FOUNDATION_FORCE_FAILURE === '1'
        ? ['tests/support/injected-failure.test.ts']
        : [
            'packages/*/tests/*.test.ts',
            'tests/*.test.ts',
            'tests/support/injected-failure.test.ts',
          ],
    exclude: ['**/*.integration.test.ts'],
    env: { FOUNDATION_SUITE: 'unit' },
    setupFiles: ['tests/support/setup.ts'],
    passWithNoTests: false,
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
