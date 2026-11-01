import { randomUUID } from 'node:crypto';
import {
  expirePendingAccounts,
  claimAccountCleanup,
  stepAccountCleanup,
  maintainAuthMetadata,
  pruneExpiredAuthProofs,
  pruneExpiredAuthFamilies,
  pruneExpiredBrowserContexts,
  pruneDeletionTombstones,
  claimOutbox,
  publishClaim,
  queuePublisher,
  OutboxV1,
  type AuthCleanupClaim,
} from '@price-tracker/server';
import type { WorkerLoop } from './worker.js';
/** Current auth data only; unknown installed modules block the SQL finalizer. */
export function authCleanupLoop(): WorkerLoop {
  const owner = randomUUID();
  let closing = false,
    pendingClaim: AuthCleanupClaim | undefined;
  return {
    name: 'auth-cleanup',
    queues: ['delete_account'],
    async tick({ db, queue, signal }) {
      if (closing || signal.aborted) return;
      await pruneExpiredBrowserContexts(db, 20);
      if (closing || signal.aborted) return;
      await expirePendingAccounts(db, 20);
      if (closing || signal.aborted) return;
      for (const claim of await claimOutbox(db, owner, 1, 90000, ['delete_account']))
        await publishClaim(db, claim, queuePublisher(queue, 'delete_account'));
      if (closing || signal.aborted) return;
      // Broker wakes are hints; durable domain claims reconcile lost wakes/restarts.
      const job = (await queue.fetch('delete_account'))[0];
      if (job) {
        const payload = OutboxV1.safeParse(job.data);
        if (!payload.success || payload.data.workKind !== 'delete_account')
          await queue.fail('delete_account', job.id, job.retryCount);
        else await queue.complete('delete_account', job.id, job.retryCount);
      }
      if (!pendingClaim) pendingClaim = (await claimAccountCleanup(db, owner, 1))[0];
      if (pendingClaim) {
        for (let stage = 0; stage < 8 && !closing && !signal.aborted; stage++) {
          const result = await stepAccountCleanup(db, pendingClaim, 100);
          if (['completed', 'blocked', 'stale'].includes(result)) {
            pendingClaim = undefined;
            break;
          }
        }
      }
      if (closing || signal.aborted) return;
      await maintainAuthMetadata(db, 100);
      if (!closing && !signal.aborted) await pruneExpiredAuthProofs(db, 20);
      if (!closing && !signal.aborted) await pruneExpiredAuthFamilies(db, 20);
      if (!closing && !signal.aborted) await pruneExpiredBrowserContexts(db, 20);
      if (!closing && !signal.aborted) await pruneDeletionTombstones(db, 20);
    },
    async drain() {
      closing = true;
    },
  };
}
