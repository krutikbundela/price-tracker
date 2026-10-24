import { Component, Suspense, lazy, useId, useMemo, type PropsWithChildren } from 'react';
import { chart, getChartSeries, space } from '@price-tracker/design-tokens';
import { formatInrMinor } from '@price-tracker/contracts';
import { useTheme } from '../../theme/ThemeProvider.js';
import { ErrorPanel, BusyIndicator } from '../feedback/Feedback.js';
import { ObservationTime } from '../presentation/Status.js';
import { presentObservationTime } from '../presentation/time-model.js';
import { basisLabels } from '../presentation/price-model.js';
import { HistoryDataView } from './HistoryDataView.js';
import { HistoryMarker } from './HistoryMarker.js';
import {
  historyFacts,
  historySegmentKey,
  reconcileHistoryState,
  type HistoryPresentationState,
  type HistorySelection,
} from './history-model.js';
import {
  inspectHistoryFrame,
  prepareHistoryPlot,
  type ExpectedHistoryContext,
  type HistoryFrame,
} from './history-plot-model.js';

const LazyPlot = lazy(() => import('./HistoryPlot.js'));
class PlotBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <p>
        The plot could not be loaded. The exact data view remains available. Reload the page when
        ready to retry the renderer.
      </p>
    ) : (
      this.props.children
    );
  }
}
export function PriceHistoryChart(props: {
  frame: HistoryFrame;
  expected: ExpectedHistoryContext;
  presentation: HistoryPresentationState | null;
  timeZone: string;
  onSelect: (contextKey: string, selection: HistorySelection | null) => void;
  onRetry?: () => void;
}) {
  const { resolved } = useTheme();
  const detailId = useId(),
    headingId = useId();
  const checked = useMemo(
    () => inspectHistoryFrame(props.frame, props.expected),
    [props.frame, props.expected],
  );
  if (checked.status === 'loading')
    return <BusyIndicator label="Loading history for the current context" />;
  if (checked.status === 'error')
    return (
      <ErrorPanel
        explanation={checked.message}
        {...(props.onRetry ? { onRetry: props.onRetry } : {})}
      />
    );
  const model = checked.model;
  const state = reconcileHistoryState(props.presentation, model, props.expected.privateGeneration);
  const plot = prepareHistoryPlot(model, state.slots),
    styles = getChartSeries(resolved);
  const facts = historyFacts(model);
  const selected = state.selection
    ? facts.find(
        (point) =>
          point.associationId === state.selection?.associationId &&
          point.observationId === state.selection?.observationId,
      )
    : undefined;
  const selectedSeries = selected
    ? model.series.find((value) => value.associationId === selected.associationId)
    : undefined;
  const zone = presentObservationTime(model.start, props.timeZone).timeZone;
  return (
    <section className="pt-stack" aria-labelledby={headingId}>
      <h3 id={headingId}>History plot and exact data</h3>
      <p>
        {basisLabels[model.basis]}; INR.{' '}
        {model.mode === 'raw'
          ? 'Actual raw observations, with reported gaps breaking lines.'
          : 'Aggregate extrema and last values at their original observation times; bins are not continuous samples.'}
      </p>
      <ObservationTime label="Visible range starts" value={model.start} timeZone={props.timeZone} />
      <ObservationTime
        label="Visible range ends (exclusive)"
        value={model.end}
        timeZone={props.timeZone}
      />
      <p>
        Time axis: {zone}. INR axis labels are abbreviated plot coordinates; exact amounts and times
        are in the data view. Selecting a source emphasizes it; coincident sources remain separate.
      </p>
      {plot.gapsTruncated && (
        <p>
          Gap summaries are incomplete. Only separate observed markers are drawn; no continuity is
          claimed.
        </p>
      )}
      <ul className="pt-history-legend pt-inline" aria-label="History series legend">
        {plot.series.map((value) => {
          const style = styles[value.slot];
          if (!style) throw Error('Canonical chart style unavailable');
          const first = [...value.samples].sort((a, b) =>
            a.observedAt.localeCompare(b.observedAt),
          )[0];
          return (
            <li key={value.series.associationId}>
              <button
                type="button"
                className="pt-action"
                data-variant="secondary"
                disabled={!first}
                aria-controls={detailId}
                aria-pressed={selectedSeries?.associationId === value.series.associationId}
                onClick={() => {
                  if (first)
                    props.onSelect(state.contextKey, {
                      associationId: value.series.associationId,
                      segmentKey: historySegmentKey(value.series),
                      observationId: first.observationId,
                    });
                }}
              >
                <svg width={space[12]} height={space[4]} aria-hidden="true">
                  <line
                    x1={space[0]}
                    y1={space[2]}
                    x2={space[12]}
                    y2={space[2]}
                    stroke={style.color}
                    strokeWidth={chart.strokeWidth}
                    strokeDasharray={style.dash}
                  />
                  <HistoryMarker
                    cx={space[6]}
                    cy={space[2]}
                    color={style.color}
                    marker={style.marker}
                    slot={value.slot}
                    selected={false}
                  />
                </svg>
                {value.series.label}; {style.marker.replaceAll('-', ' ')}
                {!first ? '; no plotted price' : ''}
              </button>
            </li>
          );
        })}
      </ul>
      {plot.hasPoints ? (
        <PlotBoundary key={state.contextKey}>
          <Suspense
            fallback={<p>Loading plot renderer; the exact data view is available below.</p>}
          >
            <LazyPlot
              plot={plot}
              theme={resolved}
              timeZone={zone}
              selectedAssociationId={selectedSeries?.associationId ?? null}
              selectedObservationId={selected?.observationId ?? null}
            />
          </Suspense>
        </PlotBoundary>
      ) : (
        <p>
          {model.summaries.some((value) => value.eligibleObservedCount > 0)
            ? 'No eligible price points on this returned page. Snapshot summaries can describe observations on other pages.'
            : 'No actual in-range priced observations. Modeled support and unavailable amounts are shown separately.'}
        </p>
      )}
      <section
        className="pt-notice pt-stack"
        data-tone="neutral"
        id={detailId}
        aria-label="Selected history fact"
      >
        {selected && selectedSeries ? (
          <>
            <h3>Selected historical fact: {selectedSeries.label}</h3>
            <p>Original variant: {selectedSeries.variant}.</p>
            <p>
              Exact amount:{' '}
              {selected.amountMinor === null
                ? 'Amount not available'
                : formatInrMinor(selected.amountMinor)}{' '}
              ({basisLabels[model.basis]}, INR).
            </p>
            <ObservationTime
              label="Original observed time"
              value={selected.observedAt}
              timeZone={props.timeZone}
            />
            <p>
              {model.mode === 'aggregated'
                ? 'Availability detail is not supplied for aggregate extrema.'
                : selected.interpretation === 'availability_only'
                  ? 'Availability-only fact, not a price observation.'
                  : selected.interpretation === 'excluded'
                    ? 'Excluded from historical calculations.'
                    : 'Eligible historical evidence, not a current-price or future-price claim.'}
            </p>
            <button
              type="button"
              className="pt-action"
              data-variant="secondary"
              onClick={() => props.onSelect(state.contextKey, null)}
            >
              Clear history selection
            </button>
          </>
        ) : (
          <p>
            Select a legend entry or a data-view inspection button. Keyboard and touch provide the
            same exact facts as the visual plot.
          </p>
        )}
      </section>
      <HistoryDataView
        model={model}
        timeZone={props.timeZone}
        contextKey={state.contextKey}
        selection={state.selection}
        detailId={detailId}
        onSelect={props.onSelect}
      />
    </section>
  );
}
