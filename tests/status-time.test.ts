import { describe, expect, it } from 'vitest';
import { resolveStatus } from '../apps/web/src/components/presentation/status-model.js';
import { presentObservationTime } from '../apps/web/src/components/presentation/time-model.js';

describe('independent presentation dimensions', () => {
  it.each([
    ['tracking', 'active', 'Tracking active'],
    ['tracking', 'paused', 'Tracking paused'],
    ['tracking', 'needs_attention', 'Tracking needs attention'],
    ['tracking', 'not_tracking', 'Not tracking'],
    ['access', 'permitted', 'Data use permitted'],
    ['access', 'blocked', 'Data use blocked'],
    ['access', 'unsupported', 'Data use unsupported'],
    ['access', 'unknown', 'Data-use permission unknown'],
    ['quality', 'accepted', 'Accepted observation'],
    ['quality', 'availability_only', 'Availability evidence only'],
    ['quality', 'held', 'Observation held for review'],
    ['quality', 'invalidated', 'Observation invalidated'],
    ['quality', 'unknown', 'Observation quality unknown'],
    ['availability', 'available', 'Store reported available'],
    ['availability', 'out_of_stock', 'Store reported out of stock'],
    ['availability', 'unavailable', 'Availability unavailable'],
    ['availability', 'unknown', 'Availability unknown'],
    ['availability', 'unsupported_conditional', 'Conditional availability unsupported'],
    ['freshness', 'fresh', 'Observation within its freshness window'],
    ['freshness', 'stale', 'Observation outdated'],
    ['freshness', 'unknown', 'Observation age unknown'],
    ['freshness', 'no_observation', 'No observation recorded'],
    ['delivery', 'pending', 'Submission pending'],
    ['delivery', 'deferred', 'Submission deferred'],
    ['delivery', 'in_progress', 'Submission in progress; outcome pending'],
    [
      'delivery',
      'provider_accepted',
      'Provider accepted submission; provider, receipt and reading unconfirmed',
    ],
    ['delivery', 'failed', 'Submission failed'],
    ['delivery', 'uncertain', 'Submission outcome uncertain'],
    ['delivery', 'cancelled', 'Pending submission cancelled'],
    ['delivery', 'expired', 'Submission opportunity expired'],
  ] as const)('%s %s has explicit meaning', (dimension, state, expected) => {
    expect(resolveStatus(dimension, state).label).toBe(expected);
  });
  it('fails conservatively for new, inherited, malformed and cross-dimension values', () => {
    for (const input of [
      'new_success',
      'constructor',
      '__proto__',
      null,
      {},
      'provider_accepted',
    ]) {
      expect(resolveStatus('tracking', input)).toEqual({
        label: 'Status unavailable (tracking)',
        tone: 'neutral',
      });
    }
    expect(resolveStatus('delivery', 'provider_accepted', 'Telegram')).toEqual({
      label: 'Telegram accepted submission; receipt and reading unconfirmed',
      tone: 'info',
    });
    for (const provider of ['', 'x\nsecret', 'x'.repeat(81)]) {
      const result = resolveStatus('delivery', 'provider_accepted', provider);
      expect(result.label).toBe(
        'Provider accepted submission; provider, receipt and reading unconfirmed',
      );
      expect(result.tone).not.toBe('success');
    }
  });
});

describe('observation times with an injected clock snapshot', () => {
  const observed = '2026-01-01T10:00:00.000Z';
  it('keeps absolute observation and timezone independent of later checks or refreshes', () => {
    const original = presentObservationTime(observed, 'Asia/Kolkata', '2026-01-01T12:00:00.000Z');
    expect(original.instant).toBe(observed);
    expect(original.absolute).toContain('15:30:00');
    expect(original.absolute).toContain('Asia/Kolkata');
    expect(original.relative).toBe('2 hours before reference time');
    const later = presentObservationTime(observed, 'Asia/Kolkata', '2026-01-02T12:00:00.000Z');
    expect(later.absolute).toBe(original.absolute);
    expect(later.relative).toBe('1 day before reference time');
  });
  it('preserves exact minute/day boundaries and labels clock uncertainty without declaring freshness', () => {
    expect(presentObservationTime(observed, 'UTC', '2026-01-01T10:00:59.999Z').relative).toBe(
      'Less than a minute before reference time',
    );
    expect(presentObservationTime(observed, 'UTC', '2026-01-01T10:01:00.000Z').relative).toBe(
      '1 minute before reference time',
    );
    expect(presentObservationTime(observed, 'UTC', '2026-01-02T10:00:00.000Z').relative).toBe(
      '1 day before reference time',
    );
    expect(presentObservationTime(observed, 'UTC', '2026-01-01T09:59:59.999Z').relative).toBe(
      'Observation is ahead of the reference clock',
    );
    expect(presentObservationTime(observed, 'UTC').relative).toBeNull();
    expect(presentObservationTime(observed, 'UTC', null).relative).toContain(
      'reference time unknown',
    );
  });
  it('rejects missing/invalid times and explicitly labels timezone fallback', () => {
    for (const value of [null, '2026-02-30T10:00:00.000Z', 'now', '2026-01-01T10:00:00Z']) {
      expect(presentObservationTime(value, 'UTC').absolute).toBe('Time unknown');
      expect(presentObservationTime(value, 'UTC').instant).toBeNull();
    }
    const fallback = presentObservationTime(observed, 'Not/AZone');
    expect(fallback.timeZone).toBe('UTC');
    expect(fallback.absolute).toContain('10:00:00');
    expect(fallback.absolute).toContain('requested time zone unavailable');
  });
});
