import { z } from 'zod';
import { Code, Currency, Instant, Minor, UInt, VersionKey, text } from '@price-tracker/contracts';

export type PriceBasis = 'unconditional_listed' | 'known_mandatory_total';
export interface PriceFee {
  kind: 'delivery' | 'handling' | 'tax' | 'other';
  state: 'known' | 'unknown' | 'not_applicable';
  amountMinor: string | null;
  currency: 'INR';
  label: string;
}
export interface PriceOffer {
  kind: 'coupon' | 'membership' | 'bank' | 'subscription' | 'basket' | 'other';
  label: string;
  amountMinor: string | null;
  currency: 'INR';
  condition: string;
  eligibility: 'conditional' | 'unknown';
  expiresAt: string | null;
  stackingKnown: boolean;
}
// Local presentation models only. They are not shared endpoint/observation schemas.
export interface PriceEvidenceModel {
  displayPermitted: boolean;
  source: string;
  variant: string;
  currency: 'INR';
  market: 'IN';
  pricingMode: 'public';
  conditions: string[];
  observedAt: string | null;
  sourceQuoteAt: string | null;
  sourceTimeSemantics: 'quoted_at' | 'updated_at' | 'unknown';
  freshnessExpiresAt: string | null;
  freshness: 'fresh' | 'stale' | 'unknown';
  availability:
    'available' | 'out_of_stock' | 'unavailable' | 'unknown' | 'unsupported_conditional';
  availabilityObservedAt: string | null;
  quality: 'accepted' | 'availability_only' | 'held' | 'invalidated' | 'unknown';
  latestAttempt: {
    finishedAt: string | null;
    outcome: 'waiting' | 'succeeded' | 'failed' | 'cancelled';
  };
  mandatoryFeeState: 'known' | 'unknown' | 'not_applicable';
  mandatoryTotalMinor: string | null;
  mrpMinor: string | null;
  fees: PriceFee[];
  offers: PriceOffer[];
}
export type PriceUnavailableReason =
  | 'no_observation'
  | 'held'
  | 'stale'
  | 'unsupported'
  | 'match_required'
  | 'unavailable'
  | 'unknown_age'
  | 'newer_barrier'
  | 'rights_unavailable'
  | 'invalid_evidence';
export interface ObservedPricePresentation {
  state: 'current' | 'last_known';
  asOf: string;
  amountMinor: string;
  basis: PriceBasis;
  evidence: PriceEvidenceModel;
  reason: PriceUnavailableReason | null;
}
export interface UnavailablePricePresentation {
  state: 'unavailable';
  reason: PriceUnavailableReason;
}
export type PricePresentation = ObservedPricePresentation | UnavailablePricePresentation;

const boundedMinor = z.string().max(13).pipe(Minor);
const boundedUInt = z.string().max(16).pipe(UInt);

// Exact display conversion only; never computes coverage qualification or readiness.
export function formatSupportDuration(value: string): string {
  let remaining = BigInt(boundedUInt.parse(value));
  const parts: string[] = [];
  for (const [size, unit] of [
    [86400000n, 'day'],
    [3600000n, 'hour'],
    [60000n, 'minute'],
    [1000n, 'second'],
    [1n, 'millisecond'],
  ] as const) {
    const count = remaining / size;
    remaining %= size;
    if (count > 0n) parts.push(count.toString() + ' ' + unit + (count === 1n ? '' : 's'));
  }
  return parts.length ? parts.join(', ') : '0 milliseconds';
}
const basisSchema = z.enum(['unconditional_listed', 'known_mandatory_total']);
const reasonSchema = z.enum([
  'no_observation',
  'held',
  'stale',
  'unsupported',
  'match_required',
  'unavailable',
  'unknown_age',
  'newer_barrier',
  'rights_unavailable',
  'invalid_evidence',
]);
const requiredText = (length: number) => text(length).refine((value) => value.trim().length > 0);
const feeSchema = z
  .strictObject({
    kind: z.enum(['delivery', 'handling', 'tax', 'other']),
    state: z.enum(['known', 'unknown', 'not_applicable']),
    amountMinor: boundedMinor.nullable(),
    currency: Currency,
    label: requiredText(128),
  })
  .refine((fee) => (fee.state === 'known') === (fee.amountMinor !== null));
const offerSchema = z.strictObject({
  kind: z.enum(['coupon', 'membership', 'bank', 'subscription', 'basket', 'other']),
  label: requiredText(256),
  amountMinor: boundedMinor.nullable(),
  currency: Currency,
  condition: requiredText(512),
  eligibility: z.enum(['conditional', 'unknown']),
  expiresAt: Instant.nullable(),
  stackingKnown: z.boolean(),
});
const evidenceSchema = z
  .strictObject({
    displayPermitted: z.boolean(),
    source: requiredText(128),
    variant: requiredText(256),
    currency: Currency,
    market: z.literal('IN'),
    pricingMode: z.literal('public'),
    conditions: z.array(requiredText(512)).max(16),
    observedAt: Instant.nullable(),
    sourceQuoteAt: Instant.nullable(),
    sourceTimeSemantics: z.enum(['quoted_at', 'updated_at', 'unknown']),
    freshnessExpiresAt: Instant.nullable(),
    freshness: z.enum(['fresh', 'stale', 'unknown']),
    availability: z.enum([
      'available',
      'out_of_stock',
      'unavailable',
      'unknown',
      'unsupported_conditional',
    ]),
    availabilityObservedAt: Instant.nullable(),
    quality: z.enum(['accepted', 'availability_only', 'held', 'invalidated', 'unknown']),
    latestAttempt: z.strictObject({
      finishedAt: Instant.nullable(),
      outcome: z.enum(['waiting', 'succeeded', 'failed', 'cancelled']),
    }),
    mandatoryFeeState: z.enum(['known', 'unknown', 'not_applicable']),
    mandatoryTotalMinor: boundedMinor.nullable(),
    mrpMinor: boundedMinor.nullable(),
    fees: z.array(feeSchema).max(16),
    offers: z.array(offerSchema).max(16),
  })
  .refine((value) =>
    value.mandatoryFeeState === 'known'
      ? value.fees.every((fee) => fee.state !== 'unknown')
      : value.mandatoryTotalMinor === null,
  );
const priceSchema = z.union([
  z.strictObject({
    state: z.enum(['current', 'last_known']),
    asOf: Instant,
    amountMinor: boundedMinor,
    basis: basisSchema,
    evidence: evidenceSchema,
    reason: reasonSchema.nullable(),
  }),
  z.strictObject({ state: z.literal('unavailable'), reason: reasonSchema }),
]);

export const basisLabels: Record<PriceBasis, string> = {
  unconditional_listed: 'Unconditional listed product price',
  known_mandatory_total: 'Known mandatory-fee total',
};
export const priceReasonLabels: Record<PriceUnavailableReason, string> = {
  no_observation: 'No price recorded yet',
  held: 'Price held for review',
  stale: 'Last recorded price is outdated',
  unsupported: 'Price access unsupported',
  match_required: 'Variant matching review required',
  unavailable: 'No comparable current price',
  unknown_age: 'Price age is unknown',
  newer_barrier: 'Newer evidence prevents current use',
  rights_unavailable: 'Price evidence is no longer available for display',
  invalid_evidence: 'Price evidence unavailable: inconsistent or invalid presentation',
};

export function parsePriceEvidence(value: unknown): PriceEvidenceModel | null {
  const parsed = evidenceSchema.safeParse(value);
  if (
    !parsed.success ||
    !parsed.data.displayPermitted ||
    !['accepted', 'held'].includes(parsed.data.quality)
  )
    return null;
  return parsed.data;
}
export function parsePricePresentation(value: unknown): PricePresentation {
  const parsed = priceSchema.safeParse(value);
  if (!parsed.success) return { state: 'unavailable', reason: 'invalid_evidence' };
  const price = parsed.data;
  if (price.state === 'unavailable') return price;
  const evidence = price.evidence;
  if (!evidence.displayPermitted) return { state: 'unavailable', reason: 'rights_unavailable' };
  // Refuse contradictory presentation. Never derive/promote backend current eligibility here.
  if (
    ['invalidated', 'availability_only', 'unknown'].includes(evidence.quality) ||
    (price.state === 'current' &&
      (price.amountMinor === '0' ||
        price.reason !== null ||
        evidence.freshness !== 'fresh' ||
        evidence.quality !== 'accepted' ||
        evidence.availability !== 'available' ||
        evidence.observedAt === null ||
        evidence.availabilityObservedAt === null ||
        evidence.freshnessExpiresAt === null ||
        evidence.observedAt > price.asOf ||
        evidence.availabilityObservedAt > price.asOf ||
        price.asOf >= evidence.freshnessExpiresAt)) ||
    (price.state === 'last_known' && price.reason === null) ||
    (price.basis === 'known_mandatory_total' &&
      (evidence.mandatoryFeeState !== 'known' ||
        evidence.mandatoryTotalMinor !== price.amountMinor))
  )
    return { state: 'unavailable', reason: 'invalid_evidence' };
  return price;
}

export interface SignalCoverage {
  requestedStart: string;
  requestedEnd: string;
  effectiveStart: string;
  effectiveEnd: string;
  coveredMs: string;
  effectiveMs: string;
  requestedMs: string;
  recentCoveredMs: string;
  recentSpanMs: string;
  qualifyingDays: number;
}
export interface BuyingSignalPresentation {
  displayPermitted: boolean;
  asOf: string;
  source: string;
  variant: string;
  status:
    'below_usual' | 'not_below_usual' | 'insufficient_history' | 'no_current_price' | 'unavailable';
  basis: PriceBasis;
  currency: 'INR';
  currentMinor: string | null;
  baselineMinor: string | null;
  observedAt: string | null;
  freshnessExpiresAt: string | null;
  thresholdBasisPoints: 1000;
  formulaVersion: string;
  baselineReady: boolean;
  coverage: SignalCoverage | null;
  reasonCodes: string[];
  limitations: string[];
}
const coverageSchema = z
  .strictObject({
    requestedStart: Instant,
    requestedEnd: Instant,
    effectiveStart: Instant,
    effectiveEnd: Instant,
    coveredMs: boundedUInt,
    effectiveMs: boundedUInt,
    requestedMs: boundedUInt,
    recentCoveredMs: boundedUInt,
    recentSpanMs: boundedUInt,
    qualifyingDays: z.int().min(0).max(366),
  })
  .refine(
    (coverage) =>
      coverage.requestedStart <= coverage.effectiveStart &&
      coverage.effectiveStart < coverage.effectiveEnd &&
      coverage.effectiveEnd <= coverage.requestedEnd &&
      BigInt(coverage.coveredMs) <= BigInt(coverage.effectiveMs) &&
      BigInt(coverage.effectiveMs) <= BigInt(coverage.requestedMs) &&
      BigInt(coverage.recentCoveredMs) <= BigInt(coverage.recentSpanMs),
  );
const signalSchema = z.strictObject({
  displayPermitted: z.boolean(),
  asOf: Instant,
  source: requiredText(128),
  variant: requiredText(256),
  status: z.enum([
    'below_usual',
    'not_below_usual',
    'insufficient_history',
    'no_current_price',
    'unavailable',
  ]),
  basis: basisSchema,
  currency: Currency,
  currentMinor: boundedMinor.nullable(),
  baselineMinor: boundedMinor.nullable(),
  observedAt: Instant.nullable(),
  freshnessExpiresAt: Instant.nullable(),
  thresholdBasisPoints: z.literal(1000),
  formulaVersion: VersionKey,
  baselineReady: z.boolean(),
  coverage: coverageSchema.nullable(),
  reasonCodes: z.array(Code).max(16),
  limitations: z.array(requiredText(512)).max(16),
});
export function parseBuyingSignal(value: unknown): BuyingSignalPresentation | null {
  const parsed = signalSchema.safeParse(value);
  if (!parsed.success || !parsed.data.displayPermitted) return null;
  const signal = parsed.data;
  if (
    ['below_usual', 'not_below_usual'].includes(signal.status) &&
    (!signal.baselineReady ||
      signal.baselineMinor === null ||
      signal.currentMinor === null ||
      signal.coverage === null ||
      signal.observedAt === null ||
      signal.freshnessExpiresAt === null ||
      signal.observedAt > signal.asOf ||
      signal.asOf >= signal.freshnessExpiresAt)
  )
    return null;
  if (signal.status === 'insufficient_history' && signal.baselineReady) return null;
  if (signal.status === 'no_current_price' && signal.currentMinor !== null) return null;
  return signal;
}
