# Implementation Handoff

> Snapshot date: 2026-11-01 (Asia/Calcutta)
> Session owner: Codex
> Active task: None; P03-S03-T006 BLOCKED on Q-008; partial checkpoint
> Accepted: P00 15/22; P01 21/21; P02 4/22; P03 21/30; overall 61/423
> Checkout: D:/price-traker, phase/03-authentication-and-app-shell; reviewed parent 0ee8437897bfeb29cecfc7009fe687c86910e18c; fixed entry1f7690c75e3f0cc1d66ac447a366872758a40d08

Current: P03 21/30 accepted; overall61/423. P03-S03-T006 has a tested partial auth cleanup/expiry/quarantine implementation, with context-proof retention unresolved. Phase remains open and unmerged; complete account web journeys are still pending.

## Historical foundation acceptance — 2026-10-10

Phase 01 completed its three sprints and ten foundation gates. [Phase plan](Phase_01_Foundation_and_Tooling.md), [integrated checks](Evidence/P01/P01-S03-T006_Foundation_Gate.md), [closeout](Evidence/P01/P01-S03-T007_Records_Closeout.md) and [progress](PROGRESS.md) own acceptance. No commit, push, deployment, publication, paid fallback, provider outreach, real notification or physical installation occurred.

## Implemented foundation

The pnpm workspace contains React/Vite and Expo Router inert shells, portable Zod contracts and injected client transport, server-only role configuration/database/migrations/queue/outbox, and separate emitted API/worker process roots. Package exports are explicit ESM plus declarations. Test support separates portable fixtures from Node-only provisioning and egress helpers; no production package imports it. Design tokens/components remain P02. Global scalars/envelopes follow D25/D26; OpenAPI common schemas add no consumer endpoints.

Pinned Windows Node 24.21.0, pnpm 12.10.1, TypeScript 6.0.3; React 19.2.3, Vite 8.3.4, Expo 57.0.27, React Native 0.86.3; Fastify 5.12.5/Zod 4.6.5; PostgreSQL 18.6, Drizzle 0.45.4/Kit 0.31.11, pg 8.23.1, pg-boss 12.37.1. All direct pins and transitive resolution are in manifests/lockfile; [resolution record](Evidence/P01/P01-S01-T002_Toolchain_Matrix.md) documents official compatibility. DEC-022–026 record portable provider, compatible peers, corrected counts and narrow vendor declaration exceptions. Maintained source remains strict and deliberate source-error rejection is tested.

## Local setup and owned resources

Follow the [root guide](../../README.md): pinned wrapper, frozen install, separate Chromium download, build, Metro export, static checks, unit/integration/native/browser tests, failure-integrity and records checks. `verify:foundation` aggregates prepared checks without installing/building/migrating implicitly. `verify:environment` needs protected role configuration and refuses missing input. No feature-owned seed profile exists; `db:seed:development` returns nonzero rather than an empty success.

Portable tools/cluster/run metadata remain outside Git under `%LOCALAPPDATA%/PriceTracker/P01/`. The dedicated 127.0.0.1:55432 SCRAM cluster has 32 slots, no service and an independently verified cluster identity. It is reusable task-owned tooling, not an application database; it was independently verified and stopped after acceptance. Test databases/roles were individually marked, verified and cleaned; protected cleanup receipts remain. Ignored `.local/fresh-*` contains the isolated source/install/build verification snapshot and no copied protected credentials. Existing global Node/pnpm/Java/SDK installations are unchanged.

Protected role config/credentials and release-manifest revision are validated before constructing resources. Only the implemented local `test`/`p01-test` namespace can construct a database/queue; port, database/run, role and credential identity must agree. Runtime connection verification additionally requires actual PG18, cluster ID, independent database marker and privilege checks. No NODE_ENV selection or development/production fallback exists. Pools are capped at two per application role; conservative total including queue/provisioning/admin reserve is 13, below 29 ordinary slots.

Application migration owner alone applies reviewed `app` history; queue_migrator owns `pgboss` schema version 45. API/worker have restricted DML and no startup migration/schema push. There are four application migrations: foundation infrastructure, exact19-column outbox, P03 auth persistence and the hardened crypto-selection reader. The22 auth/core tables are implemented; no future catalog tables, queue FK or production test work kind is added. Applied-file hash changes and wrong/cross-run cleanup refuse.

Outbox insertion uses the caller transaction and durable deduplication. Claims use database time, bounded SKIP LOCKED leases/generations and conditional completion. Lost publication acknowledgement remains uncertain until equivalent retained broker data reconciles it. Runtime broker migration/installation, scheduling, supervision, listeners and instance maintenance are explicitly disabled. Production worker registers no absent domain handler; inert handlers/scratch records belong only to tests.

## Verification and truthful readiness

Fresh frozen/offline install, strict static checks, emitted imports, Node/Vite/Metro consumers and Expo compatibility were exercised. Unit, real PG18 integration, native render and built Chromium shell suites have nonempty discovery. Deliberate failures propagate through every test interface and source compilers; unexpected provider egress is denied. See integrated evidence for counts, artifact identity, commands and rerun limitations. P00's 54 offline guards and five reviewed prototype files remain preserved.

API `/internal/live` and `/internal/ready` are private loopback management probes with exact bounded bodies/no-store; missing future controls keep ready false. Worker probe challenges the current process/instance, verifies resources and loop freshness, and refuses stale/crashed records. Normal production composition remains not-ready because core validators/domain capabilities do not exist yet. Collection, Telegram send/receive, auth mail, rendering and private access stay disabled. Web uses `/api/v1`; native uses the nonoperational HTTPS `.invalid` origin and sends no startup request.

Metro export/Jest are not signed installation or physical-device evidence. Java 8/API 32–34 remain unverified for SDK 57's native build requirements. Authentication, ownership/domain semantics, product collection/alerts, parity, capacity and integrated recovery remain later-phase acceptance. AS-001–015 and G31-01–09 are unverified for integrated release.

## Pending P00 prerequisites

The user supplied resource details as “not available” and selected procedure preparation with exact-target confirmation before live actions. Existing server/domain ownership remains confirmed; access/capacity is unknown. [Blockers](BLOCKERS_AND_OPEN_QUESTIONS.md) retain BLK-002–006 OPEN and BLK-001 RESOLVED.

| Task | Exact prerequisite to resume |
|---|---|
| P00-S03-T002 | First independently permitted source entitlement/required uses, exact purchase unit/INR context and confirmed bounded route |
| P00-S03-T003 | Distinct qualifying second source for that unit/context and confirmed target, then accepted equivalent samples |
| P00-S03-T004 | Existing authorized sender, protected route credentials/current limits and controlled inbox; confirm message/target then actual receipt |
| P00-S03-T005 | Existing bot/protected token and proven owner-controlled private chat; confirm message/target, keep paid sending off, then actual receipt |
| P00-S03-T006 | Actual phone/model/OS, compatible pinned native tools and protected signing continuity; confirm physical target then inert signed install/launch/update |
| P00-S03-T007 | Existing independent destination/capacity and recoverable keys; confirm synthetic object/cleanup then encrypted round trip |
| P00-S04-T004 | All preceding P00 tasks accepted, including those six positive checks |

Amazon/Flipkart/Myntra/Nutrabay remain candidates; no source pair or exact purchase unit is approved. No HTML/renderer/private fallback is inferred. Prior [selection](Evidence/P00/P00-S02-T006_Candidate_Selection.md) and [readiness](Evidence/P00/P00-S04-T001_Cadence_And_Readiness_Report.md) remain valid within their dated assessment scope. Phase 01 does not resolve these live prerequisites.

## Historical next action — 2026-10-10

When the next phase is assigned, inspect Git and preserve this uncommitted work, read startup controls and **P02-S01-T001 — Establish the component execution baseline**, then inventory implemented shells/exports against D08/D21/D22/D23/D24 before adding visual values/components. Its P01-S01-T004/T005/T006 dependencies are accepted. No P02 task was started in this assignment. P03 mail-dependent work remains governed by BLK-003; source, Telegram, signed-device and deployment/recovery phases retain their independent prerequisites.

## Git workflow adoption — 2026-10-10

The user's new mandatory [Git workflow](GIT_WORKFLOW.md) is committed and locally merged. Policy commit: c7a4dc06b0c26d66cbdea1b541ef1f4d34060f77; verified two-parent main merge: 2e29fa43240f07377939d8507a70f1739a693bce; retained source branch: chore/phase-git-workflow. Current checkout is main at that merge. Seven explicit policy paths were committed, including only the DEC-027 addition from the mixed decision log. All prior implementation files/records and earlier decision additions remain preserved; no bulk application commit, remote push, deployment or fabricated historical task commit occurred. The clean temporary main worktree was verified and removed.

Standing policy: create phase/<NN>-<phase-slug> from verified local main; commit each accepted task with its exact task ID and evidence before proceeding; merge every fully verified phase locally with --no-ff; commit its integration records and use a new branch for each next assigned phase. Routine local actions require no repeated approval; remote/provider actions remain separate.

This policy-only change adds zero tasks. P00 15/22, P01 21/21 and overall 36/423 remain historical technical acceptance. Their pre-policy mixed implementation is still uncommitted and not yet a committed foundation in main; the policy merge does not integrate that application work. Before starting a dependent new phase, perform an assigned reviewed legacy recovery/checkpoint, preserve provenance and record honest logical commits rather than inventing past task snapshots. Then P02-S01-T001 can begin on its new phase branch from the recovered main base. Existing P00 live prerequisites remain open.

Verification: policy links/branch names, staged diff/whitespace, unchanged 423-task inventory, prior-file preservation and actual merge parents/tree checked. The policy's merge tree exactly equals its reviewed source tree; no functional application check is affected by this documentation-only change. The phase-aware records audit is rerun after these append-only control updates.

## Foundation recovery reconciliation — 2026-10-10

During the authorized recovery, local commit `441e29b1b7a30824c6dbe713e30c233bd908bdf1` appeared on main with all 189 legacy paths. Codex did not create that commit. Its working-source identity matches the accepted P01 identity `d5ef05575c57301d820e76a24a047ab57a4952588844c60e46eb43bfbf5208fa`; the original source and evidence are preserved. The clean checkout and records audit passed. Preserve the existing snapshot rather than fabricate historical task commits or rewrite it. Earlier statements that the foundation is uncommitted are historical and superseded by this reconciliation.

The recovery chore branch only reconciles records. P01's 21 accepted tasks and ten gates remain attributable to their unchanged technical evidence; their implementation is now in committed local main. P00 stays 15/22 BLOCKED. Next: create phase/02-design-system-and-shared-components from verified main, record its base, and execute P02-S01-T001. No remote action, provider effect or deployment occurred.

## Historical P02 execution — 2026-10-10

Branch/worktree: `phase/02-design-system-and-shared-components`, `D:\price-traker`; entry/main base: `a78c609aa320282b795c80c1e110d661661e293c`; reviewed parent: `347bdffca6ae3a3ad224b801af6d347813a497e0`. Last recorded task: P02-S01-T005 BLOCKED; its partial checkpoint carries the task trailer and linked evidence. Accepted P02: 4/22; overall 40/423. Active: none. P02 is not merged into main.

Accepted task commits: T001 `7ce5d26` (records correction `0378729`), T002 `102d6db`, T003 `d002e77` (read-only build/typecheck drift enforcement `347bdff`), T004 `0ca58ea`. P00/P01 source preservation and recovery remain recorded above; no historical task commits were fabricated.

Verification: token/generator unit cases and exact D21 extraction/contrast passed; web controller tests and four built Chromium checks passed under enforcing CSP, with actual 320px both-theme captures. Native rendered tests 7/7, Expo dependency check, real Android Metro export, mobile lint and full workspace strict typecheck passed. Actual import graphs: 123 web /1359 Metro sources. Generated drift refuses build/typecheck; formatting and semantic lock review passed. Server/model/queue code remains unchanged; existing P01 database evidence was reused.

Exact next action: when the user is ready, resume T005's bounded Android resource/acceleration preflight and task-owned runtime inspection under [BLK-007](BLOCKERS_AND_OPEN_QUESTIONS.md). The user explicitly chose to leave runtime verification pending. No image download, AVD creation, emulator startup or device install occurred. Verify both themes/chrome/safe areas/large text on the actual created emulator, then accept/commit T005 before T006 galleries and T007. No other P02 task currently has accepted prerequisites. Do not weaken dependencies or merge the incomplete phase.

The user selected a local emulator and will perform guided Narrator/TalkBack review. Those manual outcomes must be recorded before their gates can pass. Preserve P00 live blockers. No provider effect, physical install, push or deployment is authorized by these local checks.

## Website-first policy alignment — 2026-10-10

Branch chore/web-first-execution-policy from a78c609aa320282b795c80c1e110d661661e293c. The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.

Next: verify/commit/local-merge this policy, reconcile existing phase/02-design-system-and-shared-components, retain P02 entry a78c609, then execute P02-S01-T006 web gallery followed by T007 web gate. Preserve b96a1f1 native checkpoint. No Android startup or download. Full browser matrix remains required and pending.

Policy integration verified: source 472ccd81ba6de31e614963a6788d55a5deb08316; two-parent local merge e7eeca502dcf77a7793fb866861ac3024f9d8abb. Merge tree equals reviewed source tree. No task acceptance changed. Resume P02 and reconcile scoped context before T006.



## Current website-first execution — 2026-11-01

P03-S03-T006 BLOCKED on Q-008. Current auth cleanup, bounded expiry, real default-worker crash/restart recovery and isolated restore-quarantine checks are implemented; [primary evidence](Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md) records exact outcomes and limitations. P03 21/30, overall61/423. Branch phase/03-authentication-and-app-shell, fixed entry1f7690c75e3f0cc1d66ac447a366872758a40d08; reviewed parent0ee8437897bfeb29cecfc7009fe687c86910e18c. Tested partial checkpoint00ad5b6605ca76a0c99ac2db606c659e416412e9 contains28 explicit paths and the exact Task trailer. Working tree was clean immediately afterward. No phase or website milestone merge is justified.

Exact next action: obtain Q-008’s explicit erased-context tombstone versus early-family-purge decision, synchronize D25/D30, append a forward migration and actual expiry/restore tests; rerun affected checks, accept/commit T006, then T007. Do not modify committed0008 later; use forward history. Existing phase branches/work and all423 tasks remain preserved. No emulator, push, deployment, live mail or notification. Narrator and Android runtime remain explicitly deferred.

Owned test runs, child workers, listeners and pools were closed/guardedly cleaned; reusable local cluster is stopped. Static/boundary checks,326 unit tests, owning real-PG scenarios and production build/artifact exclusion pass within the primary record’s exact scope. The final rebuilt-worker/quarantine pair passes2/2. No actual browser manual review, real mail or independent recovery is inferred. P04/P05 baseline documents were inspected for future independent progression; no task or new phase branch was claimed, and no unavailable main integration was assumed.
