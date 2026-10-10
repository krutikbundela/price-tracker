// Read-only P00 record/skeleton audit; no provider, device or service effects.
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const context = JSON.parse(await readFile(resolve(root, 'scripts/foundation/phase-context.json'), 'utf8')) as { phase: string; base: string; contractBaseline: string; branch: string };
assert.equal(context.phase, 'P02');
assert.match(context.base, /^[a-f0-9]{40}$/);
assert.match(context.contractBaseline, /^[a-f0-9]{40}$/);
const normalized = (text: string) => text.replace(/\r\n/g, '\n');
async function read(path: string) { return normalized(await readFile(resolve(root, path), 'utf8')); }
function git(...args: string[]): string {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, 'read-only Git command must succeed');
  return normalized(result.stdout);
}
async function exists(path: string) { try { await access(resolve(root, path)); return true; } catch { return false; } }
async function files(directory: string): Promise<string[]> {
  const entries = await readdir(resolve(root, directory), { withFileTypes: true });
  const result: string[] = [];
  for (const entry of entries) {
    const path = directory ? directory + '/' + entry.name : entry.name;
    if (entry.isDirectory()) result.push(...await files(path));
    else result.push(path);
  }
  return result;
}

const directories = [
  'apps/web/public', 'apps/web/src', 'apps/mobile/assets', 'apps/mobile/src', 'apps/api/src', 'apps/worker/src',
  'packages/contracts/src', 'packages/api-client/src', 'packages/design-tokens/src',
  'packages/server/migrations', 'packages/server/src',
  'packages/test-support/fixtures/stores', 'packages/test-support/fixtures/prices', 'packages/test-support/fixtures/alerts',
  'packages/test-support/src/portable', 'packages/test-support/src/node',
  'infra/compose', 'infra/docker', 'infra/caddy', 'infra/env',
  'scripts/feasibility', 'scripts/database', 'scripts/operations', 'tests/e2e/support',
  'Documents/Implementation/Evidence/P00',
];
for (const path of directories) {
  await access(resolve(root, path));
  const entries = await readdir(resolve(root, path));
  if (entries.length === 1 && entries[0] === '.gitkeep') continue;
  assert.ok(!entries.includes('.gitkeep'), 'populated directory must not retain an unnecessary marker: ' + path);
}
const implementation = 'Documents/Implementation/';
const phaseFiles = (await readdir(resolve(root, implementation))).filter((name) => /^Phase_\d{2}_.+\.md$/.test(name)).sort();
assert.equal(phaseFiles.length, 14);
const taskIds = new Set<string>();
const sprintIds = new Set<string>();
let accepted = 0;
let phase00 = '';
for (const name of phaseFiles) {
  const text = await read(implementation + name);
  const headings = [...text.matchAll(/^### (P\d{2}-S\d{2}-T\d{3}) — /gm)].map((match) => match[1]!);
  const boxes = [...text.matchAll(/^- \[([ x])\] \*\*(P\d{2}-S\d{2}-T\d{3})\*\*/gm)];
  assert.equal(headings.length, boxes.length, 'every task has one checkbox');
  for (const id of headings) { assert.ok(!taskIds.has(id)); taskIds.add(id); sprintIds.add(id.slice(0, 7)); }
  assert.deepEqual(boxes.map((match) => match[2]), headings);
  accepted += boxes.filter((match) => match[1] === 'x').length;
  if (name.startsWith('Phase_00_')) phase00 = text;
  else if (!name.startsWith('Phase_01_') && !name.startsWith('Phase_02_')) assert.equal(text, git('show', context.base + ':' + implementation + name), 'unassigned phase files must remain intact');
}
assert.equal(taskIds.size, 423); assert.equal(sprintIds.size, 48); assert.ok(accepted >= 36 && accepted <= 58);
const baseline = git('show', context.contractBaseline + ':' + implementation + phaseFiles[0]);
const p00Ids = [...phase00.matchAll(/^### (P00-S\d{2}-T\d{3}) — /gm)].map((match) => match[1]!);
assert.equal(p00Ids.length, 22);
function taskBlock(text: string, id: string) {
  const start = text.indexOf('### ' + id + ' —');
  assert.ok(start >= 0);
  const rest = text.slice(start);
  return rest.split(/\n##(?:#)? /)[0]!;
}
let blocked = 0;
const evidence: string[] = [];
for (const id of p00Ids) {
  const current = taskBlock(phase00, id), original = taskBlock(baseline, id);
  const state = current.match(/\*\*Execution state \(2026-10-08\):\*\* (DONE|BLOCKED);/)?.[1];
  assert.ok(state);
  assert.equal(current.includes('- [x] **' + id + '**'), state === 'DONE');
  if (state === 'BLOCKED') blocked++;
  for (const label of ['Depends on', 'Read', 'Expected files', 'Steps', 'Acceptance', 'Verification/evidence']) {
    const field = (text: string) => text.split('\n').find((line) => line.startsWith('**' + label + ':**'));
    assert.equal(field(current), field(original), 'preserved task contract: ' + id + ' / ' + label);
  }
  const path = original.match(/`(Evidence\/P00\/[^`]+\.md)`/)?.[1]; assert.ok(path);
  await access(resolve(root, implementation, path));
  assert.ok(current.includes('[Evidence](' + path + ')'));
  const record = await read(implementation + path);
  assert.ok(record.includes(id));
  if (state === 'BLOCKED') assert.ok(record.includes('NOT RUN') && record.includes('BLOCKED'));
  else assert.ok(record.includes('PASS'), 'accepted task must have passing evidence: ' + id);
  evidence.push(implementation + path);
}
assert.equal(blocked, 7);
const harnessRecord = await read(implementation + 'Evidence/P00/P00-S03-T001_Validation_Harness.md');
for (const name of ['harness.mts', 'harness.test.mts', 'json-worker.mts', 'policy.mts', 'transport.mts']) {
  const digest = createHash('sha256').update(await readFile(resolve(root, 'scripts/feasibility', name))).digest('hex');
  assert.ok(harnessRecord.includes('`' + name + '`: `' + digest + '`'), 'harness evidence identity must match reviewed bytes: ' + name);
}
const progress = await read(implementation + 'PROGRESS.md');
assert.ok(progress.includes('> Accepted tasks: ' + accepted + '/423'), 'accepted aggregate must agree');
assert.ok(progress.includes('| **Total** | **48 sprints** | **' + accepted + '/423** |'), 'sprint ledger total must agree');
assert.ok(progress.includes('| **Total** | **48** | **423** | **' + accepted + '/423** |'), 'phase ledger total must agree');
const states = { 'NOT STARTED': 0, 'IN PROGRESS': 0, BLOCKED: 0, DONE: 0 };
const taskStates = new Map<string, string>();
const p01Baseline = git('show', context.contractBaseline + ':' + implementation + phaseFiles[1]);
const p02Baseline = git('show', context.base + ':' + implementation + phaseFiles[2]);
let p01Done = 0;
for (const name of phaseFiles) {
  const text = await read(implementation + name);
  for (const match of text.matchAll(/^### (P\d{2}-S\d{2}-T\d{3}) — /gm)) {
    const block = taskBlock(text, match[1]!);
    const state = block.match(/\*\*Execution state \(\d{4}-\d{2}-\d{2}\):\*\* (DONE|BLOCKED|IN PROGRESS|NOT STARTED)/)?.[1] ?? 'NOT STARTED';
    assert.equal(block.includes('- [x] **' + match[1] + '**'), state === 'DONE');
    states[state as keyof typeof states]++;
    taskStates.set(match[1]!, state);
    if (name.startsWith('Phase_01_')) {
      const original = taskBlock(p01Baseline, match[1]!);
      for (const label of ['Depends on', 'Read', 'Expected files', 'Steps', 'Acceptance', 'Verification/evidence']) {
        const field = (value: string) => value.split('\n').find(line => line.startsWith('**' + label + ':**'));
        assert.equal(field(block), field(original), 'preserved P01 task contract: ' + match[1] + ' / ' + label);
      }
    }
    if (name.startsWith('Phase_02_')) {
      const original = taskBlock(p02Baseline, match[1]!);
      for (const label of ['Depends on', 'Read', 'Expected files', 'Steps', 'Acceptance', 'Verification/evidence']) {
        const field = (value: string) => value.split('\n').find(line => line.startsWith('**' + label + ':**'));
        assert.equal(field(block), field(original), 'preserved P02 task contract: ' + match[1] + ' / ' + label);
      }
      if (state === 'DONE') {
        const ev = block.match(/\[Evidence\]\((Evidence\/P02\/[^)]+)\)/)?.[1]; assert.ok(ev, 'accepted P02 evidence');
        const record = await read(implementation + ev); assert.ok(record.includes('PASS') && record.includes(match[1]!)); evidence.push(implementation + ev);
        const dependencies = block.split('\n').find(line => line.startsWith('**Depends on:**')) ?? '';
        for (const dependency of dependencies.match(/P\d{2}-S\d{2}-T\d{3}/g) ?? []) assert.equal(taskStates.get(dependency), 'DONE', 'accepted prerequisite: ' + dependency);
      }
    }
    if (state === 'DONE' && name.startsWith('Phase_01_')) {
      p01Done++;
      const ev = block.match(/\[Evidence\]\((Evidence\/P01\/[^)]+)\)/)?.[1]; assert.ok(ev, 'accepted P01 evidence');
      const record = await read(implementation + ev); assert.ok(record.includes('PASS') && record.includes(match[1]!)); evidence.push(implementation + ev);
    }
  }
}
assert.ok(progress.includes('| Atomic tasks | 423 | ' + states['NOT STARTED'] + ' | ' + states['IN PROGRESS'] + ' | ' + states.BLOCKED + ' | ' + states.DONE + ' |'));
for (const [sprint, count, done] of [['P00-S01', 5, 5], ['P00-S02', 6, 6], ['P00-S03', 7, 1], ['P00-S04', 4, 3]] as const) {
  const line = progress.split('\n').find((value) => value.startsWith('| ' + sprint + ' |'));
  assert.ok(line?.includes(done + '/' + count));
}
const trace = await read('Documents/32_Requirements_Traceability_Matrix.md');
for (const id of p00Ids) assert.ok(trace.includes('| ' + id + ' |'));
const p01 = await read(implementation + phaseFiles[1]);
for (const [id, state] of taskStates) {
  if (!id.startsWith('P01-')) continue;
  const block = taskBlock(p01, id);
  assert.ok(trace.includes('| ' + id + ' | ' + state + ' |'), 'D32 execution state: ' + id);
  if (state !== 'DONE') continue;
  const dependencyField = block.split('\n').find(line => line.startsWith('**Depends on:**')) ?? '';
  for (const dependency of dependencyField.match(/P01-S\d{2}-T\d{3}/g) ?? [])
    assert.equal(taskStates.get(dependency), 'DONE', 'accepted dependency: ' + id + ' / ' + dependency);
  const ev = block.match(/\[Evidence\]\((Evidence\/P01\/[^)]+)\)/)![1]!;
  assert.ok(trace.includes('Implementation/' + ev), 'D32 evidence binding: ' + id);
}
for (const [sprint, count] of [['P01-S01',6],['P01-S02',8],['P01-S03',7]] as const) {
  const done = [...taskStates].filter(([id,state]) => id.startsWith(sprint) && state === 'DONE').length;
  assert.ok(progress.split('\n').find(line => line.startsWith('| ' + sprint + ' |'))?.includes(done + '/' + count), 'sprint aggregate: ' + sprint);
}
assert.ok(progress.includes('| 3 | 21 | ' + p01Done + '/21 |'), 'P01 phase aggregate');
if (p01Done === 21) {
  assert.ok(p01.includes('> Status: DONE'));
  assert.equal([...p01.matchAll(/^\| P01-G\d{2} [^\n]*\| PASS \|$/gm)].length, 10, 'all ten phase gates passed');
  assert.ok(trace.includes('P01 requirement-to-check bindings'));
  const requirementBindings = trace.split('## P01 requirement-to-check bindings')[1]!;
  for (const [id] of taskStates) if (id.startsWith('P01-'))
    assert.ok(requirementBindings.includes('| ' + id + ' |'), 'requirement/check binding: ' + id);
  assert.ok((await read(implementation + 'HANDOFF.md')).includes('P02-S01-T001'));
}

// Derive all consolidated states, and bind newly accepted work to real commits.
const aggregate = (values: string[]) => values.every(value => value === 'DONE') ? 'DONE' : values.includes('BLOCKED') ? 'BLOCKED' : values.some(value => value !== 'NOT STARTED') ? 'IN PROGRESS' : 'NOT STARTED';
assert.ok(states['IN PROGRESS'] <= 1, 'one active task');
for (const [label, ids] of [['Sprints', [...sprintIds]], ['Phases', phaseFiles.map(name => 'P' + name.slice(6, 8))]] as const) {
  const counts = { 'NOT STARTED': 0, 'IN PROGRESS': 0, BLOCKED: 0, DONE: 0 };
  for (const prefix of ids) counts[aggregate([...taskStates].filter(([id]) => id.startsWith(prefix)).map(([,state]) => state))]++;
  assert.ok(progress.includes('| ' + label + ' | ' + ids.length + ' | ' + counts['NOT STARTED'] + ' | ' + counts['IN PROGRESS'] + ' | ' + counts.BLOCKED + ' | ' + counts.DONE + ' |'), 'dynamic consolidated states: ' + label);
}
const history = git('log', '--format=%H%n%B', context.base + '..HEAD');
const stagedPhase = spawnSync('git', ['show', ':' + implementation + phaseFiles[2]], { cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 }).stdout ?? '';
const headPhase = git('show', 'HEAD:' + implementation + phaseFiles[2]);
const p02 = await read(implementation + phaseFiles[2]);
for (const [id,state] of taskStates) {
  if (!id.startsWith('P02-')) continue;
  assert.ok(trace.includes('| ' + id + ' | ' + state + ' |'), 'P02 trace state: ' + id);
  if (state !== 'DONE') continue;
  const ev = taskBlock(p02,id).match(/\[Evidence\]\((Evidence\/P02\/[^)]+)\)/)![1]!;
  assert.ok(trace.includes('Implementation/' + ev), 'P02 trace evidence');
  const committed = new RegExp('^Task: ' + id + '$', 'm').test(history);
  const provisional = !taskBlock(headPhase,id).includes('- [x] **' + id + '**') && taskBlock(stagedPhase,id) === taskBlock(p02,id);
  assert.ok(committed || provisional, 'accepted task requires a commit or reviewed staged provisional record: ' + id);
}

const protectedSamples = [
  '.env', '.env.production', 'infra/env/api.env', 'infra/env/worker.env.local',
  'apps/web/node_modules/example.js', 'apps/web/dist/example.js', 'apps/mobile/.expo/cache',
  'private-ledgers/attempt.json', '.private/config.json', 'credentials/key.json',
  'keys/test.key', 'keys/test.pem', 'keys/release.jks', 'keys/release.keystore', 'release.apk',
  'backups/synthetic.enc', 'synthetic.dump.enc', 'synthetic.backup', 'private.har', 'traces/private.json',
  '.npmrc', '.ssh/id_ed25519', 'profile.heapsnapshot', 'service-account-test.json',
];
for (const path of protectedSamples) {
  const result = spawnSync('git', ['check-ignore', '--no-index', '-q', '--', path], { cwd: root });
  assert.equal(result.status, 0, 'protected sample must be ignored: ' + path);
}
for (const path of ['infra/env/api.env.example', '.env.example', 'infra/env/example.env.example', 'README.md']) {
  const result = spawnSync('git', ['check-ignore', '--no-index', '-q', '--', path], { cwd: root });
  assert.equal(result.status, 1, 'sanitized example/guide must remain trackable: ' + path);
}
const docker = await read('.dockerignore');
for (const pattern of ['**/.env', '**/node_modules', '**/*.key', '**/*.keystore', '**/backups', '**/private-ledgers', '**/*.har']) {
  assert.ok(docker.includes(pattern), 'Docker context exclusion: ' + pattern);
}

const changed = git('diff', context.base, '--name-only', '--diff-filter=ACMRTUXB').trim().split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard').trim().split('\n').filter(Boolean);
const allChanged = [...new Set([...changed, ...untracked])].sort();
let localLinks = 0;
for (const path of allChanged.filter((path) => path.endsWith('.md'))) {
  const text = await read(path);
  for (const match of text.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
    const target = match[1]!.replace(/^<|>$/g, '').split('#')[0]!;
    if (!target || /^[a-z][a-z\d+.-]*:/i.test(target)) continue;
    const location = resolve(root, dirname(path), decodeURIComponent(target));
    const belowRoot = relative(root, location);
    assert.ok(belowRoot !== '..' && !belowRoot.startsWith('..' + sep) && !isAbsolute(belowRoot), 'local link must stay inside repository');
    await access(location);
    localLinks++;
  }
}
for (const path of git('diff', context.base, '--name-only', '--diff-filter=D').trim().split('\n').filter(Boolean)) {
  assert.ok(/^(?:apps\/(?:web|mobile)|packages\/design-tokens)\/.*\/\.gitkeep$/.test(path), 'only populated P02 directory markers may be removed: ' + path);
  assert.ok((await readdir(resolve(root, dirname(path)))).some(name => name !== '.gitkeep'), 'deleted marker directory must remain populated');
}
const allowedTracked = new Set([
  '.gitattributes',
  'Documents/README.md', 'Documents/03_Tech_Stack.md', 'Documents/11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md',
  'Documents/12_Store_Integration_and_Data_Access_Policy.md', 'Documents/14_Price_Collection_and_Store_Adapter_Spec.md',
  'Documents/24_Mobile_Application_and_Distribution_Spec.md', 'Documents/32_Requirements_Traceability_Matrix.md',
  implementation + 'PROGRESS.md', implementation + 'HANDOFF.md', implementation + 'BLOCKERS_AND_OPEN_QUESTIONS.md',
  implementation + 'DECISIONS_LOG.md', implementation + phaseFiles[0], implementation + phaseFiles[1],
  'Documents/28_Testing_Strategy_and_Test_Data.md', 'Documents/29_Deployment_and_Environment_Standards.md',
]);
for (const path of changed) assert.ok(allowedTracked.has(path) || /^(apps\/(web|mobile)\/|packages\/(design-tokens|contracts)\/|scripts\/(foundation|feasibility\/verify-repository)|tests\/|(?:package\.json|pnpm-lock\.yaml|tsconfig\.json|eslint\.config\.mjs|playwright.*\.ts|vitest.*\.ts|README\.md)$)/.test(path) || /^Documents\/(?:21_|22_|23_|16_)/.test(path) || path === implementation + phaseFiles[2] || path.startsWith(implementation + 'Evidence/P02/'), 'unrelated tracked file changed: ' + path);
git('diff', '--check');
git('diff', '--cached', '--check');

// The identity intentionally excludes evidence/control records to avoid recursive
// fingerprints; it covers the reviewed skeleton/guide/guard bytes only.
const reviewed = allChanged.filter((path) => !path.startsWith('Documents/')).sort();
const hash = createHash('sha256');
for (const path of reviewed) {
  hash.update(path + '\0'); hash.update(await readFile(resolve(root, path))); hash.update('\0');
}
console.log(JSON.stringify({
  result: 'PASS', directories: directories.length, phases: phaseFiles.length, sprints: sprintIds.size,
  tasks: taskIds.size, accepted, p00Tasks: p00Ids.length, p00Blocked: blocked, evidenceRecords: evidence.length,
  localLinks, protectedSamples: protectedSamples.length, changedFiles: allChanged.length,
  reviewedPaths: reviewed.length, reviewedSetupSha256: hash.digest('hex'),
  branch: git('branch', '--show-current').trim(), baseline: git('rev-parse', 'HEAD').trim(),
}, null, 2));
