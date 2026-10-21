import { test } from '@playwright/test';
// Run only as an explicit negative gate. It must fail; normal discovery remains the functional suite.
if (process.env.FOUNDATION_FORCE_COMPONENT_FAILURE === '1') {
  test('deliberate component runner failure sentinel', () => {
    throw Error('DELIBERATE_COMPONENT_RUNNER_FAILURE');
  });
}
