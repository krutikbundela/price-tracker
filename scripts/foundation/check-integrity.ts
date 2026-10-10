import { spawnSync } from 'node:child_process';
import { writeFile, rm, access } from 'node:fs/promises';
import { resolve } from 'node:path';
const packageManager = process.env.LOCALAPPDATA
  ? resolve(
      process.env.LOCALAPPDATA,
      'PriceTracker/P01/tools/package-manager/node_modules/@pnpm/exe.win32-x64/pnpm.exe',
    )
  : '';
if (!packageManager) throw new Error('Missing pinned package manager');
for (const command of ['test:unit', 'test:integration', 'test:mobile', 'test:web-e2e']) {
  const result = spawnSync(packageManager, ['run', command], {
    env: { ...process.env, FOUNDATION_FORCE_FAILURE: '1' },
    timeout: 120000,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 1024 * 1024,
  });
  if (
    result.error ||
    result.status !== 1 ||
    !(result.stdout + result.stderr).includes('FOUNDATION_DELIBERATE_FAILURE')
  )
    throw new Error('Failure propagation did not pass: ' + command);
  console.log('PASS deliberate assertion failure propagated: ' + command);
}
for (const project of ['server', 'mobile']) {
  const path = resolve(
    (project === 'server' ? 'packages/' : 'apps/') + project + '/src/typecheck-negative.ts',
  );
  let exists = false;
  try {
    await access(path);
    exists = true;
  } catch {
    /* new run-owned negative source */
  }
  if (exists) throw new Error('Refusing existing source');
  try {
    await writeFile(path, 'export const sourceError: number = "deliberate-source-error";\n', {
      flag: 'wx',
    });
    const result = spawnSync(
      process.execPath,
      [
        'node_modules/typescript/lib/tsc.js',
        '-p',
        (project === 'server' ? 'packages/' : 'apps/') + project,
        '--noEmit',
      ],
      { encoding: 'utf8', timeout: 60000, windowsHide: true, maxBuffer: 1024 * 1024 },
    );
    if (
      result.error ||
      result.status !== 2 ||
      !(result.stdout + result.stderr).includes('typecheck-negative.ts')
    )
      throw new Error('Maintained source checking failed');
    console.log('PASS strict source rejection with vendor declaration exception: ' + project);
  } finally {
    await rm(path);
  }
}
