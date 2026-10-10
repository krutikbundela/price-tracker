import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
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
      !text.includes('SYNTHETIC_COMPONENT_GALLERY') && !text.includes('Record local intent'),
      'synthetic controls excluded',
    );
  }
  assert.ok(!(await readdir('apps/web/dist')).includes('gallery.html'), 'gallery route excluded');
  console.log('PASS: actual production graph/assets exclude galleries and fixtures');
}
export function checkProductionSources(graph: unknown): void {
  assert.ok(Array.isArray(graph) && graph.length > 0, 'actual production graph required');
  for (const source of graph) {
    assert.equal(typeof source, 'string');
    assert.ok(
      !/(?:src[\\/]dev[\\/]|fixtures|test-support|gallery-main|ComponentGallery)/.test(source),
      'production gallery/fixture exposure',
    );
  }
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/web-artifacts.ts'))
  await verifyWebArtifacts();
