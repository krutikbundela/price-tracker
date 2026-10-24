import { it, expect } from 'vitest';
import { parseInrDraft, formatInrMinor } from '../src/index.js';

it('parses independently expected decimal/grouped INR without floats', () => {
  const cases = [
    ['0', '0'],
    ['00.00', '0'],
    ['0.01', '1'],
    ['0001.2', '120'],
    ['  ₹ 1,23,456.78  ', '12345678'],
    ['1,234', '123400'],
    ['12,345.6', '1234560'],
    ['10,00,00,00,000.00', '1000000000000'],
    ['9999999999.99', '999999999999'],
  ] as const;
  for (const [raw, minor] of cases) expect(parseInrDraft(raw)).toEqual({ kind: 'valid', minor });
});
it('keeps blank/incomplete distinct and refuses malformed/overflow amounts', () => {
  for (const raw of ['', '   ']) expect(parseInrDraft(raw)).toEqual({ kind: 'blank' });
  for (const raw of ['₹', '.', '1.', '₹ 0.', '1,', '1,2', '1,23,'])
    expect(parseInrDraft(raw)).toEqual({ kind: 'incomplete' });
  for (const raw of [
    '-0',
    '-1',
    '+1',
    '1e3',
    'NaN',
    'Infinity',
    '.50',
    '1 234',
    '123,456',
    '1,234,567',
    '0,123',
    '01,234',
    '1.2.3',
    '1.234',
    '1.000',
    '₹₹1',
    '1,234.',
    '१.५०',
    '1.799,00',
    '10000000000.01',
    '9'.repeat(10000),
  ])
    expect(parseInrDraft(raw).kind).not.toBe('valid');
  expect(parseInrDraft('1.001')).toEqual({ kind: 'invalid', reason: 'precision' });
  expect(parseInrDraft('10000000000.01')).toEqual({ kind: 'invalid', reason: 'range' });
});
it('formats exact bounds and never turns unknown/invalid into zero', () => {
  for (const [minor, formatted] of [
    ['0', '₹0.00'],
    ['1', '₹0.01'],
    ['101', '₹1.01'],
    ['12345678', '₹1,23,456.78'],
    ['1000000000000', '₹10,00,00,00,000.00'],
  ] as const)
    expect(formatInrMinor(minor)).toBe(formatted);
  for (const invalid of ['-1', '01', '1.1', '', '1000000000001', '9'.repeat(10000)])
    expect(() => formatInrMinor(invalid)).toThrow();
  expect(() => formatInrMinor(null as unknown as string)).toThrow();
});
