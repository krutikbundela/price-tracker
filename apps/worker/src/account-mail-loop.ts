import { randomUUID } from 'node:crypto';
import {
  AccountMailService,
  AccountMailPolicy,
  AuthCrypto,
  Keyring,
  maintainAccountMail,
  claimOutbox,
  queuePublisher,
  publishClaim,
  OutboxV1,
  type MailTransport,
} from '@price-tracker/server';
import type { WorkerLoop } from './worker.js';

export function accountMailMaintenanceLoop(): WorkerLoop {
  return {
    name: 'account-mail-maintenance',
    queues: [],
    async tick({ db, signal }) {
      if (!signal.aborted) await maintainAccountMail(db, 20);
    },
  };
}

// Explicit test/preview composition owns the injected transport. Production entry
// registers only maintenance while live SMTP capability remains unqualified/off.
export function createAccountMailLoop(input: {
  policy: AccountMailPolicy;
  keys: Keyring;
  transport: MailTransport;
}): WorkerLoop {
  const instance = randomUUID(),
    pending = new Set<Promise<void>>();
  let service: AccountMailService | undefined,
    closing = false,
    fault = false;
  return {
    name: 'account_mail',
    queues: ['account_mail'],
    async tick({ db, queue, signal }) {
      if (closing || signal.aborted) return;
      if (fault) throw new Error('Account-mail loop unavailable');
      if (!service) {
        const crypto = await AuthCrypto.create(db, input.keys);
        if (closing || signal.aborted) return;
        service = new AccountMailService({
          db,
          crypto,
          policy: input.policy,
          transport: input.transport,
          instance,
        });
      }
      await service.maintain(20);
      if (signal.aborted || closing) return;
      for (const claim of await claimOutbox(db, instance, 1, 90000, ['account_mail'])) {
        if (signal.aborted || closing) return;
        await publishClaim(db, claim, queuePublisher(queue, 'account_mail'));
      }
      if (signal.aborted || closing || service.availableSlots === 0) return;
      const job = (await queue.fetch('account_mail'))[0];
      if (!job) return;
      const payload = OutboxV1.safeParse(job.data);
      if (!payload.success || payload.data.workKind !== 'account_mail') {
        await queue.fail('account_mail', job.id, job.retryCount);
        return;
      }
      const operation = service
        .dispatch(payload.data.recordId, signal)
        .then(async (result) => {
          if (result.status === 'unavailable' || result.status === 'busy')
            await queue.fail('account_mail', job.id, job.retryCount);
          else await queue.complete('account_mail', job.id, job.retryCount);
        })
        .catch(() => {
          fault = true;
        })
        .finally(() => pending.delete(operation));
      pending.add(operation);
    },
    async drain() {
      closing = true;
      await service?.close();
      await Promise.allSettled([...pending]);
    },
  };
}
