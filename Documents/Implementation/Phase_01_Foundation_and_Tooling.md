# Phase 01 — Foundation and Tooling

Recovery integration note — 2026-10-10: existing local main commit `441e29b1b7a30824c6dbe713e30c233bd908bdf1` contains the pre-policy application foundation. All 189 recovered paths and the accepted source fingerprint were verified; unchanged technical evidence is reused. This historical snapshot is preserved, not represented as 21 task commits. The new per-task policy applies to newly executed P02 work. No P00 live blocker is resolved.

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/Implementation/Phase_01_Foundation_and_Tooling.md`  
> Phase: P01  
> Status: DONE
> Plan: three sprints, 21 atomic tasks; accepted tasks 21/21.
> Verification: PASS — P01-G01–G10; local Windows foundation scope, 2026-10-10. Live integrations, signed distribution and deployment remain unverified.

## 1. Goal and implementation boundary

Create a reproducible TypeScript workspace for the React web client, React Native client, Node API and Node worker. Establish strict package boundaries, explicit configuration, isolated PostgreSQL, reviewed migration and queue ownership, transactional outbox plumbing, portable contracts, injected client transports and meaningful verification commands.

The result is a foundation for later phases. It does not implement account lifecycle, catalog features, store adapters, scheduling policy, price history, buying signals, product alerts, signed release distribution or production operations. Create feature schemas and endpoints incrementally in their owning phases. Do not generate every file in the repository tree or every table in D25 simply to make this phase appear complete.

The original authoring turn executed no tasks. The later explicit Phase 01 implementation assignment is now completed; dated execution states and evidence below establish its scope.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Instructions, reading order, document availability |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master implementation plan](00_Master_Implementation_Plan.md) | Execution protocol, sprint scope, progress and completion rules |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md) | Resource/access evidence, unresolved prerequisites and downstream handoff |
| [01_Project_Overview.md](../01_Project_Overview.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md) | Product outcome and release boundaries |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md) | Selected dependency families, package identities, layout and allowed imports |
| [05_Database_Design.md](../05_Database_Design.md), [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) | Database architecture and exact persisted contracts |
| [06_API_Design.md](../06_API_Design.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) | Consumer protocol, schemas, scalar types and errors |
| [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Client/server responsibility and backend process boundaries |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Secrets, owner isolation and safe effects |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) | Code, scripts, deterministic tests, database isolation and evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Role/target identity, probes, migration privileges and traceability |

References such as D25 mean the numbered document under `Documents/`. Paths below are expected implementation outputs, not claims that those files exist. D25/D26 and domain specifications retain authority over exact contracts. The attached Saar foundation/design-system plans supply neither this project's stack nor accepted work.

## 2. Entry prerequisites and scope decisions

### 2.1 Required before execution

- The user assigns implementation of P01 or an identified task. A filename request remains documentation authoring.
- Required execution control files are available and read according to AGENTS/protocol: `PROGRESS.md`, `HANDOFF.md`, `BLOCKERS_AND_OPEN_QUESTIONS.md` and `DECISIONS_LOG.md`. Search for moved files and record actual missing prerequisites; do not invent their contents or silently skip them.
- Inspect repository status, existing implementation and unrelated changes. Record the working location and authorized action scope. Apply applicable directory instructions.
- Review the P00 resource/contract inventory and downstream handoff where available. In particular, inspect P00-S01-T001, P00-S01-T003, P00-S01-T005 and P00-S04-T003 outcomes relevant to local development. If the complete handoff is unavailable, identify the reviewed subset and establish the exact local prerequisites needed by this phase.
- Local resources can support the requested tools. PostgreSQL verification needs a dedicated test cluster and run-owned databases; it cannot use the existing production database as a substitute.
- Relevant contracts are consistent enough for the assigned task. Material conflicts or incompatible stable dependency families require a recorded decision and specification synchronization before dependent implementation.

P01 does **not** require P00 to be wholly DONE, two live stores, an actual SMTP route, a Telegram destination, signed Android feasibility or independent backup storage before ordinary scaffolding begins. Those blockers remain visible and bind their dependent phases. Missing local database/native tool resources can block affected P01 tasks; continue independent authorized work without lowering their acceptance criteria.

### 2.2 Selected baseline

Use strict TypeScript/pnpm; Node 24; Fastify 5/Zod 4/OpenAPI 3.1.1; PostgreSQL 18/Drizzle/node-postgres/pg-boss; React 19.2/Vite for web; the D03-selected Expo 57-compatible React Native/React combination for native. Follow D03 for styling, query/form libraries and test tools. No Redis or Python backend is introduced.

These are document selections, not a fresh claim about available releases. During P01-S01-T002, check current official compatibility documentation, resolve exact stable patches and verify the combination. Pin the runtime, package manager, dependencies and applicable images. If the selected family cannot be installed compatibly, record the conflict and synchronize D03/D24 as appropriate; do not silently substitute a different stack or force broken peer dependencies.

Existing server/domain resources do not authorize deployment. Work on local or explicitly assigned isolated targets. No mandatory hosted CI, cloud builder, paid mail service, proxy, managed database, monitoring subscription or trial-dependent fallback is allowed.

### 2.3 Effects and capability claims

All retailer collection, Telegram receive/send, auth mail, browser rendering and private-access enablement remain false in P01 runtime examples. Test fakes use explicit test composition and cannot be selected by production configuration. No module import starts an external effect.

Candidate stores remain unverified/disabled unless separate current P00 evidence establishes their capabilities. Fixture extraction, a successful SQL transaction or a green probe cannot enable them. The foundation does not satisfy AS-014, AS-015 or the complete MVP gates.

## 3. Sprint register and execution conventions

| Sprint | Master-plan work package | Tasks | Current status |
|---|---|---:|---|
| P01-S01 | Workspace, compatible pins, exports and import boundaries | 6 | DONE |
| P01-S02 | Configuration, startup, isolated database, migrations, durable queue/outbox | 8 | DONE |
| P01-S03 | Shared contracts, client transports, checks and guarded fixtures | 7 | DONE |
| Total | Foundation and tooling | 21 | 21 accepted; verification PASS |

Each task began NOT STARTED and retains one checkbox reflecting its current execution state. Keep one task active per agent. Task acceptance requires implementation, applicable verification and execution records to agree. A failed or unavailable required check leaves its task open. Do not inherit completed reference-project checkboxes.

**Sprint grouping is not a strict execution barrier.** P01-S03-T001 defines shared contracts and can run after P01-S01-T004, before backend bootstrap tasks that consume it. This explicit early dependency avoids duplicated temporary types. No task depends on a later sprint's closeout.

Every task also updates its execution evidence, phase checkbox/status, PROGRESS, HANDOFF and relevant D32 bindings. Update blocker/decision records and owning specifications when necessary. Dated execution records below now reflect the authorized implementation. Evidence paths in this file are relative to `Documents/Implementation/`; task evidence follows `Evidence/P01/<task-id>_<subject>.md` and the eventual evidence policy.

Expected paths guide implementation and investigation. Search for existing equivalents before adding code. Branch/worktree and commit behavior follow the protocol and existing authorization; this phase does not independently authorize push, merge, publish, notifications or deployment.

## 4. Sprint P01-S01 — Workspace and package foundations

### P01-S01-T001 — Establish the foundation execution baseline

- [x] **P01-S01-T001** — Confirm authority, prerequisites and the scope of foundation work.

**Depends on:** phase entry prerequisites; no predecessor task.  
**Read:** AGENTS; protocol; master §6.2; P00 relevant resource/handoff evidence; D03/D04/D31/D32.  
**Expected files:** `Evidence/P01/P01-S01-T001_Execution_Baseline.md`; execution control records.

**Steps:** inspect the repository and relevant existing code/configuration. Record which prerequisites are verified, unavailable or unresolved. Identify development platforms, available resources, current changes, one active task and external-effect exclusions. Distinguish a planning selection from an installed version or measured resource.

**Acceptance:** implementation can start from an attributable baseline. Missing control files/contracts or local resources have named blockers. Provider/mail/device/storage blockers do not become unsupported blanket dependencies on all foundation work.

**Verification/evidence:** record actual document availability and Git status/diff where Git exists, local resource evidence and next ready task. No application build or provider request is required for this inventory task.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T001_Execution_Baseline.md)

### P01-S01-T002 — Resolve and freeze the compatible toolchain

- [x] **P01-S01-T002** — Verify selected dependency families and exact stable versions.

**Depends on:** P01-S01-T001.  
**Read:** D03 compatibility/pinning; D24 native prerequisites; D27 §§3–7; D28 §3; D29 artifact standards.  
**Expected files:** dependency/version decision evidence; `.node-version`, root/package manifests and the lockfile as established by the following tasks; owning-spec updates where a real conflict requires them.

**Steps:** check official runtime/framework/Expo/ORM/queue/test-tool documentation at execution time. Resolve the native package family as a unit, Fastify plugins/type provider with Zod, ORM/migration-tool pair and pg-boss queue lifecycle. Record supported development platforms and native prerequisites. Freeze exact pnpm/Node patches and compatible dependency versions; use pinned tools rather than floating executable downloads.

**Acceptance:** a version matrix identifies the selected exact versions, compatibility sources/check date and how they will be verified. No beta/canary or forced peer workaround is introduced without an explicit decision. Locks/manifests are finalized and exercised under T003–T006; this task alone does not claim a successful workspace build.

**Verification/evidence:** safe version commands, compatibility review and the resolution result. Report unavailable registry/network access as a blocker, not proof of compatibility. Do not print credential-bearing registry settings.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T002_Toolchain_Matrix.md)

### P01-S01-T003 — Implement root workspace and compiler/tool settings

- [x] **P01-S01-T003** — Establish one reproducible pnpm workspace and strict tooling.

**Depends on:** P01-S01-T002.  
**Read:** D04 §§2–3/12/14; D27 §§3–7/11; D28 §4.  
**Expected files:** `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, ESLint/Prettier configuration, `.editorconfig`, `.gitignore`, `.dockerignore`, `.node-version`; root setup guide where applicable.

**Steps:** include `apps/*` and `packages/*`, pin the package manager and use `workspace:*` edges. Enable strict checks including documented optional/indexed-value guards. Define Node, web, native and test overrides appropriate to their resolvers. Exclude secrets, local credentials, build caches, generated binaries and private artifacts from Git/container contexts. Establish formatting/lint/typecheck interfaces over maintained content without rewriting unrelated documentation.

**Acceptance:** deterministic frozen-lockfile installation succeeds; compiler settings do not conceal errors through broad exclusions or unjustified suppressions. One application migration history is planned. Root README and `Documents/README.md` retain their separate purposes. No production credentials, feature stubs or effectful install scripts are introduced.

**Verification/evidence:** clean isolated install from the committed lockfile, actual tool versions, focused compiler/lint/format checks and reviewed diff. Record any approved dependency build scripts and native/platform limitations.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T003_Workspace_Tooling.md)

### P01-S01-T004 — Establish inert shared-package identities and exports

- [x] **P01-S01-T004** — Create the documented packages with explicit public entry points.

**Depends on:** P01-S01-T003.  
**Read:** D04 §§3/7/9/12/14; D27 import/composition rules; D07 state boundaries.  
**Expected files:** manifests, compiler/build configurations and minimal supported entry points in `packages/contracts`, `packages/api-client`, `packages/design-tokens`, `packages/server`, `packages/test-support`.

**Steps:** use D04 package names and dependency edges. Separate portable and explicitly Node-only test-support exports. Emit actual ESM/declarations for shared Node-consumed packages. Expose only implemented public subpaths; keep internal database/domain code private. Establish pure composition interfaces needed by subsequent tasks without prebuilding unrelated feature modules.

**Acceptance:** importing a leaf package performs no socket access, environment-secret reads, timer registration, database startup, queue initialization or provider traffic. Portable packages contain no Node/database/React dependencies where prohibited. No wildcard export reveals server internals or unimplemented APIs. Design-token implementation remains P02.

**Verification/evidence:** emitted-export resolution tests and import-side-effect checks. Negative fixtures demonstrate rejected undeclared edges and server exposure; final graph enforcement is T006. Record the implemented export surface, including intentional absent feature subpaths.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T004_Package_Exports.md)

### P01-S01-T005 — Bootstrap web and native client entry points

- [x] **P01-S01-T005** — Establish buildable client shells without invented product behavior.

**Depends on:** P01-S01-T004.  
**Read:** D04 §§4–5; D07; D23 bootstrap/routing; D24 project/build boundaries; D27 client standards.  
**Expected files:** `apps/web` Vite/React setup; `apps/mobile` Expo/Metro setup; public configuration examples; minimal application entry screens.

**Steps:** create minimal accessible inert shells using the selected platform conventions and public configuration. Resolve shared package exports through each actual bundler. Wire only initialization needed for later query/form/navigation work. Display a clear foundation state rather than sample tracking, prices, login success or unsupported-store capability claims.

**Acceptance:** web production build and native JavaScript bundle resolution work from the lockfile. Neither client imports server, database, filesystem, worker or Node-only test support, including transitively. Secret files/private variables cannot enter either bundle. No hosted native build, live API login or paid distribution dependency is introduced.

**Verification/evidence:** actual web build, Expo compatibility diagnostics and deterministic Metro bundle/export check using the pinned toolchain. Inspect bundle dependency surfaces for server/fixture leakage. Native JS resolution does not establish signed Android compilation, installation, SecureStore or device acceptance; unavailable required native bundling leaves this task blocked.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T005_Client_Shells.md)

### P01-S01-T006 — Enforce the import graph and emitted build resolution

- [x] **P01-S01-T006** — Make package-boundary violations and broken runtime exports fail checks.

**Depends on:** P01-S01-T004, P01-S01-T005.  
**Read:** D04 §§3/12/14; D27 §§3–7/11; D28 §§3–4.  
**Expected files:** `scripts/verify-boundaries.ts`, ESLint restrictions, graph/build scripts and boundary test fixtures.

**Steps:** examine imports/re-exports, manifests and explicit exports for direct/transitive violations. Reject cross-package `src/` access, undeclared workspace dependencies and unbounded dynamic imports. Check emitted Node ESM resolution rather than trusting compiler aliases. Define root build order for implemented shared packages, API/worker and web; mobile bundle verification remains separately identified.

**Acceptance:** correct imports pass; injected representative invalid edges fail with actionable diagnostics. Client production builds exclude test/seed/provider/server modules. Application-local aliases resolve consistently in compiler/bundler/tests. Root build adds newly implemented API/worker entries when T007/T008 in S02 land and never migrates, signs or sends.

**Verification/evidence:** positive/negative boundary tests, emitted Node import smoke checks, actual client bundler checks and graph-order review. Do not use a text-only grep as the sole transitive graph verification.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S01-T006_Import_Boundaries.md)

## 5. Sprint P01-S02 — Runtime and persistence foundations

### P01-S02-T001 — Validate role, target and public configuration

- [x] **P01-S02-T001** — Make incomplete, contradictory or unsafe configuration fail closed.

**Depends on:** P01-S01-T004, P01-S03-T001.  
**Read:** D20 secret/effect separation; D25 global types; D29 §§3/7–8/11; D27 composition standards.  
**Expected files:** server configuration types/loaders, API/worker role schemas, `infra/env` examples, `scripts/verify-environment.ts` and guard tests.

**Steps:** implement D29 variable spellings, role/environment enums, immutable deployment identity, release/config revision checks and protected credential-file loading. Validate config file structure, target identity, bounds and role-specific requirements before constructing services. Pass validated objects into libraries. Only intentionally public web/native values reach bundles. Default every external effect/private-access flag false.

**Acceptance:** missing/unknown/duplicate/contradictory fields, wrong role/target, invalid booleans, unreadable required files and public-secret exposure fail safely. `NODE_ENV` does not select a database. API/worker receive no migrator credentials; migrators receive no provider keys. Disabled transports require no provider credentials. Required included crypto purposes never get a plaintext fallback.

**Verification/evidence:** positive and negative config tests, role/target mismatch tests and redaction assertions using synthetic secret sentinels. Environment verification reports safe validation results without dumping resolved secrets or making provider calls.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T001_Role_Configuration.md)

### P01-S02-T002 — Provision guarded isolated PostgreSQL test resources

- [x] **P01-S02-T002** — Establish a real PostgreSQL 18 harness with verifiable run ownership.

**Depends on:** P01-S02-T001.  
**Read:** D28 §§5–6; D29 §§3/11; D04 tests/infrastructure layout.  
**Expected files:** Node-only test database helpers, local test Compose configuration, run metadata and provision/cleanup guard tests.

**Steps:** provision an allowlisted dedicated test cluster with restricted provisioner/runtime roles. Require explicit test mode, run ID, run-owned database name and matching provisioning record/marker. Validate actual connection identity before migration, seed or cleanup. Default suites to serial isolated runs; deliberate races use multiple connections inside one run. Allow only named test services and deny retailer/mail/Telegram egress.

**Acceptance:** missing test target never falls back to development/production. Names alone do not establish safety. Credentials cannot touch production or another run's queues/database. Cleanup closes owned processes/pools and removes only verified run-owned resources. Test metadata does not add entities to the production model.

**Verification/evidence:** real provisioning/connection/cleanup round trip; wrong environment, identity, marker, role and absent-config negatives; one run cannot clean another. Record exact PostgreSQL version and isolated topology. SQLite/memory databases cannot satisfy this task.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T002_Isolated_PostgreSQL.md)

### P01-S02-T003 — Establish reviewed application migration plumbing

- [x] **P01-S02-T003** — Separate explicit migration execution from runtime startup.

**Depends on:** P01-S02-T002.  
**Read:** D04 §7/12; D05 migration strategy; D25 §§2/19/21/23; D27 database standards; D29 §§11–12/15.  
**Expected files:** Drizzle configuration, `packages/server/migrations/`, `packages/server/src/database/migrations/migrate.ts`, root `db:migrate` interface and target-guard tests.

**Steps:** establish one application history under schema `app`, reviewed generated SQL/metadata and a serialized target-validated runner. Create only infrastructure necessary for the current phase; add the exact outbox schema in T006. Use explicit application-migrator privileges and guarded target input. Track the applied history and reject changed already-applied migrations. Queue storage has a separate lifecycle owner.

**Acceptance:** fresh isolated target migration and repeat execution behave correctly; concurrency cannot race schema changes. API/worker startup cannot run DDL or schema pushes. No feature tables, test-only production tables, queue-internal foreign keys or duplicate histories are introduced. Rollback/recovery preconditions are documented without claiming arbitrary migrations are reversible.

**Verification/evidence:** real PostgreSQL fresh/repeat migration, wrong-target refusal, applied-artifact integrity and serialized-run checks. Runtime-role DDL attempts fail. Inspect emitted SQL, types/grants and migration diff; do not claim production migration rehearsal.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T003_Application_Migrations.md)

### P01-S02-T004 — Establish explicit connection and transaction boundaries

- [x] **P01-S02-T004** — Implement bounded pools and a usable real transaction interface.

**Depends on:** P01-S02-T003.  
**Read:** D05; D25 §§2/20/23; D27 database/service boundaries; D29 §11; D28 §§5–6.  
**Expected files:** server database connection/transaction modules, constructors and integration tests; configuration resource evidence.

**Steps:** inject role-scoped connection settings and explicit transaction handles. Configure finite pool/acquisition/query budgets and safe shutdown. Verify bigint, bytea, JSON and millisecond UTC mappings using the pinned driver/ORM. Count application and queue pools/listeners plus administrative/migration reserve against the actual test/local connection budget.

**Acceptance:** rollback hides uncommitted work; separate connections see committed facts. Big integers never silently coerce to floating-point numbers. Resource ownership is explicit and import remains inert. Routes will consume services rather than receive raw SQL/table definitions. No generic CRUD layer bypasses future owner/lifecycle checks.

**Verification/evidence:** real multi-connection commit/rollback and mapping cases, acquisition/query timeout and cleanup behavior. Harness-owned scratch relations outside application models can exercise primitives. Record measured local limits, not an invented production capacity.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T004_Connections_Transactions.md)

### P01-S02-T005 — Provision and run restricted durable queue infrastructure

- [x] **P01-S02-T005** — Verify pg-boss lifecycle, durability and runtime privileges.

**Depends on:** P01-S02-T004.  
**Read:** D15 queue ownership/retry boundaries; D25 §23; D27 database/jobs; D29 §11; D28 worker integration.  
**Expected files:** server job queue constructors, explicit queue lifecycle procedure, worker integration harness and compatibility evidence.

**Steps:** provision the pinned pg-boss schema and needed queues through the distinct queue-migrator role. Disable runtime schema installation/upgrades and privilege-requiring maintenance unless an explicit reviewed owner performs it. Verify the exact release's documented controls/privileges. Exercise one run-owned inert queue and test consumer with actual PostgreSQL, bounded retries and lifecycle cleanup.

**Acceptance:** restricted runtime works without superuser/schema ownership/general DDL. Wrong queue schema/version fails compatibility rather than silently creating parallel storage. Committed work survives consumer restart. Queue ack/retry behavior is measured; it is not represented as exactly-once domain or provider delivery. Test queues/handlers are unavailable in production composition.

**Verification/evidence:** actual send/claim/finish, restart persistence, bounded retry, wrong-schema/version and denied-DDL cases. Record queue/schema version, role grants, maintenance owner and pool counts. Scheduling/admission policy remains P06.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T005_Durable_Queue.md)

### P01-S02-T006 — Implement transactional outbox primitives

- [x] **P01-S02-T006** — Persist domain work intent atomically and bridge it safely to the queue.

**Depends on:** P01-S02-T005, P01-S03-T001.  
**Read:** D25 §§2/4/17.1/20–23; D15 outbox/claims/retry; D09 data flow; D28 durable-effect tests.  
**Expected files:** exact `outbox_events` Drizzle schema/migration, transaction-bound write and bounded dispatcher modules, real integration tests.

**Steps:** expand D25 ID/M/CL macros, exact columns/enums/nullability/checks/indexes and OutboxV1 validation. Implement deduplicated insert using the caller's transaction, bounded due claims with generation/lease predicates, queue handoff and conditional completion. Persist only bounded durable references. Prevent stale claims from changing successor state. Queue acknowledgements may be uncertain; durable domain consumers must later provide idempotency independently of queue retention.

**Acceptance:** domain write and outbox insert commit or roll back together. Unique deduplication survives races. Claims do not overlap improperly; stale generations cannot finalize newer claims. Interrupted publish can be reconciled without marking an unacknowledged intent successfully dispatched. No external call occurs inside SQL and no FK targets pg-boss internals.

**Verification/evidence:** real commit/rollback, duplicate race, competing claims, lease expiry/stale completion and crash after queue publication before outbox completion. Use run-owned harness records and an injected inert test consumer; retain documented work-kind/payload values rather than adding a production `test` kind. Test records do not grant actual resolve/collect/delivery authority. The production composition registers no unavailable domain handler and cannot dispatch arbitrary phantom record IDs. Full collection/delivery race suites remain their owning phases.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T006_Transactional_Outbox.md)

### P01-S02-T007 — Bootstrap the API and restricted operational probes

- [x] **P01-S02-T007** — Create a testable Fastify composition root without worker startup.

**Depends on:** P01-S02-T001, P01-S02-T004, P01-S03-T001.  
**Read:** D04 §6; D26 §§2–3/12; D27 composition/security; D28 API injection; D29 §13.  
**Expected files:** `apps/api` entry/config/build-app/probe modules, common protocol handling and injection tests.

**Steps:** separate build-app construction from listen/startup. Inject validated dependencies and a clock. Establish the D26 common consumer JSON/error handling without registering future feature endpoints. Implement D29 management-only `GET /internal/live` and `GET /internal/ready`; they use their documented small operational JSON bodies, not consumer envelopes. Bind only explicit assigned local/private interfaces.

**Acceptance:** import/build does not listen or start workers. Consumer protocol failures are sanitized and no-store. Probes expose no private details, perform no provider traffic and never migrate or create jobs. Missing required core schemas/controls/grants and draining state cause not-ready. A minimal restricted scaffold is not reported as account/catalog readiness. No fake auth bypass, `/health` replacement contract or publicly proxied management path is introduced.

**Verification/evidence:** Fastify injection for implemented error/probe paths, unsafe configuration/refused startup, missing-core readiness and bounded shutdown. Confirm exact probe statuses/headers and actual Node emitted startup. Production Caddy/firewall exposure acceptance remains P12/P13.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T007_API_Probes.md)

### P01-S02-T008 — Bootstrap the worker and bounded shutdown

- [x] **P01-S02-T008** — Construct worker resources explicitly with truthful readiness and no provider effects.

**Depends on:** P01-S02-T005, P01-S02-T006, P01-S02-T007.  
**Read:** D04 §8; D15 process/claim lifecycle; D29 §§7/11/13; D28 worker fault tests.  
**Expected files:** `apps/worker` entry/config/startup/shutdown/local probe, server job composition and process integration tests.

**Steps:** construct validated pools/queue and explicitly registered implemented loops. Keep collection, Telegram receive/send, auth mail and rendering disabled. Use injected inert handlers only in the run-owned integration harness. Implement current-instance local probe, finite drain and closure. On termination stop new admission and preserve authoritative lease/claim semantics; do not add a second generic retry layer.

**Acceptance:** API and worker remain separate process roots. Runtime cannot initialize schemas or enable missing domain handlers. Worker probe cannot pass from an old healthy file/PID; missing compatibility or required included control storage is not-ready. Start/restart cannot synthesize an effect enablement. Required auth/delivery controls are introduced by their phases before those loops are registered.

**Verification/evidence:** launch/track only run-owned processes; start, drain, terminate, restart and crash tests with real queue/outbox. Assert no retailer/mail/Telegram calls, no orphan pools/listeners and stale-instance probe refusal. Document any core readiness still deliberately unavailable pending later schemas; do not weaken the probe to obtain a green scaffold.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S02-T008_Worker_Lifecycle.md)

## 6. Sprint P01-S03 — Contracts, transports and verification

### P01-S03-T001 — Implement shared scalars, envelopes and safe errors

- [x] **P01-S03-T001** — Give all consumers one portable executable protocol foundation.

**Depends on:** P01-S01-T004.  
**Read:** D25 §§2/4; D26 §§2/11–12; D04 §9; D27 contract/type standards.  
**Expected files:** contracts scalar/envelope/error modules, explicit exports, contract tests and initial OpenAPI/schema compatibility evidence.

**Steps:** implement exact runtime validators/types for implemented global wire aliases, metadata, success/failure/page structures and documented error codes. Enforce required nullable response fields and optional request semantics. Money/revisions/sequence-like quantities use exact canonical strings; backend arithmetic stays exact. Internal OutboxV1 validation belongs to server persistence code, not a newly exposed consumer DTO. Do not duplicate all future endpoint schemas now.

**Acceptance:** UUID/calendar/bigint/byte/string boundaries reject invalid values; unknown object keys are rejected where specified. Null differs from zero/missing. Transport errors differ from a valid D26 failure envelope. Schemas/types resolve in emitted Node, Vite and Metro. Operational probes remain the separate D29 contract. OpenAPI includes only implemented documented consumer operations; no scaffold-only public diagnostic endpoint is invented.

**Verification/evidence:** independent positive/negative scalar fixtures including leading zeros, exponents, signed overflow, excessive bytes, invalid dates, null/omitted fields and unknown keys. Verify generated schema representation preserves string semantics and field requirements. Run early after S01-T004 when downstream startup requires these exports; final consumer build evidence is collected in S03-T006.

**Execution state (2026-10-08):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T001_Shared_Contracts.md)

### P01-S03-T002 — Implement injected typed client transport foundations

- [x] **P01-S03-T002** — Share HTTP decoding without sharing platform credentials or UI state.

**Depends on:** P01-S03-T001, P01-S01-T005.  
**Read:** D07; D26 §§2/3/5/11; D23/D24 transport boundaries; D04 §9; D27 client standards.  
**Expected files:** `packages/api-client` transport/error exports; thin web/native transport factories; deterministic transport tests.

**Steps:** inject fetch/base configuration and platform credential hooks. Validate received DTOs; distinguish HTTP API failure, malformed protocol and network/abort/unknown outcome. Preserve empty 204 bodies. Define reusable request primitives without exposing future endpoint functions. Browser credentials/native authorization stay in platform composition; no global token singleton or platform storage import enters api-client.

**Acceptance:** library imports neither React/TanStack hooks nor browser globals/SecureStore/server. No bearer material is written to localStorage, logs or persistent query caches. Aborting a mutation is not reported as rollback. No automatic mutation/credential-renewal retry is added without the operation-specific D26 policy. Authentication renewal, account-context fences and query coordination remain P03/P10/P11.

**Verification/evidence:** fake transport cases for success/failure/204, non-JSON, schema mismatch, cancellation, timeout and response loss. Confirm no mutation reissue on uncertain outcome and no credential leakage. Actual browser-cookie/native OS credential acceptance is explicitly deferred.

**Execution state (2026-10-09):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T002_Client_Transport.md)

### P01-S03-T003 — Establish executable layer-specific test interfaces

- [x] **P01-S03-T003** — Wire real test runners and isolation into the documented commands.

**Depends on:** P01-S02-T008, P01-S03-T002, P01-S01-T006.  
**Read:** D27 §11; D28 §§3–6/18–20; D04 §§10–12; D29 test configuration.  
**Expected files:** Vitest/API-injection configs, Jest/Expo/native setup, Playwright foundation setup, test-support exports, root script dispatch and run cleanup.

**Steps:** organize portable/server/web tests, real PostgreSQL/queue integration and native component tests separately. Add a built-web foundation smoke workflow on a test-owned origin with no live providers; it proves only the inert shell and transport/error boundary. Pin runner dependencies. Validate discovery so omitted files, empty suites, skipped packages and unexpected network cannot produce apparent success.

**Acceptance:** `test:unit`, `test:integration`, `test:mobile` and `test:web-e2e` execute meaningful implemented-scope checks and propagate nonzero failures. The database suite uses actual migrations/committed facts. Native test discovery stays outside router screen directories. Production builds exclude test controls and fixtures. Ordinary tests require no paid/provider/device route.

**Verification/evidence:** actual passing foundation suites plus deliberately failing test/invalid target/network-leak cases showing failure propagation. Record counts, exact exercised scope, test origin and browser engine. A shell smoke is not an authenticated journey; Jest is not a signed-device build.

**Execution state (2026-10-10):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T003_Test_Interfaces.md)

### P01-S03-T004 — Establish synthetic fixture and seed guards

- [x] **P01-S03-T004** — Make development data attributable and incapable of entering production.

**Depends on:** P01-S02-T002, P01-S03-T003.  
**Read:** D28 §§5/7; D27 seed standards; D25 schema boundaries; D29 target guards.  
**Expected files:** portable/Node test-support factories, minimal fixture manifests, development seed guard/dispatcher and negative tests.

**Steps:** create only foundation fixtures needed by current checks, with deterministic IDs/time, synthetic provenance, case purpose and independent expected values. Keep Node loading separate from portable data. Establish explicit development-target/run guards for future seed profiles. Until a feature-owned schema/profile exists, the seed interface must refuse with an explicit nonzero unavailable-profile result; it must not report an empty successful seed.

**Acceptance:** production/staging/recovery, unknown targets, missing identity and unsupported profiles are rejected before mutation. No production default account/password, real address/chat, enabled candidate integration, fabricated observation or fake provider acceptance is seeded. Test scratch records remain harness-owned outside production models. Feature seeds arrive with P03/P04 and later schema ownership.

**Verification/evidence:** sentinel fixtures and target/profile refusal tests, deterministic factory tests and bundle exclusion checks. `db:seed:development` guard tests passing do not establish a successful application seed; record that positive feature seed execution is deferred rather than marking it performed.

**Execution state (2026-10-10):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T004_Fixtures_Seed_Guards.md)

### P01-S03-T005 — Aggregate reproducible checks and developer setup

- [x] **P01-S03-T005** — Make the foundation repeatable by the next implementing agent.

**Depends on:** P01-S03-T003, P01-S03-T004.  
**Read:** D27 §§10–12; D28 commands/evidence; D29 local/configuration boundaries; protocol handoff.  
**Expected files:** root script aggregation, root developer README, guarded local setup instructions and existing CI integration where applicable.

**Steps:** document exact installation, configuration, isolated database/queue provisioning, verification and owned-resource cleanup. Aggregate implemented graph checks; keep formatting mutations separate from checks. Use the existing CI facility if one is already selected/available, with test-only secrets and no provider/deploy events. Local commands are the baseline and require no hosted service. Define expected absent feature interfaces explicitly.

**Acceptance:** documented commands work from a clean isolated checkout/workspace. No `--if-present`, empty-success script, hidden network-dependent live test or manual secret dump is used as a verification substitute. Installation/build/check scripts never run migrations, seeds, signing, deployments or notifications implicitly.

**Verification/evidence:** perform the documented clean setup and required command sequence, reviewing actual exit codes and scope. Validate failure propagation through aggregate commands. Record development-platform coverage and native SDK availability without claiming all operating systems.

**Execution state (2026-10-10):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T005_Developer_Setup.md)

### P01-S03-T006 — Verify cross-consumer compatibility and failure boundaries

- [x] **P01-S03-T006** — Run the integrated foundation verification gate.

**Depends on:** P01-S03-T005.  
**Read:** phase §§8–10; D25/D26 compatibility; D28 relevant foundation layers; D29 startup/target/probe standards.  
**Expected files:** `Evidence/P01/P01-S03-T006_Foundation_Gate.md`, redacted test/build records and compatibility inventory.

**Steps:** assemble still-valid evidence and rerun affected checks after integration. Exercise shared exports through Node API/worker, web production build and native bundle. Recheck protected configuration, no-effects defaults, actual runtime grants, isolation, migration integrity, queue restart and outbox races. Inspect production/client artifacts for fixture/server/secret leakage.

**Acceptance:** gates P01-G01 through P01-G09 in §8 have attributable passing results within their declared scope. P01-G10 is the subsequent records/closeout audit under S03-T007. Required missing native bundling/PostgreSQL checks remain blockers. Do not mark complete by passing only portable unit tests or replacing real database cases with mocks.

**Verification/evidence:** exact commands/procedures, environment/version/target identity, outcomes and limitations. Reference existing valid records instead of duplicating expensive suites without cause. Build success does not close future authentication, scheduling, provider, device or recovery acceptance.

**Execution state (2026-10-10):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T006_Foundation_Gate.md)

### P01-S03-T007 — Reconcile progress and prepare downstream handoff

- [x] **P01-S03-T007** — Close the phase only when all foundation acceptance is supported.

**Depends on:** P01-S03-T006 and all other 19 P01 tasks accepted.  
**Read:** protocol completion/handoff; master §6.2–6.4; D31/D32; phase exit gates.  
**Expected files:** phase progress/closeout evidence, PROGRESS, HANDOFF, blockers/decisions and D32 task-to-check bindings.

**Steps:** audit all 21 task IDs, checkboxes, evidence and counters. Record installed versions/export surfaces, schema/queue lifecycle, runtime readiness scope, effects disabled, local commands and next ready work. Carry forward P00 source/mail/device/storage blockers unchanged unless new independently accepted evidence resolves them. Link exact P01 task evidence to relevant D32 requirements.

**Acceptance:** records agree and no required foundation check remains failed/NOT RUN. P02 and independent P03 work have concrete prerequisites; dependent live resources remain gated. If any task cannot pass, keep closeout/phase open and name the blocker. No production rollout or MVP support claim is made.

**Verification/evidence:** bidirectional task/evidence/traceability audit and reviewed final diff. Commit only under existing authorized workflow; otherwise record diff/worktree identity without inventing a commit hash. Leave the exact next task/action in HANDOFF.

**Execution state (2026-10-10):** DONE; owner Codex. [Evidence](Evidence/P01/P01-S03-T007_Records_Closeout.md)

## 7. Dependency and responsibility map

| Foundation output | Earliest ready prerequisite | Downstream responsibility |
|---|---|---|
| Workspace/package roots | S01-T001–T004 | All applications and later phases |
| Portable contracts | S03-T001 after S01-T004 | Configuration/API/client foundations; feature DTOs added by owners |
| Client shells/export enforcement | S01-T005–T006 | P02 design system; P10 web; P11 mobile |
| Protected role configuration | S02-T001 | Every server/migrator/worker composition |
| Isolated database and migration runner | S02-T002–T004 | P03 accounts and feature-owned schema increments |
| Durable queue/outbox primitives | S02-T005–T006 | P04/P06/P09 domain intents, scheduling and delivery |
| API/worker lifecycle | S02-T007–T008 | Feature registration without side effects on import |
| Injected client transport | S03-T002 | P03 auth; P10/P11 query/context coordination |
| Layered tests/fixtures/checks | S03-T003–T006 | Required verification during every later task |

The table is a summary; each task's dependency list controls execution. An agent may select the next ready task within assigned scope while another prerequisite is blocked. Do not treat partial sprint work as an accepted phase. No delegation is authorized merely because dependencies could be parallelized.

## 8. Required verification gate

All ten gates passed on 2026-10-10; see the integrated gate and closeout evidence. Gates apply to the implemented foundation, with missing future feature acceptance explicitly deferred to its owning phase.

| Gate | Required proof | Principal tasks | Current result |
|---|---|---|---|
| P01-G01 Reproducibility | Exact stable pins; frozen-lockfile install; documented local setup | S01-T002–T003, S03-T005 | PASS |
| P01-G02 Boundaries | Direct/transitive graph positives/negatives; explicit emitted exports; no server/test/secret client exposure | S01-T004–T006, S03-T006 | PASS |
| P01-G03 Configuration | Role/target identity and protected-file validation; public/private separation; false effect defaults | S02-T001, S03-T006 | PASS |
| P01-G04 Database isolation | Actual PG18 dedicated cluster/run marker/role identity; guarded provision/migrate/cleanup negatives | S02-T002–T004 | PASS |
| P01-G05 Migration ownership | Reviewed app history, integrity/concurrency checks; runtime denied DDL; distinct queue lifecycle | S02-T003, S02-T005 | PASS |
| P01-G06 Durable work | Restricted pg-boss persistence/restart; real transaction/outbox dedup/claim/crash/stale generation cases | S02-T004–T006 | PASS |
| P01-G07 Lifecycle | Inert imports, separate process roots, exact private probes, false readiness on missing requirements, bounded drain | S02-T007–T008 | PASS |
| P01-G08 Contracts/transports | Exact scalar/null/envelope validation; actual Node/Vite/Metro consumers; malformed/204/uncertain-response tests | S03-T001–T002, S03-T006 | PASS |
| P01-G09 Check integrity | Meaningful discovered suites; nonzero failure propagation; ordinary test egress denied; safe fixtures/seed refusals | S03-T003–T005 | PASS |
| P01-G10 Records | Every task/checkbox/count/evidence/traceability/handoff agrees | S03-T007 | PASS |

### 8.1 Documented command interfaces

Implement relevant D27 interfaces with real scope. Native bundle and queue-provisioning arguments are defined from the pinned tools and guarded target schemas during execution; this document does not invent a production command line.

| Interface | P01 meaning |
|---|---|
| `pnpm install --frozen-lockfile` | Install exactly reviewed lockfile dependencies |
| `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck` | Check maintained included Node/web/native/shared/test files |
| `pnpm run verify:boundaries` | Verify imports/manifests/exports, including transitive client restrictions |
| `pnpm run verify:environment` | Validate an explicitly selected role/target without secret output |
| `pnpm run check:static` | D27 aggregate static checks; no data/deployment effects |
| `pnpm run build` | Implemented shared/Node/web builds in dependency order; no migration or native signing |
| `pnpm run test:unit` | Implemented portable/server/web/component/API-injection scope |
| `pnpm run test:integration` | Guarded isolated real PostgreSQL/queue/outbox scope |
| `pnpm run test:mobile` | Native component/controller foundation tests; no device claim |
| `pnpm run test:web-e2e` | Built inert web foundation on a test-owned origin; no full catalog journey claim |
| `pnpm run db:migrate` | Explicit guarded application migration of the assigned isolated target |
| `pnpm run db:seed:development` | Guarded dispatcher; rejects until an approved feature seed profile exists |

`pnpm run format` is a deliberate formatting mutation, separate from the gate. Review its diff. Never pass an absent check via an empty command, `--if-present` or skipped suite. Required unavailable checks are BLOCKED/NOT RUN with reasons. A seed refusal is the expected guard outcome, not a successful positive seed. Signing, deployment, backup/restore and controlled live validation remain separately authorized procedures.

## 9. Data, effects and readiness boundaries

### 9.1 Infrastructure implemented now

Implement application schema/migration ownership, connection/transaction primitives, exact outbox storage and pg-boss lifecycle separately. Test-run identity can live in harness metadata or database comments. Harness scratch records do not become production entities. Domain work kinds/JSON remain D25 values; fake aggregate references used by an inert test consumer never authorize product collection or notifications.

Feature tables require their own complete D25 fields, constraints, ownership relationships and tests when introduced. Do not create dummy users, targets or deliveries to avoid a dependency. Do not remove future foreign keys or claim complete DM acceptance because the outbox migration passes.

### 9.2 Readiness means safe admission of configured work

Liveness establishes a running local process. Readiness checks actual role/configuration, schema/grants/queue compatibility and required included controls. It does not create jobs, migrate storage, query retailers or send a message. Missing required auth/control tables must remain not-ready for any role work that depends on them.

A restricted foundation can have a working local lifecycle with private access and all providers disabled. Evidence must name that scope. It cannot be presented as a production-ready account/catalog system. Future features extend readiness requirements before their handlers become available. Provider outages later appear as truthful capability degradation rather than a reason to restart every API endlessly.

### 9.3 Deferred acceptance

- P02 owns exact design tokens, components and visual/accessibility acceptance; P01 shells do not close those tasks.
- P03 owns verified restricted email/password accounts, sessions/OTP, browser/native credential security and required crypto/control schemas. P01 does not add unauthenticated private routes.
- P04–P07 own catalog/matching, safe source access, adapters and scheduling admission. A generic queue/outbox test does not pass all T28-JOB or SSRF cases.
- P08/P09 own history readiness, exact buying formulas, rule episodes and provider delivery authorization. No synthetic history or harmless connection test becomes a price alert.
- P10/P11 own full web/native behavior and signed Android product-app parity. Metro/Jest results do not establish physical-device or same-key upgrade acceptance.
- P12/P13 own integrated security, operational readiness, deployment and independent backup/security-reconciled recovery. Local volumes and process restart are not AS-015 evidence.

## 10. Evidence, traceability and progress

Each execution record identifies task ID, objective, source/spec versions, actual implemented files, environment/toolchain, safe target/run identity, commands/procedures, exit outcomes, failure cases, limitations and next action. Record Git commit when authorized and present; otherwise use a meaningful reviewed diff/worktree reference. Never include credentials, connection strings, tokens, raw personal records or private provider payloads.

Bind actual accepted checks to D32 during implementation. The following mapping identifies contributing foundation scope, not completed requirements:

| D32 requirement area | Foundation contribution | Continuing acceptance |
|---|---|---|
| NFR-001 Zero required new spending | Local/pinned tooling and no mandatory hosted dependency | P00 resource proof and later live/release cost gates |
| NFR-006 Exact values | S03-T001 scalar validation and S02-T004 database mappings | Domain price/history/formula cases in owning phases |
| NFR-011 Integration boundaries | S01-T006 graph enforcement; separate server/worker composition | Store adapters and deterministic extraction later |
| NFR-012 Safe environments/effects | S02 configuration/isolation/migration guards; S03 fixture/check isolation | Feature dispatch and operational recovery fences |
| NFR-014 Compatibility | Emitted exports, shared schemas and reviewed migration lifecycle | Actual account/catalog contracts and installed mobile upgrades |
| NFR-015 Traceability | Task evidence and S03-T007 reconciliation | Bidirectional audits throughout implementation |

D28 API scalar/protocol cases are exercised only for included global contracts and implemented handling. Keep authentication/ownership, source safety, scheduling and delivery tests assigned to their actual phases. Passing a foundation gate does not imply every linked NFR, DM, DEP, AS or G31 criterion has passed.

### Execution snapshot — 2026-10-10

| Record | Current value |
|---|---|
| P01 phase | DONE |
| P01-S01 | DONE; 6/6 accepted |
| P01-S02 | DONE; 8/8 accepted |
| P01-S03 | DONE; 7/7 accepted |
| Tasks | 21/21 DONE |
| Gates | 10/10 PASS in the declared local foundation scope |
| Actual evidence | 21 task records under Evidence/P01; integrated G01–G09 and records G10 |
| Next execution task | P02-S01-T001 when the next phase is assigned; no further phase executed here |

Accepted-task progress is `DONE tasks / 21 × 100`; partial or blocked work does not enter the numerator. Do not derive task progress from the master plan's sprint count. Consolidated status belongs in PROGRESS; this phase owns its task definitions and checkboxes. Missing implementation control/evidence files remain planned references until separately authored or legitimately introduced under the execution protocol.

## 11. Exit and downstream handoff

P01 is DONE only when all 21 tasks meet acceptance, the ten applicable foundation gates pass and execution records agree. Reuse valid evidence; rerun affected checks after changes/failures or unresolved concerns. A blocked required foundation task prevents a DONE phase, even when independent next-phase work can start.

The handoff must include exact installed versions and compatibility decisions; supported public package exports/import graph; local setup/check commands; role/config/target schema; migration and queue lifecycle owners; test-run guards; runtime grants/resource limits; readiness scope; outbox failure semantics; fixture/seed restrictions; actual verification evidence; unresolved P00 dependencies; and the next ready task in the assigned downstream phase.

Expected outcome: a reproducible, effect-disabled foundation that later agents can extend through documented contracts and meaningful isolated checks. No retailer support, account lifecycle, optimal buying time, Telegram receipt, signed product app or production recovery is established by this phase alone.
