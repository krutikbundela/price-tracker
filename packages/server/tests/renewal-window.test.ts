import { test, expect } from 'vitest';
import { replayWindowState } from '../src/modules/auth/renewal-window.js';
const row = {
  committed_at: new Date('2026-10-27T12:00:00.000Z'),
  replay_expires_at: new Date('2026-10-27T12:01:00.000Z'),
};
test.each([
  ['2026-10-27T12:00:00.000Z', 'live'],
  ['2026-10-27T12:00:59.999Z', 'live'],
  ['2026-10-27T12:01:00.000Z', 'expired'],
  ['2026-10-27T12:01:00.001Z', 'expired'],
  ['2026-10-27T11:59:59.999Z', 'invalid'],
] as const)('original commit window at %s is %s, without rounding or extension', (at, expected) => {
  expect(replayWindowState(row, new Date(at))).toBe(expected);
});
test('invalid clocks and inconsistent stored window fail closed rather than extending replay', () => {
  expect(replayWindowState(row, new Date(NaN))).toBe('invalid');
  expect(
    replayWindowState(
      { ...row, replay_expires_at: new Date('2026-10-27T12:02:00.000Z') },
      row.committed_at,
    ),
  ).toBe('invalid');
});
