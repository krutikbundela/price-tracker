import { test, expect } from 'vitest';
import {
  checkProductionSources,
  checkGallerySources,
} from '../scripts/foundation/web-artifacts.js';
test('production graph refuses galleries, fixtures, test support and empty discovery', () => {
  checkProductionSources(['apps/web/src/main.tsx']);
  for (const graph of [
    [],
    ['apps/web/src/dev/gallery-main.tsx'],
    ['apps\\web\\src\\dev\\ComponentGallery.tsx'],
    ['packages/test-support/src/portable/fixtures.ts'],
    ['apps/web/src/features/fixtures.ts'],
    [null],
  ]) {
    expect(() => checkProductionSources(graph)).toThrow();
  }
});

test('actual gallery admits owned synthetic data but refuses secret/server/control exposure', () => {
  checkGallerySources([
    'apps/web/src/dev/history-fixtures.ts',
    'node_modules/recharts/es6/index.js',
  ]);
  for (const graph of [
    [],
    [null],
    ['packages/server/src/configuration.ts'],
    ['apps/api/src/index.ts'],
    ['apps\\worker\\src\\index.ts'],
    ['packages/test-support/src/portable/fixtures.ts'],
    ['scripts/feasibility/harness.mts'],
    ['.private/credentials.json'],
    ['node:fs'],
    ['__vite-browser-external:node:crypto'],
    ['apps/web/src/dev/../../../../packages/server/src/configuration.ts'],
    ['other/fixtures.ts'],
  ]) {
    expect(() => checkGallerySources(graph)).toThrow();
    expect(() => checkProductionSources(graph)).toThrow();
  }
});
