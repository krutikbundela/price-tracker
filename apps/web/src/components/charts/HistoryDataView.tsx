import { formatInrMinor } from '@price-tracker/contracts';
import { formatSupportDuration, basisLabels } from '../presentation/price-model.js';
import { ObservationTime } from '../presentation/Status.js';
import { resolveStatus } from '../presentation/status-model.js';
import {
  historySegmentKey,
  type HistoryExtremum,
  type HistoryModel,
  type HistorySelection,
  type HistorySeries,
} from './history-model.js';

const gapLabels = {
  unsupported_time: 'Unsupported time',
  availability_barrier: 'Availability barrier',
  quality_hold: 'Quality hold',
  rights_unavailable: 'Historical use unavailable',
  identity_change: 'Identity change',
} as const;
const interpretationLabels = {
  eligible: 'Eligible historical price',
  availability_only: 'Availability evidence only',
  excluded: 'Excluded from historical calculations',
} as const;

function SelectObservation(props: {
  series: HistorySeries;
  point: Pick<HistoryExtremum, 'observationId' | 'observedAt'>;
  role: string;
  contextKey: string;
  selection: HistorySelection | null;
  detailId: string;
  onSelect: (context: string, selection: HistorySelection) => void;
}) {
  const selection = {
    associationId: props.series.associationId,
    segmentKey: historySegmentKey(props.series),
    observationId: props.point.observationId,
  };
  return (
    <button
      type="button"
      className="pt-action"
      data-variant="secondary"
      aria-controls={props.detailId}
      aria-pressed={
        props.selection?.associationId === selection.associationId &&
        props.selection.observationId === selection.observationId
      }
      onClick={() => props.onSelect(props.contextKey, selection)}
    >
      Inspect {props.role} from {props.series.label}, {props.point.observedAt}
    </button>
  );
}
export function HistoryDataView(props: {
  model: HistoryModel;
  timeZone: string;
  contextKey: string;
  selection: HistorySelection | null;
  detailId: string;
  onSelect: (context: string, selection: HistorySelection) => void;
}) {
  const { model } = props;
  const source = (id: string) => model.series.find((value) => value.associationId === id);
  const choice = (
    series: HistorySeries,
    point: Pick<HistoryExtremum, 'observationId' | 'observedAt'>,
    role: string,
  ) => (
    <SelectObservation
      series={series}
      point={point}
      role={role}
      contextKey={props.contextKey}
      selection={props.selection}
      detailId={props.detailId}
      onSelect={props.onSelect}
    />
  );
  return (
    <div className="pt-stack">
      <p>
        {basisLabels[model.basis]}; INR.{' '}
        {model.basis === 'unconditional_listed'
          ? 'Fees are excluded from this listed-price view.'
          : 'Amounts use the supported known mandatory-fee total basis.'}{' '}
        Select an inspection button with Enter/Space or touch; hovering is unnecessary.
      </p>
      <div
        className="pt-history-table-scroll"
        role="region"
        tabIndex={0}
        aria-label="History data; scroll horizontally if needed"
      >
        {model.mode === 'raw' ? (
          <table className="pt-history-table">
            <caption>
              Actual observations on this bounded page; snapshot summaries are separate.
            </caption>
            <thead>
              <tr>
                <th scope="col">Source and original variant</th>
                <th scope="col">Observed time</th>
                <th scope="col">Exact amount</th>
                <th scope="col">Availability and interpretation</th>
                <th scope="col">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {model.points.map((point) => {
                const series = source(point.associationId);
                if (!series) return null;
                return (
                  <tr key={point.associationId + point.observationId}>
                    <th scope="row">
                      {series.label}
                      <br />
                      {series.variant}
                    </th>
                    <td>
                      <ObservationTime
                        label="Observed"
                        value={point.observedAt}
                        timeZone={props.timeZone}
                      />
                    </td>
                    <td>
                      {point.amountMinor === null
                        ? 'Amount not available'
                        : formatInrMinor(point.amountMinor)}
                    </td>
                    <td>
                      {resolveStatus('availability', point.availability).label}.{' '}
                      {interpretationLabels[point.interpretation]}.
                    </td>
                    <td>{choice(series, point, 'observation')}</td>
                  </tr>
                );
              })}
              {model.points.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    No actual observations on this page. No zero or backfilled price is implied.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="pt-history-table">
            <caption>
              Aggregate bins ({model.bucket}); extrema and last values retain their original
              observation times.
            </caption>
            <thead>
              <tr>
                <th scope="col">Source and original variant</th>
                <th scope="col">Bin range (end exclusive)</th>
                <th scope="col">Actual extrema / last</th>
                <th scope="col">Support and barriers</th>
              </tr>
            </thead>
            <tbody>
              {model.bins.map((bin) => {
                const series = source(bin.associationId);
                if (!series) return null;
                return (
                  <tr key={bin.associationId + bin.start + bin.end}>
                    <th scope="row">
                      {series.label}
                      <br />
                      {series.variant}
                    </th>
                    <td>
                      <ObservationTime
                        label="Bin starts"
                        value={bin.start}
                        timeZone={props.timeZone}
                      />
                      <ObservationTime label="Bin ends" value={bin.end} timeZone={props.timeZone} />
                    </td>
                    <td>
                      <p>Observed priced facts: {bin.observedCount}</p>
                      {(['minimum', 'maximum', 'last'] as const).map((role) => {
                        const point = bin[role];
                        return (
                          <div key={role} className="pt-stack">
                            <p>
                              {role}:{' '}
                              {point ? formatInrMinor(point.amountMinor) : 'No in-bin observation'}
                            </p>
                            {point && (
                              <>
                                <ObservationTime
                                  label="Original observation"
                                  value={point.observedAt}
                                  timeZone={props.timeZone}
                                />
                                {choice(series, point, role)}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </td>
                    <td>
                      <p>
                        Supported: {formatSupportDuration(bin.supportedMs)}. Uncovered:{' '}
                        {formatSupportDuration(bin.uncoveredMs)}.
                      </p>
                      <p>
                        Availability barrier: {bin.hasAvailabilityBarrier ? 'yes' : 'no'}. Quality
                        hold: {bin.hasQualityHold ? 'yes' : 'no'}. Identity change:{' '}
                        {bin.hasIdentityChange ? 'yes' : 'no'}.
                      </p>
                    </td>
                  </tr>
                );
              })}
              {model.bins.length === 0 && (
                <tr>
                  <td colSpan={4}>No aggregate bins returned.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      <details>
        <summary>Snapshot summaries and historical context</summary>
        <div className="pt-stack">
          <p>
            These summaries describe the complete authorized snapshot, not only the visible raw
            page. They are supplied by the backend, not calculated from chart samples.
          </p>
          <ul>
            {model.summaries.map((summary) => (
              <li key={summary.associationId}>
                {source(summary.associationId)?.label ?? 'Unavailable source'}: eligible in-range
                observations {summary.eligibleObservedCount}; minimum{' '}
                {summary.minimum ? formatInrMinor(summary.minimum.amountMinor) : 'not available'};
                maximum{' '}
                {summary.maximum ? formatInrMinor(summary.maximum.amountMinor) : 'not available'};
                supported {formatSupportDuration(summary.supportedMs)}; uncovered{' '}
                {formatSupportDuration(summary.uncoveredMs)}.
              </li>
            ))}
          </ul>
          <ObservationTime label="Snapshot cutoff" value={model.cutoff} timeZone={props.timeZone} />
          <ObservationTime
            label="Continuation snapshot expires"
            value={model.snapshotExpiresAt}
            timeZone={props.timeZone}
          />
          <p>
            A page refresh does not create a new price observation. Statistical baseline and
            buying-signal results are separate backend assessments.
          </p>
        </div>
      </details>
      {model.mode === 'raw' && (
        <details>
          <summary>Reported gaps ({model.gaps.length})</summary>
          <p>
            {model.gapsTruncated
              ? 'Gap details are incomplete; continuous lines are disabled.'
              : 'Reported gaps break plotted lines; they are not missing-price zeros.'}
          </p>
          <ul>
            {model.gaps.map((gap, index) => (
              <li key={index}>
                <p>
                  {source(gap.associationId)?.label ?? 'Unavailable source'}: {gapLabels[gap.kind]}
                </p>
                <ObservationTime label="Gap starts" value={gap.start} timeZone={props.timeZone} />
                <ObservationTime label="Gap ends" value={gap.end} timeZone={props.timeZone} />
              </li>
            ))}
          </ul>
        </details>
      )}
      {model.carriedSupport.length > 0 && (
        <details>
          <summary>Modeled boundary support; not new observations</summary>
          <ul>
            {model.carriedSupport.map((carry) => (
              <li key={carry.associationId}>
                <p>
                  {source(carry.associationId)?.label ?? 'Unavailable source'}: original amount{' '}
                  {formatInrMinor(carry.amountMinor)}.
                </p>
                <ObservationTime
                  label="Original pre-range observation"
                  value={carry.observedAt}
                  timeZone={props.timeZone}
                />
                <ObservationTime
                  label="Clipped support starts"
                  value={carry.start}
                  timeZone={props.timeZone}
                />
                <ObservationTime
                  label="Clipped support ends"
                  value={carry.end}
                  timeZone={props.timeZone}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
      {model.excluded.length > 0 && (
        <div>
          <h3>Excluded history sources</h3>
          <ul>
            {model.excluded.map((value) => (
              <li key={value.associationId}>
                {value.label}: historical evidence is excluded by the current source, identity or
                use conditions. No missing price is replaced with zero.
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
