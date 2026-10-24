import type {
  BuyingSignalPresentation,
  ObservedPricePresentation,
  PricePresentation,
} from '../components/presentation/price-model.js';

// Hand-authored synthetic presentation inputs, not acquired prices or computed history.
export function syntheticPrice(): ObservedPricePresentation {
  return {
    state: 'current',
    asOf: '2026-01-01T10:30:00.000Z',
    amountMinor: '162000',
    basis: 'unconditional_listed',
    reason: null,
    evidence: {
      displayPermitted: true,
      source: 'Store A — synthetic',
      variant: 'Synthetic product, 500 g, one pack',
      currency: 'INR',
      market: 'IN',
      pricingMode: 'public',
      conditions: ['Synthetic public context; no personalized eligibility'],
      observedAt: '2026-01-01T10:00:00.000Z',
      sourceQuoteAt: '2026-01-01T09:45:00.000Z',
      sourceTimeSemantics: 'quoted_at',
      freshnessExpiresAt: '2026-01-01T11:00:00.000Z',
      freshness: 'fresh',
      availability: 'available',
      availabilityObservedAt: '2026-01-01T10:00:00.000Z',
      quality: 'accepted',
      latestAttempt: { finishedAt: '2026-01-01T10:00:00.000Z', outcome: 'succeeded' },
      mandatoryFeeState: 'unknown',
      mandatoryTotalMinor: null,
      mrpMinor: '200000',
      fees: [
        {
          kind: 'delivery',
          state: 'unknown',
          amountMinor: null,
          currency: 'INR',
          label: 'Synthetic delivery',
        },
        {
          kind: 'handling',
          state: 'known',
          amountMinor: '0',
          currency: 'INR',
          label: 'Synthetic handling',
        },
      ],
      offers: [
        {
          kind: 'membership',
          label: 'Synthetic member offer',
          amountMinor: '150000',
          currency: 'INR',
          condition: 'Synthetic membership required; eligibility is not established.',
          eligibility: 'conditional',
          expiresAt: null,
          stackingKnown: false,
        },
      ],
    },
  };
}
export function syntheticPriceScenario(scenario: string): PricePresentation {
  const price = syntheticPrice();
  if (scenario === 'no_observation' || scenario === 'unsupported')
    return { state: 'unavailable', reason: scenario };
  if (scenario === 'zero') {
    price.state = 'last_known';
    price.reason = 'unavailable';
    price.amountMinor = '0';
  }
  if (scenario === 'maximum') price.amountMinor = '1000000000000';
  if (scenario === 'known_zero_fee' || scenario === 'known_total') {
    price.evidence.mandatoryFeeState = 'known';
    price.evidence.mandatoryTotalMinor = scenario === 'known_total' ? '162100' : '162000';
    price.evidence.fees = [
      {
        kind: 'delivery',
        state: 'known',
        amountMinor: scenario === 'known_total' ? '100' : '0',
        currency: 'INR',
        label: 'Synthetic delivery',
      },
    ];
    if (scenario === 'known_total') {
      price.basis = 'known_mandatory_total';
      price.amountMinor = '162100';
    }
  }
  if (['stale', 'failed', 'stock', 'unknown_age'].includes(scenario)) {
    price.state = 'last_known';
    price.reason =
      scenario === 'unknown_age' ? 'unknown_age' : scenario === 'stock' ? 'newer_barrier' : 'stale';
    price.asOf = '2026-01-01T12:30:00.000Z';
    price.evidence.freshness = scenario === 'unknown_age' ? 'unknown' : 'stale';
  }
  if (scenario === 'failed')
    price.evidence.latestAttempt = { finishedAt: '2026-01-01T12:00:00.000Z', outcome: 'failed' };
  if (scenario === 'stock') {
    price.evidence.latestAttempt = { finishedAt: '2026-01-01T12:00:00.000Z', outcome: 'succeeded' };
    price.evidence.availability = 'out_of_stock';
    price.evidence.availabilityObservedAt = '2026-01-01T12:00:00.000Z';
  }
  if (scenario === 'unknown_age') {
    price.evidence.sourceQuoteAt = null;
    price.evidence.sourceTimeSemantics = 'unknown';
    price.evidence.freshnessExpiresAt = null;
  }
  if (scenario === 'held') {
    price.state = 'last_known';
    price.reason = 'held';
    price.evidence.quality = 'held';
  }
  if (scenario === 'revoked') price.evidence.displayPermitted = false;
  if (scenario === 'expired_current') price.asOf = '2026-01-01T11:00:00.000Z';
  return price;
}

export function syntheticSignal(): BuyingSignalPresentation {
  return {
    displayPermitted: true,
    asOf: '2026-01-01T10:30:00.000Z',
    source: 'Store A — synthetic',
    variant: 'Synthetic product, 500 g, one pack',
    status: 'below_usual',
    basis: 'unconditional_listed',
    currency: 'INR',
    currentMinor: '162000',
    baselineMinor: '180000',
    observedAt: '2026-01-01T10:00:00.000Z',
    freshnessExpiresAt: '2026-01-01T11:00:00.000Z',
    thresholdBasisPoints: 1000,
    formulaVersion: 'synthetic-formula-v1',
    baselineReady: true,
    coverage: {
      requestedStart: '2025-12-02T00:00:00.000Z',
      requestedEnd: '2026-01-01T00:00:00.000Z',
      effectiveStart: '2025-12-02T00:00:00.000Z',
      effectiveEnd: '2026-01-01T00:00:00.000Z',
      coveredMs: '2592000000',
      effectiveMs: '2592000000',
      requestedMs: '2592000000',
      recentCoveredMs: '172800000',
      recentSpanMs: '172800000',
      qualifyingDays: 30,
    },
    reasonCodes: [],
    limitations: [
      'Synthetic backend result, not a calculation or genuine historical observation.',
      'Listed basis excludes unknown fees.',
    ],
  };
}
export function syntheticSignalScenario(scenario: string): BuyingSignalPresentation {
  const signal = syntheticSignal();
  if (scenario === 'not_below_usual') {
    signal.status = 'not_below_usual';
    signal.currentMinor = '170000';
  }
  if (scenario === 'insufficient_history' || scenario === 'unavailable') {
    signal.status = scenario;
    signal.baselineReady = false;
    signal.baselineMinor = null;
    signal.coverage = null;
    signal.reasonCodes = ['insufficient_evidence'];
    if (scenario === 'unavailable') signal.currentMinor = null;
  }
  if (scenario === 'no_current_price') {
    signal.status = scenario;
    signal.currentMinor = null;
    signal.observedAt = null;
    signal.freshnessExpiresAt = null;
  }
  if (scenario === 'revoked') signal.displayPermitted = false;
  if (scenario === 'contradictory') signal.baselineReady = false;
  return signal;
}
