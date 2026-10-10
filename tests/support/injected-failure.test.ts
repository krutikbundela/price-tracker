import { test, expect } from 'vitest';
test('test runner propagates deliberate failures', () => {
  if (process.env.FOUNDATION_FORCE_FAILURE === '1')
    throw new Error('FOUNDATION_DELIBERATE_FAILURE');
  expect(process.env.FOUNDATION_FORCE_FAILURE).not.toBe('1');
});
