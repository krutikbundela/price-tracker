import { test, expect } from 'vitest';
import { sessionUnexpired } from '../src/modules/auth/session-deadlines.js';
const stamp = new Date('2026-10-25T00:00:00.000Z');
const defaults = {
  issuedAt: new Date('2026-10-24T23:59:59.000Z'),
  accessExpiresAt: new Date('2026-10-25T00:15:00.000Z'),
  idleExpiresAt: new Date('2026-11-01T00:00:00.000Z'),
  absoluteExpiresAt: new Date('2026-11-24T00:00:00.000Z'),
};
for (const field of ['accessExpiresAt', 'idleExpiresAt', 'absoluteExpiresAt'] as const) {
  test.each([
    [-1, false],
    [0, false],
    [1, true],
  ] as const)(field + ' offset %i ms', (offset, expected) => {
    expect(
      sessionUnexpired(stamp, { ...defaults, [field]: new Date(stamp.getTime() + offset) }),
    ).toBe(expected);
  });
}
test('does not authorize a future issuance or invalid database timestamp', () => {
  expect(sessionUnexpired(stamp, { ...defaults, issuedAt: new Date(stamp.getTime() + 1) })).toBe(
    false,
  );
  expect(sessionUnexpired(stamp, { ...defaults, issuedAt: stamp })).toBe(true);
  expect(sessionUnexpired(new Date(NaN), defaults)).toBe(false);
  expect(sessionUnexpired(stamp, { ...defaults, idleExpiresAt: new Date(NaN) })).toBe(false);
});
