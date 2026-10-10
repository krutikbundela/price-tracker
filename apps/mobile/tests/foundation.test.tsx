import { test, expect } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import FoundationScreen from '../src/app/index';
test('native inert shell has an accessible heading, honest capabilities and no startup request', () => {
  if (process.env.FOUNDATION_FORCE_FAILURE === '1')
    throw new Error('FOUNDATION_DELIBERATE_FAILURE');
  render(<FoundationScreen />);
  expect(screen.getByRole('header', { name: 'Personal Price Tracker' })).toBeTruthy();
  expect(screen.getByText('Foundation preview · INR')).toBeTruthy();
  expect(
    screen.getByText('Store tracking and notifications are currently unavailable.'),
  ).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});
