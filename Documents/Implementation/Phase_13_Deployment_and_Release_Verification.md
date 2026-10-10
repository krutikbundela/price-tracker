# Phase 13 — Deployment and Release Verification

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_13_Deployment_and_Release_Verification.md`  
> Phase: P13  
> Status: NOT STARTED  
> Plan: four sprints, 40 atomic tasks; accepted tasks 0/40.  
> Target deployment, live capabilities, browser/device, operational recovery and final release checks: NOT RUN.

## 1. Goal and authority

Deploy the identified, qualified shared backend and web application to the user's existing server/domain; distribute the signed Android artifact through the approved existing route. Verify actual installed identity, privacy/security, compatible migrations, durable work and source/provider capabilities. Complete a controlled real shopping loop, including equivalent observations from two independently permitted stores and receipt of a qualifying Telegram price alert, with honest history/freshness and closed-client behavior.

Conclude with an evidence-backed release classification and operator/user handoff. A full v1.0 release requires every included requirement, AS-001–AS-015 and G31-01–09. If a required resource or capability is unavailable, report a named preview/limited/blocked state without quietly replacing the requirement or marking this phase complete.

This request authors this plan only. It deploys nothing, changes no DNS/firewall/database/account/key, publishes no APK, buys no service, collects no price and sends no message. All tasks begin NOT STARTED and runtime checks NOT RUN. A phase filename is not authorization to execute its future production operations.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md), [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.14 | Scope, reading order, task/evidence and four release work packages |
| [01_Project_Overview.md](../01_Project_Overview.md), [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | User goal, included requirements and AS-001–015 |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Selected existing-host stack and repository/runtime boundaries |
| [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](../11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md), [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md) | Current no-spending permissions, profiles/cadence, guarded acquisition and durable work |
| [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Equivalent identity, exact values/source age, real history and alert/Telegram boundaries |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Mail/proof/ownership, keys, egress, incident containment and safe recovery |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) §§21–29 | Production origin, static headers, browser/physical device and manual signed updates |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§18–23, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§3–12 | Roles/constraints/commit fences, nonces, exact recovery/compatibility and consumer contracts |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§14/16–19 | Required scripts, current LIVE/device/OPS evidence and bounded verification |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md) §§2–20 | Target identity, Compose/Caddy/roles/keys/artifacts, maintenance/migration/activation/rollback |
| [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md) §§2–18 | Resources/retention, independent backup/journal, quarantine, objectives and incident handoff |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md) §§3–6, [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) §§7–10 | M4/M5 and limited classification, G31 gates, complete actual evidence bindings |
| [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md), [Phase 09](Phase_09_Alert_Rules_and_Telegram_Notifications.md), [Phase 10](Phase_10_Web_Dashboard_and_User_Settings.md), [Phase 11](Phase_11_React_Native_Mobile_App.md), [Phase 12](Phase_12_End_to_End_Testing_and_Hardening.md) | Existing cadence/live/domain/client/device/backup/hardening results and candidate handoff |

Dxx denotes a numbered specification. D29 owns deployment, D30 operations/recovery and D25/D26 exact persistence/API contracts. Attached Saar sources are structural references; their reset/seed commands, stack, credentials and progress are not this project's deployment procedure or release evidence.

## 2. Entry, reviewable rollout and authorization boundary

Read actual instructions, PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and DECISIONS_LOG; inspect candidate source/tests/artifacts and P12-S04-T012 handoff. Preserve unrelated work and host services. Verify applicable G31 prerequisites, current dated live/device/OPS evidence, target/resources/keys/backup inputs and the actual assigned deployment/validation scope. Reuse valid earlier checks; rerun changed risks rather than every suite or provider message.

Before production mutation, S01 prepares a concrete target/release/configuration/migration/backup/rollback plan and all independent artifacts. Apply existing session authorization to its specific actions; do not add a blanket confirmation ceremony. If target activation, provider access/sending, artifact publication or destructive action lacks authorization, leave that dependent task BLOCKED with its concrete preparation ready. This authoring request requires none of those actions and no permission question.

| Prerequisite or gap | Resolution before dependent operation |
|---|---|
| Target identity | Actual host/admin route, immutable deployment/environment/origin/Compose/database/queue/key namespace, independently provisioned target marker and installed release |
| Existing resource envelope | Measured shared-host CPU/RAM/disk/inodes/pools/WAL/build/backup reserve and supported device; no guessed admission capacity |
| Strict installed configuration | Validated role schemas, named secret files/effect flags, config revision and current keyring; no ambient developer override or new consumer control endpoint |
| Artifacts and compatibility | Immutable commit/lockfile/image/static/APK identities, architecture, migrations/queue order and old client/key/asset compatibility; known rollback versus forward-repair choice |
| Current capabilities | Independently permitted source/profile/context/rights/cadence, usable real verification/recovery mail and bot/chat limits/ownership; stale evidence reevaluated |
| Recovery | Existing independent destination/key custody/authenticated manifests/checkpoints, current coverage and valid compatible restore evidence; incomplete tail remains fail-closed |
| First installation | Explicitly provisioned fresh target versus expected existing volume, normal restricted enrollment/verification for controlled owner and no production seed/verification bypass |
| Scoped live validation | Exact controlled accounts/product/variant/listings/chat, required bounded observations/messages/receipt evidence, stop criteria and intended cleanup; no load test of third parties |

The initial stack is one API and worker set, PostgreSQL 18, Docker Engine/Compose and Caddy on the existing supported host. Record any approved equivalent topology in owning specifications; do not silently mix PM2/systemd/Compose for one process, introduce Redis/Kubernetes, replace other sites' edge or buy infrastructure. A single host remains one failure domain, without zero-downtime/high-availability promises.

S03-T002 may execute before S02-T006 on a fresh install: it verifies the normal public email proof/recovery path behind maintenance with separately authorized mail enabled, without opening private sessions. S02-T006 then admits a designated verified owner for restricted private smoke. This dependency prevents inventing a seeded/admin-bypassed account. Existing suitable verified accounts can be reused, but current mail capability still needs release evidence. Sprint numbers do not override real dependency readiness.

Ordinary checks use isolated synthetic fixtures/fake transports. Production acceptance uses designated controlled accounts and normal APIs only within its explicit scope; no development seed, fabricated price/history, reset, schema guessing or production test-suite truncation. Dangerous URL/fault/load experiments stay isolated. Native test and production storage identities remain separate; no signing rotation, user-app uninstall or data reset is presumed authorized.

## 3. Sprint register and common evidence

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P13-S01 | Target/config/keys/roles/network/probes/backup and concrete artifact rollout | 10 | NOT STARTED |
| P13-S02 | Guarded deployment/migrations/readiness and target operations setup | 10 | NOT STARTED |
| P13-S03 | Current live sources/mail/Telegram, shopping loop and actual client/device acceptance | 10 | NOT STARTED |
| P13-S04 | Target recovery/rollback, all gate evidence and operator/user handoff | 10 | NOT STARTED |
| Total | Deployment and release verification | 40 | 0 accepted |

Every task begins NOT STARTED, owner unassigned, one unchecked checkbox. Keep one active task per agent and follow actual prerequisites. Expected areas guide investigation, not duplication of existing working tools. DONE needs the task's own acceptance/evidence; unavailable authorization/resource or mandatory live/receipt/device/recovery check remains BLOCKED. Independent preparation may continue without closing the gate.

Record actual source/build/image/APK/config/schema/queue/policy versions, UTC times, target/process/device identities, commands, measured resources, independently expected assertions, results and limitations at `Evidence/P13/<task-id>_<subject>.md`. At implementation update phase/PROGRESS/HANDOFF, D32 actual requirement/task/check/evidence bindings and affected owning specs/decisions/blockers. This plan creates no execution/permission/release evidence record.

Evidence separates deterministic/real SQL/built browser/physical signed device/LIVE/OPS scopes. Use safe logical IDs and bounded redacted diagnostics; never print keyring/DSN/provider token/header/cookie/OTP/grant/link/receipt secrets, private backup contents or signing keys. Restrict sensitive temporary traces and erase them under D30. Fix discovered mandatory defects in owning modules with a meaningful regression and rerun affected checks; a severity label or successful container start cannot waive a gate.

## 4. P13-S01 — Concrete release and target preparation

Prepare all concrete artifacts and target-specific procedures before consequential operations. Use existing authorization and resources; missing execution scope does not block independent reviewable preparation.

### P13-S01-T001 — Establish candidate, gate and authorized operation baseline

- [ ] **P13-S01-T001** — Establish candidate, gate and authorized operation baseline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T012 and applicable G31 evidence; actual assigned release scope.  
**Read:** Master §6.14; D28 §§17–19; D31/D32; protocol §2.  
**Expected files:** release/gate/evidence inventory; concrete target operation plan.

**Steps:** Inspect actual P12 acceptance, defects/limitations and artifact/config identity. Map every included requirement/AS/G31 to valid current evidence or remaining target/live/device task. Identify exact permitted deployment/source/message/publication actions from existing scope; resolve section 2 gaps and blockers. Build no claim from a plan checkbox or old reference-project record.

**Acceptance:** Reviewable candidate/gate and action inventory exists; no mandatory unresolved defect is hidden and no unrequested live operation occurs.

**Verification/evidence:** Review source/artifact/traceability relevance and actual scope against D29/D31; inspect required runner availability and record next ready preparation. Record task evidence and execution updates under section 3.

### P13-S01-T002 — Inventory existing host, origin and resource reserve

- [ ] **P13-S01-T002** — Inventory existing host, origin and resource reserve.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T001; P12-S03-T007/T008.  
**Read:** D29 §§2–4/18; D30 §§2/5–6.  
**Expected files:** host preflight and resource manifest; DNS/port/admin inventory.

**Steps:** Read OS/architecture/support, Docker/Compose, clocks/UTC/restart, other workloads, CPU/RAM/disk/inodes/WAL/images/pools and measured admission/build/backup reserve. Identify canonical DNS and published IPv4/IPv6, edge 80/443 ownership/admin route and independent storage. Verify mutable host/runtime conditions with current primary sources where needed. Preserve other sites/services.

**Acceptance:** Actual host envelope fits selected topology and candidate; unsupported tool/resource/port conflicts are concrete blockers, not reasons for a global stop/upgrade or spending.

**Verification/evidence:** Nonmutating host/DNS/listener/resource review and bounded identity checks; reconcile with P12 measurements and actual rollback/staging/backup space. Record task evidence and execution updates under section 3.

### P13-S01-T003 — Freeze immutable environment and strict role configuration

- [ ] **P13-S01-T003** — Freeze immutable environment and strict role configuration.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T002; D25/D26 existing exact contracts.  
**Read:** D29 §§3/7/17; D20; D26 unavailable/compatibility.  
**Expected files:** infra/env examples; role env.ts/config schemas; provisioned target guards.

**Steps:** Bind deployment/origin/Compose/DB/queue/secret namespace separately from release ID. Validate explicit production identity and public native/web origin, protected absolute named config/secret files and role flags defaulting effects/private access off. Reject ambient .env overrides, unknown/duplicate/contradictory settings, truthy string coercion and wrong provisioned target. Implement/reuse reviewed inspect/stage/plan/verify argument guards.

**Acceptance:** Selectors/target match actual provisioner metadata; missing config never selects production. No raw remote URL/SQL/secret args, force bypass, undocumented gate table or production fake transport.

**Verification/evidence:** Config/argument negative tests and nonmutating actual target/schema verification; inspect redacted role outputs and explicit initial versus existing volume decision. Record task evidence and execution updates under section 3.

### P13-S01-T004 — Prepare keys, secret mounts and least-privilege roles

- [ ] **P13-S01-T004** — Prepare keys, secret mounts and least-privilege roles.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T003; P12-S02-T010; P12-S04-T001.  
**Read:** D20 §§14–16; D25 §18; D29 §§6/8/11; D30 §15.  
**Expected files:** restricted key/credential custody; infra secret mounts; role/grant scripts.

**Steps:** Use purpose/environment-separated current write/read/HMAC keys and independently recoverable custody references. Validate effective UID/GID/file access, role-specific secret mounts and no database-stored raw keys. Separate API/worker DML, one-off app/queue DDL and ops credentials. Current compatible keyring stays independent of old release files; fingerprint/nonce/alias transitions preserve authority.

**Acceptance:** Runtime is no superuser/schema migrator/provider-secret omnibus; missing core keys fail startup and unavailable optional secrets disable capability. No key/log/public bundle exposure.

**Verification/evidence:** Role permission/config mount tests and safe key-ID/format/fingerprint checks; actual access permissions and custody recovery evidence, without generating/replacing live keys outside assigned scope. Record task evidence and execution updates under section 3.

### P13-S01-T005 — Prepare isolated network, canonical HTTPS and routing plan

- [ ] **P13-S01-T005** — Prepare isolated network, canonical HTTPS and routing plan.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T002/T003; P12 security/edge evidence.  
**Read:** D20 §§8–13/16; D29 §§9–10.  
**Expected files:** infra/caddy/Caddyfile; Compose networks; exposure/egress/header procedures.

**Steps:** Prepare existing-edge canonical host/API/static/page order, private API/DB/admin/probes, trusted forwarding topology and role-specific outbound routes. Review effective Docker/firewall behavior, IPv4/IPv6/TLS/challenge/Caddy persistence and header policy. Plan missing asset/API errors, no-store and immutable retained chunks. Keep renderer off unless full enforced egress/resources are evidenced; stage HSTS deliberately.

**Acceptance:** Reviewable network plan preserves other routes, no exposed DB/API/socket/admin or unguarded SPA fallback. Safe source URLs select no infrastructure/provider endpoint.

**Verification/evidence:** Validate inactive config and isolated enforcing-edge/spoof/SSRF regression evidence; identify actual independent allowed exposure-check route and certificate renewal verification scope. Record task evidence and execution updates under section 3.

### P13-S01-T006 — Prepare hardened runtime, probes and measured drain

- [ ] **P13-S01-T006** — Prepare hardened runtime, probes and measured drain.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T003/T004/T005; P12 capacity/fault results.  
**Read:** D29 §§5/12–13; D15/D18; D30 monitoring.  
**Expected files:** infra/compose/production.yaml; Dockerfiles; probes/shutdown/supervision.

**Steps:** Reuse compiled non-root API/worker with restricted capabilities/read-only roots where compatible, narrow temp paths and measured role limits. API starts no worker/scheduler; private ready/live and current-instance worker probe perform no provider calls/migrations. Freeze finite drain/stop grace from measured provider/source timing, claim-heartbeat and uncertainty recovery; verify supervisor/reboot preserves disabled settings.

**Acceptance:** Core readiness distinguishes liveness/optional degradation and actual schema/control readiness. Docker unhealthy alone is no automatic restart promise; no long indefinite drain or new retry layer.

**Verification/evidence:** Isolated role/probe/gate/process SIGTERM/forced-stop tests and actual resource/config review; verify no stale probe file passes and no Docker socket/client dev server is deployed. Record task evidence and execution updates under section 3.

### P13-S01-T007 — Build and stage immutable backend, web and native artifacts

- [ ] **P13-S01-T007** — Build and stage immutable backend, web and native artifacts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T003/T006; P12 candidate checks; P11 signed artifacts.  
**Read:** D29 §12; D24 §§21–26; D27/D28.  
**Expected files:** infra/docker; restrictive .dockerignore; release manifests; staged images/assets/APK.

**Steps:** Build reviewed commit/lockfile with pinned compatible tools/image digests/architecture on existing measured build resource. Exclude dev fixtures/fault controls/secrets/maps from public runtime. Stage inactive artifacts/new immutable release with checksums, migration/queue/API/key formats, capabilities and tests. Verify production native fixed HTTPS origin/package/signing/higher code and differences from qualified test APK; rebuild/requalify affected configuration if needed.

**Acceptance:** No floating latest/dependency switch, overwrite of installed bytes or Metro/cloud-build requirement. Public assets contain no operational manifest secrets/provider config.

**Verification/evidence:** Applicable static/build/secret/import checks, image/runtime architecture and digest/signature/permission review; validate transfer without selecting live release. Record task evidence and execution updates under section 3.

### P13-S01-T008 — Prepare migration, pool and old-client compatibility procedure

- [ ] **P13-S01-T008** — Prepare migration, pool and old-client compatibility procedure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T004/T007; P12-S04-T009.  
**Read:** D25 §§19–23; D26 §12.2; D29 §§11/14/16/19.  
**Expected files:** single migration runner; queue lifecycle/grants; compatibility/rollback manifest.

**Steps:** Specify exact app/pg-boss transition order and runtime migration disablement for pinned queue version. Verify checksums, bounded locks/backfill and transactional/nontransactional failure paths. Count every API/worker/queue/listener/migrator/admin connection against installed budget. Freeze old/new browser/mobile/assets/key/payload/schema windows and eligible prior release versus forward repair.

**Acceptance:** No guessed migration order/parallel history/superuser workaround/generic down or volume reinitialization. Rollback requires current keyring/queue/API compatibility, not old config copy.

**Verification/evidence:** Review actual isolated upgrade/failure/rollback results and role/queue operations with staged artifacts; validate missing volume/checksum/schema/target and over-budget hard stops. Record task evidence and execution updates under section 3.

### P13-S01-T009 — Verify independent recovery and pre-change protection readiness

- [ ] **P13-S01-T009** — Verify independent recovery and pre-change protection readiness.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T002/T004/T008; P12-S04-T008/T010.  
**Read:** D30 §§2–4/8–15; D29 backup prerequisites.  
**Expected files:** backup/journal/key/destination inventory; release-specific recovery plan.

**Steps:** Verify existing independent readable destination/space, recipient/decrypt custody, authenticated manifest trust and current journal coverage/compatibility. Retain valid full restore evidence within 30 days and after relevant changes. Define target pre-change snapshot, hard expiry/rights and final in-flight checkpoint plan. Explicit fresh install has no prior app data to back up but still requires independent recovery resources and post-install backup.

**Acceptance:** Same-disk copy or checksum alone closes no recovery gate. Missing keys/destination/tail/compatible rehearsal blocks dependent release claim; no automatic purchase or zero-loss assumption.

**Verification/evidence:** Actual readback/inventory/custody verification and evidence freshness; check trusted snapshot age, expiry, journal ranges and planned target-specific isolation/rollback inputs. Record task evidence and execution updates under section 3.

### P13-S01-T010 — Accept concrete rollout plan before production mutation

- [ ] **P13-S01-T010** — Accept concrete rollout plan before production mutation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T001–T009.  
**Read:** D29 §§14–17; D30; D31/D32.  
**Expected files:** immutable rollout/stop/rollback plan; scope and gate review.

**Steps:** Assemble exact target/release/config/roles/images/assets/migrations, measured grace/resource reserve, maintenance/drain/backup/private/effect transitions and compatible fallback. Identify designated accounts, staged live validations and APK publication/installation actions with actual scope. Resolve all preparation defects and inspect concrete authorization before dependent mutation; no redundant permission request when already covered.

**Acceptance:** Rollout is reviewable/executable with stop criteria and relevant prerequisites satisfied. Missing target/action authorization leaves dependent execution blocked while preparation remains concrete.

**Verification/evidence:** Review nine preceding evidence records, guarded dry-run/plan outputs and config/artifact/target consistency; verify no inspect/plan command migrates or contacts providers. Record task evidence and execution updates under section 3.

## 5. P13-S02 — Guarded deployment and target operations

Execute only the covered target rollout. Use bounded maintenance/process fencing, guarded app/queue migrations and restricted readiness before opening traffic; no production seed/reset.

### P13-S02-T001 — Verify authorized target and protect current state

- [ ] **P13-S02-T001** — Verify authorized target and protect current state.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T010; authorization for exact target deployment.  
**Read:** D29 §§3/6/14–17; D30 §§10–12.  
**Expected files:** target-scoped release lock; pre-change backup/identity record.

**Steps:** Acquire attributable exclusive release ownership and recheck actual project/volume/cluster/installed release/target, staged hashes and permitted action. Capture usable independent pre-change backup and checkpoint where existing data requires it, preserving last valid copy. On explicit fresh install verify provisioned empty target with no expected prior data; record prior-snapshot nonapplicability without skipping recovery resources/post-install copy.

**Acceptance:** No default production selector, global service stop/seed/reset/prune or silent new volume. Missing current backup/identity/scope hard-stops dependent changes.

**Verification/evidence:** Actual target/lock/volume/readback and backup verification; compare planned versus installed identities and wrong-target/changed-state refusal using safe redacted records. Record task evidence and execution updates under section 3.

### P13-S02-T002 — Install reviewed edge and persistent infrastructure configuration

- [ ] **P13-S02-T002** — Install reviewed edge and persistent infrastructure configuration.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T001; P13-S01-T005/T006.  
**Read:** D29 §§4–6/9–10; D30 custody.  
**Expected files:** target Compose/Caddy/networks/volumes and restricted host paths.

**Steps:** Install only reviewed deployment-scoped config/permissions/networks and inactive/maintenance edge route, preserving unrelated sites/ports. Verify actual pinned PostgreSQL data layout/stable volumes, Caddy persistent state and role UID mounts. Establish canonical DNS/TLS/IPv4/IPv6/challenge path and private management; no publicly bound API/DB/admin port.

**Acceptance:** Installed infrastructure matches actual identity with no unexpected empty cluster or secrets in web root. HTTPS trust passes without disabling verification or stealing another proxy listener.

**Verification/evidence:** Actual DNS/certificate/chain/config/mount/network review and independently allowed exposure checks; inspect renewal mechanism and applicable scoped CA rehearsal evidence without repeated production issuance. Record task evidence and execution updates under section 3.

### P13-S02-T003 — Enter maintenance and fence every old effect-capable process

- [ ] **P13-S02-T003** — Enter maintenance and fence every old effect-capable process.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T002; P13-S01-T006.  
**Read:** D29 §§7.2/13.2/15; D15/D18; D30 journal.  
**Expected files:** maintenance/drain/process fencing and final checkpoint procedure.

**Steps:** Reject new consumer work with honest non-success while allowing only reviewed operator-restricted smoke path. Stop old admission/loops, drain within measured grace and record PID/instance/config of every worker/receiver/mail/render process. Fence network/terminate within assigned scope if grace fails; preserve accepted/rejected/uncertain in-flight outcomes. Finish/export closed security/effect checkpoint; changing config file alone changes no running process.

**Acceptance:** No old worker remains capable beside restricted new release. Submitted effects are not unsent by shutdown; leases/deadlines permit only documented recovery.

**Verification/evidence:** Actual process/connection/config revision and readiness transitions, safe durable attempt/claim/checkpoint review, bounded grace elapsed and zero unauthorized new provider admission. Record task evidence and execution updates under section 3.

### P13-S02-T004 — Apply guarded app and queue migrations with verified grants

- [ ] **P13-S02-T004** — Apply guarded app and queue migrations with verified grants.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T003; P13-S01-T008.  
**Read:** D25/D26 migration contracts; D29 §§11/14–16.  
**Expected files:** one-off application/queue migrators; provisioned queues/grants.

**Steps:** Verify target/schema/checksums/current snapshot again, then execute staged one-off transitions in tested dependency order under operational ownership. Apply reviewed roles/default grants/queue definitions with temporary DDL credentials; runtime migrations/privileged maintenance stay disabled. Verify nontransactional partial state, bounded resumable steps and persistent volume. On failure keep admission/effects fenced and use proven fallback, not guessed reverse SQL.

**Acceptance:** Exact installed schema/queue/constraints/roles match candidate, with no metadata edit/parallel empty schema or production seed. SELECT 1 is no compatibility proof.

**Verification/evidence:** Actual migration/grant/queue/checksum/constraint results, runtime denied DDL and finite pool reserve; record any partial transition and fallback eligibility before proceeding. Record task evidence and execution updates under section 3.

### P13-S02-T005 — Start identified restricted roles and verify core readiness

- [ ] **P13-S02-T005** — Start identified restricted roles and verify core readiness.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T004; P13-S01-T004/T006/T007.  
**Read:** D29 §§7–8/11–13/15.  
**Expected files:** candidate API/worker instances; role configuration/probes.

**Steps:** Start staged images/config/assets with private access and collection/mail/Telegram receive/send/rendering initially off. Confirm digest/release/config/UID/current keyring and runtime target at every role. Verify private live/ready and current-instance worker probe with actual schema/grants/crypto/control storage. Deliberately disabled optional providers are capability states, not API restart loops.

**Acceptance:** Identified core is healthy behind maintenance; no effects/session issuance started by dependency startup, stale healthy file or automatic queue migration.

**Verification/evidence:** Actual private probe/status/no-store and worker instance readiness, process secret/target boundaries and denied public diagnostics; zero provider call ledger before scoped enablement. Record task evidence and execution updates under section 3.

### P13-S02-T006 — Perform restricted consumer smoke and admit private access

- [ ] **P13-S02-T006** — Perform restricted consumer smoke and admit private access.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T005; P13-S03-T002 or valid designated verified owner plus applicable current mail evidence.  
**Read:** D29 §15; D19/D26 normal auth/ownership; D30 recovery distinction.  
**Expected files:** operator-restricted canonical-origin smoke; private-gate configuration transition.

**Steps:** For ordinary deployment, enable private admission only behind closed public maintenance after core schema/auth checks. Use designated normally verified accounts; new installation obtains them through S03-T002 public proof, not seed/admin bypass. Exercise normal login, safe reads/no-store, account scope, foreign-ID rejection and bounded revision write only if covered. Keep unapproved external effects off; recovery would additionally require D30 reconciliation.

**Acceptance:** Real private consumer behavior works on actual target; no maintained bypass credential/endpoint or sample data. Mail/proof success alone never authenticates owner.

**Verification/evidence:** Actual auth/session/header/owner/read results and allowed write readback with safe cleanup; verify public maintenance still closed and every role uses reviewed private/effect config. Record task evidence and execution updates under section 3.

### P13-S02-T007 — Install and verify target backup, journal and monitoring ownership

- [ ] **P13-S02-T007** — Install and verify target backup, journal and monitoring ownership.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T006; P13-S01-T009; P12 operational tooling.  
**Read:** D30 §§4–12/15–17; D29 §§17–18.  
**Expected files:** target-scoped ops timers/exporters/backup/retention; local monitoring.

**Steps:** Install one reviewed schedule owner with finite nonoverlap, independent authenticated journal/export checkpoints and encrypted backup transfer. Create valid post-install snapshot, verify destination readback/key references and original age. Enable bounded private metrics/log byte+time retention and restricted low-cardinality diagnostics; local/fake incident route unless actual operator route is separately authorized. Preserve active keys/nonce/backup dependencies.

**Acceptance:** Actual target has usable structural independent copy/journal and operational ownership, not timer text/same-disk copy. Full restore is separately S04; no product-destination reuse or recursive incident sends.

**Verification/evidence:** Actual timer/config/permissions/run/transfer/readback/counter/log retention evidence and missed/failure state handling from qualified tools; secrets remain outside command output. Record task evidence and execution updates under section 3.

### P13-S02-T008 — Verify actual HTTPS, forwarding, static security and exposure

- [ ] **P13-S02-T008** — Verify actual HTTPS, forwarding, static security and exposure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T005; P13-S01-T005; P13-S02-T002.  
**Read:** D20 §§12/16; D23; D29 §§9–10.  
**Expected files:** canonical edge API/static/header/exposure acceptance.

**Steps:** Check success/error/private/auth/static/page routes, unknown host/API/asset/method and current/predecessor chunks under actual enforcing headers. Verify TLS canonical chain and every published address, configured forwarding trust, direct-port denial and management exclusion from independent allowed network. Review current pinned relevant security advisories/patches before acceptance. Stage HSTS only within validated host scope; no SSL bypass.

**Acceptance:** No 200 SPA shell for missing API/chunk, secret map/config/archive route or leaked public port. Spoofed forwarding grants no auth/rate identity and installed errors stay honest.

**Verification/evidence:** Actual built-browser/raw HTTP/certificate/network results, CSP/cookie/referrer/no-store tests and old chunk byte/hash review; reuse unchanged isolated exploit tests instead of dangerous production probes. Record task evidence and execution updates under section 3.

### P13-S02-T009 — Select coherent assets and open ordinary consumer traffic

- [ ] **P13-S02-T009** — Select coherent assets and open ordinary consumer traffic.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T006/T007/T008; exact activation scope.  
**Read:** D29 §§12/15; D26 compatibility; D30 readiness.  
**Expected files:** active locator/edge selection; installed release/config manifest.

**Steps:** Recheck installed hashes/schema/key/client compatibility, private smoke/ops and live flags already specifically approved. Select coordinated static/application release and open ordinary API traffic; collection/Telegram/rendering remain off until their scoped S03 enablement. Verify each running role/config, public capability messages and older supported clients/assets. Preserve maintenance fallback and unrelated routes.

**Acceptance:** Opening traffic admits no unsupported store/test transport or silent effect enablement. Locator switch is not assumed atomic across services; actual coherence is verified.

**Verification/evidence:** Public origin release ID/routes/login/capability and backend safe-read checks, active process/config/asset matches and finite observation; stop/fence on inconsistency. Record task evidence and execution updates under section 3.

### P13-S02-T010 — Accept target deployment and operational setup

- [ ] **P13-S02-T010** — Accept target deployment and operational setup.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S02-T001–T009; P13-S03-T002 where needed.  
**Read:** D29 §20; D30; G31-07/08 target contributions.  
**Expected files:** S02 deployment/defect/config/evidence review.

**Steps:** Review actual installed target/artifact/schema/roles/TLS/private/persistence/ops and authorization records. Resolve introduced/mandatory defects and rerun affected checks. Record running candidate with source/Telegram capability gates still separate; containers/startup or public page alone is no full v1.0. Verify no production seeds/resets and current operator rollback/stop references.

**Acceptance:** Deployment technical gate passes with correct identified running state and truthful unresolved LIVE/device/full restore rows. Missing mandatory target condition keeps gate open.

**Verification/evidence:** Inspect preceding task evidence/installed manifest and appropriate final safe smoke/resource checks; reconcile progress and exact ready live tasks. Record task evidence and execution updates under section 3.

## 6. P13-S03 — Current live shopping loop and client release acceptance

Verify current authorized real capabilities with minimal bounded actions. Same-variant two-store facts and actual qualifying receipt are distinct from fixtures and connection tests; preserve actual client/platform evidence.

### P13-S03-T001 — Freeze bounded current live validation and effect scope

- [ ] **P13-S03-T001** — Freeze bounded current live validation and effect scope.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T010; P13-S02-T005; explicit source/mail/chat validation scope.  
**Read:** D11/D12/D18/D19/D24; D28 §17; D31/G31 prerequisites.  
**Expected files:** current live dossiers; exact controlled acceptance procedure.

**Steps:** Recheck current official/source/provider/distribution conditions and existing resources, independent store rights/profile/context/cadence, mail route, bot chat/limits and no paid sending. Define exact controlled accounts/product/variant/listings/destination, required observations/test/qualifying receipt, stage-specific flags and cleanup/stop criteria. Keep normal domain gates/quotas and blocked sources intact.

**Acceptance:** Concrete bounded live actions are reviewable and covered by actual authorization; missing permission/route/receipt resource blocks task. Historical approval or public URL grants no indefinite access.

**Verification/evidence:** Dated source/provider policy/evidence review and installed config/action match; verify quotas/stop rules and no fake/history/retail credential/paid fallback. Record task evidence and execution updates under section 3.

### P13-S03-T002 — Verify real mail lifecycle and normal controlled enrollment

- [ ] **P13-S03-T002** — Verify real mail lifecycle and normal controlled enrollment.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T001; P13-S02-T005; authorized designated account/mail route.  
**Read:** D19/D26 public proof/recovery; D28 live mail; G31-02.  
**Expected files:** target restricted normal auth routes; real mail receipt evidence.

**Steps:** Enable only approved auth mail capability in verified role configuration, preserving other unapproved effects. Behind operator-restricted canonical maintenance path use normal restricted registration/verification and recovery/reset flow for designated accounts; confirm actual inbox receipt, correct challenge/expiry/resend semantics and truthful route degradation. Public proof completes before private login admission in S02-T006; no verification toggle/seed. Reuse suitable accounts/current applicable delivery evidence where valid.

**Acceptance:** Mail acceptance is not inbox receipt; normal signup proof returns acknowledgment, not automatic session. Actual usable route supports release lifecycle without exposing OTP/flow secrets.

**Verification/evidence:** Bounded recipient attestation/redacted receipt/times and API state plus qualified challenge/abuse tests; confirm installed mail flag/process revision and cleanup of controlled flows, no repeated unnecessary sends. Record task evidence and execution updates under section 3.

### P13-S03-T003 — Validate and enable each permitted live collection route

- [ ] **P13-S03-T003** — Validate and enable each permitted live collection route.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T001; P13-S02-T010; P00/P05/P07 approved source dossiers.  
**Read:** D12/D14/D15/D16; D28 live per-store; G31-01/04.  
**Expected files:** target source manifests/capabilities; bounded live acquisition evidence.

**Steps:** Independently revalidate at least two required included sources and actual direct variant routes/context/collection-history-derivation-notification rights. Enable only approved collection profiles in actual worker config/current source controls and run bounded admitted acquisition under safe transport/quotas. Record actual success/original observed time/fields/identity and explicit failed/blocked behavior without inducing denial load. Renderer stays gated separately.

**Acceptance:** Each route is permitted and yields attributable real facts; one store validates no other. CAPTCHA/403/access denial suspends relevant capability, no bypass/credentials/extra paid route.

**Verification/evidence:** Actual target run/attempt/observation/provenance and safe source-age values with dated profile/policy. Reuse valid bounded failure fixtures; no arbitrary live fault or retailer load test. Record task evidence and execution updates under section 3.

### P13-S03-T004 — Verify actual same-variant two-store comparison and honest history

- [ ] **P13-S03-T004** — Verify actual same-variant two-store comparison and honest history.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T003; P13-S02-T009; P07/P08 domain evidence.  
**Read:** D13/D16/D17; D26 §8; D28 AS-014 comparison; G31-01/03.  
**Expected files:** real owner product/listings; production comparison/history views.

**Steps:** Use controlled real catalog item entered through normal API and two current approved listings. Verify brand/size/flavor/pack/variant/context and comparable currency/basis/availability/age; show exclusions/unknown fees/conditional offers honestly. Inspect same committed comparison/history/signals on built web and native. Fresh history stays actual gaps/insufficient readiness; no seven-day backfill or chart-derived promise.

**Acceptance:** Two independently permitted equivalent sources produce truthful current comparable facts, not synthetic values/mismatched packs or one-store fallback. Listed/payable bases remain distinct.

**Verification/evidence:** Actual owner-scoped API/view evidence and independent identity/amount/time review with minimal private data; link valid source records to AS-014 without claiming guaranteed checkout/best purchase time. Record task evidence and execution updates under section 3.

### P13-S03-T005 — Verify target Telegram ownership and bounded connection test

- [ ] **P13-S03-T005** — Verify target Telegram ownership and bounded connection test.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T001; P13-S02-T010; usable verified owner; approved private chat.  
**Read:** D18/D26 Telegram flow/tests; D28 §17; G31-05.  
**Expected files:** target receiver/link/proposal/confirmation/test; redacted receipt.

**Steps:** Enable specifically approved receive/send flags and current bot route with paid sending disabled. Use normal private-chat proof/proposal/fresh-grant confirmation or revalidate existing current destination ownership; no typed chat-ID/admin bypass. Perform only required explicit dedicated test if applicable evidence is absent/stale, respecting quotas/expiry. Record actual owner receipt separately from provider accepted.

**Acceptance:** Connected/blocked/pending/routing states are authoritative. Connection test closes no qualifying product-alert obligation; return from bot proves no link and proof/test secrets enter no logs.

**Verification/evidence:** Actual durable inbox/offset/confirmation/version/test/provider result and recipient attestation; validate installed flags/instances and no duplicate sends/route retarget. Record task evidence and execution updates under section 3.

### P13-S03-T006 — Receive an actual qualifying price alert — AS-014

- [ ] **P13-S03-T006** — Receive an actual qualifying price alert — AS-014.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T003/T004/T005; authorized qualifying alert action.  
**Read:** D18 conditions/episodes/dispatch; D28 §17; AS-014/G31-05.  
**Expected files:** normal owner rule/event/delivery; actual recipient receipt evidence.

**Steps:** Create/enable intended target-price rule through normal owner flow, selecting truthful observed source/basis and a legitimate inclusive target that actually qualifies, or use genuinely ready below-usual history. Coordinate closed-client observation window for S03-T008. Evaluate through backend current rights/episode/cooldown/quiet/destination and durable dispatch; do not manufacture price/history or bypass quiet/account controls. Record one required qualifying message receipt.

**Acceptance:** Real relevant product event and recipient receipt complete qualifying path; provider accepted/fake send/connection test cannot substitute. Uncertain outcome remains terminal without blind resend and no read/exactly-once promise.

**Verification/evidence:** Actual observation→evidence/episode→event→attempt/provider record and minimally redacted recipient acknowledgment/times; if receipt unavailable, gate stays open. Attribute same controlled loop to AS-014/closed-client evidence. Record task evidence and execution updates under section 3.

### P13-S03-T007 — Publish signed Android and verify actual install/update route

- [ ] **P13-S03-T007** — Publish signed Android and verify actual install/update route.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T007; P13-S02-T010; P11 physical/update evidence; authorized publication/device actions.  
**Read:** D24 §§21–29; D29 §19; D28 §17; G31-06.  
**Expected files:** existing-domain download/APK manifest; signed primary-device install/update.

**Steps:** Publish identified secret-free release APK/notes/hash/signing fingerprint only via approved existing HTTPS route. Recheck current actual country/device authorization conditions; user chooses OS installation without disabling protection. Verify intended production API origin/package/storage/signing and increasing version code on primary existing phone. Preserve existing app data/signature continuity; no assumed uninstall/reset/store fee/OTA/Metro.

**Acceptance:** Actual distributable artifact works under permitted route; test APK/Expo Go/emulator alone proves no production install. Android and conditional iOS status remain separate.

**Verification/evidence:** Download/hash/signature/config/permission and actual model/OS/install/compatible update/read/auth lifecycle evidence; requalify changed native config and explain reviewed difference from P11 test build. Record task evidence and execution updates under section 3.

### P13-S03-T008 — Verify live closed-client work and measured effective cadence

- [ ] **P13-S03-T008** — Verify live closed-client work and measured effective cadence.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T003/T006; P06/P12 restart evidence.  
**Read:** D15/D18; D28 AS-011/014; D30 work/lag metrics.  
**Expected files:** target schedule/run/event observation; scoped lifecycle evidence.

**Steps:** Use the planned window from collection/qualifying alert tasks with web/native closed, observing backend due work/dispatch independently. Compare requested/effective cadence, admission/attempt/original observation times, quotas/lag/not-before and truthful source freshness. Reuse applicable durable restart faults from P12; perform target worker restart only when specifically assigned with safe drain/fence. No extra alert is sent merely for closure evidence.

**Acceptance:** Backend neither depends on phone timers nor promises exact wall-clock checks; no missed-slot backdating/retry storm. Closed-client receipt/work evidence is actually live and scoped, not fake replacement.

**Verification/evidence:** Actual durable target transitions/process identity/metrics and source/provider records in defined observation window, no hidden client polling; reconcile any in-flight uncertainty without redrive. Record task evidence and execution updates under section 3.

### P13-S03-T009 — Verify production web/native journeys and supported client rows

- [ ] **P13-S03-T009** — Verify production web/native journeys and supported client rows.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T002/T004/T005/T007; P13-S02-T010; P10/P11/P12 actual client evidence.  
**Read:** D10/D23/D24; D26 §11; D28 §14/17; G31-02/06.  
**Expected files:** actual target built web/physical APK; paired revision/assistive/security smoke.

**Steps:** Run included shopping/account/settings/history/rule/activity paths on actual target with designated owner and normal controls. Compare values/preferences/source age, web↔native updates and safe stale-revision conflict; verify scoped foreign-read denial with separately authorized controlled account where needed. Reuse unchanged actual browser/device/assistive/performance rows and execute changed configuration/routes. Keep destructive/fault/load cases isolated or explicitly scoped, not broad production suites.

**Acceptance:** Target application matches qualified artifacts/semantics and all declared required client rows. Missing real browser/physical/reader evidence stays open; engine mocks and responsive web substitute for no Android gate.

**Verification/evidence:** Actual bounded journey/revision/capability/error/secret-boundary results with versions/hash/target; pair valid P12 checks and target safe smoke, preserving entered values/truthful unknown outcomes. Record task evidence and execution updates under section 3.

### P13-S03-T010 — Accept current complete shopping-loop and live/client gates

- [ ] **P13-S03-T010** — Accept current complete shopping-loop and live/client gates.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T001–T009; P13-S02-T010.  
**Read:** D28 §17; AS-001–014; G31-01–06; D31/D32.  
**Expected files:** live/device/client gate review and defect disposition.

**Steps:** Review current two-source identity/comparison, verification/recovery inbox receipt, owned Telegram qualifying product receipt, closed-client/cadence and production APK/client matrix. Link actual field/time/version/route/recipient evidence to prior deterministic/race cases. Fix affected defects/recheck only required effects within scope; keep unsupported/blocked sources and honest cold history visible.

**Acceptance:** Required LIVE/client gates pass without invented receipt/history/price/support or repeated test spam. Any unavailable source/message/device row leaves full-release gate blocked.

**Verification/evidence:** Review all nine task outcomes and source/profile/config applicability; verify AS-014 uses qualifying alert plus equivalent live facts, not connection-test receipt alone. Record task evidence and execution updates under section 3.

## 7. P13-S04 — Target recovery, release evidence and handoff

Verify target-compatible independent recovery and rollback, then audit all gates and prepare honest handoff. Rehearsals stay isolated; final classification reflects actual evidence rather than elapsed work.

### P13-S04-T001 — Observe actual release health and safe capability degradation

- [ ] **P13-S04-T001** — Observe actual release health and safe capability degradation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T010; P13-S02-T007.  
**Read:** D30 §§5–7/16; D29 §18; D15/D18.  
**Expected files:** bounded release observation; local incident/capability records.

**Steps:** Observe plan-defined actual readiness/errors/durations/pools/memory/disk/WAL/eligible lag/outbox/backup/journal/cleanup and configured route status with safe counters. Record numerator/denominator/no-sample state and requested versus effective cadence. Verify degradation preserves owner truth/current flags and no automatic provider resend/restart loop. Test incidents locally/isolated; real operator notification only if separately covered.

**Acceptance:** Installed release meets actual frozen observation criteria or stays limited/blocked; intentional quiet/pause/source denial is no malfunction. Same-host monitor promises no dead-host detection.

**Verification/evidence:** Actual low-cardinality metric/log windows/config identity and incident/healthy transitions, bounded resource results and zero unapproved third-party calls; reuse applicable P12 fault cases. Record task evidence and execution updates under section 3.

### P13-S04-T002 — Verify current target backup and complete recovery input coverage

- [ ] **P13-S04-T002** — Verify current target backup and complete recovery input coverage.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T001; P13-S02-T007; P13-S01-T009.  
**Read:** D30 §§8/10–12/15; D29 §16.  
**Expected files:** post-loop independent archive/manifest/checkpoint and key inventories.

**Steps:** Produce/verify current permitted target snapshot after actual catalog/observations/events/settings, recording original UTC time, rights-derived expiry/versions/role/key/trust inputs. Verify authenticated independent bytes/readback/decryption/structure and relevant current journal ranges/coverage. Keep provider credentials outside ordinary bundle, protected recovery keys under separate custody and complete compatible artifacts.

**Acceptance:** Current independent structural copy is usable only with authorized rights/keys/coverage; timestamp of upload cannot freshen RPO. At most seven-day/earlier rights expiry and count/dependency limits hold.

**Verification/evidence:** Actual destination inventory/readback/manifest authenticity and snapshot/checkpoint identity, safe missing-key/expiry checks via isolated tools; protect/deallocate transient plaintext. Record task evidence and execution updates under section 3.

### P13-S04-T003 — Rehearse isolated restore of target bundle — AS-015

- [ ] **P13-S04-T003** — Rehearse isolated restore of target bundle — AS-015.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T002; P12-S04-T008; scoped sensitive isolated rehearsal authorization.  
**Read:** D30 §§12–14; D29 recovery; D28 AS-015.  
**Expected files:** fresh restricted recovery DB/volume; actual target-bundle rehearsal.

**Steps:** Use freshly guarded run-owned target; mount no live provider credentials and keep private/collection/mail/Telegram/rendering off. Establish complete planned coverage cutoff through assigned brief admission/effect fence and final export or proven equivalent; record cutoff and later changes, no unplanned-tail inference. Preserve original crypto associated-data identity through the scoped authorized verifier context, never rewriting ciphertext/environment/owner or importing production keys into ordinary tests. Import trusted bundle/roles, reconcile deletion/revocation/rights/destinations, invalidate restored auth/proofs/replay, install fresh write namespaces and suppress old effects. Recheck latest rights/security coverage before restricted smoke, keeping any affected scope closed on later change or uncertainty. Controlled private smoke follows all prerequisites.

**Acceptance:** No exploratory production overwrite or unverified private activation. Actual data/owner/amount/time relationships restore safely; accepted/uncertain/backlog never resends. Rehearsal is a dated scoped result, not unconditional future host-loss recovery.

**Verification/evidence:** Actual restored assertions/zero-effect ledgers, snapshot-to-data-loss boundary and full start-to-private-ready timing including blocked stages; meet applicable RPO ≤24 h/RTO ≤4 h. Erase sensitive isolated target/plaintext after checks. Record task evidence and execution updates under section 3.

### P13-S04-T004 — Verify target recovery quarantine, key custody and failure limits

- [ ] **P13-S04-T004** — Verify target recovery quarantine, key custody and failure limits.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T003; P12 recovery negative/crypto results.  
**Read:** D20 incident/key constraints; D30 §§12–16; D25 §18.  
**Expected files:** target-compatible isolated recovery negative tests; custody/incident procedure.

**Steps:** Verify wrong target/environment/archive/key/tag/version, missing journal sequence/tail, expired source/backup and uncertain attempt leave gates closed. Use current exact decrypt permissions and genuinely new write material, not restored counter/renamed old key. Inspect independent key/certificate/native-signing recovery references and unreachable destination/erasure limitations. Production incident repair never restores compromised secrets or permits old-password override of deletion gap.

**Acceptance:** Documented failure classes and quarantine are actually enforceable; missing independent coverage forbids private/effect recovery despite old valid backup or password. No secret restoration/forensic-erasure/zero-loss/PITR promise.

**Verification/evidence:** Reuse relevant P12 negative rows when artifacts match; run changed target/config/key-binding cases only in isolated verifier, inspect gate/ledger/custody outcomes and cleanup. Record task evidence and execution updates under section 3.

### P13-S04-T005 — Verify release-specific rollback and compatible forward recovery

- [ ] **P13-S04-T005** — Verify release-specific rollback and compatible forward recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T001/T003/T004; P13-S01-T008; P12-S04-T009.  
**Read:** D29 §§14–16/19; D30 artifacts/recovery; D26 §12.2.  
**Expected files:** staged rollback-compatible prior release; isolated installed-schema/key/client procedure.

**Steps:** Validate identified prior images/assets against actual installed app/queue/schema/current keyring/payload/old mobile contract and retained immutable chunks. Rehearse compatible selection/forward fix in isolated target with maintenance/effects fenced. Do not deliberately roll back stable production without assigned need. If irreversible/partial state incompatible, document bounded forward repair or D30 isolated recovery, not generic down/copy old secrets.

**Acceptance:** Rollback preserves current commits/deletion/authorized messages and uses current keyring; code revert is no data restore. Native lower-code/signature replacement is no update route.

**Verification/evidence:** Actual compatibility/migration failure/old-client/asset/reselection results with source/hash/config identity and zero external effects; verify staged compatible artifact still reachable. Record task evidence and execution updates under section 3.

### P13-S04-T006 — Verify installed schedules, retention and continuing operations

- [ ] **P13-S04-T006** — Verify installed schedules, retention and continuing operations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T002/T003/T004/T005; P13-S02-T007.  
**Read:** D30 §§4/8–9/15–18; D29 ops ownership.  
**Expected files:** actual timers/backup/cleanup/checkpoint/log inventories and operator procedures.

**Steps:** Check one finite schedule owner, 12-hour UTC backup slots/two-hour verified completion, minute-sensitive/hourly general cleanup, bounded checkpoint cadence and 30-day/relevant-change rehearsals. Verify real time+byte logs/metric/artifact retention, original-deadline/source precedence, archive expiry within seven days, at most 16 valid bundles and journal retention within 30 days and key/nonce dependencies. Use qualified clock/failure simulations in isolation; no backdated synthetic production rows or forced active-key purge.

**Acceptance:** Continuing duties/custodian/resources are attributable and actual inventories satisfy bounds. Unreachable expired copies/late purges remain incident; no expiry extension or same-disk recovery claim.

**Verification/evidence:** Installed timer/run/destination/file/role/age/readback evidence and reused compatible cleanup tests; verify failure alerts/recovery references without sending unrelated messages. Record task evidence and execution updates under section 3.

### P13-S04-T007 — Audit all included requirements, AS scenarios and G31 gates

- [ ] **P13-S04-T007** — Audit all included requirements, AS scenarios and G31 gates.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T010; P13-S04-T001–T006; P13-S04-T008/T009; P12 traceability handoff.  
**Read:** D02/D10/D28/D31/D32.  
**Expected files:** final requirement/evidence/gate/defect audit.

**Steps:** Bind every included requirement/NFR/journey/AS-001–015/G31-01–09 to existing task/test/procedure/evidence with current target/artifact/date/context and acceptance. Reconcile implemented/fixture/SQL/browser/physical/LIVE/OPS separately, source/provider validity, admission/resource decisions and release notes/handoff. Resolve mandatory defects or retain blocked full classification; count accepted tasks exactly.

**Acceptance:** No orphan mandatory row, fabricated receipt/PASS, reference-project progress or severity waiver. Limited preview/pilot cannot be recorded as full v1.0/P13 completion.

**Verification/evidence:** Bidirectional evidence-path/version/scope audit and all fail/skipped/blocked outcomes; check full requirements/gates and proposed classification against documented hard dependencies. Record task evidence and execution updates under section 3.

### P13-S04-T008 — Prepare accurate release notes and supported-capability statement

- [ ] **P13-S04-T008** — Prepare accurate release notes and supported-capability statement.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S03-T010; P13-S04-T006.  
**Read:** D31 milestones/scope; D24 distribution; D30 privacy/recovery.  
**Expected files:** release notes and supported stores/platform/cost/limit information.

**Steps:** Draft notes for actual identified release/domain/APK and only current validated store/profile/context/variant scope. State account/catalog/cadence limits, requested-versus-effective scheduling, unsupported states/unknown fees/history readiness, notification receipt uncertainty and manual update/support floor. Explain one-host/independent-backup objectives and unplanned-tail quarantine; separate conditional iOS and deferrals. Proposed classification remains subject to final audit.

**Acceptance:** Notes match evidence and privacy policy, claiming no unlimited free access/exact timing/best buy/iOS durability/zero downtime. No secret/private evidence is publicly linked.

**Verification/evidence:** Review notes against current source/provider/device/config/resource/recovery gates, public artifact metadata and user-facing capability language; no publication outside assigned release scope. Record task evidence and execution updates under section 3.

### P13-S04-T009 — Prepare tested operator and user handoff

- [ ] **P13-S04-T009** — Prepare tested operator and user handoff.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S04-T008; P13-S04-T004/T006; target install/account results.  
**Read:** D29 §§17–19; D30 runbooks; D24 updates; D19 privacy.  
**Expected files:** operator runbook; user setup/install/update/tracking/alert/support guide.

**Steps:** Document actual nonsecret target/release/config/role/probe/backup/checkpoint/key-custodian references and explicit inspect/stage/plan/activate/verify/rollback/migrate arguments. Walk operator through finite pause/drain/restore/incident/custody without destructive exploration/live sends. Give user normal verified account, category/product/link/match/history/rule/timezone/Telegram and trusted APK update steps. State deletion immediate access/effect closure, live purge/minimal retention/protected backup bounds and honest notification/cost limits.

**Acceptance:** A successor can identify installed release and perform only scoped safe operations; no secrets/raw DB reset commands or undocumented bypass. User guide matches actual flows and supported platform, with known limitations/contact route.

**Verification/evidence:** Dry-run/read-only/run-owned procedure walkthrough and actual user-flow references; review command guards, custody accessibility and no sensitive public links. Confirm ongoing owner/cadence/rehearsal responsibilities. Record task evidence and execution updates under section 3.

### P13-S04-T010 — Record final release classification and close or block phase honestly

- [ ] **P13-S04-T010** — Record final release classification and close or block phase honestly.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P13-S01-T010; P13-S02-T010; P13-S03-T010; P13-S04-T001–T009.  
**Read:** Master §6.14; D31 M4/M5/G31; D32 final bindings.  
**Expected files:** phase/progress/handoff and final release verification record.

**Steps:** Review all 39 preceding tasks/current gates and exact running artifacts. Classify M5/v1.0 verified only when every included requirement/AS/G31 passes with current live/device/OPS evidence and authorized deployment/handoff. Otherwise record named candidate/preview/limited-pilot/blocked status, affected gates/owners/actions and safe capability settings, leaving full P13 acceptance open. Publish only approved final notes/metadata; synchronize true counts and residual operations duties.

**Acceptance:** No task completion or full release claim hides missing source/mail/receipt/Android/resource/recovery authorization. A truthful status report alone does not make a failed full-phase gate DONE.

**Verification/evidence:** Final installed identity/safe readiness and evidence/defect audit, all accepted task counts and AS/G31 outcomes; rerun only changed risks. Record exact date/scope and next needed operation without inventing readiness. Record task evidence and execution updates under section 3.

## 8. Installed release and effect admission sequence

The release uses D29's bounded maintenance strategy, one API/worker set and exclusive target-scoped operational ownership. Commands must validate explicit target/release/config/role, independently provisioned identity and staged immutable artifact. Inspect/stage/plan/verify must not silently activate, migrate or call a provider. No flag can manufacture session authorization or disable identity/compatibility guards. Reject unknown/duplicate arguments and relative configuration paths; preserve unrelated host projects/volumes.

| Transition | Required condition and proof |
|---|---|
| Prepare/stage | Candidate accepted; actual target/resources/current policy and inactive hashes/config/migration/rollback plan reviewed |
| Protect/maintain | Applicable scope confirmed, pre-change backup/current target revalidated; public new work rejected honestly |
| Drain/fence | All old effect-capable instances stopped or constrained, finite measured grace, in-flight accepted/rejected/uncertain truth/checkpoint preserved |
| Migrate | Exact staged app/queue sequence, target/grants/checksums/volume/pool reserve; failure leaves unsafe admission closed |
| Start restricted | New identified instances/config, compatible schema/keys/controls and private probes; effects/private sessions initially off |
| Verify normal public proof | Scoped mail only, designated normal enrollment/verification/recovery under maintenance; no seeded owner or private session bypass |
| Admit private smoke | Normal verified owner, core checks pass, maintenance remains closed; recovery additionally needs complete D30 reconciliation |
| Install operations | Actual independent backup/journal/log/monitor/cleanup ownership and current inputs verified |
| Select/open | Coherent assets/application/key/config/client contract verified; ordinary consumer traffic opens with truthful disabled capabilities |
| Enable live capabilities | Only specifically covered current permitted source/mail/Telegram routes and domain grants/quotas; record actual role/config revisions |
| Observe/qualify | Actual source facts/qualifying receipt/client/device/resource and recovery evidence, no repeated unnecessary external effects |
| Classify/handoff | All included AS/G31 requirements pass for verified v1.0, otherwise named limited/blocked result with phase gates left open |

Effect flags are additional deny gates, not user consent, source permission or a way to override current owner/rule/destination revisions. File edits do not stop a running worker or change its loaded policy; prove every instance and its installed config. Reboot/startup preserves deliberate disables and runs no migrations/seed/automatic enabling. Telegram receiving and sending, collection, auth mail, private access and rendering are separate controls. API readiness does not depend on optional source availability and never itself sends mail or prices.

API is reachable only via reviewed private edge route, PostgreSQL/probes/admin remain nonpublic, trusted forwarding uses installed topology, safe egress binds actual approved destinations and renderer stays off without full enforcement. Actual TLS/IPv4/IPv6/Caddy persistence/header success/error behavior is checked. No blanket proxy trust, TLS verification bypass, public database console, unrestricted SPA fallback or public backup/key/source map is admitted.

Every runtime identifies its immutable environment independently from current release. Database/Caddy volumes retain stable identities; missing expected data is a hard stop, not fresh initialization. Runtime role pools plus pg-boss/listeners/migration/ops/admin reserve fit installed database budget. A rollback selects compatible current-keyring code/assets and preserves facts/authorized effects. It is no database restore, proof replay, provider resend, old-secret restoration or generic down migration.

## 9. Final scenario and G31 evidence register

All checks start NOT RUN. Existing valid dated evidence can satisfy applicable rows, but current release/config/profile/device changes require affected revalidation. A row is PASS only with all required assertions and correct evidence class; test count/build/container/monitor heartbeat alone is insufficient.

| Gate | P13 task(s) | Required final evidence | Initial status |
|---|---|---|---|
| G31-01 store coverage | S03-T001/T003/T004/T010 | Two independent permitted sources/current equivalent context; AS-002/013/014 | NOT RUN |
| G31-02 account lifecycle | S02-T006; S03-T002/T009; prior P03/P12 | Actual verification/recovery receipt, normal lifecycle/ownership/revocation/deletion | NOT RUN |
| G31-03 price/domain | S03-T004/T009; applicable P04–P12 | Exact money/matching/history/readiness and honest cold state | NOT RUN |
| G31-04 durable schedule | S02-T005; S03-T008; prior P06/P12 | Actual queue/restart/sharing/retry and measured effective cadence/freshness | NOT RUN |
| G31-05 alerts/live channel | S03-T005/T006/T010; prior P09/P12 | Current owned destination and actual qualifying product receipt, episode/race/expiry | NOT RUN |
| G31-06 web/Android | S01-T007; S03-T007/T009/T010 | Actual browser/assistive matrix, signed physical Android/install/update/parity/performance | NOT RUN |
| G31-07 secure target | S01–S02; S04-T001/T005 | Actual resources/TLS/roles/keys/effects/migrations/probes and compatible fallback | NOT RUN |
| G31-08 operations/recovery | S02-T007; S04-T002–T006 | Independent authenticated encrypted backup, reconciled isolated restore/objectives/retention | NOT RUN |
| G31-09 complete scope | S04-T007–T010 | Numeric measured admission/limits, all included evidence/defect/notes/handoff bindings | NOT RUN |
| AS-001–013 | S02 smoke; S03 journeys; relevant P12 | Integrated ownership/variant/money/history/rule/restart/SSRF/conflict/bookmark cases | NOT RUN in this plan; earlier PASS not presumed |
| AS-014 | S03-T003–T006/T008/T010 | LIVE same-variant two-source comparison plus qualifying Telegram receipt | NOT RUN |
| AS-015 | S04-T002/T003/T004 | Target-compatible OPS independent restore, security/effect reconciliation and measured objectives | NOT RUN |

| Scenario | Existing detailed qualification | P13 target contribution |
|---|---|---|
| AS-001 two-owner isolation | P12-S01-T003; P12-S02-T001/T012 | S02-T006; S03-T009 normal scoped auth/foreign-read checks |
| AS-002 exact variant | P12-S01-T004; P12-S02-T005 | S03-T003/T004 current source identity/comparison |
| AS-003 unknown shipping | P12-S01-T006 | S03-T004/T009 actual amounts/basis/unknown-fee labels |
| AS-004 inclusive target | P12-S01-T006/T008 | S03-T006 legitimate qualifying rule/event |
| AS-005 logical dedup/uncertainty | P12-S01-T008; P12-S02-T006–T008 | S03-T006/T008 real event/outcome attribution; no induced duplicate live send |
| AS-006 failed refresh preserves age | P12-S01-T006; P12-S02-T005 | S03-T003/T004/T008 current provenance/freshness; isolated failure evidence retained |
| AS-007 quiet/cancel/destination fence | P12-S01-T008; P12-S02-T008/T009 | S03-T005/T006 current controls/routing, applicable isolated race results |
| AS-008 insufficient history | P12-S01-T007 | S03-T004/T009 honest genuine cold/gapped history |
| AS-009 private shared demand | P12-S01-T009; P12-S02-T011 | S03-T009 scoped ownership and applicable durable shared-target evidence |
| AS-010 unsafe connection rejection | P12-S01-T005; P12-S02-T004 | S01-T005; S02-T008 actual installed egress/exposure and matching isolated rejection evidence |
| AS-011 closed-client/restart | P12-S01-T009; P12-S02-T006 | S03-T008 actual closed-client work and authorized restart scope |
| AS-012 native/web conflict | P12-S01-T010; P11 physical parity | S03-T007/T009 production artifact/physical cross-client readback/conflict |
| AS-013 unsupported bookmark | P12-S01-T004 | S03-T003/T009 current truthful capability and retained no-fetch/no-quote evidence |
| AS-014 qualifying live loop | P07/P09 LIVE evidence when still applicable | S03-T003–T006/T008/T010 two-source comparison and qualifying receipt |
| AS-015 independent recovery | P12-S04-T008 | S04-T002/T003/T004 current target bundle, quarantine and measured OPS result |

AS-001–013 retain their independent P12 assertion bindings; safe target smoke does not replace isolated raw-wire/SSRF/deletion/crypto/fault tests with risky production experiments. Verify prior artifact/contracts remain applicable. AS-012 still needs built web plus actual physical native. AS-014 uses real permitted market observations and a legitimately qualifying target rule or truly ready below-usual signal; a dedicated Telegram test, provider accepted alone, synthetic history or one source is insufficient.

Fresh real history can correctly show insufficient coverage; deterministic implementation of readiness/formulas and genuine current data satisfy domain requirements without waiting for fabricated statistics. Prices preserve currency/basis/units/fee-known/unknown/conditional context and source acquisition time. No guaranteed cheapest checkout, future prediction or exact collection-time claim is released. Recheck permissions before each source is enabled; do not infer other profiles/variants from a successful sample.

Actual Android production APK identity, origin/hash/signature/version and primary physical model/OS/install/update are separate from Expo Go/Jest/emulator. Additional declared Android/browser/assistive rows need actual evidence. iOS durable release remains excluded/conditional under D31/D24 unless an explicit scope change adds all independent build/signing/device/distribution obligations; shared source or free temporary provisioning is not release completion.

## 10. Recovery, retention and continuing duty boundaries

Use existing independent reachable storage with encrypted archive, authenticated producer/manifest trust, decrypt/key/artifact custody and complete security/effect journal/checkpoint coverage. A checksum beside replaceable ciphertext proves no producer identity; a local server-disk copy protects no full-host loss. Snapshot time governs ordinary RPO, not upload/job-start time. Required objectives are ordinary-data RPO ≤24 hours and core private RTO ≤4 hours under stated available backup/keys/recovery resources and complete reconciliation; report actual blocked stages, not excluded time.

An asynchronous checkpoint every at most 60 seconds proves no uncopied unplanned final tail. Unknown deletion/suspension/security/destination/source/attempt/crypto coverage keeps affected private access/effects quarantined; password from old backup proves no account safety. No unconditional host-loss/private four-hour guarantee, zero ordinary loss, PITR or automatic failover is implied. Retain the exact supported failure classes and unavailable observer/admin/resource limits.

Restore to fresh restricted target, never exploratory overwrite of production. Disable private access and every external capability, use scoped original-AAD decryption context, reconcile current permitted state, revoke restored auth/proofs/replay, use genuinely fresh write keys/nonce namespaces and suppress accepted/uncertain/expired/pre-recovery external work. Current source permissions and destination ownership/consent are revalidated before controlled activation. Role/grant/schema/queue/old-client compatibility are actual checks; do not edit migrations/ciphertext identity, broad-purge queue state or restore compromised keys to make it pass.

D30 ongoing duties include 02:00/14:00 UTC independent backup starts, two-hour transfer/structural completion, nonoverlapping finite operations, minute-sensitive/hourly general cleanup, original-deadline/shorter-source precedence and rehearsal before production/within 30 days/after relevant changes. Bundles expire within seven days or earlier rights limit, at most 16 valid copies; journal retention is at most 30 days and must cover every still-restorable horizon. Expire unsafe backups sooner rather than retain forbidden journal/source content indefinitely. Verify actual time+byte/log/metric/artifact inventories and cleanup reachability.

Deletion closes access/effects immediately, then verified bounded live purge/minimal receipt/tombstone and protected-backup retention follow policy. Do not promise instant removal of every copy or physical forensic erasure. Key/nonce retirement waits for all allowed writer/live/backup dependencies. Native signing and Caddy/provider recovery have separate custody; no secret is copied into public notes or ordinary test fixtures. Accepted/uncertain provider outcomes never become automatic resend backlog.

Assign ongoing operator, actual custody/review/backup/rehearsal/cleanup/incident ownership and supported observation route. Local one-minute/five-minute metrics reveal only safe bounded labels, no owner/URL/chat/session analytics. Same-host monitoring cannot notify when the whole host is dead; an independent existing observer is a separate evidenced capability. Missing continuing resources remain an incident/gate, not a reason to buy a service silently.

## 11. Initial progress, release classification and handoff

| Record | Initial value |
|---|---|
| P13 state | NOT STARTED |
| P13-S01 | 0/10 accepted |
| P13-S02 | 0/10 accepted |
| P13-S03 | 0/10 accepted |
| P13-S04 | 0/10 accepted |
| Total | 0/40 accepted |
| Active task | None |
| Target/LIVE/browser/device/OPS checks | NOT RUN |
| AS-001–015 and G31-01–09 final acceptance | NOT RUN; no earlier result presumed |
| Actual deployed release/classification | None established by this plan |
| Next execution task | P13-S01-T001 after real candidate/scope prerequisites |

Close P13 only when all 40 acceptances, all included requirements, AS-001–015 and G31-01–09 pass with current applicable evidence. M4 is a qualified candidate; M5/v1.0 verified requires authorized deployment, actual live/device/operations acceptance and completed notes/handoff. Preview/limited-pilot/blocked labels are truthful human classifications, not new API enums and not a full-phase completion exception. Missing mail, two stores, qualifying receipt, Android, independent recovery, numeric limits or applicable action authorization keeps affected gates open.

Final handoff identifies actual domain/target/release/config/images/assets/APK/schema/queue/client windows and nonsecret custody references, supported source/profile/context/platform/limits, accepted requirement/task/check/evidence, observation/restore objective results, known failure/quarantine states and ongoing owners. Leave blocker/action/next-operation explicitly reviewable. No completed release, server configuration, source permission or recipient message is established by authoring this document.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
