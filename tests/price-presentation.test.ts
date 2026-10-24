import { describe, expect, it } from 'vitest';
import { formatInrMinor } from '@price-tracker/contracts';
import {
  formatSupportDuration,
  parseBuyingSignal,
  parsePriceEvidence,
  parsePricePresentation,
} from '../apps/web/src/components/presentation/price-model.js';
import {
  syntheticPrice,
  syntheticPriceScenario,
  syntheticSignal,
  syntheticSignalScenario,
} from '../apps/web/src/dev/price-fixtures.js';

describe('exact price presentation validation', () => {
  it.each([
    ['0', '0 milliseconds'],
    ['1', '1 millisecond'],
    ['999', '999 milliseconds'],
    ['1000', '1 second'],
    ['60000', '1 minute'],
    ['3600000', '1 hour'],
    ['86400000', '1 day'],
    ['90061001', '1 day, 1 hour, 1 minute, 1 second, 1 millisecond'],
  ])('formats support duration %s exactly without changing readiness', (value, expected) => {
    expect(formatSupportDuration(value ?? '')).toBe(expected);
  });
  it('does not label unpriced, unknown, invalidated or revoked facts as priced evidence', () => {
    const evidence = syntheticPrice().evidence;
    for (const quality of ['availability_only', 'unknown', 'invalidated']) {
      expect(parsePriceEvidence({ ...evidence, quality })).toBeNull();
    }
    expect(parsePriceEvidence({ ...evidence, displayPermitted: false })).toBeNull();
    expect(parsePriceEvidence({ ...evidence, quality: 'held' })?.quality).toBe('held');
  });
  it.each([
    ['current', '162000', '₹1,620.00'],
    ['zero', '0', '₹0.00'],
    ['maximum', '1000000000000', '₹10,00,00,00,000.00'],
    ['known_total', '162100', '₹1,621.00'],
  ])('preserves %s without floating-point money', (scenario, amount, expected) => {
    const price = parsePricePresentation(syntheticPriceScenario(scenario ?? ''));
    expect(price.state).not.toBe('unavailable');
    if (price.state === 'unavailable') throw Error('Expected observed fixture');
    expect(price.amountMinor).toBe(amount);
    expect(formatInrMinor(price.amountMinor)).toBe(expected);
  });
  it.each([null, 0, -1, '-1', '01', '1.00', '1e3', '1000000000001', '9'.repeat(10000)])(
    'rejects noncanonical/oversized money %s',
    (amountMinor) => {
      expect(parsePricePresentation({ ...syntheticPrice(), amountMinor })).toEqual({
        state: 'unavailable',
        reason: 'invalid_evidence',
      });
    },
  );
  it('does not turn null fees into zero, infer a total, or admit contradictory component states', () => {
    const price = syntheticPrice();
    const evidence = parsePriceEvidence(price.evidence);
    expect(evidence?.mandatoryTotalMinor).toBeNull();
    expect(evidence?.fees[0]?.amountMinor).toBeNull();
    expect(evidence?.fees[1]?.amountMinor).toBe('0');
    for (const fee of [
      { kind: 'delivery', state: 'known', amountMinor: null, currency: 'INR', label: 'Synthetic' },
      { kind: 'delivery', state: 'unknown', amountMinor: '0', currency: 'INR', label: 'Synthetic' },
      {
        kind: 'delivery',
        state: 'not_applicable',
        amountMinor: '0',
        currency: 'INR',
        label: 'Synthetic',
      },
    ])
      expect(parsePriceEvidence({ ...price.evidence, fees: [fee] })).toBeNull();
    expect(parsePricePresentation({ ...price, basis: 'known_mandatory_total' }).state).toBe(
      'unavailable',
    );
    const total = syntheticPriceScenario('known_total');
    if (total.state === 'unavailable') throw Error('Expected observed fixture');
    expect(parsePricePresentation({ ...total, amountMinor: '162099' }).state).toBe('unavailable');
  });
  it('keeps conditions, reference price and older source time separate without offer arithmetic', () => {
    const price = syntheticPrice();
    price.evidence.offers[0] = {
      kind: 'bank',
      label: 'Synthetic offer',
      amountMinor: '1',
      currency: 'INR',
      condition: 'Synthetic eligibility unknown',
      eligibility: 'unknown',
      expiresAt: null,
      stackingKnown: false,
    };
    const parsed = parsePricePresentation(price);
    expect(parsed.state).toBe('current');
    if (parsed.state === 'unavailable') throw Error('Expected observed fixture');
    expect(parsed.amountMinor).toBe('162000');
    expect(parsed.evidence.offers[0]?.amountMinor).toBe('1');
    expect(parsed.evidence.mrpMinor).toBe('200000');
    expect(parsed.evidence.sourceQuoteAt).toBe('2026-01-01T09:45:00.000Z');
  });
  it('refuses stale/held/unknown/unavailable current claims and the disabled free-product profile', () => {
    for (const scenario of ['stale', 'held', 'unknown_age', 'stock', 'zero']) {
      const price = syntheticPriceScenario(scenario);
      if (price.state === 'unavailable') throw Error('Expected observed fixture');
      expect(parsePricePresentation({ ...price, state: 'current', reason: null }).state).toBe(
        'unavailable',
      );
    }
    const price = syntheticPrice();
    expect(
      parsePricePresentation({
        ...price,
        evidence: { ...price.evidence, quality: 'availability_only' },
      }).state,
    ).toBe('unavailable');
    expect(
      parsePricePresentation({ ...price, evidence: { ...price.evidence, observedAt: null } }).state,
    ).toBe('unavailable');
    expect(
      parsePricePresentation({
        ...price,
        evidence: { ...price.evidence, quality: 'invalidated' },
        state: 'last_known',
        reason: 'held',
      }).state,
    ).toBe('unavailable');
  });
  it('preserves original price observation across later failure and stock evidence', () => {
    for (const scenario of ['failed', 'stock']) {
      const parsed = parsePricePresentation(syntheticPriceScenario(scenario));
      expect(parsed.state).toBe('last_known');
      if (parsed.state === 'unavailable') throw Error('Expected observed fixture');
      expect(parsed.evidence.observedAt).toBe('2026-01-01T10:00:00.000Z');
      expect(parsed.evidence.latestAttempt.finishedAt).toBe('2026-01-01T12:00:00.000Z');
      expect(parsed.evidence.freshnessExpiresAt).toBe('2026-01-01T11:00:00.000Z');
      if (scenario === 'stock')
        expect(parsed.evidence.availabilityObservedAt).toBe('2026-01-01T12:00:00.000Z');
    }
  });
  it('refuses expiry equality, future evidence, wrong currency, unknown fields and oversized arrays', () => {
    const price = syntheticPrice();
    expect(parsePricePresentation({ ...price, asOf: '2026-01-01T10:59:59.999Z' }).state).toBe(
      'current',
    );
    expect(parsePricePresentation(syntheticPriceScenario('expired_current')).state).toBe(
      'unavailable',
    );
    expect(parsePricePresentation({ ...price, asOf: '2026-01-01T09:59:59.999Z' }).state).toBe(
      'unavailable',
    );
    expect(parsePricePresentation({ ...price, rawSecret: 'never render' }).state).toBe(
      'unavailable',
    );
    expect(parsePriceEvidence({ ...price.evidence, currency: 'USD' })).toBeNull();
    expect(parsePriceEvidence({ ...price.evidence, mrpMinor: undefined })).toBeNull();
    expect(
      parsePriceEvidence({
        ...price.evidence,
        offers: Array.from({ length: 17 }, () => price.evidence.offers[0]),
      }),
    ).toBeNull();
    expect(parsePricePresentation(syntheticPriceScenario('revoked'))).toEqual({
      state: 'unavailable',
      reason: 'rights_unavailable',
    });
    expect(parsePricePresentation(syntheticPriceScenario('no_observation'))).toEqual({
      state: 'unavailable',
      reason: 'no_observation',
    });
  });
});

describe('backend-owned buying signals', () => {
  it.each([
    'below_usual',
    'not_below_usual',
    'insufficient_history',
    'no_current_price',
    'unavailable',
  ])('preserves explicit backend status %s', (status) => {
    expect(parseBuyingSignal(syntheticSignalScenario(status))?.status).toBe(status);
  });
  it('does not manufacture readiness from attractive amounts or missing coverage', () => {
    const signal = syntheticSignalScenario('insufficient_history');
    signal.currentMinor = '1';
    signal.baselineMinor = '1000000000000';
    const parsed = parseBuyingSignal(signal);
    expect(parsed?.status).toBe('insufficient_history');
    expect(parsed?.baselineReady).toBe(false);
    expect(parseBuyingSignal(syntheticSignalScenario('contradictory'))).toBeNull();
    expect(parseBuyingSignal({ ...syntheticSignal(), coverage: null })).toBeNull();
    expect(parseBuyingSignal({ ...syntheticSignal(), baselineMinor: null })).toBeNull();
  });
  it('rejects stale snapshots, revoked rights, malformed amounts and impossible coverage without calculating statistics', () => {
    const signal = syntheticSignal();
    expect(parseBuyingSignal({ ...signal, asOf: '2026-01-01T11:00:00.000Z' })).toBeNull();
    expect(parseBuyingSignal({ ...signal, status: 'guaranteed_buy' })).toBeNull();
    expect(parseBuyingSignal({ ...signal, currentMinor: 162000 })).toBeNull();
    expect(parseBuyingSignal({ ...signal, currency: 'USD' })).toBeNull();
    expect(parseBuyingSignal({ ...signal, thresholdBasisPoints: 999 })).toBeNull();
    expect(
      parseBuyingSignal({ ...signal, coverage: { ...signal.coverage, coveredMs: '2592000001' } }),
    ).toBeNull();
    expect(parseBuyingSignal(syntheticSignalScenario('revoked'))).toBeNull();
    expect(signal.currentMinor).toBe('162000');
    expect(signal.baselineMinor).toBe('180000');
  });
});
