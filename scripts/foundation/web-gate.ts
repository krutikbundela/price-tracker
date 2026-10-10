import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== '--milestone' || args[1] !== 'P02-theme') {
  throw Error('Implemented milestone required: --milestone P02-theme');
}
const registry: { records: { task: string; scope: string; result: string }[] } = JSON.parse(
  readFileSync('Documents/Implementation/EXECUTION_SCOPES.json', 'utf8'),
);
if (
  !registry.records.some(
    (r) => r.task === 'P02-S01-T006' && r.scope === 'web' && r.result === 'PASS',
  )
) {
  throw Error('Committed web gallery prerequisite required');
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
console.log(
  'PASS: P02-theme implementation gate; native/full real-browser/manual qualification remains open',
);
