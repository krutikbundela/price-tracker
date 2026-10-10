import assert from 'node:assert/strict';

export type Dependency = { task: string; scope: string };
export type ScopeRecord = { task: string; scope: string; result: 'PASS'; evidence: string; dependencies: Dependency[]; reviewParent: string; pending: string[] };
export type ScopeRegistry = { version: number; authority: string; approvedDependencies: Record<string, Dependency[]>; records: ScopeRecord[]; milestones: unknown[] };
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
}
