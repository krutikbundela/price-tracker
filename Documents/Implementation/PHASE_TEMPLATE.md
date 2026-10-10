# Phase Plan Template

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06 (Asia/Calcutta)  
> Intended location: `Documents/Implementation/PHASE_TEMPLATE.md`  
> Status: reusable authoring format; no execution, task assignment or acceptance created

## 1. Purpose and use

Use this format to author or materially revise a phase plan with observable outcomes, atomic tasks, exact dependencies and applicable verification. It follows [AGENTS.md](../../AGENTS.md), [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), the [master plan](00_Master_Implementation_Plan.md) and the owning specifications indexed in [Documents/README.md](../README.md).

P00–P13 already have authored plans. Do not regenerate them, reset their history or renumber their tasks merely to match this template. Preserve existing IDs and approved task boundaries. The present baseline is 14 phases, 48 sprints and 423 defined tasks; this template contributes **zero tasks** to that denominator. New or removed work requires the decision/specification/traceability process and explicit count reconciliation.

The copyable body in §3 is a skeleton, not an executable plan. Replace every angle-bracket placeholder, repeat sprint/task blocks as needed, remove author instructions and unused conditional sections, and validate against the actual assigned phase scope. Never bind template IDs, nonexistent tests or expected evidence paths as completed D32 coverage.

The attached Saar plans are structural references only. Use this project’s phase names, contracts, budget, status and evidence. No application implementation, task checkbox, release gate or other control file is changed by authoring this template.

## 2. Authoring rules

| Concern | Required treatment |
|---|---|
| Authority | Read actual domain/D25/D26/client/test/environment sections; this template cannot override them |
| Scope | Use the master’s approved work packages and D31 included scope; a sprint is a grouping, not a week or staffing promise |
| Identity | Actual IDs use `P04-S01-T001` format. Use the owning phase’s IDs; keep one task heading and matching bold task checkbox per defined task |
| Atomic outcome | Include the smallest complete schema/API/backend/client/verification/record change needed for the declared result; no required TODO hidden behind DONE |
| Dependencies | Name actual task IDs and needed verified capabilities, plus Q/resource/provider/target conditions; no invented IDs or blanket predecessor-phase dependency |
| Contract reconciliation | Identify genuine executable gaps/conflicts; resolve exact details in owning specifications before dependent implementation |
| Verification boundary | Specify independently expected assertions, safe target/data, actual runner/procedure and evidence scope for each task |
| Fixture/live split | Define separate implementation and live/device/OPS tasks when prerequisites differ; preserve all mandatory included outcomes |
| Completion | Each task's applicable checks pass and its task commit succeeds before final DONE; closeout is not a substitute for earlier verification |
| Counts | Count actual task records once; gates/scenarios/requirements/evidence and this skeleton are not tasks |
| Records | Phase files own task details; PROGRESS aggregates; D32 binds actual task/check/evidence; decisions/blockers/HANDOFF remain synchronized |
| Git lifecycle | Follow GIT_WORKFLOW.md: new phase branch from verified local main, commit per accepted task, verified --no-ff phase merge and integration record commit before phase closure |

Use NOT STARTED, IN PROGRESS, BLOCKED and DONE for implementation state. Only DONE has a checked task checkbox. Check results use PASS, FAIL or NOT RUN under D28; a prevented check stays NOT RUN with its named dependency, and the affected task can be BLOCKED. These are documentation labels, not runtime enums.

A phase may require applicable live/device/OPS exits even when fixture subtasks pass. An independently scoped fixture phase/task can complete its own acceptance while separate later release gates remain open. State that boundary before execution; do not retroactively remove live acceptance to make a combined task green. At full release all included G31/AS obligations still apply.

## 3. Copyable phase body

The outer four-backtick fence contains the full skeleton. Copy its content to the approved `Phase_<NN>_<Approved_Name>.md` path. Replace `P<NN>`, sprint `<SS>`, task `<TTT>`, counts and all other placeholders with actual approved values. References below assume the phase lives beside this template under Documents/Implementation.

````markdown
# Phase <NN> — <Approved phase title>

> Project: Personal Price Tracker — working title  
> Document version: <Version of this authored/revised plan>  
> Date: <YYYY-MM-DD; timezone if relevant>  
> Intended location: `Documents/Implementation/Phase_<NN>_<Approved_Name>.md`  
> Phase: P<NN>  
> Status: NOT STARTED  
> Plan: <S> sprints, <N> atomic tasks; accepted tasks 0/<N>  
> Verification: NOT RUN; this plan establishes no implemented behavior or release acceptance

## 1. Goal, scope and authority

**Observable phase outcome:** <Concrete user/operator/developer capability produced by this phase.>

**Included:** <Approved workflow/domain/client/schema/API/testing/operations scope.>

**Boundaries:** <Adjacent phase responsibilities, fixture/live distinction, deferred scope and specific promise limits relevant here.>

Authoring this plan performs no tasks and creates no runtime resources. Values, enums, schemas, formulas, tokens and endpoint details remain in their owning specifications.

| Read first | Relevant sections and responsibility |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project instructions, current document availability and authority |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) | Startup, approved work packages/dependencies, task and evidence rules |
| [D01](../01_Project_Overview.md), [D02](../02_Features_and_Requirements.md), [D31](../31_MVP_Scope_and_Future_Roadmap.md), [D32](../32_Requirements_Traceability_Matrix.md) | <Applicable goals, requirements, scope and gate rows> |
| [D25](../25_Data_Model_Spec.md), [D26](../26_API_Contract_Spec.md) | <Exact affected records, constraints, transaction/lock/version/ownership and wire contracts> |
| [D27](../27_Development_and_Agent_Coding_Standards.md), [D28](../28_Testing_Strategy_and_Test_Data.md) | <Relevant coding, guarded fixtures, test procedures and evidence> |
| <Actual owning domain/client/environment specifications> | <Exact sections; replace this row with valid existing file references> |

## 2. Entry prerequisites and execution boundaries

### 2.1 Required before claiming a task

- Read current PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and relevant DECISIONS_LOG entries. Verify required control/evidence records actually exist; search moved files before naming a missing dependency.
- Inspect actual repository/worktree/revision/changes and existing implementation/tests. Preserve unrelated work and establish one assigned task/owner within authorized scope.
- Verify the task’s actual predecessor acceptance or explicitly independent capability; inspect evidence applicability rather than assuming a whole earlier phase is required or complete.
- Read owning contracts and resolve material conflicts before dependent code. Required local/test resources and safe target identity must be known.
- For effectful work, identify current source/provider/device/host conditions and the target/action scope already authorized. Routine covered work proceeds; a filename request does not assign implementation or deployment.

### 2.2 Separate dependency questions

| Capability or task group | Implemented predecessor needed | External/resource/target condition | Independent work possible | Record |
|---|---|---|---|---|
| <Outcome> | <Actual task ID and applicable evidence, or explicit independent scope> | <Q/provider/device/host/evidence-policy prerequisite, or justified none> | <Safe unaffected work and limits> | <Actual blocker/decision reference when it exists> |

### 2.3 Executable contract reconciliation

| Detail requiring reconciliation | Owning sections | Resolution task | Completion condition |
|---|---|---|---|
| <Actual missing/conflicting model/API/domain detail; do not manufacture one> | <Dxx sections> | <Defined task ID> | <Synchronized executable contract and affected assertions before consumers> |

If no unresolved contract gap is found, state the reviewed sections and review scope instead of keeping an empty or invented gap row. Do not add hidden records/endpoints or arbitrary policy fields to escape specification review.

### 2.4 Safe environments and effects

<Identify development/test/rehearsal/LIVE/OPS scope. Define synthetic owners, run-owned isolated databases, injected/fake transports and egress/effect guards where applicable. Keep source rights, credentials and current authorization separate. No new required spending.>

## 3. Sprint register and shared execution rules

| Sprint | Approved master work package | Observable deliverable | Defined tasks | Initial state |
|---|---|---|---:|---|
| P<NN>-S<SS> | <Work package> | <Deliverable and verification boundary> | <Count> | NOT STARTED |
| Total | <Phase scope> | <Phase outcome> | <N> | 0 accepted; verification NOT RUN |

Repeat rows for every approved sprint. Counts derive from the task blocks below, including real acceptance/closeout tasks. All owners begin unassigned; all tasks begin unchecked/NOT STARTED. During execution keep one active task per agent and choose dependency-ready work in assigned scope.

Checks listed in each task are due before that task is DONE. Reuse valid evidence, rerun changed/failed assertions and do not postpone all testing to final closeout. Shared expected file paths guide investigation; search adjacent modules when needed instead of duplicating existing working code.

## 4. Sprint P<NN>-S<SS> — <Sprint title>

**Sprint outcome:** <Reviewable capability.>  
**Entry:** <Actual prerequisite capabilities and evidence.>  
**Boundary:** <Implementation/fixture/live/device/OPS distinction.>

### P<NN>-S<SS>-T<TTT> — <Task title>

- [ ] **P<NN>-S<SS>-T<TTT>** — <Same task title>.

**State:** NOT STARTED; owner unassigned.  
**Goal and scope:** <Small complete resulting behavior, exact boundary and relevant failure states>.  
**Depends on:** <Actual defined predecessor IDs, capability evidence and applicable Q/resource conditions; explicit no predecessor when true>.  
**Read:** <Exact Dxx sections, FR/NFR/BR, relevant UJ/AS/G31/T28 identifiers>.  
**Expected files:** <Existing/planned source/test/migration/schema/API/component modules and consumers; paths are expected outputs, not completed artifacts>.

**Steps:**

1. Inspect actual related code, contracts, tests, evidence and target guards; reuse valid modules.
2. <Implement the concrete behavior using owning contract values and required transaction/revision/authorization boundaries.>
3. <Complete affected consumers, negative/failure/recovery states and meaningful verification.>
4. Review the final diff/scope, fix introduced failures and synchronize required records.

**Acceptance:**

- <Observable success assertion with independently expected result.>
- <Boundary/negative assertion: ownership, exact identity/money/context, revision/conflict or relevant safe input.>
- <Relevant race, cancellation, expiry, stale/failure, uncertainty or restart assertion.>
- <Required UI loading/empty/error/stale/accessibility/platform behavior, or reason outside this task’s scope.>
- <Applicable checks and actual evidence pass; no required behavior left as a TODO.>

**Verification/evidence:**

| Check | Actual/planned runner or procedure | Safe target, data and clock/fault conditions | Independent assertion | Evidence scope | Initial result |
|---|---|---|---|---|---|
| <Check ID/subject> | <Existing runner inspected, or required runner task; no guessed command> | <Environment/guards/resources> | <Precise expected observation> | <Deterministic / real SQL-queue / built web / native component / physical / LIVE / OPS> | NOT RUN |

**Evidence record:** <Planned Evidence/P<NN>/<actual-task-id>_<subject>.md; conform to the evidence policy when available>. Record actual revision/diff, contract/config/build identity, tools/environment, date/procedure/assertions/results and limits. This planned path is not a passed record.

**Documentation updates:** D32 actual bindings; owning task; PROGRESS counts/state; HANDOFF; relevant blocker/decision and owning specification changes. Commit these with the task's implementation/tests under GIT_WORKFLOW.md, with the exact task ID in subject and Task trailer. Record actual outcomes; a failed commit keeps completion pending.

**Execution notes:** Not started; no evidence or partial result recorded. Replace with actual progress, check outcomes and remaining conditions during execution.

<!-- Repeat the atomic task block with distinct real IDs. Remove this comment. -->

### Separate gated validation task, when required

<Replace this instructional block with another full atomic task block and a distinct approved ID. Do not leave it outside the defined task count.>

Define positive LIVE/device/OPS acceptance separately when its prerequisites differ from fixture implementation. Name the verified implementation predecessor plus source rights/profile/context/cadence, actual provider/destination, signed hardware/distribution, independent backup/keys/reconciliation or target/authorization prerequisites as applicable. State the bounded procedure, observable positive result and evidence class.

Missing positive prerequisites leave this task open/BLOCKED during execution; its successful fixture predecessor retains its own valid DONE result. A negative inventory/no-go report cannot close a positive capability check. Preserve all included phase/release obligations.

### Sprint acceptance and closeout

<For each sprint, define its required assertions and a real acceptance task when the work package calls for one. Use the full atomic block above, valid dependencies and a counted unique ID.>

Require all assigned task acceptance and sprint checks, resolve introduced defects and reconcile records. Record remaining external/release conditions without relabeling them PASS. Do not require unrelated release gates for a narrowly scoped sprint or waive gates explicitly required by its scope.

<!-- Repeat sprint sections and task blocks, then renumber narrative sections. -->

## 5. Dependency index and progress derivation

| Actual task/group | Required predecessor/capability | Additional effect/resource dependency | Unblocked independent scope |
|---|---|---|---|
| <Defined task IDs> | <Defined IDs or reviewed existing capability> | <Applicable Q/gate/actual blocker> | <Precisely separate work> |

The task blocks are authoritative; this index must agree with them. Check cross-phase task IDs exist and detect cycles. Identify existing capability evidence explicitly rather than substituting another phase’s label for acceptance.

| Sprint | Defined | NOT STARTED | IN PROGRESS | BLOCKED | DONE | Sprint checks |
|---|---:|---:|---:|---:|---:|---|
| P<NN>-S<SS> | <Count> | <Count> | 0 | 0 | 0 | NOT RUN |
| Total | <N> | <N> | 0 | 0 | 0 | NOT RUN |

Initial accepted progress is 0/<N>. Count each actual task once; checked iff DONE. Sprint DONE requires its tasks and sprint checks; phase DONE additionally requires phase closeout/exit acceptance. A named dependency can make a partially accepted unit BLOCKED; retain accepted subtasks. Counts alone never prove a gate PASS.

## 6. Requirement and verification traceability

| Requirement / journey | Defined task(s) | Required assertion or T28/AS procedure | Evidence scope | Initial outcome / later actual evidence |
|---|---|---|---|---|
| <Existing FR/NFR/BR/UJ/AS IDs> | <Actual task IDs> | <Independent required assertion> | <Appropriate class> | Planned; NOT RUN; no executed evidence |

Bind actual existing check/test/procedure and evidence references in D32 during execution; planned paths and this mapping are not acceptance. Preserve many-to-many coverage and each independent assertion. Record approved optional deferrals separately from core totals.

## 7. Applicable phase and release gates

| Gate / exit | Applicable obligation in this phase | Required task/check/evidence | Initial result | Remaining downstream qualification |
|---|---|---|---|---|
| <Applicable G31/AS or phase exit subject> | <Exact scope> | <Defined task and evidence class> | NOT RUN | <Separate later task/gate, or none once fully satisfied> |

Use only gates applicable to this phase; do not imply every phase alone must pass all release scenarios. Full release still requires all included G31-01–09/AS-001–015 outcomes. Record owners during execution and validate evidence applicability after rights/profile/config/device/revision changes.

A fixture check cannot close a live gate; a build cannot close physical-device acceptance; provider acceptance/connection tests cannot close qualifying Telegram receipt; a checksum/same-host copy cannot close independent usable restore. Insufficient historical data must stay honest, not be manufactured to pass signal readiness.

## 8. Phase closeout and handoff

<Define a counted atomic final closeout task in the appropriate sprint using the full task block. Reference it here; do not create an unnumbered duplicate task.>

**Closeout task:** <Existing defined task ID>.  
**Phase exit assertions:** <All required capabilities, checks, schema/API/client compatibility and applicable positive live/device/OPS results>.  
**Current phase state:** NOT STARTED; exit verification NOT RUN.

Before phase DONE:

1. Confirm every required task/sprint and applicable exit has accepted evidence at the actual revision/context.
2. Review contracts, individual requirement assertions and D32 bindings; resolve introduced failures and assess unrelated failures/limits.
3. Check distinct deterministic/database/browser/native/physical/LIVE/OPS evidence and current scope validity.
4. Reconcile owning task checkboxes, sprint/phase state, PROGRESS, decisions/blockers and HANDOFF; verify task commit coverage and record technical acceptance with Git integration pending.
5. Follow [GIT_WORKFLOW.md](GIT_WORKFLOW.md): synchronize local main into the phase branch if needed, rerun affected gates, then perform the authorized local --no-ff merge into main. Verify the result and commit documentation-only merge SHA/final DONE/count/handoff records on main. Retain the phase branch.
6. Identify the next ready work within assigned scope, named unmet dependencies and safe effect/target state. The next assigned phase uses a new phase branch from updated main. No automatic remote push/PR merge, deployment, paid fallback, unassigned phase implementation or unrelated notification.

If a required exit is unresolved, retain the appropriate actual state and named reason. Honest preview/pilot/candidate labels do not waive full-release acceptance or automatically close a phase with mandatory open tasks. Do not continue another unassigned phase merely because a next task is listed.

## 9. Evidence, remaining limits and initial handoff

Use AGENT_PROTOCOL/D28 and Evidence/README.md when available. Required records cannot be guessed; search moved files and record missing prerequisites. Retain bounded redacted outputs only: no passwords, OTPs, tokens, credential headers/cookies, private destinations/message bodies, signing keys or production backup contents. Respect source fixture/retention rights.

| Handoff field | Initial record |
|---|---|
| Active task / owner | None / unassigned |
| Branch/worktree/revision | Create phase/<NN>-<phase-slug> from verified local main during assigned execution; record actual base/task/merge SHAs |
| Accepted tasks | 0/<N> |
| Checks and evidence | NOT RUN; no executed record |
| Dependencies / limits | <Known applicable Q/actual blocker conditions; no invented failures> |
| Effects | No effects performed by plan authoring; actual runtime gates not observed |
| Next candidate | <Actual earliest dependency-ready candidate, with entry conditions; not yet claimed> |

At creation every task remains unchecked/NOT STARTED. This phase plan performs no application implementation or provider/device/deployment/recovery verification.
````

## 4. Review the completed plan before use

Validate the instantiated file, rather than the placeholders in this skeleton:

1. Every placeholder/comment is replaced or removed. Filename, phase ID/title and sprint work packages agree with the approved master; changed scope has a real DEC reference.
2. Every actual task ID is unique, correctly numbered and has one matching unchecked bold task checkbox at the initial baseline. Existing accepted records are preserved during revisions rather than reset.
3. Task counts equal sprint and phase totals. The dependency index agrees with task definitions; predecessors exist, capabilities/evidence are explicit and no dependency cycle is introduced.
4. Every task names goal/scope, exact readings, relevant IDs, expected modules/consumers, steps, observable acceptance, applicable safe checks/evidence and record updates. Contract gaps are explicitly resolved before dependent tasks.
5. Verification runners are real inspected interfaces or defined runner work, with independent assertions and environment guards. An absent command is NOT RUN with a dependency; no empty-success or optional-script shortcut hides it.
6. Fixture implementation and positive external/device/OPS qualification are separated where justified, with no mandatory outcome lost. Appropriate negative, boundary/race, failure and UI states are covered according to the task’s actual scope.
7. Included requirements and applicable phase/AS/G31 exits have full task/assertion coverage. Optional roadmap features and unexecuted qualification are not treated as accepted core work.
8. Links resolve to actual files; planned output paths remain labeled planned. Secrets/source-rights restrictions and preserved unrelated work are respected.
9. Final closeout is a real counted task where required, not an invented extra denominator or a substitute for per-task checks. The handoff states current ownership, limits, evidence, effects and next work truthfully.

Document-only validation does not complete an implementation task. This template’s creation leaves the project baseline at 0/423 accepted tasks; existing phase/control records remain unchanged. Evidence/README.md remains separately unauthored, and this template does not resolve that evidence-policy gap.
