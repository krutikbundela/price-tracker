import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadConfiguration,
  Database,
  coreReadiness,
  type DeploymentConfig,
  type Credentials,
} from '@price-tracker/server';
import { buildApp } from './build-app.js';

export async function startApi(config: DeploymentConfig, credentials: Credentials) {
  if (config.role !== 'api') throw new Error('API role required');
  const db = new Database(config, credentials);
  try {
    await db.verify();
    const built = buildApp({ clock: () => new Date(), ready: () => coreReadiness(db) });
    built.app.addHook('onClose', async () => {
      await db.close();
    });
    await built.app.listen({ host: config.api.host, port: config.api.port });
    return {
      app: built.app,
      close: async () => {
        built.drain();
        await built.app.close();
      },
    };
  } catch {
    await db.close();
    throw new Error('API startup failed');
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { config, credentials } = await loadConfiguration(process.env, process.cwd());
    const instance = await startApi(config, credentials);
    const address = instance.app.server.address();
    process.send?.({
      type: 'started',
      role: 'api',
      port: typeof address === 'object' && address ? address.port : null,
    });
    let stopping = false;
    const stop = () => {
      if (stopping) return;
      stopping = true;
      const deadline = setTimeout(() => process.exit(1), config.resources.shutdownMs + 1000);
      instance.close().then(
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
    console.error('API configuration or startup refused');
    process.exitCode = 2;
  }
}
