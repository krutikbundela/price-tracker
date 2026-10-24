import { useRef, useState } from 'react';
import { ActionButton } from '../components/ui/ActionButton.js';
import { Surface } from '../components/layout/Surface.js';
import { PriceHistoryChart } from '../components/charts/PriceHistoryChart.js';
import {
  historyFacts,
  historySegmentKey,
  reconcileHistoryState,
  selectHistoryFact,
  type HistoryPresentationState,
  type HistorySelection,
} from '../components/charts/history-model.js';
import {
  inspectHistoryFrame,
  type ExpectedHistoryContext,
  type HistoryFrame,
} from '../components/charts/history-plot-model.js';
import { createGenerationController } from '../scope/generation.js';
import { OwnerGenerationBoundary, useOwnerGeneration } from '../scope/OwnerGenerationBoundary.js';
import {
  syntheticCarriedHistory,
  syntheticEmptyHistory,
  syntheticHistoryId,
  syntheticPlotAggregate,
  syntheticPlotHistory,
} from './history-fixtures.js';

type FixtureKind =
  'raw' | 'aggregated' | 'empty' | 'carried' | 'truncated' | 'invalid' | 'untrusted';
function fixture(kind: FixtureKind, item: number): unknown {
  if (kind === 'aggregated') return syntheticPlotAggregate(item);
  if (kind === 'empty') return syntheticEmptyHistory(item);
  if (kind === 'carried') return syntheticCarriedHistory(item);
  const model = syntheticPlotHistory(item);
  if (kind === 'untrusted')
    return {
      ...model,
      series: model.series.map((series, index) =>
        index === 0
          ? {
              ...series,
              label: '<img src="https://untrusted.invalid/" onerror="alert(1)">',
              variant: '<svg onload="alert(1)">synthetic</svg>',
            }
          : series,
      ),
    };
  if (kind === 'truncated') return { ...model, gapsTruncated: true };
  if (kind === 'invalid') return { ...model, currency: 'USD' };
  return model;
}
interface ChartScene {
  expected: ExpectedHistoryContext;
  frame: HistoryFrame;
  presentation: HistoryPresentationState | null;
  epoch: number;
  item: number;
  kind: FixtureKind;
}
function PrivateChart({ queue }: { queue: (callback: () => boolean) => void }) {
  const lease = useOwnerGeneration();
  const generation = (epoch: number) =>
    JSON.stringify([lease.identity.ownerId, lease.identity.generation, epoch]);
  const [scene, setScene] = useState<ChartScene>(() => {
    const model = syntheticPlotHistory(),
      expected = {
        privateGeneration: generation(1),
        itemId: model.itemId,
        itemIdentityRevision: model.itemIdentityRevision,
      };
    return {
      expected,
      frame: { status: 'ready', boundGeneration: expected.privateGeneration, value: model },
      presentation: reconcileHistoryState(null, model, expected.privateGeneration),
      epoch: 1,
      item: 100,
      kind: 'raw',
    };
  });
  const current = useRef(scene);
  const update = (next: ChartScene) => {
    current.current = next;
    setScene(next);
  };
  function load(kind: FixtureKind) {
    const previous = current.current,
      model = fixture(kind, previous.item);
    const frame: HistoryFrame = {
      status: 'ready',
      boundGeneration: previous.expected.privateGeneration,
      value: model,
    };
    const checked = inspectHistoryFrame(frame, previous.expected);
    update({
      ...previous,
      kind,
      frame,
      presentation:
        checked.status === 'ready'
          ? reconcileHistoryState(
              previous.presentation,
              checked.model,
              previous.expected.privateGeneration,
            )
          : null,
    });
  }
  function choose(contextKey: string, selection: HistorySelection | null): boolean {
    if (!lease.isCurrent()) return false;
    const value = current.current,
      checked = inspectHistoryFrame(value.frame, value.expected);
    if (checked.status !== 'ready') return false;
    const state = reconcileHistoryState(
      value.presentation,
      checked.model,
      value.expected.privateGeneration,
    );
    if (state.contextKey !== contextKey) return false;
    const next = selection
      ? selectHistoryFact(state, checked.model, contextKey, selection)
      : { ...state, selection: null };
    if (selection && next === state) return false;
    update({ ...value, presentation: next });
    return true;
  }
  const checked = inspectHistoryFrame(scene.frame, scene.expected);
  return (
    <section className="pt-stack" aria-label="Synthetic scoped chart">
      <p>
        Frozen, hand-authored historical fixtures. No history endpoint, provider or statistical
        calculation is invoked.
      </p>
      <div className="pt-inline">
        <ActionButton
          label="Load coincident raw chart"
          variant="secondary"
          onActivate={() => load('raw')}
        />
        <ActionButton
          label="Load aggregate chart"
          variant="secondary"
          onActivate={() => load('aggregated')}
        />
        <ActionButton
          label="Load empty chart"
          variant="secondary"
          onActivate={() => load('empty')}
        />
        <ActionButton
          label="Load carried-only chart"
          variant="secondary"
          onActivate={() => load('carried')}
        />
        <ActionButton
          label="Load truncated-gap chart"
          variant="secondary"
          onActivate={() => load('truncated')}
        />
        <ActionButton
          label="Load untrusted chart labels"
          variant="secondary"
          onActivate={() => load('untrusted')}
        />
        <ActionButton
          label="Load invalid chart fixture"
          variant="secondary"
          onActivate={() => load('invalid')}
        />
        <ActionButton
          label="Show chart error"
          variant="secondary"
          onActivate={() =>
            update({ ...current.current, frame: { status: 'error', reason: 'unavailable' } })
          }
        />
        <ActionButton
          label="Switch chart item and wait"
          variant="secondary"
          onActivate={() => {
            const value = current.current,
              item = value.item === 100 ? 101 : 100,
              epoch = value.epoch + 1;
            update({
              ...value,
              item,
              epoch,
              expected: {
                privateGeneration: generation(epoch),
                itemId: syntheticHistoryId(item),
                itemIdentityRevision: '1',
              },
              frame: { status: 'loading' },
            });
          }}
        />
        <ActionButton
          label="Advance chart context with old response"
          variant="secondary"
          onActivate={() => {
            const value = current.current,
              epoch = value.epoch + 1;
            update({
              ...value,
              epoch,
              expected: { ...value.expected, privateGeneration: generation(epoch) },
            });
          }}
        />
        <ActionButton
          label="Load current scoped chart"
          variant="secondary"
          onActivate={() => load(current.current.kind)}
        />
        <ActionButton
          label="Queue delayed chart selection"
          variant="secondary"
          disabled={checked.status !== 'ready' || !historyFacts(checked.model).length}
          onActivate={() => {
            const value = current.current,
              checked = inspectHistoryFrame(value.frame, value.expected);
            if (checked.status !== 'ready') return;
            const point = historyFacts(checked.model)[0];
            if (!point) return;
            const series = checked.model.series.find(
              (value) => value.associationId === point.associationId,
            );
            if (!series) return;
            const state = reconcileHistoryState(
              value.presentation,
              checked.model,
              value.expected.privateGeneration,
            );
            queue(() =>
              choose(state.contextKey, {
                associationId: series.associationId,
                segmentKey: historySegmentKey(series),
                observationId: point.observationId,
              }),
            );
          }}
        />
      </div>
      <PriceHistoryChart
        frame={scene.frame}
        expected={scene.expected}
        presentation={scene.presentation}
        timeZone="Asia/Kolkata"
        onSelect={choose}
        onRetry={() => load(current.current.kind)}
      />
    </section>
  );
}
export function ChartGallery() {
  const [open, setOpen] = useState(false),
    [delivery, setDelivery] = useState('none');
  const [controller] = useState(() =>
    createGenerationController({ ownerId: 'A', generation: 'chart-1' }),
  );
  const serial = useRef(1),
    queued = useRef<(() => boolean) | null>(null);
  return (
    <Surface title="Synthetic web history chart">
      <p>
        The chart renderer loads only when this preview opens. All sources and observations are
        synthetic.
      </p>
      <ActionButton
        label={open ? 'Close synthetic chart preview' : 'Open synthetic chart preview'}
        onActivate={() => {
          if (open)
            controller.replace({
              ownerId: controller.getSnapshot()?.identity.ownerId ?? 'A',
              generation: 'chart-' + ++serial.current,
            });
          setOpen((value) => !value);
        }}
      />
      <ActionButton
        label="Replace chart owner"
        variant="secondary"
        onActivate={() =>
          controller.replace({ ownerId: 'B', generation: 'chart-' + ++serial.current })
        }
      />
      <ActionButton
        label="Replace chart A generation"
        variant="secondary"
        onActivate={() =>
          controller.replace({ ownerId: 'A', generation: 'chart-' + ++serial.current })
        }
      />
      <ActionButton
        label="Deliver queued chart selection"
        variant="secondary"
        onActivate={() => {
          const accepted = queued.current?.() ?? false;
          queued.current = null;
          setDelivery(accepted ? 'applied' : 'discarded');
        }}
      />
      <p aria-label="Queued chart selection result">Queued chart selection: {delivery}</p>
      {open && (
        <OwnerGenerationBoundary controller={controller}>
          <PrivateChart
            queue={(callback) => {
              queued.current = callback;
              setDelivery('queued');
            }}
          />
        </OwnerGenerationBoundary>
      )}
    </Surface>
  );
}
