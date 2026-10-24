import { resolveStatus, type StatusPresentation, type TypedStatus } from './status-model.js';
import { presentObservationTime } from './time-model.js';

export function StatusBadge({
  label,
  tone,
  descriptionId,
}: StatusPresentation & { descriptionId?: string }) {
  return (
    <span className="pt-status-badge" data-tone={tone} aria-describedby={descriptionId}>
      {label}
    </span>
  );
}

export function DomainStatusBadge(props: TypedStatus & { descriptionId?: string }) {
  return (
    <StatusBadge
      {...resolveStatus(props.dimension, props.state, props.provider)}
      {...(props.descriptionId ? { descriptionId: props.descriptionId } : {})}
    />
  );
}

export function ObservationTime(props: {
  label: string;
  value: string | null;
  timeZone: string;
  relativeTo?: string | null;
}) {
  const view = presentObservationTime(props.value, props.timeZone, props.relativeTo);
  return (
    <div className="pt-stack pt-observation-time">
      <p>
        {props.label}:{' '}
        {view.instant ? <time dateTime={view.instant}>{view.absolute}</time> : view.absolute}
      </p>
      {view.relative && <p>{view.relative}</p>}
    </div>
  );
}

export function ObservationTimes(props: {
  lastPricedAt: string | null;
  latestAttemptAt: string | null;
  latestAttemptOutcome: 'waiting' | 'succeeded' | 'failed' | 'cancelled';
  timeZone: string;
  referenceAt?: string | null;
}) {
  return (
    <div className="pt-stack">
      <ObservationTime
        label="Last priced observation"
        value={props.lastPricedAt}
        timeZone={props.timeZone}
        {...(props.referenceAt !== undefined ? { relativeTo: props.referenceAt } : {})}
      />
      <ObservationTime
        label={'Latest check (' + props.latestAttemptOutcome + ')'}
        value={props.latestAttemptAt}
        timeZone={props.timeZone}
      />
    </div>
  );
}
