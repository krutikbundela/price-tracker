import type { Meta } from '@price-tracker/contracts';
export interface AuthClock {
  monotonic(): number;
  wall(): number;
}
export interface Deadline {
  readonly mono: number;
  readonly wall: number;
  readonly remaining: number;
}
export interface ClockSample {
  readonly mono: number;
  readonly wall: number;
}
export function sampleClock(clock: AuthClock): ClockSample {
  const sample = { mono: clock.monotonic(), wall: clock.wall() };
  if (!Number.isFinite(sample.mono) || !Number.isFinite(sample.wall))
    throw Error('Untrusted local clock');
  return sample;
}
export function credentialDeadline(
  clock: AuthClock,
  start: ClockSample,
  meta: Meta,
  instants: readonly string[],
  maximumMs: number,
): Deadline | null {
  const end = sampleClock(clock),
    elapsed = Math.max(end.mono - start.mono, end.wall - start.wall);
  if (end.mono < start.mono || end.wall < start.wall || elapsed > 20000 || instants.length === 0)
    return null;
  const server = Date.parse(meta.serverTime),
    limit = Math.min(...instants.map(Date.parse)),
    remaining = Math.min(maximumMs, limit - server) - elapsed;
  if (!Number.isFinite(remaining) || remaining <= 0) return null;
  return Object.freeze({ mono: end.mono, wall: end.wall, remaining });
}
export function deadlineRemaining(clock: AuthClock, deadline: Deadline): number {
  const current = sampleClock(clock),
    mono = current.mono - deadline.mono,
    wall = current.wall - deadline.wall;
  if (mono < 0 || wall < 0) return 0;
  // Wall time can only narrow the monotonic estimate, including Windows sleep.
  return Math.max(0, deadline.remaining - Math.max(mono, wall));
}
