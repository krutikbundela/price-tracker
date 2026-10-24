import { describe, expect, it } from 'vitest';
import {
  inspectHistoryFrame,
  prepareHistoryPlot,
  type ExpectedHistoryContext,
  type HistoryFrame,
} from '../apps/web/src/components/charts/history-plot-model.js';
import {
  reconcileHistoryState,
  validateHistoryModel,
} from '../apps/web/src/components/charts/history-model.js';
import {
  syntheticCarriedHistory,
  syntheticEmptyHistory,
  syntheticPlotAggregate,
  syntheticPlotHistory,
  syntheticRawHistory,
  syntheticHistoryId,
} from '../apps/web/src/dev/history-fixtures.js';

describe('history plot geometry preserves backend facts', () => {
  it('splits raw observations at every reported gap without creating replacement prices', () => {
    const model = syntheticPlotHistory();
    expect(validateHistoryModel(model).ok).toBe(true);
    const state = reconcileHistoryState(null, model, 'synthetic-A/1'),
      plot = prepareHistoryPlot(model, state.slots);
    expect(plot.series).toHaveLength(8);
    expect(plot.hasPoints).toBe(true);
    for (const source of plot.series) {
      expect(source.runs.map((run) => run.length)).toEqual([2, 2]);
      expect(source.samples.map((point) => point.observedAt)).toEqual([
        '2026-01-01T01:00:00.000Z',
        '2026-01-01T01:30:00.000Z',
        '2026-01-01T04:00:00.000Z',
        '2026-01-01T05:00:00.000Z',
      ]);
      expect(source.samples.map((point) => point.exactMinor)).toEqual([
        '162000',
        '170000',
        '150000',
        '160000',
      ]);
    }
    expect(new Set(plot.series.map((value) => value.slot)).size).toBe(8);
    expect(plot.minimum).toBe(149000);
    expect(plot.maximum).toBe(171000); // Geometry only, not a price result.
  });
  it('uses isolated markers when gap summaries are truncated', () => {
    const model = { ...syntheticPlotHistory(), gapsTruncated: true },
      state = reconcileHistoryState(null, model, 'synthetic-A/1');
    const plot = prepareHistoryPlot(model, state.slots);
    expect(plot.gapsTruncated).toBe(true);
    for (const source of plot.series)
      expect(source.runs.map((value) => value.length)).toEqual([1, 1, 1, 1]);
  });
  it('breaks at unpriced or excluded raw facts without treating unknown as zero', () => {
    const model = syntheticRawHistory(),
      first = model.points[0];
    if (!first) throw Error('Missing fixture');
    model.points = [
      first,
      {
        ...first,
        observationId: syntheticHistoryId(40000),
        observedAt: '2026-01-01T01:15:00.000Z',
        amountMinor: null,
        interpretation: 'availability_only',
      },
      {
        ...first,
        observationId: syntheticHistoryId(40001),
        observedAt: '2026-01-01T01:30:00.000Z',
        amountMinor: '170000',
      },
    ];
    const state = reconcileHistoryState(null, model, 'synthetic-A/1'),
      plot = prepareHistoryPlot(model, state.slots);
    expect(plot.series[0]?.runs.map((value) => value.length)).toEqual([1, 1]);
    expect(plot.series[0]?.samples.map((value) => value.exactMinor)).toEqual(['162000', '170000']);
  });
  it('plots only actual aggregate extrema/last timestamps, with no line or synthetic bin midpoint', () => {
    const model = syntheticPlotAggregate();
    expect(validateHistoryModel(model).ok).toBe(true);
    const plot = prepareHistoryPlot(
      model,
      reconcileHistoryState(null, model, 'synthetic-A/1').slots,
    );
    expect(plot.mode).toBe('aggregated');
    for (const source of plot.series) {
      expect(source.runs).toEqual([]);
      expect(source.samples).toHaveLength(3);
      expect(source.samples.map((value) => value.observedAt).sort()).toEqual([
        '2026-01-01T01:30:00.000Z',
        '2026-01-01T04:00:00.000Z',
        '2026-01-01T05:00:00.000Z',
      ]);
    }
  });
  it('does not plot boundary support or turn an empty response into a zero point', () => {
    for (const model of [syntheticEmptyHistory(), syntheticCarriedHistory()]) {
      const plot = prepareHistoryPlot(
        model,
        reconcileHistoryState(null, model, 'synthetic-A/1').slots,
      );
      expect(plot.hasPoints).toBe(false);
      expect(plot.series.every((value) => !value.samples.length)).toBe(true);
    }
  });
  it('keeps exact money text even at the scalar maximum; numbers belong only to plot coordinates', () => {
    const model = syntheticPlotHistory();
    model.points = model.points.map((value) => ({ ...value, amountMinor: '1000000000000' }));
    model.summaries = model.summaries.map((value) => ({
      ...value,
      minimum: value.minimum ? { ...value.minimum, amountMinor: '1000000000000' } : null,
      maximum: value.maximum ? { ...value.maximum, amountMinor: '1000000000000' } : null,
    }));
    const plot = prepareHistoryPlot(
      model,
      reconcileHistoryState(null, model, 'synthetic-A/1').slots,
    );
    for (const source of plot.series)
      for (const point of source.samples) {
        expect(point.exactMinor).toBe('1000000000000');
        expect(point.minor).toBe(1000000000000);
        expect(Number.isSafeInteger(point.minor)).toBe(true);
      }
  });
});

describe('history frame context gate', () => {
  const model = syntheticPlotHistory();
  const expected: ExpectedHistoryContext = {
    privateGeneration: 'synthetic-owner-A/generation-1',
    itemId: model.itemId,
    itemIdentityRevision: '1',
  };
  const frame: HistoryFrame = {
    status: 'ready',
    boundGeneration: expected.privateGeneration,
    value: model,
  };
  it('accepts only a valid matching ready envelope', () => {
    expect(inspectHistoryFrame(frame, expected).status).toBe('ready');
    for (const value of [
      { ...expected, privateGeneration: 'synthetic-owner-B/generation-2' },
      { ...expected, privateGeneration: 'synthetic-owner-A/generation-3' },
      { ...expected, itemId: syntheticHistoryId(101) },
      { ...expected, itemIdentityRevision: '2' },
      { ...expected, itemIdentityRevision: '1e3' },
    ]) {
      const result = inspectHistoryFrame(frame, value);
      expect(result.status).toBe('error');
      expect(JSON.stringify(result)).not.toContain('Synthetic source');
      expect(result).not.toHaveProperty('model');
    }
  });
  it('loading/error/malformed data cannot retain the previous ready model', () => {
    expect(inspectHistoryFrame({ status: 'loading' }, expected)).toEqual({ status: 'loading' });
    for (const value of [
      { status: 'error', reason: 'unavailable' },
      { status: 'error', reason: 'context_changed' },
      { ...frame, value: { ...model, currency: 'USD' } },
      { ...frame, value: null },
    ] as HistoryFrame[]) {
      const result = inspectHistoryFrame(value, expected);
      expect(result.status).toBe('error');
      expect(result).not.toHaveProperty('model');
    }
  });
});
