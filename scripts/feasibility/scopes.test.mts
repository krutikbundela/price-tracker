import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScopes, type ScopeRegistry } from './scopes.mts';
const states = new Map([['P02-S01-T004','DONE'],['P02-S01-T005','BLOCKED'],['P02-S01-T006','BLOCKED'],['P02-S01-T007','BLOCKED']]);
const registry = (): ScopeRegistry => ({version:1,authority:'WEB_FIRST_EXECUTION_PLAN.md',approvedDependencies:{'P02-S01-T006@web':[{task:'P02-S01-T004',scope:'web'}]},records:[{task:'P02-S01-T006',scope:'web',result:'PASS',evidence:'Evidence/P02/P02-S01-T006_Gallery.md',dependencies:[{task:'P02-S01-T004',scope:'web'}],reviewParent:'a'.repeat(40),pending:['native']}],milestones:[]});
test('explicit web evidence can proceed without unrelated native acceptance',()=>validateScopes(registry(),states));
test('reject unknown task, scope, duplicated or unapproved dependency',()=>{
 for(const change of [(r:ScopeRegistry)=>{r.records[0]!.task='P99-S01-T001';},(r:ScopeRegistry)=>{r.records[0]!.scope='anything';},(r:ScopeRegistry)=>{r.records[0]!.dependencies=[];},(r:ScopeRegistry)=>{r.approvedDependencies['P02-S01-T006@web']!.push({task:'P02-S01-T004',scope:'web'});}]){const r=registry();change(r);assert.throws(()=>validateScopes(r,states));}
});
test('reject missing predecessor scope and full-task substitution',()=>{
 const r=registry();r.approvedDependencies['P02-S01-T006@web']=r.records[0]!.dependencies=[{task:'P02-S01-T005',scope:'native'}];assert.throws(()=>validateScopes(r,states),/required scoped/);
 r.records[0]!.dependencies=r.approvedDependencies['P02-S01-T006@web']=[{task:'P02-S01-T005',scope:'task'}];assert.throws(()=>validateScopes(r,states),/full prerequisite/);
});
test('reject cycles, duplicate records, missing provenance and false not-started state',()=>{
 const r=registry();r.records.push({...r.records[0]!});assert.throws(()=>validateScopes(r,states),/duplicate scope/);
 const x=registry();x.records[0]!.reviewParent='HEAD';assert.throws(()=>validateScopes(x,states));
 const y=registry();y.records[0]!.evidence='../outside.md';assert.throws(()=>validateScopes(y,states));
 const z=registry();z.records[0]!.dependencies=z.approvedDependencies['P02-S01-T006@web']=[{task:'P02-S01-T006',scope:'web'}];assert.throws(()=>validateScopes(z,states),/cycle/);
 assert.throws(()=>validateScopes(registry(),new Map([...states,['P02-S01-T006','NOT STARTED']])),/overall state/);
});

test('implementation milestone preserves qualification boundaries and exact scope evidence',()=>{
 const make=():ScopeRegistry=>{const r=registry();r.milestones.push({id:'P02-web-foundations',phase:'P02',kind:'implementation',sourceRevision:'a'.repeat(40),mainParent:'b'.repeat(40),mergeRevision:'c'.repeat(40),evidence:'Evidence/P02/P02-S03-T007_Handoff.md',requiredScopes:[{task:'P02-S01-T006',scope:'web'}],phaseAcceptance:'OPEN',websiteQualification:'OPEN',liveReadiness:'OPEN',pending:['manual/native']});return r;};
 validateScopes(make(),states);
 for(const change of [
  (r:ScopeRegistry)=>{r.milestones[0]!.requiredScopes=[];},
  (r:ScopeRegistry)=>{r.milestones[0]!.requiredScopes=[{task:'P02-S01-T005',scope:'native'}];},
  (r:ScopeRegistry)=>{r.milestones[0]!.mergeRevision='HEAD';},
  (r:ScopeRegistry)=>{r.milestones[0]!.mainParent=r.milestones[0]!.sourceRevision;},
  (r:ScopeRegistry)=>{Object.assign(r.milestones[0]!,{websiteQualification:'PASS'});},
  (r:ScopeRegistry)=>{Object.assign(r.milestones[0]!,{phaseAcceptance:'DONE'});},
  (r:ScopeRegistry)=>{Object.assign(r.milestones[0]!,{liveReadiness:'READY'});},
  (r:ScopeRegistry)=>{Object.assign(r.milestones[0]!,{unsupportedClaim:true});},
  (r:ScopeRegistry)=>{r.milestones[0]!.pending=[];},
  (r:ScopeRegistry)=>{r.milestones.push({...r.milestones[0]!});},
 ]) {const r=make();change(r);assert.throws(()=>validateScopes(r,states));}
});
