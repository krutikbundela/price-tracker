import type {
  HistoryFact,
  HistoryExtremum,
  AggregateHistoryModel,
  HistoryContext,
  RawHistoryModel,
} from '../components/charts/history-model.js';

export function syntheticHistoryId(value: number): string {
  return '00000000-0000-4000-8000-' + value.toString(16).padStart(12, '0');
}
// Synthetic source identities/times and hand-authored exact values. No historical acquisition.
function context(item = 100): HistoryContext {
  const series = Array.from({ length: 8 }, (_, index) => ({
    associationId: syntheticHistoryId(item * 100 + 1000 + index),
    label: 'Synthetic source ' + (index + 1),
    variant: 'Synthetic 500 g, one-pack identity',
    bindingRevision: '1',
    itemIdentityRevision: '1',
    sourceIdentityRevision: '1',
    profileVersion: 'synthetic-profile-v1',
    contextKey: 'synthetic-public-INR-500g',
    displayPermitted: true,
    activatedAt: '2025-12-01T00:00:00.000Z',
    retiredAt: null,
  }));
  return {
    itemId: syntheticHistoryId(item),
    itemIdentityRevision: '1',
    scopeRevision: '1',
    selectedIdentityRevision: '1',
    profileVersion: 'synthetic-profile-v1',
    contextKey: 'synthetic-public-INR-500g',
    basis: 'unconditional_listed',
    currency: 'INR',
    start: '2026-01-01T00:00:00.000Z',
    end: '2026-01-02T00:00:00.000Z',
    cutoff: '2026-01-02T01:00:00.000Z',
    snapshotExpiresAt: '2026-01-02T01:15:00.000Z',
    series,
    excluded: [],
    carriedSupport: [],
    summaries: series.map((value, index) => ({
      associationId: value.associationId,
      eligibleObservedCount: 1,
      minimum: {
        amountMinor: '162000',
        observationId: syntheticHistoryId(item * 100 + 5000 + index),
        observedAt: '2026-01-01T01:00:00.000Z',
      },
      maximum: {
        amountMinor: '162000',
        observationId: syntheticHistoryId(item * 100 + 5000 + index),
        observedAt: '2026-01-01T01:00:00.000Z',
      },
      firstActualObservationAt: '2026-01-01T01:00:00.000Z',
      lastActualObservationAt: '2026-01-01T01:00:00.000Z',
      supportedMs: '3600000',
      uncoveredMs: '82800000',
      reasonCodes: [],
    })),
  };
}
export function syntheticRawHistory(item = 100): RawHistoryModel {
  const base = context(item);
  return {
    ...base,
    mode: 'raw',
    nextCursor: 'synthetic-owned-page-2',
    gapsTruncated: false,
    points: base.series.map((value, index) => ({
      associationId: value.associationId,
      observationId: syntheticHistoryId(item * 100 + 5000 + index),
      observedAt: '2026-01-01T01:00:00.000Z',
      amountMinor: '162000',
      availability: 'available',
      interpretation: 'eligible',
      reasonCodes: [],
    })),
    gaps: base.series.flatMap((value) => [
      {
        associationId: value.associationId,
        start: base.start,
        end: '2026-01-01T01:00:00.000Z',
        kind: 'unsupported_time' as const,
      },
      {
        associationId: value.associationId,
        start: '2026-01-01T02:00:00.000Z',
        end: base.end,
        kind: 'unsupported_time' as const,
      },
    ]),
  };
}
export function syntheticAggregateHistory(item = 100): AggregateHistoryModel {
  const base = context(item);
  const bounds = [
    '2026-01-01T00:00:00.000Z',
    '2026-01-01T06:00:00.000Z',
    '2026-01-01T12:00:00.000Z',
    '2026-01-01T18:00:00.000Z',
    '2026-01-02T00:00:00.000Z',
  ];
  return {
    ...base,
    mode: 'aggregated',
    bucket: '6h',
    nextCursor: null,
    bins: base.series.flatMap((series, index) =>
      Array.from({ length: 4 }, (_, slot) => {
        const start = bounds[slot],
          end = bounds[slot + 1];
        if (!start || !end) throw Error('Invalid synthetic bin fixture');
        const point =
          slot === 0
            ? {
                amountMinor: '162000',
                observationId: syntheticHistoryId(item * 100 + 5000 + index),
                observedAt: '2026-01-01T01:00:00.000Z',
              }
            : null;
        return {
          associationId: series.associationId,
          start,
          end,
          observedCount: point ? 1 : 0,
          minimum: point,
          maximum: point,
          last: point,
          supportedMs: point ? '3600000' : '0',
          uncoveredMs: point ? '18000000' : '21600000',
          hasAvailabilityBarrier: slot === 1 && index === 0,
          hasQualityHold: slot === 2 && index === 1,
          hasIdentityChange: slot === 3 && index === 2,
        };
      }),
    ),
  };
}
export function syntheticEmptyHistory(item = 100): RawHistoryModel {
  const model = syntheticRawHistory(item);
  model.points = [];
  model.nextCursor = null;
  model.summaries = model.summaries.map((value) => ({
    ...value,
    eligibleObservedCount: 0,
    minimum: null,
    maximum: null,
    firstActualObservationAt: null,
    lastActualObservationAt: null,
    supportedMs: '0',
    uncoveredMs: '86400000',
  }));
  model.gaps = model.series.map((series) => ({
    associationId: series.associationId,
    start: model.start,
    end: model.end,
    kind: 'unsupported_time',
  }));
  return model;
}
export function syntheticCarriedHistory(item = 100): RawHistoryModel {
  const model = syntheticEmptyHistory(item);
  model.carriedSupport = model.series.map((value, index) => ({
    associationId: value.associationId,
    observationId: syntheticHistoryId(30000 + index),
    observedAt: '2025-12-31T23:30:00.000Z',
    amountMinor: '180000',
    start: model.start,
    end: '2026-01-01T00:30:00.000Z',
  }));
  model.summaries = model.summaries.map((value) => ({
    ...value,
    supportedMs: '1800000',
    uncoveredMs: '84600000',
  }));
  model.gaps = model.gaps.map((value) => ({ ...value, start: '2026-01-01T00:30:00.000Z' }));
  return model;
}

function plottedExtremum(point: HistoryFact | undefined): HistoryExtremum {
  if (!point || point.amountMinor === null) throw Error('Missing synthetic plotted observation');
  return {
    amountMinor: point.amountMinor,
    observationId: point.observationId,
    observedAt: point.observedAt,
  };
}
export function syntheticPlotHistory(item = 100): RawHistoryModel {
  const model = syntheticRawHistory(item);
  const observations = [
    ['2026-01-01T01:00:00.000Z', '162000'],
    ['2026-01-01T01:30:00.000Z', '170000'],
    ['2026-01-01T04:00:00.000Z', '150000'],
    ['2026-01-01T05:00:00.000Z', '160000'],
  ] as const;
  model.points = model.series.flatMap((series, index) =>
    observations.map(([observedAt, amountMinor], position) => ({
      associationId: series.associationId,
      observationId: syntheticHistoryId(
        position === 0 ? item * 100 + 5000 + index : item * 100 + 50000 + index * 10 + position,
      ),
      observedAt,
      amountMinor,
      availability: 'available' as const,
      interpretation: 'eligible' as const,
      reasonCodes: [],
    })),
  );
  model.series = model.series.map((series, index) => ({
    ...series,
    retiredAt: index === 2 ? '2026-01-01T18:00:00.000Z' : null,
  }));
  model.summaries = model.series.map((series) => {
    const facts = model.points.filter((point) => point.associationId === series.associationId);
    return {
      associationId: series.associationId,
      eligibleObservedCount: 4,
      minimum: plottedExtremum(facts[2]),
      maximum: plottedExtremum(facts[1]),
      firstActualObservationAt: '2026-01-01T01:00:00.000Z',
      lastActualObservationAt: '2026-01-01T05:00:00.000Z',
      supportedMs: '10800000',
      uncoveredMs: '75600000',
      reasonCodes: [],
    };
  });
  model.gaps = model.series.flatMap((series, index) => [
    {
      associationId: series.associationId,
      start: model.start,
      end: '2026-01-01T01:00:00.000Z',
      kind: 'unsupported_time' as const,
    },
    {
      associationId: series.associationId,
      start: '2026-01-01T02:00:00.000Z',
      end: '2026-01-01T04:00:00.000Z',
      kind:
        index === 1
          ? ('quality_hold' as const)
          : index === 2
            ? ('availability_barrier' as const)
            : ('unsupported_time' as const),
    },
    {
      associationId: series.associationId,
      start: '2026-01-01T06:00:00.000Z',
      end: index === 2 ? '2026-01-01T18:00:00.000Z' : model.end,
      kind: 'unsupported_time' as const,
    },
    ...(index === 2
      ? [
          {
            associationId: series.associationId,
            start: '2026-01-01T18:00:00.000Z',
            end: model.end,
            kind: 'identity_change' as const,
          },
        ]
      : []),
  ]);
  return model;
}
export function syntheticPlotAggregate(item = 100): AggregateHistoryModel {
  const model = syntheticAggregateHistory(item),
    raw = syntheticPlotHistory(item);
  model.series = raw.series;
  model.summaries = raw.summaries;
  model.bins = model.bins.map((bin) => {
    const index = model.series.findIndex((series) => series.associationId === bin.associationId);
    const first = bin.start === model.start;
    const facts = raw.points.filter((point) => point.associationId === bin.associationId);
    return {
      ...bin,
      observedCount: first ? 4 : 0,
      minimum: first ? plottedExtremum(facts[2]) : null,
      maximum: first ? plottedExtremum(facts[1]) : null,
      last: first ? plottedExtremum(facts[3]) : null,
      supportedMs: first ? '10800000' : '0',
      uncoveredMs: first ? '10800000' : '21600000',
      hasAvailabilityBarrier: first && index === 2,
      hasQualityHold: first && index === 1,
      hasIdentityChange: bin.start === '2026-01-01T18:00:00.000Z' && index === 2,
    };
  });
  return model;
}
