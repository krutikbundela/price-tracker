import { test, expect } from 'vitest';
import { checkProductionSources } from '../scripts/foundation/web-artifacts.js';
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
