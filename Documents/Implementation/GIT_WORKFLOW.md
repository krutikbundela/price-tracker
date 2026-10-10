# Git Workflow — Phase Branches, Task Commits and Local Integration

> Adopted: 2026-10-10 (Asia/Calcutta)
> Authority: the user's explicit request for a new branch per phase, a commit per completed task and a merge into main after each completed phase
> Applies to: all assigned phase implementation and resumed work; preserves pre-policy history

This is the detailed procedure required by [AGENTS.md](../../AGENTS.md) section 9.1, [agent protocol](AGENT_PROTOCOL.md) and [development standards](../27_Development_and_Agent_Coding_Standards.md). Phase/domain acceptance still governs what is complete. This workflow adds no implementation task or release capability to the 423-task baseline.

## 1. Standing authorization and branch selection

Assigned implementation includes routine local branch creation, task commits, synchronization with local main and verified local phase merges. Perform these without repeated permission requests. A later explicit user restriction takes precedence. Remote fetch/push, remote PR actions, deployment/publication, paid services, real notifications and destructive/history-rewriting operations are not granted by this policy.

Inspect `git status`, the index, local branches, current revision and worktree ownership before changing anything. Preserve unrelated staged/unstaged/untracked work. Never reset, clean, stash, overwrite or commit somebody else's work to obtain a clean checkout. Use a suitable isolated worktree when the assigned phase needs separation; this does not authorize parallel agents. If the target main worktree is dirty or owned by another active writer, finish safe preparation and record the concrete integration blocker rather than forcing the switch or discarding changes.

Use `phase/<NN>-<phase-slug>`, with the two-digit phase number and lowercase approved phase filename converted from underscores to hyphens, omitting `Phase_<NN>_` and `.md`. Example: `Phase_02_Design_System_and_Shared_Components.md` becomes `phase/02-design-system-and-shared-components`. Record its local main base SHA and worktree in HANDOFF. Do not automatically pull or assume origin/main is current.

Before the first phase task, create its branch from current verified local main. Resume an existing unmerged branch only after checking its phase ownership and recorded base; never reset/recreate it. Never reuse a completed phase branch for a new phase. Explicitly reopened work for an already merged phase uses a new `phase/<NN>-<phase-slug>-followup-<NN>` branch from current main, with the smallest unused positive two-digit followup number. Standalone maintenance outside a phase uses `chore/<short-purpose>` and does not invent a phase/task ID.

## 2. One accepted task, one task commit

Keep one active task. Implement and verify it before starting another task. Update its evidence, owning specifications, D32, task checkbox/state, PROGRESS and HANDOFF as one reviewed task change. Stage explicit files or reviewed hunks and inspect `git diff --cached --check`, staged names and the staged diff. Exclude unrelated changes, credentials, dependencies, builds and private artifacts.

Create at least one distinct commit for every newly completed task; do not defer all task commits until sprint/phase closeout or combine several accepted tasks into one commit. Example subject: `feat(p02): P02-S01-T002 implement shared design tokens`. The body includes `Task: P02-S01-T002`, actual verification outcomes and its evidence path. Use an appropriate Conventional Commit type. A task's final accepted implementation and record updates must be committed before reporting DONE or moving to the next task.

The staged task record may carry the intended DONE state after checks pass so code and records enter the same commit. Completion remains provisional until the commit succeeds. If it fails, leave/restore that task IN PROGRESS, record the reason and fix it without losing work. Never bypass hooks, configure a fabricated Git identity, create an empty task commit or claim an uncreated revision. If identity/signing/hooks prevent committing, record the exact prerequisite.

Evidence identifies its reviewed parent/staged change and exact task ID before commit; the `Task:` trailer and evidence path bind the resulting commit. Record the actual SHA in the next handoff/closeout update. Do not amend or create an endless extra commit merely to embed a commit's own SHA inside itself. Additional real fixes or interrupted-work checkpoints may have more commits with that task reference; they do not create extra accepted tasks. Blocked/partial checkpoint commits are allowed when useful but must say BLOCKED/IN PROGRESS and do not count as task completion.

## 3. Required phase integration

1. Verify every required task and sprint, all phase exit gates, records and task-commit coverage. Preserve capability blockers; never waive a live requirement to permit a merge. While integration is pending, record technical acceptance separately and keep phase integration pending; do not report the whole phase closed.
2. Finish the phase closeout task commit, with verified technical results and integration pending. The assigned phase worktree/index must be clean. Inspect current local main. If it advanced, merge local main into the phase branch with a normal merge, resolve only understood conflicts, recompute shared progress from actual task records, and rerun affected checks. Do not use blanket ours/theirs or rebase/squash away task commits. Stop for a material contract/ownership conflict that cannot be safely resolved.
3. Review the complete phase diff against current main, task IDs/commit coverage, secrets, migrations and evidence. Reuse valid checks and rerun affected integrated gates; no required failure or unrun check may be hidden.
4. In the clean, available main worktree, run `git merge --no-ff <phase-branch>` with subject `merge(pNN): complete <phase-slug>`. Preserve the source phase branch and all task commits. Ordinary local merge conflicts within owned scope may be resolved and verified; a failed merge remains pending, not complete. Never delete/reset a branch or unrelated work to finish it.
5. Inspect the actual merge parents/tree and run the applicable final records/integration checks. If the merged tree differs from the verified phase tree, rerun affected functional checks. Record task/base/merge SHAs, final task/sprint/phase counts and exact next action in the owning phase, PROGRESS and HANDOFF. Commit these documentation-only integration updates on main as `chore(pNN): record verified phase integration`; this exception allows recording the merge SHA without changing its own history. Resolve record-check failures before claiming closure.
6. Only after merge verification and that record commit are complete, report the phase DONE and integrated. Keep the source branch. For the next separately assigned phase, create a new phase branch from this updated local main. Do not automatically push, create/merge a remote PR, deploy or begin unassigned work.

Standalone non-phase maintenance follows the same preserve/review/local-commit/verified-local-merge discipline on its chore branch, with checks appropriate to the change rather than unrelated application gates. No phase task count is earned.

## 4. Adoption and interruption

The already accepted P00/P01 work predates this policy and currently includes mixed uncommitted changes. Its existing evidence and counts remain historical technical acceptance. This policy request does not by itself bundle, commit or merge that backlog. Before branching a dependent new phase, perform an assigned recovery/checkpoint of that foundation so its committed main base actually contains the required code. Review provenance, split attributable logical phase changes where possible, and describe any recovery snapshot honestly. Never pretend 21 past task snapshots existed, backdate commits, rewrite existing history or silently drop uncommitted files.

After an interruption, inspect the real branch, HEAD, index, task commits and merge state before retrying. If a commit/merge already succeeded, record it instead of repeating it. If integration failed verification, preserve history, record the failed checks and repair through normal owned commits; do not reset main. Task technical evidence is not invalidated solely by a Git-record issue, but a phase must not be reported fully closed until its required integration is resolved.

Handoff records phase/task state, branch/worktree, base/last-task/merge revisions where available, verification results, dirty-work ownership, Git integration blockers and the exact next action. Policy-only maintenance commits remain distinct from pre-policy implementation recovery.

## 5. Approved website-first implementation milestones

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.

Commit partial scopes honestly with the original Task trailer and pending obligations. Milestone messages use merge(pNN): integrate website implementation milestone; they never say complete phase. Verify merged parents/tree and scoped gate, record actual revisions on main in a documentation-only commit, retain the phase branch. Subsequent phases start from updated main; resume the retained open phase branch after merging main back. Full phase completion keeps section 3 unchanged. This exception adds no accepted tasks.
