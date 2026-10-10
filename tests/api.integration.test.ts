import { test, expect } from 'vitest';
import { resolve } from 'node:path';
import {
  provisionRun,
  cleanupRun,
  runConfiguration,
  allowOwnedPort,
} from '@price-tracker/test-support/node';
import { migrate } from '@price-tracker/server';
import { launch, exit, processEnvironment } from './support/process.js';

test('emitted API starts without migration and stays not-ready for missing core controls', async () => {
  const run = await provisionRun();
  let process: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    const migrator = await runConfiguration(run, 'application_migrator');
    await migrate(migrator.config, migrator.credentials, resolve('packages/server/migrations'));
    process = await launch('apps/api/dist/index.js', processEnvironment(run, 'api'));
    expect(process.started.role).toBe('api');
    if (!process.started.port) throw new Error('Missing owned port');
    allowOwnedPort(process.started.port);
    const base = 'http://127.0.0.1:' + process.started.port;
    const live = await fetch(base + '/internal/live');
    expect(live.status).toBe(200);
    expect(await live.json()).toEqual({ status: 'ok' });
    const ready = await fetch(base + '/internal/ready');
    expect(ready.status).toBe(503);
    expect(await ready.json()).toEqual({ status: 'not_ready' });
    expect(ready.headers.get('cache-control')).toBe('no-store');
    const before = performance.now();
    expect(await exit(process.child)).toBe(0);
    expect(performance.now() - before).toBeLessThan(7000);
    await expect(launch('apps/api/dist/index.js', {})).rejects.toThrow('before startup');
  } finally {
    if (process) await exit(process.child);
    await cleanupRun(run);
  }
}, 120000);
