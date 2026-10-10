import { resolve } from 'node:path';
import { loadConfiguration, Queue } from '@price-tracker/server';
import { migrate } from '../../packages/server/src/database/migrations/migrate.js';
import { provisionRun, cleanupRun, loadRun } from '@price-tracker/test-support/node';
import { seedDevelopment } from './seed.js';

try {
  const command = process.argv[2],
    args = process.argv.slice(3);
  if (command === 'provision' && args.length === 0) {
    const run = await provisionRun();
    console.log('Provisioned isolated test run ' + run.runId);
  } else if (command === 'cleanup' && args.length === 1 && args[0]) {
    await cleanupRun(await loadRun(args[0]));
    console.log('Verified run cleanup complete');
  } else if (command === 'migrate' && args.length === 0) {
    const { config, credentials } = await loadConfiguration(process.env, process.cwd());
    console.log(
      'Applied migrations: ' +
        (await migrate(config, credentials, resolve('packages/server/migrations'))),
    );
  } else if (command === 'queue' && args.length === 0) {
    const { config, credentials } = await loadConfiguration(process.env, process.cwd());
    if (config.role !== 'queue_migrator') throw new Error('Queue migrator required');
    const queue = new Queue(config, credentials, []);
    try {
      await queue.start();
      await queue.provision();
      console.log('Reviewed queue schema provisioned; no domain queues registered');
    } finally {
      await queue.close();
    }
  } else if (command === 'seed' && args.length === 1 && args[0]) {
    await seedDevelopment(args[0], process.env);
  } else throw new Error('Unsupported operation or argument');
} catch {
  console.error(
    process.argv[2] === 'seed'
      ? 'Development seed unavailable or target refused; no seed was performed'
      : 'Database operation refused or failed; no fallback target is used',
  );
  process.exitCode = 2;
}
