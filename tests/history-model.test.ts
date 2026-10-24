import { describe, expect, it } from 'vitest';
import {
  historyFacts,
  historySegmentKey,
  reconcileHistoryState,
  selectHistoryFact,
  validateHistoryModel,
  type AggregateHistoryModel,
  type HistoryModel,
} from '../apps/web/src/components/charts/history-model.js';
import {
  parseUtcDraft,
  validateHistoryDraft,
  type HistoryDraft,
} from '../apps/web/src/components/charts/history-request.js';
import {
  syntheticAggregateHistory,
  syntheticCarriedHistory,
  syntheticEmptyHistory,
  syntheticHistoryId,
  syntheticRawHistory,
} from '../apps/web/src/dev/history-fixtures.js';
function first<T>(values: readonly T[]): T {
  const value = values[0];
  if (value === undefined) throw Error('Missing synthetic fixture');
  return value;
}
function draft(): HistoryDraft {
  return {
    startLocal: '2026-01-01T00:00',
    endLocal: '2026-01-02T00:00',
    associationIds: syntheticRawHistory().series.map((value) => value.associationId),
    mode: 'raw',
    bucket: 'auto',
  };
}

describe('bounded history renderer evidence', () => {
  it('preserves eight coincident sources, original facts, gaps and snapshot-wide summaries', () => {
    const input = syntheticRawHistory(),
      result = validateHistoryModel(input);
    expect(result.ok).toBe(true);
    if (!result.ok) throw Error(result.message);
    expect(historyFacts(result.model)).toHaveLength(8);
    expect(new Set(historyFacts(result.model).map((value) => value.amountMinor)).size).toBe(1);
    expect(result.model.series).toHaveLength(8);
    expect(result.model.summaries).toHaveLength(8);
    expect(result.model.carriedSupport).toHaveLength(0);
    expect(validateHistoryModel({ ...input, points: [first(input.points)] }).ok).toBe(true); // Full summaries are not page calculations.
  });
  it('rejects a ninth/duplicate source or a different intended identity, profile, context or currency without slicing', () => {
    const model = syntheticRawHistory(),
      series = first(model.series);
    const ninth = { ...series, associationId: syntheticHistoryId(99999) };
    expect(validateHistoryModel({ ...model, series: [...model.series, ninth] }).ok).toBe(false);
    expect(validateHistoryModel({ ...model, series: [series, series] }).ok).toBe(false);
    for (const change of [
      { itemIdentityRevision: '2' },
      { profileVersion: 'other-profile' },
      { contextKey: 'other-purchase' },
    ])
      expect(
        validateHistoryModel({
          ...model,
          series: [{ ...series, ...change }, ...model.series.slice(1)],
        }).ok,
      ).toBe(false);
    expect(validateHistoryModel({ ...model, currency: 'USD' }).ok).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        series: [{ ...series, basis: 'other_basis' }, ...model.series.slice(1)],
      }).ok,
    ).toBe(false);
    expect(model.series).toHaveLength(8);
    expect(
      validateHistoryModel({
        ...model,
        itemIdentityRevision: '4',
        selectedIdentityRevision: '3',
        series: model.series.map((value) => ({ ...value, itemIdentityRevision: '3' })),
      }).ok,
    ).toBe(true); // Explicit old segment is not relabeled as the current container identity.
  });
  it('enforces exact 366-day and end-exclusive boundaries with a fixed server snapshot', () => {
    const model = syntheticRawHistory();
    const end = '2027-01-02T00:00:00.000Z';
    expect(
      validateHistoryModel({
        ...model,
        end,
        cutoff: '2027-01-02T01:00:00.000Z',
        snapshotExpiresAt: '2027-01-02T01:15:00.000Z',
      }).ok,
    ).toBe(true);
    expect(
      validateHistoryModel({
        ...model,
        end: '2027-01-02T00:00:00.001Z',
        cutoff: '2027-01-02T01:00:00.000Z',
        snapshotExpiresAt: '2027-01-02T01:15:00.000Z',
      }).ok,
    ).toBe(false);
    expect(validateHistoryModel({ ...model, end: model.start }).ok).toBe(false);
    expect(validateHistoryModel({ ...model, cutoff: model.start }).ok).toBe(false);
    expect(validateHistoryModel({ ...model, snapshotExpiresAt: model.cutoff }).ok).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        points: [{ ...first(model.points), observedAt: model.end }],
      }).ok,
    ).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        gaps: [{ ...first(model.gaps), end: '2026-01-03T00:00:00.000Z' }],
      }).ok,
    ).toBe(false);
  });
  it('admits at most 500 raw points across all series and keeps unknown/excluded money distinct from zero', () => {
    const model = syntheticRawHistory(),
      point = first(model.points);
    const points = Array.from({ length: 500 }, (_, index) => ({
      ...point,
      observationId: index === 0 ? point.observationId : syntheticHistoryId(40000 + index),
    }));
    const summaries = model.summaries.map((value) =>
      value.associationId === point.associationId
        ? { ...value, eligibleObservedCount: 500 }
        : value,
    );
    expect(validateHistoryModel({ ...model, points, summaries }).ok).toBe(true);
    expect(
      validateHistoryModel({
        ...model,
        points: [...points, { ...point, observationId: syntheticHistoryId(49999) }],
        summaries,
      }).ok,
    ).toBe(false);
    expect(validateHistoryModel({ ...model, points: [point, point] }).ok).toBe(false);
    expect(validateHistoryModel({ ...model, points: [{ ...point, amountMinor: null }] }).ok).toBe(
      false,
    );
    const availability = { ...point, amountMinor: null, interpretation: 'availability_only' };
    expect(validateHistoryModel({ ...model, points: [availability] }).ok).toBe(true);
    expect(
      validateHistoryModel({ ...model, points: [{ ...availability, amountMinor: '0' }] }).ok,
    ).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        points: [{ ...point, interpretation: 'excluded', amountMinor: '0' }],
      }).ok,
    ).toBe(true);
    expect(validateHistoryModel({ ...model, points: [{ ...point, amountMinor: '1e3' }] }).ok).toBe(
      false,
    );
  });
  it('retains empty history and boundary support without manufacturing an in-range observation', () => {
    for (const model of [syntheticEmptyHistory(), syntheticCarriedHistory()]) {
      expect(validateHistoryModel(model).ok).toBe(true);
      expect(historyFacts(model)).toHaveLength(0);
      expect(
        model.summaries.every(
          (value) => value.eligibleObservedCount === 0 && value.minimum === null,
        ),
      ).toBe(true);
    }
    const carried = syntheticCarriedHistory();
    expect(first(carried.carriedSupport).observedAt).toBe('2025-12-31T23:30:00.000Z');
    expect(
      validateHistoryModel({
        ...carried,
        carriedSupport: [{ ...first(carried.carriedSupport), observedAt: carried.start }],
      }).ok,
    ).toBe(false);
    expect(
      validateHistoryModel({
        ...carried,
        carriedSupport: [first(carried.carriedSupport), first(carried.carriedSupport)],
      }).ok,
    ).toBe(false);
  });
  it('preserves truncated-gap disclosure and refuses revoked facts or missing summaries', () => {
    const model = syntheticRawHistory();
    const result = validateHistoryModel({ ...model, gapsTruncated: true });
    expect(result.ok && result.model.mode === 'raw' && result.model.gapsTruncated).toBe(true);
    expect(
      validateHistoryModel({
        ...model,
        series: model.series.map((value) => ({ ...value, displayPermitted: false })),
      }).ok,
    ).toBe(false);
    expect(validateHistoryModel({ ...model, summaries: [] }).ok).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        points: [{ ...first(model.points), associationId: syntheticHistoryId(99999) }],
      }).ok,
    ).toBe(false);
    expect(
      validateHistoryModel({ ...model, gaps: Array.from({ length: 501 }, () => first(model.gaps)) })
        .ok,
    ).toBe(false);
  });
  it('preserves empty aggregate bins, actual extrema, barrier flags and exact support duration', () => {
    const model = syntheticAggregateHistory(),
      result = validateHistoryModel(model);
    expect(result.ok).toBe(true);
    expect(model.bins).toHaveLength(32);
    expect(historyFacts(model)).toHaveLength(8); // Min/max/last reference the same actual observations.
    expect(model.bins.filter((value) => value.observedCount === 0)).toHaveLength(24);
    expect(model.bins.some((value) => value.hasAvailabilityBarrier)).toBe(true);
    expect(model.bins.some((value) => value.hasQualityHold)).toBe(true);
    expect(model.bins.some((value) => value.hasIdentityChange)).toBe(true);
    const bin = first(model.bins);
    expect(
      validateHistoryModel({
        ...model,
        bins: [{ ...bin, supportedMs: '3600001' }, ...model.bins.slice(1)],
      }).ok,
    ).toBe(false);
    expect(validateHistoryModel({ ...model, bins: [bin, bin] }).ok).toBe(false);
    expect(
      validateHistoryModel({
        ...model,
        bins: [{ ...bin, start: '2026-01-01T00:00:00.001Z' }, ...model.bins.slice(1)],
      }).ok,
    ).toBe(false);
    expect(validateHistoryModel({ ...model, nextCursor: 'raw-only' }).ok).toBe(false);
    const empty = model.bins.find((value) => value.observedCount === 0);
    if (!empty) throw Error('Missing empty bin');
    expect(validateHistoryModel({ ...model, bins: [{ ...empty, minimum: bin.minimum }] }).ok).toBe(
      false,
    );
  });
  it('rejects conflicting values for one aggregate observation instead of silently overwriting it', () => {
    const model = syntheticAggregateHistory(),
      bin = first(model.bins);
    if (!bin.minimum) throw Error('Missing synthetic extremum');
    expect(
      validateHistoryModel({
        ...model,
        bins: [{ ...bin, maximum: { ...bin.minimum, amountMinor: '162001' } }],
      }).ok,
    ).toBe(false);
  });
  it('enforces 1000 aggregate bins across the entire scope', () => {
    const model: AggregateHistoryModel = {
      ...syntheticAggregateHistory(),
      bucket: '1h',
      end: '2026-01-06T05:00:00.000Z',
      cutoff: '2026-01-06T06:00:00.000Z',
      snapshotExpiresAt: '2026-01-06T06:15:00.000Z',
      bins: [],
    };
    model.summaries = model.summaries.map((value) => ({ ...value, uncoveredMs: '446400000' }));
    model.bins = model.series.flatMap((series, index) =>
      Array.from({ length: 125 }, (_, slot) => {
        const start = new Date(Date.parse(model.start) + slot * 3600000).toISOString(),
          end = new Date(Date.parse(model.start) + (slot + 1) * 3600000).toISOString();
        const point =
          slot === 1
            ? {
                amountMinor: '162000',
                observationId: syntheticHistoryId(15000 + index),
                observedAt: start,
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
          uncoveredMs: point ? '0' : '3600000',
          hasAvailabilityBarrier: false,
          hasQualityHold: false,
          hasIdentityChange: false,
        };
      }),
    );
    expect(model.bins).toHaveLength(1000);
    expect(validateHistoryModel(model).ok).toBe(true);
    expect(validateHistoryModel({ ...model, bins: [...model.bins, first(model.bins)] }).ok).toBe(
      false,
    );
  });
});

describe('stable slots and selection fencing', () => {
  it('keeps target slots and valid selections through refresh, reorder and aggregation', () => {
    const model = syntheticRawHistory(),
      point = first(model.points),
      series = first(model.series);
    const initial = reconcileHistoryState(null, model, 'owner-A/generation-1/view-1');
    const selection = {
      associationId: series.associationId,
      segmentKey: historySegmentKey(series),
      observationId: point.observationId,
    };
    const selected = selectHistoryFact(initial, model, initial.contextKey, selection);
    expect(selected.selection).toEqual(selection);
    const refresh = reconcileHistoryState(
      selected,
      { ...model, scopeRevision: '2', series: [...model.series].reverse() },
      'owner-A/generation-1/view-1',
    );
    expect(refresh.selection).toEqual(selection);
    for (const series of model.series)
      expect(refresh.slots.get(series.associationId)).toBe(initial.slots.get(series.associationId));
    expect(
      reconcileHistoryState(refresh, syntheticAggregateHistory(), 'owner-A/generation-1/view-1')
        .selection,
    ).toEqual(selection);
  });
  it('clears item/generation/identity/basis/removed-point selections and rejects old captured callbacks', () => {
    const model = syntheticRawHistory(),
      series = first(model.series),
      point = first(model.points);
    const initial = reconcileHistoryState(null, model, 'owner-A/generation-1/view-1');
    const selection = {
      associationId: series.associationId,
      segmentKey: historySegmentKey(series),
      observationId: point.observationId,
    };
    const selected = selectHistoryFact(initial, model, initial.contextKey, selection);
    const cases: [HistoryModel, string][] = [
      [syntheticRawHistory(101), 'owner-A/generation-1/view-2'],
      [model, 'owner-B/generation-2/view-1'],
      [model, 'owner-A/generation-3/view-1'],
      [{ ...model, basis: 'known_mandatory_total' }, 'owner-A/generation-1/view-1'],
      [{ ...model, points: [] }, 'owner-A/generation-1/view-1'],
      [
        { ...model, series: model.series.map((value) => ({ ...value, bindingRevision: '2' })) },
        'owner-A/generation-1/view-1',
      ],
    ];
    for (const [next, key] of cases) {
      const state = reconcileHistoryState(selected, next, key);
      expect(state.selection).toBeNull();
      expect(selectHistoryFact(state, next, initial.contextKey, selection).selection).toBeNull();
    }
  });
});

describe('bounded controlled history requests', () => {
  it('keeps empty mode/interval drafts invalid rather than silently using a previous enum value', () => {
    const value = draft(),
      ids = value.associationIds,
      clock = '2026-01-02T01:00:00.000Z';
    expect(validateHistoryDraft({ ...value, mode: '' }, ids, clock)).toMatchObject({
      ok: false,
      errors: { mode: 'Choose a supported history mode.' },
    });
    expect(
      validateHistoryDraft({ ...value, mode: 'aggregated', bucket: '' }, ids, clock),
    ).toMatchObject({ ok: false, errors: { bucket: 'Choose a supported aggregation interval.' } });
  });
  it('interprets drafts as exact UTC and refuses invalid calendar values without normalization', () => {
    expect(parseUtcDraft('2026-01-01T00:00')).toBe('2026-01-01T00:00:00.000Z');
    expect(parseUtcDraft('2026-01-01T00:00:00.001')).toBe('2026-01-01T00:00:00.001Z');
    for (const value of [
      '2026-02-29T12:00',
      '2026-01-01T25:00',
      '2026-01-01T00:00Z',
      '2026-01-01T00:00\n',
      '',
    ])
      expect(parseUtcDraft(value)).toBeNull();
  });
  it('prepares raw and aggregate intents without mixing cursor/limit and bucket fields', () => {
    const raw = draft(),
      ids = raw.associationIds;
    const result = validateHistoryDraft(raw, ids, '2026-01-02T01:00:00.000Z');
    expect(result.ok).toBe(true);
    if (!result.ok) throw Error('Expected synthetic request');
    expect(result.request).toMatchObject({
      mode: 'raw',
      start: '2026-01-01T00:00:00.000Z',
      limit: 100,
      cursor: null,
    });
    expect(result.request).not.toHaveProperty('bucket');
    const aggregate = validateHistoryDraft(
      { ...raw, mode: 'aggregated', bucket: '6h' },
      ids,
      '2026-01-02T01:00:00.000Z',
    );
    expect(aggregate.ok).toBe(true);
    if (!aggregate.ok) throw Error('Expected synthetic request');
    expect(aggregate.request).not.toHaveProperty('cursor');
    expect(aggregate.request).not.toHaveProperty('limit');
  });
  it('refuses excessive, foreign, duplicate and empty scopes and future/unbounded ranges', () => {
    const raw = draft(),
      ids = raw.associationIds,
      clock = '2027-01-02T01:00:00.000Z';
    for (const changed of [
      { ...raw, associationIds: [] },
      { ...raw, associationIds: [ids[0] ?? '', ids[0] ?? ''] },
      { ...raw, associationIds: [...ids, syntheticHistoryId(99999)] },
      { ...raw, endLocal: raw.startLocal },
      { ...raw, endLocal: '2027-01-02T00:00:00.001' },
      { ...raw, endLocal: '2027-01-03T00:00' },
    ])
      expect(validateHistoryDraft(changed, [...ids, syntheticHistoryId(99999)], clock).ok).toBe(
        false,
      );
    expect(
      validateHistoryDraft({ ...raw, associationIds: [syntheticHistoryId(99999)] }, ids, clock).ok,
    ).toBe(false);
    expect(validateHistoryDraft(raw, ids, 'not-a-clock').ok).toBe(false);
  });
  it('counts anchored explicit bins across all sources without resampling or qualifying history', () => {
    const raw = draft(),
      ids = raw.associationIds,
      clock = '2026-01-07T00:00:00.000Z';
    const exact = {
      ...raw,
      mode: 'aggregated' as const,
      bucket: '1h' as const,
      endLocal: '2026-01-06T05:00',
    };
    expect(validateHistoryDraft(exact, ids, clock).ok).toBe(true);
    expect(
      validateHistoryDraft({ ...exact, endLocal: '2026-01-06T05:00:00.001' }, ids, clock).ok,
    ).toBe(false);
    expect(validateHistoryDraft({ ...exact, bucket: 'auto' }, ids, clock).ok).toBe(true);
    expect(validateHistoryDraft({ ...exact, bucket: '7d' }, ids, clock).ok).toBe(true);
  });
});
