import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import {
  loadConfiguration,
  Database,
  AuthCrypto,
  AbuseAdmission,
  PasswordService,
  PasswordBlocklist,
  SessionService,
} from '@price-tracker/server';
import { buildApp } from '../../apps/api/src/build-app.js';
import { registerOwnedPrincipalProbe } from './auth-principal-probe.js';

// Existing protected, run-owned role/config/keys only. No migrations, provider,
// production feature switch or secret-bearing stdout/IPC payload.
const loaded = await loadConfiguration(process.env, process.cwd());
if (loaded.config.environment !== 'test' || loaded.config.role !== 'api' || !loaded.keyring)
  throw Error('Owned auth replica configuration required');
const db = new Database(loaded.config, loaded.credentials);
await db.verify();
const crypto = await AuthCrypto.create(db, loaded.keyring),
  admission = new AbuseAdmission(db, crypto),
  passwords = new PasswordService(
    await PasswordBlocklist.load(
      resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
    ),
  ),
  sessions = await SessionService.create({ db, crypto, admission, passwords });
const built = buildApp({ clock: () => new Date(), ready: async () => false });
registerOwnedPrincipalProbe(built.app, sessions);
built.app.addHook('onClose', async () => {
  admission.close();
  passwords.close();
  await db.close();
});
await built.app.listen({ host: '127.0.0.1', port: 0 });
const address = built.app.server.address();
if (!address || typeof address === 'string') throw Error('Owned replica port missing');
process.send?.({ type: 'started', role: 'api', port: address.port, instance: randomUUID() });
process.on('message', (message) => {
  if (message === 'stop') {
    built.drain();
    built.app
      .close()
      .then(() => {
        if (process.connected) process.disconnect();
        process.exitCode = 0;
      })
      .catch(() => {
        process.exitCode = 1;
      });
  }
});
