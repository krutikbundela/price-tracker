import { loadConfiguration } from '@price-tracker/server';
import { startWorker } from '../../apps/worker/src/worker.js';
const { config, credentials } = await loadConfiguration(process.env, process.cwd());
const name = 'harness_' + config.database.runId.replaceAll('-', '');
const worker = await startWorker(
  config,
  credentials,
  [
    {
      name,
      tick: async ({ db, queue, signal }) => {
        if (signal.aborted) return;
        const job = (await queue.fetch(name))[0];
        if (!job) return;
        await db.transaction(async (tx) => {
          await tx.client.query(
            'INSERT INTO harness.receipts(id) VALUES ($1) ON CONFLICT DO NOTHING',
            [job.id],
          );
        });
        await queue.complete(name, job.id, job.retryCount);
      },
    },
  ],
  async (db) => {
    await db.verify();
    return true;
  },
);
process.send?.({
  type: 'started',
  role: 'worker',
  record: worker.record,
  instance: worker.instance,
});
process.on('message', (message) => {
  if (message === 'stop')
    worker.close().then(() => {
      if (process.connected) process.disconnect();
      process.exitCode = 0;
    });
});
