import { test, expect } from '@jest/globals';
import { parseInrDraft, formatInrMinor } from '@price-tracker/contracts';

test('portable exact-money export works in the native test consumer without a device', () => {
  expect(parseInrDraft('₹9,87,654.32')).toEqual({ kind: 'valid', minor: '98765432' });
  expect(formatInrMinor('98765432')).toBe('₹9,87,654.32');
  expect(parseInrDraft('1.001')).toEqual({ kind: 'invalid', reason: 'precision' });
  expect(formatInrMinor('0')).toBe('₹0.00');
  expect(fetch).not.toHaveBeenCalled();
});
