import { spawnSync } from 'node:child_process';

// Default/full verification must not qualify unavailable native or human coverage.
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== '--scope' || args[1] !== 'web') {
  console.error(
    'Full design-system acceptance remains open: native components/runtime, full D23 browser matrix and human accessibility evidence are pending. Use --scope web for the implemented web-only gate.',
  );
  process.exitCode = 2;
} else {
  const run = spawnSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/foundation/web-gate.ts', '--milestone', 'P02-components'],
    { stdio: 'inherit', windowsHide: true },
  );
  if (run.error || run.status !== 0) throw Error('Web design-system implementation gate failed');
}
