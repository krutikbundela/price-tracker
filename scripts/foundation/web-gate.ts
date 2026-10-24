import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (
  args.length !== 2 ||
  args[0] !== '--milestone' ||
  !['P02-theme', 'P02-primitives', 'P02-components'].includes(args[1] ?? '')
) {
  throw Error('Implemented milestone required: P02-theme, P02-primitives or P02-components');
}
const registry: { records: { task: string; scope: string; result: string }[] } = JSON.parse(
  readFileSync('Documents/Implementation/EXECUTION_SCOPES.json', 'utf8'),
);
const prerequisites = [
  'P02-S01-T006',
  ...(args[1] !== 'P02-theme'
    ? Array.from({ length: 7 }, (_, index) => 'P02-S02-T00' + (index + 1))
    : []),
  ...(args[1] === 'P02-components'
    ? [
        'P02-S01-T007',
        'P02-S02-T008',
        ...Array.from({ length: 4 }, (_, index) => 'P02-S03-T00' + (index + 1)),
      ]
    : []),
];
for (const task of prerequisites) {
  if (!registry.records.some((r) => r.task === task && r.scope === 'web' && r.result === 'PASS'))
    throw Error('Committed web prerequisite required: ' + task);
}
for (const command of [
  'tokens:check',
  'check:static',
  'test:unit',
  'build:gallery:web',
  'build:web',
  'test:components:web',
  'test:web-e2e',
  'verify:boundaries',
]) {
  const run = spawnSync('pnpm', ['run', command], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (run.error || run.status !== 0) throw Error('Required web gate command failed: ' + command);
}
if (args[1] !== 'P02-theme') {
  const negative = spawnSync(
    'pnpm',
    [
      'exec',
      'playwright',
      'test',
      '--config',
      'playwright.gallery.config.ts',
      '--grep',
      'sentinel',
    ],
    {
      encoding: 'utf8',
      maxBuffer: 2 * 1024 * 1024,
      env: { ...process.env, FOUNDATION_FORCE_COMPONENT_FAILURE: '1' },
      shell: process.platform === 'win32',
    },
  );
  if (
    negative.error ||
    negative.status === 0 ||
    !(negative.stdout + negative.stderr).includes('DELIBERATE_COMPONENT_RUNNER_FAILURE')
  )
    throw Error('Component negative runner did not fail for the expected reason');
  console.log('PASS: deliberate component runner failure propagated');
}
console.log(
  'PASS: ' +
    args[1] +
    ' implementation gate; native/full real-browser/manual qualification remains open',
);
