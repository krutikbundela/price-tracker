import { useState } from 'react';
import { Surface } from '../components/layout/Surface.js';
import {
  StatusBadge,
  DomainStatusBadge,
  ObservationTime,
  ObservationTimes,
} from '../components/presentation/Status.js';
import {
  statusRecords,
  resolveStatus,
  type StatusDimension,
} from '../components/presentation/status-model.js';
import { ActionButton } from '../components/ui/ActionButton.js';

export function StatusGallery() {
  const [failed, setFailed] = useState(false);
  return (
    <Surface title="Synthetic status and time evidence">
      <p>
        Independent presentation dimensions; no retailer permission or message receipt is
        established.
      </p>
      {(Object.keys(statusRecords) as StatusDimension[]).map((dimension) => (
        <section key={dimension} aria-label={dimension + ' states'} className="pt-stack">
          <h3>{dimension} states</h3>
          <div className="pt-inline">
            {Object.keys(statusRecords[dimension]).map((state) => (
              <StatusBadge key={state} {...resolveStatus(dimension, state, 'Synthetic provider')} />
            ))}
            <StatusBadge {...resolveStatus(dimension, 'future_state')} />
          </div>
        </section>
      ))}
      <p id="synthetic-stale-explanation">
        A failed later check does not renew this old observation.
      </p>
      <DomainStatusBadge
        dimension="freshness"
        state="stale"
        descriptionId="synthetic-stale-explanation"
      />
      <ObservationTimes
        lastPricedAt="2026-01-01T10:00:00.000Z"
        latestAttemptAt={failed ? '2026-01-01T12:00:00.000Z' : '2026-01-01T10:00:00.000Z'}
        latestAttemptOutcome={failed ? 'failed' : 'succeeded'}
        timeZone="Asia/Kolkata"
        referenceAt="2026-01-01T12:00:00.000Z"
      />
      <ActionButton
        label="Record later failed synthetic check"
        onActivate={() => setFailed(true)}
      />
      <ObservationTime label="Unreported observation" value={null} timeZone="UTC" />
    </Surface>
  );
}
