import { useRef, useState } from 'react';
import { Surface } from '../components/layout/Surface.js';
import { ActionButton } from '../components/ui/ActionButton.js';
import { HistoryControls } from '../components/charts/HistoryControls.js';
import {
  historyFacts,
  historySegmentKey,
  reconcileHistoryState,
  selectHistoryFact,
  validateHistoryModel,
  type HistoryModel,
  type HistorySelection,
} from '../components/charts/history-model.js';
import type { HistoryDraft, HistoryReadIntent } from '../components/charts/history-request.js';
import { createGenerationController } from '../scope/generation.js';
import { OwnerGenerationBoundary, useOwnerGeneration } from '../scope/OwnerGenerationBoundary.js';
import {
  syntheticAggregateHistory,
  syntheticCarriedHistory,
  syntheticEmptyHistory,
  syntheticRawHistory,
} from './history-fixtures.js';

function checked(model: HistoryModel): HistoryModel {
  const result = validateHistoryModel(model);
  if (!result.ok) throw Error(result.message);
  return result.model;
}
function PrivateHistory({ queue }: { queue: (callback: () => boolean) => void }) {
  const lease = useOwnerGeneration();
  const [view, setView] = useState(() => ({
    model: checked(syntheticRawHistory()),
    item: 100,
    epoch: 1,
  }));
  const generation = (epoch: number) =>
    JSON.stringify([lease.identity.ownerId, lease.identity.generation, epoch]);
  const [presentation, setPresentation] = useState(() =>
    reconcileHistoryState(null, view.model, generation(view.epoch)),
  );
  const live = useRef(view),
    livePresentation = useRef(presentation);
  const [draft, setDraft] = useState<HistoryDraft>(() => ({
    startLocal: '2026-01-01T00:00',
    endLocal: '2026-01-02T00:00',
    associationIds: view.model.series.map((value) => value.associationId),
    mode: 'raw',
    bucket: 'auto',
  }));
  const [pending, setPending] = useState(false),
    [reads, setReads] = useState(0),
    [pages, setPages] = useState(0);
  const [lastRequest, setLastRequest] = useState<HistoryReadIntent | null>(null);
  function replace(model: HistoryModel, item = view.item, newItem = false) {
    const next = { model: checked(model), item, epoch: live.current.epoch + (newItem ? 1 : 0) };
    const state = reconcileHistoryState(
      livePresentation.current,
      next.model,
      generation(next.epoch),
    );
    live.current = next;
    livePresentation.current = state;
    setView(next);
    setPresentation(state);
    if (newItem) {
      setPending(false);
      setReads(0);
      setPages(0);
      setDraft({
        startLocal: '2026-01-01T00:00',
        endLocal: '2026-01-02T00:00',
        associationIds: next.model.series.map((value) => value.associationId),
        mode: 'raw',
        bucket: 'auto',
      });
      setLastRequest(null);
    }
  }
  function choose(capturedContextKey: string, selection: HistorySelection): boolean {
    if (!lease.isCurrent()) return false;
    const current = live.current;
    const state = reconcileHistoryState(
      livePresentation.current,
      current.model,
      generation(current.epoch),
    );
    const next = selectHistoryFact(state, current.model, capturedContextKey, selection);
    if (next === state) return false;
    livePresentation.current = next;
    setPresentation(next);
    return true;
  }
  const facts = historyFacts(view.model);
  const selectedSeries = view.model.series.find(
    (value) => value.associationId === presentation.selection?.associationId,
  );
  return (
    <section className="pt-stack" aria-label="Synthetic private history">
      <p>
        Synthetic owner {lease.identity.ownerId}; item {view.item}. No account authority or source
        access is established.
      </p>
      <HistoryControls
        key={view.epoch}
        draft={draft}
        choices={view.model.series}
        serverAsOf={view.model.cutoff}
        pending={pending}
        nextCursor={view.model.nextCursor}
        paginationScopeLabel="Synthetic observations for the displayed fixture range"
        onDraftChange={setDraft}
        onApply={(request) => {
          setReads((value) => value + 1);
          setLastRequest(request);
        }}
        onNext={() => setPages((value) => value + 1)}
      />
      <p aria-label="Prepared history reads">Prepared history reads: {reads}</p>
      <p aria-label="Prepared history pages">Prepared history pages: {pages}</p>
      <p aria-label="Prepared history request">
        Prepared request: {lastRequest ? JSON.stringify(lastRequest) : 'none'}
      </p>
      <p>
        Draft submission records an inert intent only. Displayed fixture mode: {view.model.mode};
        data changes only through the explicit fixture controls below.
      </p>
      <ActionButton
        label="Toggle synthetic history pending"
        variant="secondary"
        onActivate={() => setPending((value) => !value)}
      />
      <ActionButton
        label="Refresh synthetic history order"
        variant="secondary"
        onActivate={() => replace({ ...view.model, series: [...view.model.series].reverse() })}
      />
      <ActionButton
        label="Switch synthetic history item"
        variant="secondary"
        onActivate={() => {
          const item = view.item === 100 ? 101 : 100;
          replace(syntheticRawHistory(item), item, true);
        }}
      />
      <ActionButton
        label="Load synthetic aggregate history"
        variant="secondary"
        onActivate={() => replace(syntheticAggregateHistory(view.item))}
      />
      <ActionButton
        label="Load synthetic raw history"
        variant="secondary"
        onActivate={() => replace(syntheticRawHistory(view.item))}
      />
      <ActionButton
        label="Load synthetic empty history"
        variant="secondary"
        onActivate={() => replace(syntheticEmptyHistory(view.item))}
      />
      <ActionButton
        label="Load synthetic boundary support"
        variant="secondary"
        onActivate={() => replace(syntheticCarriedHistory(view.item))}
      />
      <p aria-label="Synthetic history selection">Selection: {selectedSeries?.label ?? 'none'}</p>
      <ol aria-label="Synthetic stable history slots">
        {view.model.series.map((series) => (
          <li key={series.associationId} data-association={series.associationId}>
            {series.label}: slot {(presentation.slots.get(series.associationId) ?? -1) + 1}; binding{' '}
            {series.bindingRevision}.
          </li>
        ))}
      </ol>
      <div role="group" className="pt-stack" aria-label="Synthetic fact inspection">
        {facts.map((point) => {
          const series = view.model.series.find(
            (value) => value.associationId === point.associationId,
          );
          if (!series) return null;
          const selection = {
            associationId: point.associationId,
            segmentKey: historySegmentKey(series),
            observationId: point.observationId,
          };
          return (
            <ActionButton
              key={point.associationId + point.observationId}
              label={'Inspect ' + series.label + ' observation'}
              variant="secondary"
              onActivate={() => choose(presentation.contextKey, selection)}
            />
          );
        })}
        {!facts.length && (
          <p>
            No synthetic selectable observations. Boundary support never creates an observation.
          </p>
        )}
      </div>
      <ActionButton
        label="Queue delayed synthetic history selection"
        variant="secondary"
        disabled={!facts.length}
        onActivate={() => {
          const point = facts[0];
          if (!point) return;
          const series = view.model.series.find(
            (value) => value.associationId === point.associationId,
          );
          if (!series) return;
          const captured = presentation.contextKey;
          const selection = {
            associationId: point.associationId,
            segmentKey: historySegmentKey(series),
            observationId: point.observationId,
          };
          queue(() => choose(captured, selection));
        }}
      />
      <p>
        Returned facts: {facts.length}. Series: {view.model.series.length}. Mode: {view.model.mode}.
        {view.model.mode === 'raw'
          ? ' Gaps: ' + view.model.gaps.length + '. Truncated: ' + view.model.gapsTruncated + '.'
          : ' Bins: ' + view.model.bins.length + '.'}
      </p>
    </section>
  );
}
export function HistoryGallery() {
  const [controller] = useState(() =>
    createGenerationController({ ownerId: 'A', generation: 'synthetic-history-1' }),
  );
  const generation = useRef(1),
    queued = useRef<(() => boolean) | null>(null);
  const [delivery, setDelivery] = useState('none');
  return (
    <Surface title="Synthetic history models and controls">
      <p>
        Eight coincident synthetic series; no backend read, historical calculation or collection
        occurs.
      </p>
      <ActionButton
        label="Replace synthetic history owner"
        variant="secondary"
        onActivate={() =>
          controller.replace({
            ownerId: 'B',
            generation: 'synthetic-history-' + ++generation.current,
          })
        }
      />
      <ActionButton
        label="Replace synthetic history A generation"
        variant="secondary"
        onActivate={() =>
          controller.replace({
            ownerId: 'A',
            generation: 'synthetic-history-' + ++generation.current,
          })
        }
      />
      <ActionButton
        label="Deliver delayed synthetic history selection"
        variant="secondary"
        onActivate={() => {
          const result = queued.current?.() ?? false;
          queued.current = null;
          setDelivery(result ? 'applied' : 'discarded');
        }}
      />
      <p aria-label="Delayed history selection">Delayed history selection: {delivery}</p>
      <OwnerGenerationBoundary controller={controller}>
        <PrivateHistory
          queue={(callback) => {
            queued.current = callback;
            setDelivery('queued');
          }}
        />
      </OwnerGenerationBoundary>
    </Surface>
  );
}
