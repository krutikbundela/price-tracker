import { join } from 'node:path';
import { loadConfiguration, type LoadedConfiguration } from '@price-tracker/server';
import { privateRoot, type TestRun } from './postgres.js';
export async function runConfiguration(
  run: TestRun,
  role: 'api' | 'worker' | 'application_migrator' | 'queue_migrator',
): Promise<LoadedConfiguration> {
  const dir = join(privateRoot(), 'runs', run.runId);
  return loadConfiguration(
    {
      PT_ENVIRONMENT: 'test',
      PT_DEPLOYMENT_ID: 'p01-test',
      PT_RELEASE_ID: 'foundation-1',
      PT_PROCESS_ROLE: role,
      PT_CONFIG_FILE: join(dir, role + '-config.json'),
      PT_DATABASE_CREDENTIALS_FILE: join(dir, role + '-credentials.json'),
    },
    process.cwd(),
  );
}
