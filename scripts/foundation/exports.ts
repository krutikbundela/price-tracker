import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { z } from 'zod';

const allowed: Record<string, string[]> = {
  contracts: [],
  'api-client': ['contracts'],
  'design-tokens': [],
  server: ['contracts'],
  'test-support': ['contracts'],
};
const manifestSchema = z
  .object({
    name: z.string(),
    dependencies: z.record(z.string(), z.string()).optional(),
    exports: z.record(
      z.string(),
      z.union([z.string(), z.object({ types: z.string(), import: z.string() }).strict()]),
    ),
  })
  .passthrough();

export function validateExports(input: unknown, name: string): void {
  const manifest = manifestSchema.parse(input);
  const edges = allowed[name];
  if (!edges) throw new Error('Unknown package');
  for (const dependency of Object.keys(manifest.dependencies ?? {})) {
    if (dependency.startsWith('@price-tracker/') && !edges.includes(dependency.slice(15))) {
      throw new Error('Forbidden package edge');
    }
  }
  for (const [key, value] of Object.entries(manifest.exports)) {
    if (typeof value === 'string') {
      if (name !== 'design-tokens' || key !== './web.css' || value !== './src/web.css')
        throw new Error('Unreviewed CSS export');
      continue;
    }
    if (
      key.includes('*') ||
      !value.import.startsWith('./dist/') ||
      !value.types.endsWith('.d.ts')
    ) {
      throw new Error('Unreviewed export');
    }
  }
  if (
    name === 'test-support' &&
    Object.keys(manifest.exports).sort().join() !== './node,./portable'
  ) {
    throw new Error('Test-support must separate platform entries');
  }
}

export async function verifyExports(): Promise<void> {
  for (const name of Object.keys(allowed)) {
    const raw: unknown = JSON.parse(await readFile('packages/' + name + '/package.json', 'utf8'));
    validateExports(raw, name);
    const manifest = manifestSchema.parse(raw);
    for (const entry of Object.values(manifest.exports)) {
      if (typeof entry === 'string') {
        await readFile(resolve('packages', name, entry));
        continue;
      }
      await readFile(resolve('packages', name, entry.types));
      await import(pathToFileURL(resolve('packages', name, entry.import)).href);
    }
  }
  assert.throws(
    () =>
      validateExports({ name: 'invalid', exports: { './web.css': './src/web.css' } }, 'contracts'),
    /Unreviewed CSS/,
  );
  assert.throws(
    () =>
      validateExports(
        { name: 'invalid', exports: { './other.css': './src/web.css' } },
        'design-tokens',
      ),
    /Unreviewed CSS/,
  );
  assert.throws(
    () =>
      validateExports(
        { name: 'invalid', dependencies: { '@price-tracker/server': 'workspace:*' }, exports: {} },
        'contracts',
      ),
    /Forbidden/,
  );
  assert.throws(
    () =>
      validateExports(
        {
          name: 'invalid',
          exports: { './*': { types: './dist/index.d.ts', import: './dist/index.js' } },
        },
        'server',
      ),
    /Unreviewed/,
  );
  assert.throws(
    () =>
      validateExports(
        {
          name: 'invalid',
          exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' } },
        },
        'test-support',
      ),
    /separate/,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await verifyExports();
  console.log('PASS: emitted exports and negative package/export fixtures');
}
