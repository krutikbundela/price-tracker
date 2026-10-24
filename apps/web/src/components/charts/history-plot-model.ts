import { Id, Revision } from '@price-tracker/contracts';
import {
  historyFacts,
  validateHistoryModel,
  type HistoryModel,
  type HistorySeries,
} from './history-model.js';

export interface ExpectedHistoryContext {
  privateGeneration: string;
  itemId: string;
  itemIdentityRevision: string;
}
export type HistoryFrame =
  | { status: 'loading' }
  | { status: 'error'; reason: 'unavailable' | 'context_changed' | 'limit_exceeded' }
  | { status: 'ready'; boundGeneration: string; value: unknown };
export type CheckedHistoryFrame =
  | { status: 'ready'; model: HistoryModel }
  | { status: 'loading' }
  | { status: 'error'; message: string };

// Tag results with their dispatch generation; never attach today's generation to old data.
export function inspectHistoryFrame(
  frame: HistoryFrame,
  expected: ExpectedHistoryContext,
): CheckedHistoryFrame {
  if (frame.status === 'loading') return { status: 'loading' };
  if (frame.status === 'error')
    return {
      status: 'error',
      message:
        frame.reason === 'context_changed'
          ? 'The history context changed. Prepare a fresh scoped read.'
          : frame.reason === 'limit_exceeded'
            ? 'Narrow the history range or source selection.'
            : 'History is unavailable for this context.',
    };
  if (
    frame.status !== 'ready' ||
    !expected.privateGeneration ||
    expected.privateGeneration.length > 1024 ||
    frame.boundGeneration !== expected.privateGeneration ||
    !Id.safeParse(expected.itemId).success ||
    !Revision.safeParse(expected.itemIdentityRevision).success
  )
    return {
      status: 'error',
      message: 'History belongs to a different or unavailable private context.',
    };
  const checked = validateHistoryModel(frame.value);
  if (!checked.ok) return { status: 'error', message: checked.message };
  if (
    checked.model.itemId !== expected.itemId ||
    checked.model.itemIdentityRevision !== expected.itemIdentityRevision
  )
    return {
      status: 'error',
      message: 'History belongs to a different item or identity revision.',
    };
  return { status: 'ready', model: checked.model };
}

export interface PlotSample {
  time: number;
  minor: number;
  exactMinor: string;
  observedAt: string;
  observationId: string;
  associationId: string;
}
export interface PlotSeries {
  series: HistorySeries;
  slot: number;
  runs: PlotSample[][];
  samples: PlotSample[];
}
export interface HistoryPlotModel {
  mode: 'raw' | 'aggregated';
  start: number;
  end: number;
  minimum: number;
  maximum: number;
  series: PlotSeries[];
  hasPoints: boolean;
  gapsTruncated: boolean;
}
function sample(
  associationId: string,
  point: { observedAt: string; amountMinor: string; observationId: string },
): PlotSample {
  // Minor <= 1e12: this integer is exactly representable. It is used only for SVG geometry.
  return {
    associationId,
    observationId: point.observationId,
    observedAt: point.observedAt,
    exactMinor: point.amountMinor,
    time: new Date(point.observedAt).valueOf(),
    minor: Number(point.amountMinor),
  };
}
export function prepareHistoryPlot(
  model: HistoryModel,
  slots: ReadonlyMap<string, number>,
): HistoryPlotModel {
  const values = model.summaries.flatMap((value) =>
    [value.minimum, value.maximum].flatMap((point) => (point ? [Number(point.amountMinor)] : [])),
  );
  const low = values.length ? Math.min(...values) : 0,
    high = values.length ? Math.max(...values) : 0;
  const padding = Math.max(100, (high - low) / 20);
  const series = model.series.map((series) => {
    const slot = slots.get(series.associationId);
    if (slot === undefined || !Number.isInteger(slot) || slot < 0 || slot >= 8)
      throw Error('Validated history slots required');
    const runs: PlotSample[][] = [];
    let current: PlotSample[] = [];
    const flush = () => {
      if (current.length) runs.push(current);
      current = [];
    };
    if (model.mode === 'raw') {
      const gaps = model.gaps.filter((value) => value.associationId === series.associationId);
      const points = model.points
        .filter((value) => value.associationId === series.associationId)
        .sort(
          (a, b) =>
            a.observedAt.localeCompare(b.observedAt) ||
            a.observationId.localeCompare(b.observationId),
        );
      for (const point of points) {
        if (point.interpretation !== 'eligible' || point.amountMinor === null) {
          flush();
          continue;
        }
        const next = sample(series.associationId, { ...point, amountMinor: point.amountMinor });
        const previous = current.at(-1);
        if (model.gapsTruncated) {
          flush();
          runs.push([next]);
          continue;
        }
        if (
          previous &&
          gaps.some((gap) => gap.start < next.observedAt && gap.end > previous.observedAt)
        )
          flush();
        current.push(next);
      }
      flush();
      return { series, slot, runs, samples: runs.flat() };
    }
    const samples = historyFacts(model).flatMap((point) =>
      point.associationId !== series.associationId || point.amountMinor === null
        ? []
        : [sample(series.associationId, { ...point, amountMinor: point.amountMinor })],
    );
    return { series, slot, runs: [], samples }; // Aggregate extrema never form a continuous sampled line.
  });
  return {
    mode: model.mode,
    start: new Date(model.start).valueOf(),
    end: new Date(model.end).valueOf(),
    minimum: Math.max(0, low - padding),
    maximum: high + padding,
    series,
    hasPoints: series.some((value) => value.samples.length > 0),
    gapsTruncated: model.mode === 'raw' && model.gapsTruncated,
  };
}
