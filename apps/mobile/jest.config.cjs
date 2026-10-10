module.exports = {
  preset: 'jest-expo',
  resolver: '<rootDir>/jest.resolver.cjs',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.tsx'],
  passWithNoTests: false,
  testTimeout: 20000,
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
};
