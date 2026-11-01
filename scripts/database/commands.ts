import { resolve } from 'node:path';
import {
  loadConfiguration,
  Queue,
  AccountMailPolicy,
  provisionMailRoute,
} from '@price-tracker/server';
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
  } else if (command === 'mail-route' && args.length === 1 && args[0]) {
    const { config, credentials } = await loadConfiguration(process.env, process.cwd());
    if (config.role !== 'application_migrator') throw new Error('Application migrator required');
    const policy = await AccountMailPolicy.load(args[0], process.cwd(), config);
    await provisionMailRoute(config, credentials, policy);
    console.log('Explicit mail route guard verified; no message sent');
  } else if (
    (command === 'queue' || command === 'queue-account-mail' || command === 'queue-auth-cleanup') &&
    args.length === 0
  ) {
    const { config, credentials } = await loadConfiguration(process.env, process.cwd());
    if (config.role !== 'queue_migrator') throw new Error('Queue migrator required');
    const queue = new Queue(
      config,
      credentials,
      command === 'queue-account-mail'
        ? ['account_mail']
        : command === 'queue-auth-cleanup'
          ? ['delete_account']
          : [],
    );
    try {
      await queue.start();
      await queue.provision();
      console.log(
        command === 'queue-account-mail'
          ? 'Reviewed account-mail queue provisioned; no sender enabled'
          : command === 'queue-auth-cleanup'
            ? 'Reviewed auth-cleanup queue provisioned; no external effect enabled'
            : 'Reviewed queue schema provisioned; no domain queues registered',
      );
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
