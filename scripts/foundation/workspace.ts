import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { assertCssCurrent } from '../../packages/design-tokens/scripts/generate.js';

const projects = ['contracts', 'design-tokens', 'api-client', 'server', 'test-support'];
export function runNode(file: string, args: string[], cwd = process.cwd()): void {
  const result = spawnSync(process.execPath, [resolve(file), ...args], { cwd, stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error('Required command failed: ' + file);
}

const command = process.argv[2];
if (command !== 'build' && command !== 'typecheck') throw new Error('Expected build or typecheck');
// Read-only validation: neither building nor typechecking silently repairs token drift.
assertCssCurrent(readFileSync('packages/design-tokens/src/web.css', 'utf8'));
for (const name of projects) {
  runNode('node_modules/typescript/lib/tsc.js', ['-p', 'packages/' + name]);
}
for (const name of ['api', 'worker']) {
  runNode('node_modules/typescript/lib/tsc.js', [
    '-p',
    'apps/' + name,
    ...(command === 'typecheck' ? ['--noEmit'] : []),
  ]);
}
if (command === 'typecheck') {
  for (const config of ['apps/web', 'apps/mobile', '.']) {
    runNode('node_modules/typescript/lib/tsc.js', ['-p', config, '--noEmit']);
  }
} else {
  runNode('apps/web/node_modules/vite/bin/vite.js', ['build'], resolve('apps/web'));
}
