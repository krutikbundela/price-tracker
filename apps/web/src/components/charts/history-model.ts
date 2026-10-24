import { z } from 'zod';
import {
  Code,
  Currency,
  Cursor,
  Id,
  Instant,
  Minor,
  Revision,
  UInt,
  VersionKey,
  text,
  MINOR_MAXIMUM,
} from '@price-tracker/contracts';

// Local renderer models, not endpoint schemas or authority to read another owner's history.
export const HISTORY_LIMITS = {
  series: 8,
  days: 366,
  rawPoints: 500,
  bins: 1000,
  gaps: 500,
} as const;
export const HISTORY_BUCKET_MS = {
  '1h': 3600000,
  '6h': 21600000,
  '1d': 86400000,
  '7d': 604800000,
} as const;
export const HISTORY_WEEK_ANCHOR_MS = 345600000;
export type HistoryBasis = 'unconditional_listed' | 'known_mandatory_total';
export interface HistorySeries {
  associationId: string;
  label: string;
  variant: string;
  bindingRevision: string;
  itemIdentityRevision: string;
  sourceIdentityRevision: string;
  profileVersion: string;
  contextKey: string;
  displayPermitted: boolean;
  activatedAt: string;
  retiredAt: string | null;
}
export interface HistoryFact {
  associationId: string;
  observationId: string;
  observedAt: string;
  amountMinor: string | null;
  availability:
    'available' | 'out_of_stock' | 'unavailable' | 'unknown' | 'unsupported_conditional';
  interpretation: 'eligible' | 'availability_only' | 'excluded';
  reasonCodes: string[];
}
export interface HistoryExtremum {
  amountMinor: string;
  observationId: string;
  observedAt: string;
}
export interface HistoryGap {
  associationId: string;
  start: string;
  end: string;
  kind:
    | 'unsupported_time'
    | 'availability_barrier'
    | 'quality_hold'
    | 'rights_unavailable'
    | 'identity_change';
}
export interface HistoryBin {
  associationId: string;
  start: string;
  end: string;
  observedCount: number;
  minimum: HistoryExtremum | null;
  maximum: HistoryExtremum | null;
  last: HistoryExtremum | null;
  supportedMs: string;
  uncoveredMs: string;
  hasAvailabilityBarrier: boolean;
  hasQualityHold: boolean;
  hasIdentityChange: boolean;
}
export interface HistorySummary {
  associationId: string;
  eligibleObservedCount: number;
  minimum: HistoryExtremum | null;
  maximum: HistoryExtremum | null;
  firstActualObservationAt: string | null;
  lastActualObservationAt: string | null;
  supportedMs: string;
  uncoveredMs: string;
  reasonCodes: string[];
}
export interface HistoryCarry {
  associationId: string;
  observationId: string;
  observedAt: string;
  amountMinor: string;
  start: string;
  end: string;
}
export interface HistoryContext {
  itemId: string;
  itemIdentityRevision: string;
  scopeRevision: string;
  selectedIdentityRevision: string;
  profileVersion: string;
  contextKey: string;
  basis: HistoryBasis;
  currency: 'INR';
  start: string;
  end: string;
  cutoff: string;
  snapshotExpiresAt: string;
  series: HistorySeries[];
  summaries: HistorySummary[];
  excluded: { associationId: string; label: string; reasonCodes: string[] }[];
  carriedSupport: HistoryCarry[];
}
export interface RawHistoryModel extends HistoryContext {
  mode: 'raw';
  points: HistoryFact[];
  gaps: HistoryGap[];
  gapsTruncated: boolean;
  nextCursor: string | null;
}
export interface AggregateHistoryModel extends HistoryContext {
  mode: 'aggregated';
  bucket: '1h' | '6h' | '1d' | '7d';
  bins: HistoryBin[];
  nextCursor: null;
}
export type HistoryModel = RawHistoryModel | AggregateHistoryModel;
const label = (maximum: number) => text(maximum).refine((value) => value.trim().length > 0);
const money = z.string().max(MINOR_MAXIMUM.toString().length).pipe(Minor);
const duration = z.string().max(16).pipe(UInt);
const reasons = z.array(Code).max(16);
const extremum = z.strictObject({ amountMinor: money, observationId: Id, observedAt: Instant });
const series = z.strictObject({
  associationId: Id,
  label: label(128),
  variant: label(256),
  bindingRevision: Revision,
  itemIdentityRevision: Revision,
  sourceIdentityRevision: Revision,
  profileVersion: VersionKey,
  contextKey: VersionKey,
  displayPermitted: z.boolean(),
  activatedAt: Instant,
  retiredAt: Instant.nullable(),
});
const summary = z.strictObject({
  associationId: Id,
  eligibleObservedCount: z.int().min(0).max(100000),
  minimum: extremum.nullable(),
  maximum: extremum.nullable(),
  firstActualObservationAt: Instant.nullable(),
  lastActualObservationAt: Instant.nullable(),
  supportedMs: duration,
  uncoveredMs: duration,
  reasonCodes: reasons,
});
const carry = z.strictObject({
  associationId: Id,
  observationId: Id,
  observedAt: Instant,
  amountMinor: money,
  start: Instant,
  end: Instant,
});
const context = {
  itemId: Id,
  itemIdentityRevision: Revision,
  scopeRevision: Revision,
  selectedIdentityRevision: Revision,
  profileVersion: VersionKey,
  contextKey: VersionKey,
  basis: z.enum(['unconditional_listed', 'known_mandatory_total']),
  currency: Currency,
  start: Instant,
  end: Instant,
  cutoff: Instant,
  snapshotExpiresAt: Instant,
  series: z.array(series).max(HISTORY_LIMITS.series),
  summaries: z.array(summary).max(HISTORY_LIMITS.series),
  excluded: z
    .array(z.strictObject({ associationId: Id, label: label(128), reasonCodes: reasons.min(1) }))
    .max(HISTORY_LIMITS.series),
  carriedSupport: z.array(carry).max(HISTORY_LIMITS.series),
};
const point = z.strictObject({
  associationId: Id,
  observationId: Id,
  observedAt: Instant,
  amountMinor: money.nullable(),
  availability: z.enum([
    'available',
    'out_of_stock',
    'unavailable',
    'unknown',
    'unsupported_conditional',
  ]),
  interpretation: z.enum(['eligible', 'availability_only', 'excluded']),
  reasonCodes: reasons,
});
const gap = z.strictObject({
  associationId: Id,
  start: Instant,
  end: Instant,
  kind: z.enum([
    'unsupported_time',
    'availability_barrier',
    'quality_hold',
    'rights_unavailable',
    'identity_change',
  ]),
});
const bin = z.strictObject({
  associationId: Id,
  start: Instant,
  end: Instant,
  observedCount: z.int().min(0).max(100000),
  minimum: extremum.nullable(),
  maximum: extremum.nullable(),
  last: extremum.nullable(),
  supportedMs: duration,
  uncoveredMs: duration,
  hasAvailabilityBarrier: z.boolean(),
  hasQualityHold: z.boolean(),
  hasIdentityChange: z.boolean(),
});
const modelSchema = z.discriminatedUnion('mode', [
  z.strictObject({
    ...context,
    mode: z.literal('raw'),
    points: z.array(point).max(HISTORY_LIMITS.rawPoints),
    gaps: z.array(gap).max(HISTORY_LIMITS.gaps),
    gapsTruncated: z.boolean(),
    nextCursor: Cursor.nullable(),
  }),
  z.strictObject({
    ...context,
    mode: z.literal('aggregated'),
    bucket: z.enum(['1h', '6h', '1d', '7d']),
    bins: z.array(bin).max(HISTORY_LIMITS.bins),
    nextCursor: z.null(),
  }),
]);
export type HistoryValidation = { ok: true; model: HistoryModel } | { ok: false; message: string };
const invalid = (message: string): HistoryValidation => ({ ok: false, message });
const unique = (values: readonly string[]) => new Set(values).size === values.length;
export function historySegmentKey(value: HistorySeries): string {
  return JSON.stringify([
    value.associationId,
    value.bindingRevision,
    value.itemIdentityRevision,
    value.sourceIdentityRevision,
  ]);
}
export function validateHistoryModel(value: unknown): HistoryValidation {
  const parsed = modelSchema.safeParse(value);
  if (!parsed.success)
    return invalid('History data exceeds its bounds or contains invalid presentation fields.');
  const model = parsed.data;
  const span = new Date(model.end).valueOf() - new Date(model.start).valueOf();
  if (
    span <= 0 ||
    span > HISTORY_LIMITS.days * 86400000 ||
    model.end > model.cutoff ||
    model.snapshotExpiresAt <= model.cutoff
  )
    return invalid(
      'History needs a valid retained range of at most 366 days and an attributable snapshot.',
    );
  const byId = new Map(model.series.map((value) => [value.associationId, value]));
  const ids = model.series.map((value) => value.associationId);
  const requested = new Set([...ids, ...model.excluded.map((value) => value.associationId)]);
  if (
    !unique(ids) ||
    requested.size > HISTORY_LIMITS.series ||
    !unique(model.excluded.map((value) => value.associationId)) ||
    model.series.some(
      (value) =>
        value.itemIdentityRevision !== model.selectedIdentityRevision ||
        value.profileVersion !== model.profileVersion ||
        value.contextKey !== model.contextKey ||
        (value.retiredAt !== null && value.retiredAt <= value.activatedAt),
    )
  )
    return invalid(
      'Choose at most eight distinct compatible identity segments; no series was merged or removed.',
    );
  const inRange = (time: string) => time >= model.start && time < model.end;
  const interval = (start: string, end: string) =>
    start >= model.start && start < end && end <= model.end;
  const permitted = (id: string) => byId.get(id)?.displayPermitted === true;
  const extremumInRange = (value: HistoryExtremum | null) =>
    value === null || inRange(value.observedAt);
  if (
    !unique(model.summaries.map((value) => value.associationId)) ||
    model.series.some(
      (value) => !model.summaries.some((summary) => summary.associationId === value.associationId),
    ) ||
    model.summaries.some(
      (value) =>
        !byId.has(value.associationId) ||
        !extremumInRange(value.minimum) ||
        !extremumInRange(value.maximum) ||
        (value.firstActualObservationAt !== null && !inRange(value.firstActualObservationAt)) ||
        (value.lastActualObservationAt !== null && !inRange(value.lastActualObservationAt)) ||
        (value.eligibleObservedCount === 0 && (value.minimum !== null || value.maximum !== null)) ||
        (value.eligibleObservedCount > 0 && (value.minimum === null || value.maximum === null)) ||
        (!permitted(value.associationId) &&
          (value.eligibleObservedCount !== 0 ||
            value.minimum !== null ||
            value.maximum !== null ||
            value.supportedMs !== '0')),
    )
  )
    return invalid('History summary evidence is missing, incompatible or no longer permitted.');
  if (
    !unique(model.carriedSupport.map((value) => value.associationId)) ||
    model.carriedSupport.some(
      (value) =>
        !permitted(value.associationId) ||
        !interval(value.start, value.end) ||
        value.observedAt >= model.start,
    )
  )
    return invalid(
      'Boundary support must retain a permitted original observation; it cannot become a new point.',
    );
  if (model.mode === 'raw') {
    const pageCounts = new Map<string, number>();
    for (const point of model.points)
      if (point.interpretation === 'eligible')
        pageCounts.set(point.associationId, (pageCounts.get(point.associationId) ?? 0) + 1);
    if (
      !unique(
        model.points.map((value) => JSON.stringify([value.associationId, value.observationId])),
      ) ||
      model.points.some(
        (value) =>
          !permitted(value.associationId) ||
          !inRange(value.observedAt) ||
          (value.interpretation === 'eligible' && value.amountMinor === null) ||
          (value.interpretation === 'availability_only' && value.amountMinor !== null),
      ) ||
      model.gaps.some(
        (value) => !byId.has(value.associationId) || !interval(value.start, value.end),
      ) ||
      [...pageCounts].some(
        ([id, count]) =>
          count >
          (model.summaries.find((value) => value.associationId === id)?.eligibleObservedCount ?? 0),
      )
    )
      return invalid('Raw history contains duplicate, out-of-range, unpriced or forbidden facts.');
  } else {
    const intervals = new Map<string, { start: string; end: string }[]>();
    const observedFacts = new Map<string, string>();
    for (const value of model.bins) {
      const all = [value.minimum, value.maximum, value.last];
      const size = HISTORY_BUCKET_MS[model.bucket],
        anchor = model.bucket === '7d' ? HISTORY_WEEK_ANCHOR_MS : 0;
      const start = new Date(value.start).valueOf(),
        end = new Date(value.end).valueOf();
      const expectedStart = Math.floor((start - anchor) / size) * size + anchor;
      const expectedEnd = Math.min(new Date(model.end).valueOf(), expectedStart + size);
      if (
        !permitted(value.associationId) ||
        !interval(value.start, value.end) ||
        (value.start !== model.start && start !== expectedStart) ||
        end !== expectedEnd ||
        BigInt(value.supportedMs) + BigInt(value.uncoveredMs) !==
          BigInt(new Date(value.end).valueOf() - new Date(value.start).valueOf()) ||
        (value.observedCount === 0
          ? all.some((value) => value !== null)
          : all.some((value) => value === null)) ||
        all.some(
          (point) =>
            point !== null && (point.observedAt < value.start || point.observedAt >= value.end),
        ) ||
        (value.minimum !== null &&
          value.maximum !== null &&
          BigInt(value.minimum.amountMinor) > BigInt(value.maximum.amountMinor)) ||
        (value.last !== null &&
          value.minimum !== null &&
          value.maximum !== null &&
          (BigInt(value.last.amountMinor) < BigInt(value.minimum.amountMinor) ||
            BigInt(value.last.amountMinor) > BigInt(value.maximum.amountMinor)))
      )
        return invalid(
          'Aggregate bins must retain exact observed extrema, empty bins, bounds and support evidence.',
        );
      for (const point of all)
        if (point) {
          const key = JSON.stringify([value.associationId, point.observationId]);
          const fact = JSON.stringify([point.observedAt, point.amountMinor]);
          if (observedFacts.has(key) && observedFacts.get(key) !== fact)
            return invalid('One observation cannot have conflicting aggregate values.');
          observedFacts.set(key, fact);
        }
      const previous = intervals.get(value.associationId) ?? [];
      if (previous.some((other) => value.start < other.end && other.start < value.end))
        return invalid('Aggregate bins overlap within a series.');
      previous.push({ start: value.start, end: value.end });
      intervals.set(value.associationId, previous);
    }
  }
  return { ok: true, model };
}

export interface HistorySelection {
  associationId: string;
  segmentKey: string;
  observationId: string;
}
export interface HistoryPresentationState {
  contextKey: string;
  slots: ReadonlyMap<string, number>;
  selection: HistorySelection | null;
}
export function historyContextKey(model: HistoryModel, privateGeneration: string): string {
  if (!privateGeneration || privateGeneration.length > 1024)
    throw Error('Bounded private generation context required');
  return JSON.stringify([
    privateGeneration,
    model.itemId,
    model.itemIdentityRevision,
    model.selectedIdentityRevision,
    model.basis,
    model.currency,
    model.contextKey,
    model.profileVersion,
  ]);
}
export function historyFacts(model: HistoryModel): HistoryFact[] {
  if (model.mode === 'raw') return model.points;
  const facts = new Map<string, HistoryFact>();
  for (const bin of model.bins)
    for (const point of [bin.minimum, bin.maximum, bin.last])
      if (point) {
        const key = JSON.stringify([bin.associationId, point.observationId]);
        facts.set(key, {
          ...point,
          associationId: bin.associationId,
          availability: 'unknown',
          interpretation: 'eligible',
          reasonCodes: [],
        });
      }
  return [...facts.values()];
}
export function reconcileHistoryState(
  previous: HistoryPresentationState | null,
  model: HistoryModel,
  privateGeneration: string,
): HistoryPresentationState {
  const contextKey = historyContextKey(model, privateGeneration);
  const same = previous?.contextKey === contextKey;
  const slots = new Map<string, number>();
  for (const series of model.series) {
    const slot = same ? previous?.slots.get(series.associationId) : undefined;
    if (slot !== undefined) slots.set(series.associationId, slot);
  }
  for (const series of model.series)
    if (!slots.has(series.associationId)) {
      const slot = Array.from({ length: HISTORY_LIMITS.series }, (_, index) => index).find(
        (value) => ![...slots.values()].includes(value),
      );
      if (slot === undefined) throw Error('History series limit exceeded; no silent slicing');
      slots.set(series.associationId, slot);
    }
  const old = same ? previous?.selection : null;
  const selection =
    old &&
    model.series.some(
      (series) =>
        series.associationId === old.associationId && historySegmentKey(series) === old.segmentKey,
    ) &&
    historyFacts(model).some(
      (point) =>
        point.associationId === old.associationId && point.observationId === old.observationId,
    )
      ? old
      : null;
  return { contextKey, slots, selection };
}
export function selectHistoryFact(
  state: HistoryPresentationState,
  model: HistoryModel,
  capturedContextKey: string,
  selection: HistorySelection,
): HistoryPresentationState {
  if (state.contextKey !== capturedContextKey) return state;
  const series = model.series.find((value) => value.associationId === selection.associationId);
  if (
    !series ||
    historySegmentKey(series) !== selection.segmentKey ||
    !historyFacts(model).some(
      (point) =>
        point.associationId === selection.associationId &&
        point.observationId === selection.observationId,
    )
  )
    return state;
  return { ...state, selection };
}
