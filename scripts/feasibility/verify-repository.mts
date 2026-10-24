// Read-only phase/scoped record audit; immutable P00 guards remain protected.
import assert from 'node:assert/strict';
import { validateScopes, type ScopeRegistry } from './scopes.mts';
import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const context = JSON.parse(await readFile(resolve(root, 'scripts/foundation/phase-context.json'), 'utf8')) as { phase: string; base: string; contractBaseline: string; branch: string; ownershipBase?: string; phaseEntries?: Record<string,string> };
assert.match(context.phase, /^(policy|P\d{2})$/);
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
  // Scope notes may be appended by approved policy; task contracts/states are checked below.
}
assert.equal(taskIds.size, 423); assert.equal(sprintIds.size, 48); assert.ok(accepted >= 36 && accepted <= 423);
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
assert.ok((await read('README.md')).split('## Current readiness')[1]?.split('\n## ')[0]?.includes(accepted+'/423'),'current root readiness count');
assert.ok((await read(implementation+'HANDOFF.md')).split('\n## ')[0]?.includes('overall '+accepted+'/423'),'current handoff count');
const states = { 'NOT STARTED': 0, 'IN PROGRESS': 0, BLOCKED: 0, DONE: 0 };
const taskStates = new Map<string, string>();
let p01Done = 0;
const phaseTexts = new Map<string,string>();
for (const name of phaseFiles) {
 const text = await read(implementation + name), phase = 'P' + name.slice(6,8); phaseTexts.set(phase,text);
 const contract = git('show',(context.phaseEntries?.[phase] ?? context.contractBaseline)+':'+implementation+name);
 const ownedBaseline = git('show',(context.ownershipBase ?? context.base)+':'+implementation+name);
 for (const match of text.matchAll(/^### (P\d{2}-S\d{2}-T\d{3}) — /gm)) {
  const id=match[1]!, block=taskBlock(text,id), original=taskBlock(contract,id);
  const state=block.match(/\*\*Execution state \(\d{4}-\d{2}-\d{2}\):\*\* (DONE|BLOCKED|IN PROGRESS|NOT STARTED)/)?.[1] ?? 'NOT STARTED';
  assert.equal(block.includes('- [x] **'+id+'**'),state==='DONE');
  states[state as keyof typeof states]++;taskStates.set(id,state);
  for(const label of ['Depends on','Read','Expected files','Steps','Acceptance','Verification/evidence']) {
   const field=(value:string)=>value.split('\n').find(line=>line.startsWith('**'+label+':**'));
   assert.equal(field(block),field(original),'preserved task contract: '+id+' / '+label);
  }
  if(phase !== context.phase) {
   const old=taskBlock(ownedBaseline,id).match(/\*\*Execution state \(\d{4}-\d{2}-\d{2}\):\*\* (DONE|BLOCKED|IN PROGRESS|NOT STARTED)/)?.[1] ?? 'NOT STARTED';
   assert.equal(state,old,'unassigned phase state: '+id);
  }
  if(state==='DONE' && phase!=='P00') {
   if(phase==='P01')p01Done++;
   const ev=block.match(/\[Evidence\]\((Evidence\/P\d{2}\/[^)]+)\)/)?.[1];assert.ok(ev,'accepted evidence: '+id);
   const record=await read(implementation+ev);assert.ok(record.includes('PASS')&&record.includes(id));evidence.push(implementation+ev);
  }
 }
}
const scopeRegistry = JSON.parse(await read(implementation+'EXECUTION_SCOPES.json')) as ScopeRegistry;
validateScopes(scopeRegistry,taskStates);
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
const history = git('log','--format=%H%n%B');
for (const [phase,text] of phaseTexts) {
 if(phase==='P00'||phase==='P01')continue;
 const name=phaseFiles.find(name=>name.startsWith('Phase_'+phase.slice(1)+'_'))!;
 const staged=spawnSync('git',['show',':'+implementation+name],{cwd:root,encoding:'utf8',maxBuffer:2*1024*1024}).stdout??'';
 const head=git('show','HEAD:'+implementation+name);
 for(const [id,state] of taskStates) {
  if(!id.startsWith(phase+'-')||state==='NOT STARTED')continue;
  assert.ok(trace.includes('| '+id+' | '+state+' |'),'trace state: '+id);
  if(state!=='DONE')continue;
  const block=taskBlock(text,id),ev=block.match(/\[Evidence\]\((Evidence\/P\d{2}\/[^)]+)\)/)![1]!;
  assert.ok(trace.includes('Implementation/'+ev),'trace evidence: '+id);
  const committed=new RegExp('^Task: '+id+'$','m').test(history);
  const provisional=!taskBlock(head,id).includes('- [x] **'+id+'**')&&taskBlock(staged,id)===block;
  assert.ok(committed||provisional,'accepted task commit: '+id);
  const deps=block.split('\n').find(line=>line.startsWith('**Depends on:**'))??'';
  for(const dependency of deps.match(/P\d{2}-S\d{2}-T\d{3}/g)??[]) assert.ok(taskStates.get(dependency)==='DONE'||scopeRegistry.records.some(r=>r.task===id&&r.dependencies.some(d=>d.task===dependency&&scopeRegistry.records.some(p=>p.task===d.task&&p.scope===d.scope))),'accepted dependency: '+id+' / '+dependency);
 }
}
for(const record of scopeRegistry.records) {
 const text=phaseTexts.get(record.task.slice(0,3))!,block=taskBlock(text,record.task),ev=await read(implementation+record.evidence);
 assert.ok(block.includes('**Scope '+record.scope+':** PASS'),'phase scope binding');
 assert.ok(block.includes('[Evidence]('+record.evidence+')'),'primary scope evidence');
 assert.ok(ev.includes(record.task)&&ev.includes('PASS')&&ev.includes(record.reviewParent),'scope provenance');
 assert.ok(trace.includes('| '+record.task+' | '+record.scope+' | PASS |'),'trace scope binding');
 const committed=history.split(/(?=^[a-f0-9]{40}$)/m).some(entry=>entry.includes('Task: '+record.task+'\n')&&entry.includes('Scope: '+record.scope+'\n'));
 const phaseName=phaseFiles.find(n=>n.startsWith('Phase_'+record.task.slice(1,3)+'_'))!;
 const staged=spawnSync('git',['show',':'+implementation+phaseName],{cwd:root,encoding:'utf8',maxBuffer:2*1024*1024}).stdout??'';
 const stagedRegistry=spawnSync('git',['show',':'+implementation+'EXECUTION_SCOPES.json'],{cwd:root,encoding:'utf8',maxBuffer:2*1024*1024}).stdout??'';
 const provisional=record.reviewParent===git('rev-parse','HEAD').trim()&&taskBlock(staged,record.task)===block&&normalized(stagedRegistry)===await read(implementation+'EXECUTION_SCOPES.json');
 assert.ok(committed||provisional,'scope requires committed or reviewed staged implementation');
 evidence.push(implementation+record.evidence);
}
for(const milestone of scopeRegistry.milestones) {
 const parents=git('rev-list','--parents','-n','1',milestone.mergeRevision).trim().split(' ');
 assert.deepEqual(parents,[milestone.mergeRevision,milestone.mainParent,milestone.sourceRevision],'actual no-ff milestone merge parents');
 assert.equal(git('merge-base',milestone.mainParent,milestone.sourceRevision).trim(),milestone.mainParent,'source reconciles target main');
 assert.equal(git('rev-parse',milestone.mergeRevision+'^{tree}').trim(),git('rev-parse',milestone.sourceRevision+'^{tree}').trim(),'merged implementation tree must match reviewed source');
 git('merge-base','--is-ancestor',milestone.mergeRevision,'HEAD');
 const atSource=JSON.parse(git('show',milestone.sourceRevision+':'+implementation+'EXECUTION_SCOPES.json')) as ScopeRegistry;
 const sourceHistory=git('log',milestone.sourceRevision,'--format=%H%n%B');
 for(const required of milestone.requiredScopes) {
  const record=atSource.records.find(r=>r.task===required.task&&r.scope===required.scope);
  assert.ok(record&&record.result==='PASS','scope evidence must exist at integrated source');
  assert.ok(sourceHistory.split(/(?=^[a-f0-9]{40}$)/m).some(entry=>entry.includes('Task: '+required.task+'\n')&&entry.includes('Scope: '+required.scope+'\n')),'integrated scope commit coverage');
 }
 const record=await read(implementation+milestone.evidence);
 for(const value of [milestone.id,milestone.mergeRevision,milestone.sourceRevision,milestone.mainParent]) assert.ok(record.includes(value),'integration evidence binds actual identities');
 assert.ok(record.includes('implementation milestone')&&record.includes('OPEN'),'integration is distinct from qualification');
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

const changed = git('diff', context.ownershipBase ?? context.base, '--name-only', '--diff-filter=ACMRTUXB').trim().split('\n').filter(Boolean);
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
const policyPaths = new Set(['.gitignore','.dockerignore','AGENTS.md','Documents/README.md','Documents/27_Development_and_Agent_Coding_Standards.md','scripts/foundation/phase-context.json','scripts/feasibility/verify-repository.mts','scripts/feasibility/scopes.mts','scripts/feasibility/scopes.test.mts','Documents/Implementation/Evidence/WEB_FIRST/Workflow_Alignment.md']);
const phaseCode: Record<string,RegExp>={P02:/^(apps\/(web|mobile)\/|packages\/(design-tokens|contracts)\/)/,P03:/^(apps\/(web|api|worker|mobile)\/|packages\/(contracts|api-client|server|test-support)\/)/};
for(const path of allChanged) {
 const phaseDoc=path.match(/^Documents\/Implementation\/Phase_(\d{2})_/);
 if(phaseDoc) {assert.ok(context.phase==='policy'||'P'+phaseDoc[1]===context.phase,'unassigned phase edit: '+path);continue;}
 if(policyPaths.has(path)||path.startsWith(implementation)&&!path.startsWith(implementation+'Evidence/'))continue;
 if(path.startsWith(implementation+'Evidence/'+context.phase+'/'))continue;
 assert.ok(context.phase!=='policy'&&((phaseCode[context.phase]??/^(apps\/(web|api|worker)\/|packages\/(contracts|api-client|server|test-support)\/)/).test(path)||/^(scripts\/(foundation|database|operations)\/|tests\/|infra\/|Documents\/\d{2}_|(?:package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|tsconfig\.json|eslint\.config\.mjs|playwright.*\.ts|vitest.*\.ts|README\.md|\.gitattributes)$)/.test(path)),'unrelated tracked file changed: '+path);
}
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
  tasks: taskIds.size, accepted, p00Tasks: p00Ids.length, p00Blocked: blocked, evidenceRecords: evidence.length, scopedPasses: scopeRegistry.records.length,
  localLinks, protectedSamples: protectedSamples.length, changedFiles: allChanged.length,
  reviewedPaths: reviewed.length, reviewedSetupSha256: hash.digest('hex'),
  branch: git('branch', '--show-current').trim(), baseline: git('rev-parse', 'HEAD').trim(),
}, null, 2));
