import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { resolve, relative, sep, dirname } from 'node:path';
import { builtinModules } from 'node:module';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { z } from 'zod';
import { verifyExports } from './exports.js';

const edges: Record<string, string[]> = {
  web: ['contracts', 'api-client', 'design-tokens'],
  mobile: ['contracts', 'api-client', 'design-tokens'],
  api: ['contracts', 'server'],
  worker: ['contracts', 'server'],
  contracts: [],
  'api-client': ['contracts'],
  'design-tokens': [],
  server: ['contracts'],
  'test-support': ['contracts'],
};
const client = new Set(['web', 'mobile', 'contracts', 'api-client', 'design-tokens']);
const manifest = z
  .object({
    name: z.string(),
    dependencies: z.record(z.string(), z.string()).optional(),
    devDependencies: z.record(z.string(), z.string()).optional(),
    exports: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();
export function checkSource(
  source: string,
  owner: string,
  dependencies: string[],
  exports: Map<string, Set<string>>,
  sourceFile?: string,
  nodeTestEntry = false,
): void {
  const tree = ts.createSourceFile(
    'input.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const check = (target: string) => {
    if (target.startsWith('node:') || builtinModules.includes(target)) {
      if (client.has(owner) || (owner === 'test-support' && !nodeTestEntry))
        throw new Error('Node import in portable/client source');
      return;
    }
    if (target.startsWith('.')) {
      const ownerRoot = resolve(
        (['web', 'mobile', 'api', 'worker'].includes(owner) ? 'apps/' : 'packages/') + owner,
      );
      const destination = relative(
        ownerRoot,
        resolve(dirname(sourceFile ?? resolve(ownerRoot, 'src/input.ts')), target),
      );
      if (
        destination === '..' ||
        destination.startsWith('..' + sep) ||
        destination.includes('node_modules')
      )
        throw new Error('Cross-package source path');
      if (
        owner === 'test-support' &&
        !nodeTestEntry &&
        destination.startsWith('src' + sep + 'node' + sep)
      )
        throw new Error('Node test re-export in portable source');
      return;
    }
    const parts = target.split('/');
    const pkg = target.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (!pkg || !dependencies.includes(pkg)) throw new Error('Undeclared dependency: ' + target);
    if (pkg.startsWith('@price-tracker/')) {
      const name = pkg.slice(15);
      if (
        !(edges[owner] ?? []).includes(name) &&
        !(nodeTestEntry && owner === 'test-support' && name === 'server')
      )
        throw new Error('Forbidden package edge');
      const subpath = parts.length === 2 ? '.' : './' + parts.slice(2).join('/');
      if (!exports.get(name)?.has(subpath)) throw new Error('Unsupported/deep export');
    }
  };
  const visit = (node: ts.Node): void => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      if (!ts.isStringLiteral(node.moduleSpecifier)) throw new Error('Computed module');
      check(node.moduleSpecifier.text);
    }
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const target = node.arguments[0];
      if (!target || !ts.isStringLiteral(target)) throw new Error('Computed import');
      check(target.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
}
async function files(dir: string): Promise<string[]> {
  const result: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) result.push(...(await files(p)));
    else if (/\.[cm]?[jt]sx?$/.test(e.name)) result.push(p);
  }
  return result;
}
export function checkClientGraph(sources: string[]): void {
  if (sources.length === 0) throw new Error('Empty build graph');
  for (const source of sources) {
    const normalized = source.replaceAll('\\', '/');
    if (
      /(?:packages\/(?:server|test-support)|(?:pg-boss|drizzle-orm|nodemailer|pg)@|private-ledgers|credentials|\.secrets\.json|browser-external|node:)/.test(
        normalized,
      )
    )
      throw new Error('Private/server/test build exposure');
  }
}
async function verify(): Promise<void> {
  const manifests = new Map<string, z.infer<typeof manifest>>();
  const exports = new Map<string, Set<string>>();
  for (const name of Object.keys(edges)) {
    const dir = (['web', 'mobile', 'api', 'worker'].includes(name) ? 'apps/' : 'packages/') + name;
    const p = manifest.parse(JSON.parse(await readFile(dir + '/package.json', 'utf8')));
    manifests.set(name, p);
    exports.set(name, new Set(Object.keys(p.exports ?? {})));
  }
  for (const [owner, p] of manifests) {
    const dir =
      (['web', 'mobile', 'api', 'worker'].includes(owner) ? 'apps/' : 'packages/') + owner;
    const deps = Object.keys(p.dependencies ?? {});
    for (const edge of deps.filter((x) => x.startsWith('@price-tracker/')))
      if (!(edges[owner] ?? []).includes(edge.slice(15)))
        throw new Error('Forbidden manifest edge');
    for (const f of await files(dir + '/src')) {
      const nodeEntry =
        owner === 'test-support' && relative(resolve(dir, 'src'), f).startsWith('node' + sep);
      checkSource(
        await readFile(f, 'utf8'),
        owner,
        nodeEntry ? [...deps, ...Object.keys(p.devDependencies ?? {})] : deps,
        exports,
        f,
        nodeEntry,
      );
    }
  }
  assert.throws(
    () =>
      checkSource(
        'export {x} from "@price-tracker/server"',
        'contracts',
        ['@price-tracker/server'],
        exports,
      ),
    /Forbidden/,
  );
  assert.throws(() => checkSource('import("node:fs")', 'web', [], exports), /Node import/);
  assert.throws(() => checkSource('import(target)', 'api', [], exports), /Computed/);
  assert.throws(
    () =>
      checkSource(
        'import "@price-tracker/contracts/src/private"',
        'web',
        ['@price-tracker/contracts'],
        exports,
      ),
    /deep export/,
  );
  assert.throws(() => checkClientGraph(['packages/server/src/index.ts']), /exposure/);
  assert.throws(
    () =>
      checkSource(
        'export * from "../node/index.js"',
        'test-support',
        [],
        exports,
        resolve('packages/test-support/src/portable/index.ts'),
      ),
    /Node test/,
  );
  await verifyExports();
  const web = z
    .array(z.string())
    .parse(JSON.parse(await readFile('.local/web-build-graph.json', 'utf8')));
  checkClientGraph(web);
  const maps = (await filesWithMaps('apps/mobile/dist')).filter((x) => x.endsWith('.map'));
  if (maps.length === 0) throw new Error('Required actual Metro graph missing');
  let mobile = 0;
  for (const f of maps) {
    const map = z
      .object({ sources: z.array(z.string()) })
      .passthrough()
      .parse(JSON.parse(await readFile(f, 'utf8')));
    checkClientGraph(map.sources);
    mobile += map.sources.length;
  }
  for (const role of ['api', 'worker'])
    await access('apps/' + role + '/dist/index.js').catch(() => {
      if (process.argv.includes('--foundation-clients')) return;
      throw new Error('Required emitted ' + role + ' root missing');
    });
  if (!process.argv.includes('--foundation-clients')) {
    const inert = spawnSync(process.execPath, ['tests/support/inert-imports.mjs'], {
      encoding: 'utf8',
      timeout: 20000,
    });
    assert.equal(inert.status, 0, 'Emitted imports must be inert: ' + inert.stderr);
    assert.ok(inert.stdout.includes('PASS: emitted'));
  }
  console.log(
    'PASS: AST/re-export/dynamic/manifest boundaries, negative fixtures and actual graphs',
    web.length,
    mobile,
  );
}
async function filesWithMaps(dir: string): Promise<string[]> {
  const result: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) result.push(...(await filesWithMaps(p)));
    else result.push(p);
  }
  return result;
}
await verify();
