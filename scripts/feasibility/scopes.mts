import assert from 'node:assert/strict';

export type Dependency = { task: string; scope: string };
export type ScopeRecord = { task: string; scope: string; result: 'PASS'; evidence: string; dependencies: Dependency[]; reviewParent: string; pending: string[] };
export type MilestoneRecord = { id: string; phase: string; kind: 'implementation'; sourceRevision: string; mainParent: string; mergeRevision: string; evidence: string; requiredScopes: Dependency[]; phaseAcceptance: 'OPEN'; websiteQualification: 'OPEN'; liveReadiness: 'OPEN'; pending: string[] };
export type ScopeRegistry = { version: number; authority: string; approvedDependencies: Record<string, Dependency[]>; records: ScopeRecord[]; milestones: MilestoneRecord[] };
const scopes = new Set(['web', 'backend', 'native', 'live', 'operations', 'closeout']);
export function validateScopes(registry: ScopeRegistry, states: Map<string, string>): void {
  assert.equal(registry.version, 1);
  assert.equal(registry.authority, 'WEB_FIRST_EXECUTION_PLAN.md');
  assert.ok(Array.isArray(registry.records) && Array.isArray(registry.milestones));
  const records = new Map<string, ScopeRecord>();
  for (const [key, dependencies] of Object.entries(registry.approvedDependencies)) {
    const [task, scope] = key.split('@');
    assert.ok(task && states.has(task) && scope && scopes.has(scope), 'known scoped task');
    assert.ok(Array.isArray(dependencies));
    assert.equal(new Set(dependencies.map(d => d.task + '@' + d.scope)).size, dependencies.length, 'duplicate prerequisite');
    for (const d of dependencies) assert.ok(states.has(d.task) && (d.scope === 'task' || scopes.has(d.scope)), 'known dependency');
  }
  for (const record of registry.records) {
    const key = record.task + '@' + record.scope;
    assert.ok(!records.has(key), 'duplicate scope record');
    assert.ok(states.has(record.task) && scopes.has(record.scope), 'known record');
    assert.equal(record.result, 'PASS', 'only verified scoped acceptance');
    assert.notEqual(states.get(record.task), 'NOT STARTED', 'implemented scope must update overall state');
    assert.deepEqual(record.dependencies, registry.approvedDependencies[key], 'explicit approved prerequisite set');
    assert.match(record.reviewParent, /^[a-f0-9]{40}$/);
    assert.ok(Array.isArray(record.pending) && record.pending.every(p => typeof p === 'string' && p.length > 0));
    assert.match(record.evidence, new RegExp('^Evidence/' + record.task.slice(0,3) + '/' + record.task + '_[A-Za-z0-9_]+\\.md$'));
    records.set(key, record);
  }
  const visiting = new Set<string>(), complete = new Set<string>();
  const visit = (key: string): void => {
    assert.ok(!visiting.has(key), 'scoped dependency cycle');
    if (complete.has(key)) return;
    const record = records.get(key); assert.ok(record, 'required scoped evidence: ' + key);
    visiting.add(key);
    for (const dependency of record.dependencies) {
      if (states.get(dependency.task) === 'DONE') continue;
      assert.notEqual(dependency.scope, 'task', 'full prerequisite remains open');
      visit(dependency.task + '@' + dependency.scope);
    }
    visiting.delete(key); complete.add(key);
  };
  for (const key of records.keys()) visit(key);
  const milestones = new Set<string>();
  for (const milestone of registry.milestones) {
    assert.deepEqual(Object.keys(milestone).sort(), ['id','phase','kind','sourceRevision','mainParent','mergeRevision','evidence','requiredScopes','phaseAcceptance','websiteQualification','liveReadiness','pending'].sort(), 'exact milestone fields');
    assert.match(milestone.phase, /^P\d{2}$/);
    assert.match(milestone.id, new RegExp('^'+milestone.phase+'-[a-z][a-z0-9-]{0,64}$'));
    assert.ok(!milestones.has(milestone.id), 'duplicate milestone'); milestones.add(milestone.id);
    assert.equal(milestone.kind, 'implementation');
    for (const revision of [milestone.sourceRevision,milestone.mainParent,milestone.mergeRevision]) assert.match(revision,/^[a-f0-9]{40}$/,'immutable integration revision');
    assert.equal(new Set([milestone.sourceRevision,milestone.mainParent,milestone.mergeRevision]).size,3,'distinct merge identities');
    for (const disposition of [milestone.phaseAcceptance,milestone.websiteQualification,milestone.liveReadiness]) assert.equal(disposition,'OPEN','implementation integration cannot claim complete qualification');
    assert.match(milestone.evidence,new RegExp('^Evidence/'+milestone.phase+'/'+milestone.phase+'-S\\d{2}-T\\d{3}_[A-Za-z0-9_]+\\.md$'));
    assert.ok(milestone.requiredScopes.length>0,'nonempty implemented milestone scope');
    assert.equal(new Set(milestone.requiredScopes.map(d=>d.task+'@'+d.scope)).size,milestone.requiredScopes.length,'unique milestone scopes');
    for (const dependency of milestone.requiredScopes) {
      assert.ok(dependency.task.startsWith(milestone.phase+'-')&&scopes.has(dependency.scope),'owned milestone scope');
      assert.ok(records.has(dependency.task+'@'+dependency.scope),'milestone requires accepted scoped evidence');
    }
    assert.ok(Array.isArray(milestone.pending)&&milestone.pending.length>0&&milestone.pending.every(p=>typeof p==='string'&&p.length>0&&p.length<=500),'explicit remaining acceptance');
  }
}
