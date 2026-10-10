# Phase 04 — Product Catalog and Store Links

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_04_Product_Catalog_and_Store_Links.md`  
> Phase: P04  
> Status: NOT STARTED  
> Plan: three sprints, 24 atomic tasks; accepted tasks 0/24.  
> Implementation, database, browser, security and live-store verification: NOT RUN.

## 1. Goal and authority

Build each owner's private catalog, flat categories, structured purchase intent and individually supplied store-link associations. Preserve incomplete drafts, safe unsupported bookmarks and explicit lifecycle controls. A saved link does not establish store approval, equivalent identity, collected price or active tracking.

This request creates this phase plan only. No source code, migrations, accounts, retailer requests or execution records are changed. Existing reference documents from Saar are not this application's stack, phase numbering or accepted implementation.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Instructions, reading order and agreed filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.5 | Task selection, three sprint boundaries and evidence rules |
| [Phase 01](Phase_01_Foundation_and_Tooling.md), [Phase 02](Phase_02_Design_System_and_Shared_Components.md), [Phase 03](Phase_03_Authentication_and_App_Shell.md) | Server/contract/test, UI and current-owner prerequisites |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-CAT/FR-LINK and journey criteria |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md) | Verified dependencies, locations and allowed imports |
| [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [08_UI_UX_Guidelines.md](../08_UI_UX_Guidelines.md) | Scoped queries, drafts, conflict and accessible presentation |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md) | Source rights, item identity, matching and lifecycle |
| [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md) | URL rules, safe transport, resolution and demand boundaries |
| [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Current-price, historical scope and effect consequences |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) §§5–10/19 | Ownership, lifecycle fences, SSRF and deletion |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) | Reused presentation contracts |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md) §§10–12/21–25, [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Web flows and native parity handoff |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§9–13/17/19–23, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§3/5/7/10–12 | Persistence, revisions, bounds, endpoints and safe recovery |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§5/9–10/14 | Coding and real PostgreSQL/browser/security checks |
| [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Retention, release boundaries and traceability |

Dxx identifies the numbered specification. Task readings supplement this table. Specifications own exact fields, enums, formulas and limits; the phase defines implementation work and its evidence.

## 2. Entry, contract reconciliation and boundaries

Before an assigned implementation task, read current PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and DECISIONS_LOG. Inspect actual source, applicable directory instructions, Git state and unrelated changes. Search for moved prerequisites and record missing ones. Expected output paths guide work without restricting necessary investigation.

P01 provides isolated PostgreSQL, migrations, transactions, durable queue/outbox, safe scalars, API/client transports and test runners. P03 provides current principal, account lifecycle/epoch validation, expected-account checks and safe mutation outcomes. P02 provides fields, dialogs, conflict feedback, state labels and private-subtree reset. Use the exact task prerequisites below and their evidence; do not assume whole phases are completed. A live mail blocker does not block catalog tests using valid synthetic test principals and actual implemented authorization.

P04-S01-T001 must resolve the following contract gaps before affected implementation:

| Issue | Existing documents | Required resolution |
|---|---|---|
| Catalog duplicate candidates | FR-CAT-007 requires visible candidate behavior; D26 §7 has no dedicated candidate DTO/action | Freeze a bounded owner-only candidate projection or deliberate supported workflow with documented schemas; never invent an endpoint or merge items silently |
| Store filter | D13 §13 includes it; D26 CatalogQuery/SearchCatalogInput omit it | Synchronize scope/contracts explicitly; do not send an undeclared query or pretend required filter coverage passed |
| Default catalog ordering | D13 §13 says creation-descending; D26 §10.1 says updated-descending | Align policy with the exact frozen contract and update affected specifications/tests before implementation |
| Replacement | D13 describes a frozen retirement/create boundary; D26 permits attach-new/detach-old and has no atomic replace endpoint | Specify recoverable sequential behavior under current endpoints, or separately approve/synchronize a contract change; do not promise all-or-nothing replacement |

This plan records these gaps without changing the owning files or deciding requirement deferral. A material unresolved scope question leaves the task open; independent work proceeds only where its behavior is unambiguous. Unknown profile/version remains rejected under D26; incomplete supported-profile intent can be saved. An existing item whose profile loses support remains visibly unavailable, rather than being silently rematched by a generic title rule.

P04 implements intake, identity/review foundations, owned resolution intents and safe transport prerequisites with injected synthetic routes. Production candidate sources stay disabled unless separately evidenced rights/route capability exists. No live store, collection schedule, observation, ranking, chart or alert is completed here. P05 establishes attributable first-source metadata/acquisition; P06 integrates scheduling/manual-check admission; P07 establishes multi-store matching/comparison; P08 history; P09 rules/delivery; P11 complete native UI/device parity.

CatalogSummary remains the D26 bounded server projection. With no implemented source candidates, emit truthful no-eligible-price fields/reasons. An existing implemented eligible-price service must satisfy D16 and its own phase evidence. Do not manufacture a price, persist a fake production observation, return zero for unavailable facts or implement statistical baselines for each card. Missing required summary dependencies return the documented unavailable outcome.

## 3. Sprint register and execution records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P04-S01 | Owned items/categories, structured intent and duplicate candidates | 8 | NOT STARTED |
| P04-S02 | Safe links, binding revisions, support and resolution requests | 8 | NOT STARTED |
| P04-S03 | Search/cursors, edits/lifecycle and web flows | 8 | NOT STARTED |
| Total | Product catalog and store links | 24 | 0 accepted |

Each checkbox starts NOT STARTED, owner unassigned. Select the earliest dependency-ready task within authorization; one active task per agent. Applicable verification is part of each task, not postponed to closeout. All tasks record actual files, commands/test paths, versions, outcomes and limitations in `Evidence/P04/<task-id>_<subject>.md`, then update task/PROGRESS/HANDOFF and D32 bindings during implementation. Record blocker/decision changes when applicable. Authoring this document changes none of those records.

Use synthetic owner A/B, products and Store A/B fixtures; ordinary tests cannot contact retailers or use production secrets/catalogs. Evidence records no private search text, real saved URLs with secrets, account credentials or raw provider content. Native/controller/schema checks are distinct from complete native device acceptance.

## 4. Sprint P04-S01 — Private items, categories and purchase intent

### P04-S01-T001 — Freeze catalog contracts and execution baseline

- [ ] **P04-S01-T001** — Freeze catalog contracts and execution baseline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P01-S03-T001; P03-S02-T001 evidence for actual owner authorization.  
**Read:** D02 FR-CAT/FR-LINK; D13 §§4–6/11–15; D25 §9; D26 §§7/10.  
**Expected files:** Evidence/P04 baseline; decision log; synchronized owning contracts.

**Steps:** Inspect actual modules, registry/rights state and predecessor evidence. Resolve section 2 gaps, stable profile/quantity rules and mutation/status inventory. Identify independent ready work and later-source boundaries.

**Acceptance:** Duplicate candidates, filters, default sorting and replacement have one explicit supported contract; existing unknown-profile rejection and source disablement remain intact.

**Verification/evidence:** Review specification/schema agreement, actual authorization/control records and task readiness; unresolved material gaps leave this task open. Record task evidence and execution updates under section 3.

### P04-S01-T002 — Implement versioned intent profiles and exact quantity schemas

- [ ] **P04-S01-T002** — Implement versioned intent profiles and exact quantity schemas.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T001; P01-S03-T001.  
**Read:** D13 §§4–7; D25 §4; D26 §7.1.  
**Expected files:** server catalog profile registry; contracts intent/package schemas; pure validation fixtures.

**Steps:** Implement initial supported profile material fields, allowlisted keys, explicit unknown/not-applicable and conservative normalization. Validate exact base-unit quantities/package structure, profile versions and readiness; assign normalized values/provenance server-side.

**Acceptance:** 1 kg equals 1000 g only within dimension; two 500 g packs differ from one 1 kg; missing source fields are never inferred from intent; unsupported versions/keys fail exactly.

**Verification/evidence:** Independent quantity/attribute boundary fixtures, overflow/byte-count/package invariants and profile rejection cases; client/server schema compatibility checks. Record task evidence and execution updates under section 3.

### P04-S01-T003 — Implement owned catalog persistence and identity versions

- [ ] **P04-S01-T003** — Implement owned catalog persistence and identity versions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T002; P01-S02-T003, P01-S02-T004; P03-S01-T002.  
**Read:** D25 §§9/19–23; D26 §7; D20 §5.  
**Expected files:** reviewed catalog/category/listing/match schemas and migrations; server repositories.

**Steps:** Add owner-composite constraints, immutable intended identity snapshots, lifecycle/revision columns and relevant indexes. Add resolution/shared-reference prerequisites incrementally only as needed; reuse existing P01/P03 records.

**Acceptance:** Foreign category/parent/decision references fail; intentional duplicate items remain allowed; item identity history is immutable and no production reset is required.

**Verification/evidence:** Apply migrations to fresh/existing run-owned PG; test FK/unique constraints, index/query budgets and transaction behavior including invalid cross-owner references. Record task evidence and execution updates under section 3.

### P04-S01-T004 — Implement private category CRUD and assignment rules

- [ ] **P04-S01-T004** — Implement private category CRUD and assignment rules.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T003.  
**Read:** D13 §13; D25 §9.1; D26 §7.3; D28 CAT-04.  
**Expected files:** server category services/repos and typed API operations.

**Steps:** Use category-name-v1 normalization/uniqueness. Implement create/rename/assignment/removal with expected revisions and R-class outcomes. Delete only after explicit clearAssignments acknowledgement, clearing assignments and incrementing affected item revisions atomically.

**Acceptance:** Rename does not alter profile/identity; remove does not delete/pause items; concurrent assignment cannot resurrect a removed category; foreign category gives safe not-found.

**Verification/evidence:** Real-PG normalization/duplicate/remove-assignment races, ownership and rollback tests; API revision/idempotency and preserved item identity assertions. Record task evidence and execution updates under section 3.

### P04-S01-T005 — Implement private item creation and truthful read projection

- [ ] **P04-S01-T005** — Implement private item creation and truthful read projection.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T003; P03-S03-T007.  
**Read:** D13 §§3–5; D25 §9.2–9.3; D26 §7.1.  
**Expected files:** server create/detail services; CatalogItem/CatalogSummary serialization.

**Steps:** Create incomplete or ready supported-profile items, with optional owned category. Default active/trackingPaused/alertsPaused and no links/rules; derive safe summary using actual supported facts. Bind safe receipt and mutation/outbox transaction where needed.

**Acceptance:** Saved no-link item is valid/not-tracking; API accepts no URL arrays, source facts or owner IDs; unavailable price is null rather than zero; read exposes no other follower or operational identifier.

**Verification/evidence:** API/PG creation/reopen, null summary, unknown-field/category tampering and original-key replay tests; no source dispatch from create/detail. Record task evidence and execution updates under section 3.

### P04-S01-T006 — Implement cosmetic and material identity edits with fences

- [ ] **P04-S01-T006** — Implement cosmetic and material identity edits with fences.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T004, P04-S01-T005; P01-S02-T006.  
**Read:** D13 §§14–16; D25 §§9/20; D26 §§5/7.1.  
**Expected files:** server catalog edit/invalidation service and durable reevaluation intents.

**Steps:** Keep display/name/category changes distinct from complete intent replacement. Material change creates immutable version, increments identity/scope controls, immediately invalidates decisions and queues bounded reevaluation. Recheck owner/lifecycle/revisions at commit.

**Acceptance:** Correctness does not await a job; stale resolver/review cannot restore old authority; source facts and prior observations are never relabeled; cosmetic edits do not change identity revision.

**Verification/evidence:** Real-PG expected-revision, concurrent material edit/finalization and rollback tests with seeded synthetic decisions; inspect atomic invalidation/outbox and history-reference preservation. Record task evidence and execution updates under section 3.

### P04-S01-T007 — Implement visible duplicate candidates without merging

- [ ] **P04-S01-T007** — Implement visible duplicate candidates without merging.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T001, P04-S01-T005.  
**Read:** D02 FR-CAT-007; D13 §12; synchronized D26 candidate contract.  
**Expected files:** bounded owned candidate service/contract and presentation adapter.

**Steps:** Implement the reconciled candidate behavior using conservative declared intent/locator evidence. Scope candidate output to owner and retain distinct item identity; no automatic merge, transfer or deletion.

**Acceptance:** Potential duplicate is labeled as a candidate; name equality is not equivalence; intentional separate variants can stay separate; counts/results never disclose another owner.

**Verification/evidence:** Owner A/B and same-name/different-size/package fixtures; bounded query tests and schema validation; verify candidate inspection has no mutation/source effect. Record task evidence and execution updates under section 3.

### P04-S01-T008 — Verify item/category/intent gate

- [ ] **P04-S01-T008** — Verify item/category/intent gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T006, P04-S01-T007; P01-S03-T003, P01-S03-T004.  
**Read:** D28 §§9/14; D13 §19.  
**Expected files:** Evidence/P04 item/category gate and owning fixes.

**Steps:** Review item readiness, profile/quantity rules, category atomicity, duplicate candidates and edit fences against real PG and public contracts. Audit safe serialization and all default controls.

**Acceptance:** Required P04-S01 checks pass without fake prices/source authority; broader live matching remains explicitly unverified.

**Verification/evidence:** Run relevant CAT-01/02/04, OWN-01/03 and API-01/02 scoped cases plus migration/boundary/type checks; record actual assertions and limitations. Record task evidence and execution updates under section 3.

## 5. Sprint P04-S02 — Safe intake, binding lifecycle and resolution foundations

### P04-S02-T001 — Implement safe URL parsing and versioned locator normalization

- [ ] **P04-S02-T001** — Implement safe URL parsing and versioned locator normalization.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S01-T008.  
**Read:** D13 §§10–12; D14 §§3/9; D20 §8; D26 §7.4.  
**Expected files:** server listings intake/URL-rule registry; locator fixtures and schemas.

**Steps:** Parse bounded HTTPS input, reject credentials/internal/IP/unsafe ports/ambiguous encoding/checkout secrets and unapproved redirectors. Apply only reviewed route rules, retaining selected variant/seller parameters; safe unknown host remains unsupported.

**Acceptance:** No DNS or retailer fetch during parsing; substring hostname approval cannot pass; secret fragments are rejected before permitted fragment removal; normalized digest collision requires retained-value check.

**Verification/evidence:** Pure URL fixtures for encoded host/userinfo, lookalikes, explicit 443, variant parameters and unsupported links; assert zero resolver/socket calls from intake. Record task evidence and execution updates under section 3.

### P04-S02-T002 — Implement guarded external connection prerequisites

- [ ] **P04-S02-T002** — Implement guarded external connection prerequisites.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T001; P01-S02-T001.  
**Read:** D14 §§9–10; D20 §§9–10; D28 §10.4.  
**Expected files:** shared server safe resolver/dispatcher foundation; fake resolver/socket/redirect fixtures.

**Steps:** Freeze maintained address policy and enforce all resolved answers, selected-address socket binding, SNI/cert verification, peer checks, redirect/method/origin limits and cumulative resource ceilings. Deny unsafe answer mixes/proxy fallback before connection.

**Acceptance:** DNS precheck cannot be followed by uncontrolled relookup; every redirect is revalidated; blocked private/metadata destinations receive no actual connection; production retailer routes remain disabled.

**Verification/evidence:** Controlled injected transport tests for rebinding, mapped/transition IPv6, mixed answers, redirects, pool origin and time/size bounds; no probing real metadata/internal networks. Record deployed egress validation as later P05/P13 evidence. Record task evidence and execution updates under section 3.

### P04-S02-T003 — Implement attach persistence and concurrent duplicate limits

- [ ] **P04-S02-T003** — Implement attach persistence and concurrent duplicate limits.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T001; P04-S01-T003, P04-S01-T005.  
**Read:** D25 §9.4; D26 §§5/7.2–7.4.  
**Expected files:** server association attach/repository; typed client/API operation.

**Steps:** Persist safe association with interval 1800/3600 preference and disabled tracking. Enforce owner/item/locator constraints and 32 attached links transactionally; recognized source is not approved capability. Keep each submitted link a separate recoverable intent.

**Acceptance:** Attach succeeds as bookmark even if unsupported; duplicate active locator conflicts safely; concurrent attachments cannot exceed 32; replay cannot create another binding; one failure cannot discard other saved links.

**Verification/evidence:** Real-PG concurrent same-locator/max-link tests, digest-conflict comparison, schema/owner tampering and idempotency loss recovery; unsupported attach ledger has no fetch/outbox acquisition. Record task evidence and execution updates under section 3.

### P04-S02-T004 — Implement gated and coalesced resolution requests

- [ ] **P04-S02-T004** — Implement gated and coalesced resolution requests.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T003; P01-S02-T005, P01-S02-T006; P03-S02-T001.  
**Read:** D12 capability matrix; D14 §5; D25 §§11–12/17/20; D26 §7.4.  
**Expected files:** server resolution admission/receipts; safe outbox IDs and association status.

**Steps:** Admit one bounded active resolution intent per captured binding only through current permitted resolve capability and capacity. Coalesce existing work; project owned association state. Inject fixed synthetic route manifest for deterministic tests only.

**Acceptance:** No approved resolver means503 on explicit resolution and no queued bypass; ordinary safe bookmark remains saved; public receipt contains no global target/queue/private follower info.

**Verification/evidence:** Actual PG two-admitter/rollback/coalescing tests with fake rights registry; denied/suspended/expiry and cross-owner receipt cases; generation-bearing stable queue intent IDs only. Record task evidence and execution updates under section 3.

### P04-S02-T005 — Implement fenced metadata binding and duplicate convergence interface

- [ ] **P04-S02-T005** — Implement fenced metadata binding and duplicate convergence interface.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T004, P04-S02-T002; P04-S01-T006.  
**Read:** D13 §§7–8/12/14; D14 §§6/14; D25 §9.4–9.5; D26 §7.4.  
**Expected files:** resolution finalizer; attributable metadata projection; duplicate reconciliation service.

**Steps:** Accept typed attributed result from synthetic adapter through safe worker boundary, recheck item/binding/lifecycle/policy revisions before finalization. Preserve unknowns/provenance; earliest(createdAt,id) wins target convergence and loser becomes replaced/disabled.

**Acceptance:** Late result cannot reactivate detached/edited item; duplicate settings/selected-rule bindings are not silently transferred; current source permission loss hides restricted metadata; no fabricated price.

**Verification/evidence:** PG two-link convergence and edit/detach/policy-suspension barriers; decision/reference integrity and loser replacedById tests; future selected-rule invalidation contract retained for P09. Record task evidence and execution updates under section 3.

### P04-S02-T006 — Implement match evidence/read and guarded owner review foundations

- [ ] **P04-S02-T006** — Implement match evidence/read and guarded owner review foundations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T005; P04-S01-T002.  
**Read:** D13 §§7–9/16; D25 §9.5; D26 §7.2/7.4.  
**Expected files:** server match-decision primitive/read/confirmation service; synthetic attributable evidence tests.

**Steps:** Evaluate exact profile inputs conservatively and bind immutable decisions to current item/binding/target/evidence versions. Permit confirmation only for presented reviewAllowed evidence satisfying all material facts; never accept client-normalized/source facts or status.

**Acceptance:** Known contradiction and missing critical source evidence remain excluded; stale/expired decision cannot confirm; known 1 kg/1000 g may agree while two 500 g packs cannot.

**Verification/evidence:** Independent mismatch/unknown/provenance tests plus PG double-confirmation and material-version race; source facts only from synthetic attributed fixtures here, actual adapter matching qualification P05/P07. Record task evidence and execution updates under section 3.

### P04-S02-T007 — Implement association controls, detach and recoverable replacement

- [ ] **P04-S02-T007** — Implement association controls, detach and recoverable replacement.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T006; P03-S03-T006.  
**Read:** D13 §15; D25 §9.4; D26 §7.4; D18 dispatch boundary.  
**Expected files:** association controls/detach service; replacement action controller; lifecycle hooks.

**Steps:** Store tracking preference separately from effective admission. Deny unavailable match/rights/capacity demand; detach withdraws owner scope and preserves permitted old binding references. Implement reconciled attach-new/detach-old progression with separate receipts/revisions and explicit partial result.

**Acceptance:** Invalid new URL cannot destroy old association; unattached/unsupported match cannot enable effective tracking; lost attach response reconciles before retry/detach; replacement inherits no match/history/settings.

**Verification/evidence:** PG owner/control/detach races and replacement partial/lost-response tests; another owner shared reference survives; later scheduler/dispatch integration obligations remain open P06/P09. Record task evidence and execution updates under section 3.

### P04-S02-T008 — Verify link safety, evidence and lifecycle gate

- [ ] **P04-S02-T008** — Verify link safety, evidence and lifecycle gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T007; P01-S03-T003.  
**Read:** D28 CAT-02/03/05/06 and OWN/API; D20 §22.  
**Expected files:** Evidence/P04 link gate and security/state fixtures.

**Steps:** Run safety, attachment, coalescing, current-revision finalization, duplicate convergence and review negatives. Verify unsupported routes and fake production selection cannot acquire data.

**Acceptance:** Both syntax/intake and actual-connection prerequisites have scoped evidence; fixture resolver cannot approve a retailer or count as live metadata/collection.

**Verification/evidence:** Targeted URL/SSRF harness, PG worker-race, contract and secret/build checks; record production egress/live-source/observation checks still assigned to P05/P06/P07/P13. Record task evidence and execution updates under section 3.

## 6. Sprint P04-S03 — Catalog queries, lifecycle and web workflows

### P04-S03-T001 — Implement bounded owned search, filters and stable cursors

- [ ] **P04-S03-T001** — Implement bounded owned search, filters and stable cursors.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S02-T008.  
**Read:** D13 §13; synchronized D26 §§7.1/10.1; D25 §21.  
**Expected files:** server catalog/category queries, cursor service and safe summary integration.

**Steps:** Implement exact reconciled filters/order, plain-text owner search, deterministic tie breakers and fixed cutoff. Bind expiring cursors to owner/operation/filters/limit/order; use indexed bounded query plans and safe list summaries.

**Acceptance:** No global/regex/SQL search or fetch-all; private search stays in POST body/redacted logs; category foreign IDs cannot expose data; summary scope overflow never truncates to cheapest subset.

**Verification/evidence:** Real-PG mixed-owner/filter/tie/pagination/cutoff and expired/tampered cursor tests; query budget/explain evidence; no per-card source fan-out or invented totals. Record task evidence and execution updates under section 3.

### P04-S03-T002 — Implement item controls, archive/restore/remove and cleanup hooks

- [ ] **P04-S03-T002** — Implement item controls, archive/restore/remove and cleanup hooks.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T001; P04-S02-T007; P03-S03-T006.  
**Read:** D13 §§14–16; D25 §§9/17/20/22; D26 §7.1/7.3.  
**Expected files:** server item lifecycle/control services; cleanup/outbox hooks.

**Steps:** Pause removes only current owner demand; alert pause remains separate. Archive suppresses demand/effects; restore returns active with tracking/alerts paused. Logical removal revokes scope before resumable private cleanup and integrates account deletion.

**Acceptance:** No historical catch-up/relabel; another active owner target/history survives; already-authorized external call may complete; physical cleanup status cannot be claimed from logical removal.

**Verification/evidence:** PG archive/restore/remove vs resolution/identity edit, deletion retry and retained references; fake demand/effect hook assertions now, full scheduler/provider barriers P06/P09/P12. Record task evidence and execution updates under section 3.

### P04-S03-T003 — Complete catalog/link API schemas and safe client outcomes

- [ ] **P04-S03-T003** — Complete catalog/link API schemas and safe client outcomes.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T002; P03-S03-T007; P01-S03-T002.  
**Read:** D26 §§2–3/5/7/10–12; D28 API-01–04.  
**Expected files:** contracts/api-client catalog operations; Fastify routes and OpenAPI inventory.

**Steps:** Expose included category/item/association/resolution/match operations with exact revisions, R-class receipts and no-store DTOs. Manual price-check routes remain capability-unavailable until P06 implements valid admission; do not return fake accepted job.

**Acceptance:** Resource/nested/receipt owner checks precede effects; foreign/missing IDs share not-found; replay projects current safe DTO or explicit unavailable; schema never reveals target/run/followers.

**Verification/evidence:** Raw-wire/schema/OpenAPI, expected-account/CSRF/native transport and current receipt replay tests; record included/deferred route inventory rather than claim every D26 route implemented. Record task evidence and execution updates under section 3.

### P04-S03-T004 — Integrate catalog browsing, categories and duplicate candidate UI

- [ ] **P04-S03-T004** — Integrate catalog browsing, categories and duplicate candidate UI.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T003; P02-S02-T006; P03-S04-T002.  
**Read:** D23 §§10/21/24; D22 §§15/26; D07 query/forms.  
**Expected files:** apps/web/src/features/catalog/ list/category views and hooks.

**Steps:** Consume canonical server cards/rows with readiness/no-price/control labels. Implement explicit search, combined filters, pagination and category CRUD; show reconciled bounded duplicate candidates without merge. Reset cursor on filters; preserve scope and clear private text on owner change.

**Acceptance:** No keystroke autosend or private search in URL/storage; empty catalog differs from no-match; invalid category free text is not an ID; gallery data never fills actual account state.

**Verification/evidence:** Built SPA against real isolated API: search/filters/page/reload/category changes/duplicate/no-price journeys; count requests, keyboard/error focus and both-theme long-text review. Record task evidence and execution updates under section 3.

### P04-S03-T005 — Integrate item create/edit and per-link partial-success flows

- [ ] **P04-S03-T005** — Integrate item create/edit and per-link partial-success flows.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T004; P02-S02-T003, P02-S02-T007.  
**Read:** D23 §11/22–23; D13 §§4–6/10; D26 §7.  
**Expected files:** web catalog forms and listings attachment controller.

**Steps:** Compose personal name/category and structured identity fields. Save item then separately attach supplied links, retain each step outcome/receipt. Capture revisions; preserve safe dirty draft on refetch/conflict; source suggestions require deliberate review.

**Acceptance:** Failed link does not erase item/successful links; lost item result reconciles before recreating; metadata never silently replaces intent; unknown fields stay explicit; no offline replay queue.

**Verification/evidence:** Built web interrupted wizard, duplicate/invalid/unsupported link, stale edit and lost-response cases; same-owner/new-generation reset and late callback tests. Record task evidence and execution updates under section 3.

### P04-S03-T006 — Integrate detail, match review and explicit lifecycle actions

- [ ] **P04-S03-T006** — Integrate detail, match review and explicit lifecycle actions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T005; P02-S02-T005; P02-S03-T001.  
**Read:** D23 §12; D22 §§16/19–20/26; D13 §15; D26 §7.4.  
**Expected files:** web listing/detail/review components and lifecycle confirmations; typed native parity handoff.

**Steps:** Display independent support/resolution/match/preference/effective states and read-only source facts. Wire safe explicit retry/review/detach/replace/item controls/archive/restore/remove; poll only within owning platform budgets and stop conditions. Keep deferred check/history/rule functionality accurately unavailable.

**Acceptance:** No Force equivalent; open/mount never fetches retailer or enables rule; restore stays paused; original retained binding remains labeled; pending old callback cannot enter another item/owner.

**Verification/evidence:** Built web decision expiry/mismatch/unsupported/replacement/restore journeys, focus/conflict and unmount/owner-switch polling tests; native schema/consumer check only, native screens/devices P11. Record task evidence and execution updates under section 3.

### P04-S03-T007 — Verify integrated catalog security and web acceptance

- [ ] **P04-S03-T007** — Verify integrated catalog security and web acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T006; P01-S03-T003.  
**Read:** D10 UJ-004/006–011/021; D28 §§9–10/14; D20 §22.  
**Expected files:** Evidence/P04 integrated gate; concrete endpoint/test inventory and fixes.

**Steps:** Exercise two isolated owners through real API/PG and built web. Test nested IDs/filters/cursors/replays, stale identity work, category races, duplicate convergence, lifecycle shutdown and intake/connection safety. Review logs/client assets and accessibility.

**Acceptance:** All mandatory P04 intake/lifecycle checks pass; no cross-owner read/write/status or source-secret leak; fixture matching is not source approval, current-price or complete native acceptance.

**Verification/evidence:** Run CAT-01–06, OWN-01/03, scoped OWN-02 interface assertion, API-01–03 and URL/connection security cases; record exact runtime/browser and manual keyboard/screen-reader coverage plus deferred modules. Record task evidence and execution updates under section 3.

### P04-S03-T008 — Reconcile traceability and prepare catalog/source handoff

- [ ] **P04-S03-T008** — Reconcile traceability and prepare catalog/source handoff.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P04-S03-T007 and all other 22 P04 tasks accepted.  
**Read:** protocol; master §6.5; D32; D13 §20.  
**Expected files:** phase/PROGRESS/HANDOFF; D32 bindings; Evidence/P04 closeout.

**Steps:** Audit all task/check evidence, synchronized contract gaps and component/API inventories. Hand off safe resolver/binding/intent/review interfaces to source phases, lifecycle/demand hooks to scheduler/rules and native DTO/controller obligations.

**Acceptance:** 24/24 only when supported; missing mandatory check leaves phase open; every FR-CAT/FR-LINK contribution retains later live metadata/matching/history/delivery/native obligations.

**Verification/evidence:** Review counts and evidence links, requirement/test binding and dependency-ready next task; no production retailer or full-MVP support claim. Record task evidence and execution updates under section 3.

## 7. Exact-contract and verification gates

Use synchronized D13/D25/D26 after S01-T001, not independently invented component enums. The reminders below preserve important boundaries without replacing the contracts.

| Area | Required assertion |
|---|---|
| Owned catalog | Personal name/category is distinct from source facts; incomplete supported intent can persist; category is flat/nullable and independent of matching profile |
| Identity | Exact dimension/package representation; unknown is not a wildcard; profile/version/material changes invalidate current decisions immediately |
| Defaults | New item active, trackingPaused=true, alertsPaused=true; attached binding trackingEnabled=false; requested interval default 3600 and only 1800/3600 accepted |
| Link bounds | At most 32 attached associations per item; independent eight-binding calculation limit does not reduce storage by silently dropping links |
| Safety | HTTPS/443 public reviewed routes; no secret/userinfo/internal/literal address intake; actual DNS/socket/redirect enforcement before permitted acquisition |
| Resolution | Permission/capacity gated, durable and coalesced by current binding; no inline fetch; unavailable resolution does not erase saved bookmark |
| Duplicates | Active locator/target business constraints survive receipt expiry; convergence earliest(createdAt,id), loser replaced/disabled; no silent settings/rule transfer |
| Review | Only exact current presented evidence/revisions; unknown critical source facts or contradictions cannot be confirmed away |
| Query | Exact synchronized sorts/filters, stable ID tie breaks, bounded pages and 15-minute owner-bound cursor; no private search text in URLs |
| Lifecycle | Cosmetic and material edits differ; archive withdraws owner demand; restore paused; detach/replacement keeps old identity references and does not retarget rules |
| Lost response | Same intent/key R-class recovery and current-owner outcome; no unconditional wizard or replacement replay; unavailable receipt is not rollback |

Production source capability cannot be changed by a synthetic route, resolved DTO, confirmed match or successful safe-transport test. P05/P07 supply permitted live metadata/equivalence and price data. P06 owns real schedule/coalesced manual-check behavior. If those dependencies do not exist, show truthful unavailable states; never count a placeholder response as accepted background work.

| Gate | Owning task | Required environment | Initial status |
|---|---|---|---|
| Catalog contract-gap reconciliation | P04-S01-T001 | Specification/decision review | NOT RUN |
| Profile/quantity/persistence integrity | P04-S01-T002–T003 | Independent synthetic vectors and isolated PG | NOT RUN |
| Category/item/edit/duplicate foundations | P04-S01-T008 | API/service with real PG | NOT RUN |
| URL/actual-connection prerequisites | P04-S02-T001–T002 | Controlled resolver/dispatcher fixtures | NOT RUN |
| Link/resolution/match/lifecycle foundations | P04-S02-T008 | PG/outbox/worker with synthetic approved test manifest | NOT RUN |
| Bounded query and lifecycle behavior | P04-S03-T001–T002 | Real PG, fake effect consumers | NOT RUN |
| Catalog/link contract inventory | P04-S03-T003 | Schema/OpenAPI/raw-wire and API tests | NOT RUN |
| Accessible web catalog workflows | P04-S03-T004–T006 | Built SPA and isolated real API | NOT RUN |
| Integrated security/owner/state acceptance | P04-S03-T007 | Combined attributable evidence | NOT RUN |

Use actual P01 command wiring/package selectors after inspecting source: lint/typecheck/import boundaries, unit, guarded migration/PG integration, API/raw-wire, built-web journeys and native contract/bundle checks. Add missing meaningful interfaces in their owning tasks, never empty-success scripts. Inspect query plans for documented budgets using representative bounded synthetic datasets, without inventing a new server performance target.

Use deterministic clocks and controlled barriers for concurrency; no flaky sleeps or actual internal/metadata probes. Accessibility evidence covers labels, error focus, keyboard, non-color cues, both themes, long content and declared browser/assistive-technology rows. Missing mandatory coverage leaves its task open; exact native/device/full-product checks remain separate. Reuse passing evidence unless edits/failures/unresolved concerns justify rerunning it.

## 8. Traceability and downstream completion

| Requirement | P04 contribution | Later obligation |
|---|---|---|
| FR-CAT-001/002 | S01-T002–T006; S03-T005 | Native reopen/edit parity and actual source/history invalidation integration |
| FR-CAT-003 | S01-T004; S03-T004 | Complete native category UX in P11 |
| FR-CAT-004 | S01 contract reconciliation; S03-T001/T004 | Final platform parity and workload acceptance |
| FR-CAT-005/006 | S02-T007; S03-T002/T006 | Real scheduler demand and unsent dispatch fences in P06/P09/P12 |
| FR-CAT-007 | S01-T007; S02-T003/T005; S03-T004 | Actual adapter URL/target convergence under enabled sources |
| FR-LINK-001/002 | S02-T001–T005; S03-T005 | Approved per-source URL/transport and real resolution qualification P05/P07 |
| FR-LINK-003/004 | Typed metadata/provenance, synthetic matching/review and stale-result fences S02-T005–T006 | Actual attributable adapter metadata and exact equivalence P05/P07; allowed images remain separately gated |
| FR-LINK-005/006 | Support/lifecycle/replacement states S02-T007; S03-T006 | Real collection results, old-history queries and rules/delivery P06/P08/P09 |
| FR-AUTH-006; AS-001 | Owned parent/resource/filter/cursor/receipt checks and client generation reset | Future history/rules/destinations/workers and cross-module isolation P12 |

Read actual D02/D10/D32 requirement/journey rows before updating bindings. Link concrete task IDs to actual test names/evidence; a contribution does not close a requirement's remaining live/native/system acceptance. Fixture metadata/match can establish deterministic policy, not store rights or production equivalence. No chart/baseline/live price-alert or backup-restore gate closes here.

P05 must use safe route/connection primitives and current binding/policy finalization before returning attributable source facts. P06 must integrate pause/archive/detach/remove/account deletion with shared demand and private receipts. P07 extends equivalence to independently validated stores without transitive or title-only assumptions. P08 authorizes retained detached/previous-identity history as distinct segments. P09 binds selected-rule invalidation, all-scope reevaluation and dispatch authorization; no old qualifying observation is replayed. P11 completes native screens/device checks. P12/P13 verify cross-module purge/restore and deployed egress/resources before release.

Source images are disabled under current D23/D26 until the separate image permission/transport/display gate is passed. Matching does not certify product authenticity or seller quality. Automatic store discovery, imports, global catalog, alternative-pack optimization, forced matching, offline writes and commercial matching services remain outside scope.

## 9. Initial progress, exit and handoff

| Initial record | Value |
|---|---|
| P04 state | NOT STARTED |
| P04-S01 | 0/8 accepted |
| P04-S02 | 0/8 accepted |
| P04-S03 | 0/8 accepted |
| Total | 0/24 accepted |
| Active task | None |
| Implementation/database/browser/security verification | NOT RUN |
| Known contract gaps | Duplicate-candidate projection, store filter, default ordering and replacement progression unresolved in this plan |
| Next execution task | P04-S01-T001 after entry prerequisites |

The phase is DONE only after 24 accepted tasks, all applicable mandatory checks and matching phase/control/D32 records. Live retailer access is a later gate and is not required for these defined synthetic intake/lifecycle tasks. A missing mandatory local database/browser/security check leaves its task and phase open; do not lower acceptance or mistake an external-store blocker for a blanket stop on independent work.

Handoff includes synchronized contracts/decisions, registry/quantity rules, exact owner/revision/lifecycle services, safe link and connection APIs, durable resolution/finalization state, duplicate reconciliation, current supported route inventory, truthful summary states, native contract interfaces, actual verification and explicit later obligations. Identify the next ready task with actual evidence and unavailable resources. Do not infer implementation progress from this document's existence.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
