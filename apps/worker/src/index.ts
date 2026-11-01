import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfiguration, probeWorker } from '@price-tracker/server';
import { startWorker } from './worker.js';
import { accountMailMaintenanceLoop } from './account-mail-loop.js';
import { renewalReplayMaintenanceLoop } from './renewal-loop.js';
import { authCleanupLoop } from './auth-cleanup-loop.js';
export { startWorker, type WorkerLoop } from './worker.js';

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv[2] === 'probe') {
    process.exitCode =
      process.argv.length === 5 &&
      process.argv[3] &&
      process.argv[4] &&
      (await probeWorker(process.argv[3], process.argv[4], process.cwd()))
        ? 0
        : 1;
  } else {
    try {
      const { config, credentials } = await loadConfiguration(process.env, process.cwd());
      const worker = await startWorker(config, credentials, [
        accountMailMaintenanceLoop(),
        renewalReplayMaintenanceLoop(),
        authCleanupLoop(),
      ]);
      process.send?.({
        type: 'started',
        role: 'worker',
        record: worker.record,
        instance: worker.instance,
      });
      let stopping = false;
      const stop = () => {
        if (stopping) return;
        stopping = true;
        const deadline = setTimeout(() => process.exit(1), config.resources.shutdownMs + 1000);
        worker.close().then(
          () => {
            clearTimeout(deadline);
            if (process.connected) process.disconnect();
            process.exitCode = 0;
          },
          () => {
            clearTimeout(deadline);
            if (process.connected) process.disconnect();
            process.exitCode = 1;
          },
        );
      };
      process.once('SIGTERM', stop);
      process.once('SIGINT', stop);
      process.on('message', (message) => {
        if (message === 'stop') stop();
      });
    } catch {
      console.error('Worker configuration or startup refused');
      process.exitCode = 2;
    }
  }
}
