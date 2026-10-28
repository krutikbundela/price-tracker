import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { posix, resolve } from 'node:path';

function clientSource(value: unknown): string {
  assert.equal(typeof value, 'string', 'actual client module identity required');
  const source = posix.normalize((value as string).replaceAll('\\', '/'));
  assert.ok(
    !/(?:^|\/)(?:packages\/(?:server|test-support)|apps\/(?:api|worker)|scripts\/(?:feasibility|database|operations)|\.private|private-ledgers|credentials|backups)(?:\/|$)/.test(
      source,
    ) && !/(?:node:|__vite-browser-external)/.test(source),
    'server, secret or test-control exposure in client graph',
  );
  return source;
}
export async function verifyWebArtifacts(): Promise<void> {
  const graph: unknown = JSON.parse(await readFile('.local/web-build-graph.json', 'utf8'));
  checkProductionSources(graph);
  const assets = await readdir('apps/web/dist/assets');
  assert.ok(
    assets.some((name) => name.endsWith('.js')),
    'nonempty built production scripts',
  );
  for (const name of assets) {
    const text = await readFile(resolve('apps/web/dist/assets', name), 'utf8');
    assert.ok(
      !text.includes('SYNTHETIC_COMPONENT_GALLERY') &&
        !text.includes('Record local intent') &&
        !text.includes('Synthetic auth coordinator test harness') &&
        !text.includes('/__synthetic/control'),
      'synthetic controls excluded',
    );
  }
  assert.ok(!(await readdir('apps/web/dist')).includes('gallery.html'), 'gallery route excluded');
  assert.ok(
    !(await readdir('apps/web/dist')).includes('auth-harness.html'),
    'auth harness route excluded',
  );
  console.log('PASS: actual production graph/assets exclude galleries and fixtures');
}
export function checkProductionSources(graph: unknown): void {
  assert.ok(Array.isArray(graph) && graph.length > 0, 'actual production graph required');
  for (const value of graph) {
    const source = clientSource(value);
    assert.ok(
      !/(?:src[\\/]dev[\\/]|apps[\\/]web[\\/]tests[\\/]|fixtures|test-support|gallery-main|ComponentGallery|auth-harness)/.test(
        source,
      ),
      'production gallery/fixture exposure',
    );
  }
}
export function checkGallerySources(graph: unknown): void {
  assert.ok(Array.isArray(graph) && graph.length > 0, 'actual gallery graph required');
  for (const value of graph) {
    const source = clientSource(value);
    assert.ok(
      !/(?:apps\/web\/tests\/|auth-harness)/.test(source),
      'auth test controls excluded from gallery',
    );
    if (/fixtures/.test(source))
      assert.ok(
        source.startsWith('apps/web/src/dev/'),
        'gallery fixtures must be owned development data',
      );
  }
}
export function checkAuthHarnessSources(graph: unknown): void {
  assert.ok(Array.isArray(graph) && graph.length > 0, 'actual auth harness graph required');
  const sources = graph.map(clientSource);
  assert.ok(
    sources.includes('apps/web/tests/auth-runtime.tsx'),
    'owned auth harness entry required',
  );
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/web-artifacts.ts')) {
  if (process.argv[2] === 'gallery') {
    const graph: unknown = JSON.parse(
      await readFile('.local/web-gallery-build-graph.json', 'utf8'),
    );
    checkGallerySources(graph);
    console.log(
      'PASS: actual synthetic gallery graph excludes server, secret and test-control modules',
    );
  } else if (process.argv[2] === 'auth-harness') {
    checkAuthHarnessSources(
      JSON.parse(await readFile('.local/web-auth-harness-build-graph.json', 'utf8')),
    );
    await readFile('apps/web/dist-auth-harness/auth-harness.html');
    console.log(
      'PASS: actual isolated auth harness graph excludes server, secrets and Node controls',
    );
  } else if (process.argv.length === 2) await verifyWebArtifacts();
  else throw Error('Unsupported web artifact check');
}
