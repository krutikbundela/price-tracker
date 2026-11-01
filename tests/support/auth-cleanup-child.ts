import { randomUUID } from 'node:crypto';
import {
  loadConfiguration,
  Database,
  claimAccountCleanup,
  stepAccountCleanup,
} from '@price-tracker/server';
const { config, credentials } = await loadConfiguration(process.env, process.cwd());
const db = new Database(config, credentials);
const claim = (await claimAccountCleanup(db, randomUUID()))[0];
if (!claim) throw Error('Owned interrupted cleanup claim missing');
await stepAccountCleanup(db, claim, 1);
// Test composition deliberately stops after a real durable stage. No fake
// handler is registered in production; the successor is the default worker.
process.send?.({ type: 'started', role: 'worker' });
process.on('message', (message) => {
  if (message === 'stop')
    void db.close().then(() => {
      if (process.connected) process.disconnect();
    });
});
