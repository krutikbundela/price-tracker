import process from 'node:process';
import { createHash } from 'node:crypto';
import { loadConfiguration, AccountMailPolicy, type MailTransport } from '@price-tracker/server';
import { startWorker } from '../../apps/worker/src/worker.js';
import { createAccountMailLoop } from '../../apps/worker/src/account-mail-loop.js';

const mode = process.argv[2];
if (mode !== 'hold' && mode !== 'accept') throw new Error('Unassigned synthetic worker mode');
const { config, credentials, keyring } = await loadConfiguration(process.env, process.cwd());
if (!keyring || config.environment !== 'test' || config.role !== 'worker')
  throw new Error('Synthetic worker target refused');
const policy = new AccountMailPolicy({
  schemaVersion: 1,
  environment: config.environment,
  deploymentId: config.deploymentId,
  configRevision: config.configRevision,
  policyVersion: 'synthetic-mail-v1',
  enabled: true,
  windowSeconds: 3600,
  limitUnits: 100,
});
const transport: MailTransport = {
  kind: 'synthetic',
  async send(body) {
    process.send?.({
      type: 'transmission',
      fingerprint: createHash('sha256').update(JSON.stringify(body)).digest('hex'),
    });
    if (mode === 'hold') return new Promise(() => {});
    return { outcome: 'provider_accepted', reason: 'smtp_accepted' };
  },
};
const loop = createAccountMailLoop({ policy, keys: keyring, transport });
let go = false,
  stopping = false;
const worker = await startWorker(config, credentials, [
  {
    ...loop,
    async tick(context) {
      if (go) await loop.tick(context);
    },
  },
]);
process.send?.({
  type: 'started',
  role: 'worker',
  record: worker.record,
  instance: worker.instance,
});
process.on('message', (message) => {
  if (message === 'go') go = true;
  if (message === 'stop' && !stopping) {
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), config.resources.shutdownMs + 1000);
    worker.close().then(
      () => {
        clearTimeout(timeout);
        if (process.connected) process.disconnect();
        process.exitCode = 0;
      },
      () => {
        clearTimeout(timeout);
        process.exit(1);
      },
    );
  }
});
