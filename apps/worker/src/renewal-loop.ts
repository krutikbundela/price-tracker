import { maintainRenewalReplays } from '@price-tracker/server';
import type { WorkerLoop } from './worker.js';
export function renewalReplayMaintenanceLoop(): WorkerLoop {
  return {
    name: 'renewal-replay-maintenance',
    queues: [],
    async tick({ db, signal }) {
      // Up to100 expired envelopes per existing two-second cycle, in20-row units.
      // Keyless erasure has no account/effect authorization or reverse domain lock.
      for (let batch = 0; batch < 5 && !signal.aborted; batch++)
        if ((await maintainRenewalReplays(db, 20)) < 20) break;
    },
  };
}
