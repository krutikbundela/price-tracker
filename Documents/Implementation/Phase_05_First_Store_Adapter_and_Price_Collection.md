# Phase 05 — First Store Adapter and Price Collection

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_05_First_Store_Adapter_and_Price_Collection.md`  
> Phase: P05  
> Status: NOT STARTED  
> Plan: three sprints, 26 atomic tasks; accepted tasks 0/26.  
> Parser, database, transport, resource and live-source verification: NOT RUN.

## 1. Goal and authority

Implement the first individually permitted store route through a bounded backend adapter. Resolve attributable selected-product metadata separately from acquiring price/availability facts. Normalize exact money and time evidence, retain observations independently from failed attempts, and publish only against current identity, permission and durable worker authority.

This plan authors no code, migration, provider credential, retailer request or operational enablement. Candidate names do not select the first store: P00 evidence determines the route. The phase can deliver verified synthetic foundations while its distinct source selection/live tasks remain blocked; it cannot declare the first integration complete until those tasks pass.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Instructions, reading order and agreed filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.6 | Task execution, three sprints and first-source exit |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 01](Phase_01_Foundation_and_Tooling.md), [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md) | Source/resource evidence, server/queue/PG and owned bindings/safe transport |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | Collection, metadata, price and live acceptance identifiers |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Verified dependencies, process boundaries and server paths |
| [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](../11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md), [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md) | Access/use, quotas, no-new-spending and enablement evidence |
| [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md) | Selected identity, adapters, manifests, transport, parsing and validation |
| [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md) | Admission/claims/quotas, exact money, freshness and quality barriers |
| [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Later fact consumption, corrections and notification boundaries |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) §§5–10/17–19 | Ownership, actual connection enforcement, evidence and deletion |
| [22_Component_Documentation.md](../22_Component_Documentation.md), [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Truthful fact/state presentation and later client parity |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§10–13/17/19–23, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§6–8/10–12 | Exact persistence, DTOs, constraints, safe capabilities and reads |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§7–12/17 | Coding, fixtures, concurrency and separate live gates |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Configuration, retention, release qualification and traceability |

Dxx denotes a numbered specification. Task readings supplement this table. Exact source endpoints, parsers, credentials, price meanings, limits and policy versions must come from evidenced manifests and authoritative contracts, never a generic remembered retailer schema.

## 2. Entry and safe progression

Read actual PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and DECISIONS_LOG before implementation. Inspect source, applicable directory instructions, Git state and unrelated changes; search for moved prerequisites. Review P01's actual configuration/PG/transaction/queue/outbox/test evidence and P04's current owned binding, profile, resolution-finalizer, URL and connection interfaces.

Keep distinct implementation and live prerequisites:

| Work | Prerequisites |
|---|---|
| Portable internal adapter schemas, registry and synthetic fixtures | Consistent D12–D16/D25 contracts and P01 server/test foundations; no live route required |
| Source-specific parser/URL rules | Fixed source candidate, attributable documented schema/identity semantics and permitted fixture provenance; uncertainty stays explicit |
| Runtime source acquisition | Current positive P00 route/rights/resource evidence, exact reviewed manifest, current durable controls and bounded execution authority |
| Live acceptance/enablement | All applicable deterministic safety/persistence gates plus predeclared bounded procedure, permitted account/context/target and actual measured source results |

No first store is selected in this document. Amazon, Flipkart, Myntra and Nutrabay remain candidates. If none qualify, source-specific/live tasks stay BLOCKED; use a clearly synthetic Store A for independent foundational checks only. Never map it to an actual enabled retailer, invent source permission or select the easiest page to scrape.

Inspect actual P00 candidate assessments, selected-source decisions, controlled route samples and handoff. Review current evidence at execution; past preliminary success is not application integration approval. Source rights are separate for acquisition, cache/history, derived signals, web/native display and notification use. Enable only demonstrated permitted capabilities; narrower preview does not complete the full MVP.

P05 uses D15 minimum durable admission, quota, claim/generation, retry/deadline and shutdown controls before any network request. P06 later completes recurring shared cadence, manual-check API/coalescing UX, full downtime reconciliation, load and closed-client proof. Do not postpone essential safety to P06, add a temporary setInterval collector or invent a third run kind: use the exact scheduled/manual records and trusted internal admission interface.

Direct API/feed/page routes are preferred only when permitted and usable. A page route requires the tested robots policy; an API/feed follows its own license. Renderer is disabled by default. If the selected route requires it, all D14 §§12–13 separate-process/egress/resource gates become mandatory in S01-T005 before that route can pass; absent enforcement blocks the route. Missing selector, CAPTCHA, login wall or access denial is a failure/blocked outcome, not automatic browser/stealth/proxy fallback.

All ordinary tests use synthetic or rights-compliant sanitized inputs and fake acquisition ports with real isolated PostgreSQL where required. Live source traffic needs its own assigned bounded procedure and authorization. This filename request supplies no external execution or deployment permission. No real notification is sent in P05.

## 3. Sprint register and task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P05-S01 | Adapter contract/manifest, source parser and bounded acquisition | 8 | NOT STARTED |
| P05-S02 | Metadata resolution, exact normalization and immutable finalization | 10 | NOT STARTED |
| P05-S03 | First-source projections, integrated tests and live validation | 8 | NOT STARTED |
| Total | First store adapter and price collection | 26 | 0 accepted |

Every task begins NOT STARTED, owner unassigned, with one unchecked checkbox. One task is active per agent. Select dependency-ready work within scope; sprint grouping is not a strict barrier. S01-T002's source assessment can block while S01-T003/T004 and generic S02 foundations proceed.

Applicable checks belong to each task before DONE. For every task record actual files, command/test names, runtime/policy versions, outcomes and limitations at `Evidence/P05/<task-id>_<subject>.md`, then update phase/PROGRESS/HANDOFF and D32 during implementation. Decisions/blockers synchronize owning specifications. Authoring this document updates no execution records.

Raw retailer bodies/traces/screenshots are not default evidence. Keep fixture licensing/provenance and permitted bounded retention; redact credentials, personal context, private catalog/URLs and operational secrets. Queue payloads contain minimal stable IDs, not raw pages, prices pretending to be authorized facts, provider keys or personal thresholds.

## 4. Sprint P05-S01 — Adapter boundaries and source acquisition

### P05-S01-T001 — Establish adapter execution baseline and schema authority

- [ ] **P05-S01-T001** — Establish adapter execution baseline and schema authority.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P01-S01-T004, P01-S03-T001.  
**Read:** D04/D09; D12–D16; D25/D26; P04 interfaces.  
**Expected files:** Evidence/P05 baseline; internal contract/phase prerequisite inventory.

**Steps:** Inspect existing transport, profile/match, admission, registry and storage code. Reconcile any conflicts in identity/time/role/outcome/lock contracts before dependent implementation. Inventory exact shared versus private boundaries and effect-disabled runtime composition.

**Acceptance:** No imaginary store endpoint/parser is treated as a contract; source-specific and synthetic/live prerequisites are distinct and missing resources have named blockers.

**Verification/evidence:** Review actual source/evidence, contract agreement and next ready task; no network or account mutation is needed. Record task evidence and execution updates under section 3.

### P05-S01-T002 — Qualify and freeze the first candidate route specification

- [ ] **P05-S01-T002** — Qualify and freeze the first candidate route specification.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T001; applicable current P00 assessment/selection/route-sample evidence.  
**Read:** D11/D12; D14 §§3/6/16/18; D31.  
**Expected files:** first-source route/permission/schema dossier; dated selected-source decision.

**Steps:** Choose only a positively evidenced route. Freeze approved hosts/methods/paths, schema, exact selected identity/seller/context, currency/roles, age model, use rights, limits and no-new-charge account terms. Independently review representative facts without inventing missing fields.

**Acceptance:** Candidate name/key is not approval; missing required fields/rights/resources leaves this task BLOCKED; synthetic substitute cannot satisfy it.

**Verification/evidence:** Audit attributable current evidence and exact documented route schema, selected-profile/sample coverage and live-plan prerequisites; check current provider terms through official sources at execution where needed. Record task evidence and execution updates under section 3.

### P05-S01-T003 — Implement server-only adapter schemas and validated registry

- [ ] **P05-S01-T003** — Implement server-only adapter schemas and validated registry.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T001; P01-S02-T001.  
**Read:** D14 §§2–4/8; D25 source policy; D26 §6.  
**Expected files:** packages/server/src/collection/adapter.ts and adapter-registry.ts; runtime schemas.

**Steps:** Define recognize/resolve/collect and typed fact/non-fact results with exact execution budget/cancellation/provenance. Validate code/manifest compatibility and capability projection; imports/construction are inert; synthetic registry is explicit test-only composition.

**Acceptance:** Adapter imports no SQL/timers/alerts or owner thresholds; missing permission/quotas/identity-age/destination config cannot make a route ready; API secrets never enter capability DTO.

**Verification/evidence:** Schema/discriminant/invalid-manifest tests, import-effect and server/client boundary checks; production config cannot select test adapter or faked enabled status. Record task evidence and execution updates under section 3.

### P05-S01-T004 — Create independently reviewed fixture and parser harness

- [ ] **P05-S01-T004** — Create independently reviewed fixture and parser harness.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T003; P01-S03-T003, P01-S03-T004.  
**Read:** D14 §17; D28 §7.3/11; D12 retention.  
**Expected files:** packages/test-support/fixtures/stores/ manifests and pure parser harness.

**Steps:** Build explicit synthetic fixtures for variants, unknowns, roles/currency, ambiguity, blocks/schema drift and malformed/oversized data. Add source-specific fixtures only with documented provenance/use permission. Expected outputs are independently reviewed, not copied from parser output.

**Acceptance:** No live credentials/private retail session or unlicensed raw capture; fixtures retain acquisition/schema/permission versions and expiry; pure parser runs cannot access network.

**Verification/evidence:** Validate fixture manifests/redaction, expected facts and forbidden transport calls; guarded test composition and deterministic replay. Record task evidence and execution updates under section 3.

### P05-S01-T005 — Integrate actual connection and bounded parser execution

- [ ] **P05-S01-T005** — Integrate actual connection and bounded parser execution.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T003; P04-S02-T002; P01-S02-T001.  
**Read:** D14 §§9–13; D20 §§8–10; D15 quotas.  
**Expected files:** server integrations/http and isolated parser task runtime; optional gated browser runtime only if selected route needs it.

**Steps:** Reuse tested DNS/socket/redirect controls; add route method/path/credential scoping, byte/time/request budgets and hard parser termination. Reject hidden SDK retries/proxies/credential forwarding. If renderer is required, separately enforce all browser egress/protocol/subresource/resource limits before route readiness.

**Acceptance:** No request escapes logical attempt budget; CPU parser timeout actually terminates task; credential-bearing redirect cannot leak; unproven renderer remains disabled.

**Verification/evidence:** Injected HTTP/socket/TLS/redirect/decompression/slow-body and parser-overrun tests; renderer conditional tests if included; record actual measured runtime ceilings, no real internal probes. Record task evidence and execution updates under section 3.

### P05-S01-T006 — Implement robots and route acquisition policy

- [ ] **P05-S01-T006** — Implement robots and route acquisition policy.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T005.  
**Read:** D14 §§10–12; D12 access policy; D15 §11.  
**Expected files:** route acquisition port; robots parser/cache where page routes apply.

**Steps:** Gate every outbound hop by current route controls and quota. Page routes enforce initial-authority robots groups/path/encoding, safe redirect chain/cache and fail-closed outcomes. API/feed routes explicitly declare applicability without inferring license from robots.

**Acceptance:** Robots 404/410 is not permission;403/429/challenge/network/5xx cannot allow a crawl; stale cache does not bypass refresh failure; all dependencies consume shared budgets.

**Verification/evidence:** Robots path/group/encoding and age/redirect fixtures if applicable, plus API/feed policy tests; no actual page acquisition in ordinary checks. Record task evidence and execution updates under section 3.

### P05-S01-T007 — Implement first-source recognition, resolution and extraction

- [ ] **P05-S01-T007** — Implement first-source recognition, resolution and extraction.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T002, P05-S01-T004, P05-S01-T006.  
**Read:** frozen first-source dossier; D14 §§4–8/12; D13 §§6–8.  
**Expected files:** packages/server/src/collection/stores/<validated-store-key>/ adapter/parser and tests.

**Steps:** Implement exact URL/identifier rules, selected-variant/seller evidence and bounded source-role parsing. Preserve lexical amount precision, source/cache times and unknowns. Resolve returns metadata only; collect returns facts/non-facts through injected port.

**Acceptance:** No incidental resolution price becomes observation; title/MRP/range/conditional amount cannot substitute selected listed amount; identity conflicts and challenge 200 produce typed failures; no parser side effects.

**Verification/evidence:** Independent first-source fixture tests for significant parameters/variants, changed schemas, missing data, wrong context/currency and precision; actual parser versus expected facts, no live traffic. Record task evidence and execution updates under section 3.

### P05-S01-T008 — Verify adapter and acquisition gate

- [ ] **P05-S01-T008** — Verify adapter and acquisition gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T007.  
**Read:** D14 §18; D28 ADAPT-01–04 and §10.4.  
**Expected files:** Evidence/P05 adapter gate; affected fixes.

**Steps:** Run registry/fixture/recognition/extraction/safe transport/parser/robots checks for selected route. Confirm mandatory renderer restrictions if included and all limits/capability boundaries.

**Acceptance:** Selected deterministic adapter is verified without implying live enablement; absent source route/mandatory enforcement keeps this gate open while generic tasks may pass independently.

**Verification/evidence:** Execute focused source tests, schema/import/build and security harness; record route/fixture/runtime versions and external live gates explicitly. Record task evidence and execution updates under section 3.

## 5. Sprint P05-S02 — Resolution, normalization and durable facts

### P05-S02-T001 — Implement source/target/run/fact persistence constraints

- [ ] **P05-S02-T001** — Implement source/target/run/fact persistence constraints.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T003; P04-S01-T003; P01-S02-T003, P01-S02-T004.  
**Read:** D25 §§10–13/17/19–23; D15 record contracts.  
**Expected files:** reviewed source/context/target/version/run/attempt/candidate/review/barrier schemas/migrations.

**Steps:** Add needed records incrementally, reusing P04 resolution and P01 outbox. Enforce target/context collision-safe identity, immutable segments, one active run/accepted observation, unique attempt/order provenance, rights/time/null invariants and query indexes.

**Acceptance:** Same amount on distinct runs is allowed; one run cannot accept two observations; source version and owner binding remain distinct; constraints forbid cross-segment fact/attempt refs.

**Verification/evidence:** Fresh/existing isolated PG migrations, FK/unique/deferred-cycle/overflow/null checks and rollback compatibility review; no production reset or fabricated source seed. Record task evidence and execution updates under section 3.

### P05-S02-T002 — Implement minimum durable admission, claim and quota safety

- [ ] **P05-S02-T002** — Implement minimum durable admission, claim and quota safety.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T001; P01-S02-T005, P01-S02-T006; P04-S02-T004.  
**Read:** D15 §§7–14/16–18; D25 §§11–12/20; D14 §14.  
**Expected files:** server run/attempt admission and claim interfaces; worker composition and shared quota service.

**Steps:** Admit trusted bounded collection work only for current eligible shared demand/rights/capacity. Reserve applicable global/source/account/dependency quotas atomically; persist attempt before network, lease/generation/deadline/retry counters and fixed run expiry. Reuse exact scheduled/manual kinds.

**Acceptance:** No duplicate active target run; stale lease cannot publish; worker crash cannot clear suspension or refund uncertain request quota; adapters never self-retry. Recurring schedule/manual user API remains P06.

**Verification/evidence:** Real-PG competing admission/claim/restart/quota tests and saved timing/counter bounds; capture mandatory D15 safety scope now and exact P06 extension obligations. Record task evidence and execution updates under section 3.

### P05-S02-T003 — Integrate attributable metadata resolution and binding finalization

- [ ] **P05-S02-T003** — Integrate attributable metadata resolution and binding finalization.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T001, P05-S02-T002; P05-S01-T008; P04-S02-T005, P04-S02-T006.  
**Read:** D14 §§5–6/14; D13 §7; D25 §§9–11/20.  
**Expected files:** resolution worker consumer; source identity/context/version repositories and private match finalizer.

**Steps:** Run selected-source resolve separately, authorize current binding/policy and acquire outside locks. Persist selected metadata/context/target and current private decision only against captured revisions. Refresh identity evidence through bounded revalidation, without requiring prior fresh match as a circular prerequisite.

**Acceptance:** Late result cannot rebind edited/detached item; unknown source facts remain unknown; duplicate convergence preserves P04 policy; no observation from resolution response.

**Verification/evidence:** PG resolution/edit/detach/policy barriers with first-source fixtures; matching/source evidence expiry and target/context collision checks; attributed live fields still need S03 evidence. Record task evidence and execution updates under section 3.

### P05-S02-T004 — Implement exact currency, price roles, fees and offer normalization

- [ ] **P05-S02-T004** — Implement exact currency, price roles, fees and offer normalization.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T001; P05-S01-T004; P04-S01-T002.  
**Read:** D16 §§3–8; D25 §13; D26 price schemas.  
**Expected files:** packages/server/src/collection/normalization.ts and pure exact-money modules.

**Steps:** Parse declared INR units/locale grammar exactly using digits/BigInt. Separate unconditional listed/conditional/MRP/components, known zero fee versus unknown/not-applicable, complete totals and availability-independent facts. Validate precision/application bounds and source roles.

**Acceptance:** No floating rounding, stripped-digit guess or missing-to-zero; nonzero excess precision/ranges/coupons fail canonical listed meaning; zero product price held unless separately approved capability.

**Verification/evidence:** Independent golden money/component tests including 1800.50 → 180050, 1800.505 rejection, Indian grouping, overflow, role confusion and unknown fee/total; runtime schema checks. Record task evidence and execution updates under section 3.

### P05-S02-T005 — Implement trusted observation time and conservative freshness

- [ ] **P05-S02-T005** — Implement trusted observation time and conservative freshness.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T004.  
**Read:** D16 §§9–12; D14 §7; D25 §13.1.  
**Expected files:** normalization time/freshness policy and clock evidence adapter.

**Steps:** Tie observation to trusted acquisition response completion and DB/monotonic timing. Preserve source quote/cache-age semantics; conservative basis is never future; require bounded evidenced age. Snapshot approved effective interval/route limit and independent rights/identity expiry.

**Acceptance:** 304/cache/replay/refetch/review cannot renew age; equality stale; unbounded source age ineligible; later slower cadence cannot extend recorded expiry; unknown stock/out-of-stock suppresses older purchasable fallback.

**Verification/evidence:** Injected clock/skew/source-age/expiry boundaries and latest-stock/failure cases; test min(2*interval+300,routeMaxAge,7200), stricter current policy and null freshness fields. Record task evidence and execution updates under section 3.

### P05-S02-T006 — Implement anomaly holds, quality barriers and controlled reviews

- [ ] **P05-S02-T006** — Implement anomaly holds, quality barriers and controlled reviews.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T004, P05-S02-T005.  
**Read:** D16 §§14–15; D25 §§13.2–13.4/20; D20 restricted operations.  
**Expected files:** candidate/barrier/review service; restricted review interface and append-only interpretation.

**Steps:** Apply structural checks and exact 50%-plus-INR 100 comparison within same target/context/currency/basis/prior 24 hours. Persist held evidence and immediate barrier; release/reject only through attributable authorized evidence, preserve original time and one-observation-per-run.

**Acceptance:** No old attractive amount bypasses hold; identical parser repetition is not independent proof; review cannot fake fresh quote or add a second accepted observation when availability-only already exists.

**Verification/evidence:** Independent exact anomaly equality/just-below/zero-reference cases and PG concurrent later-quote/review/barrier tests; permissions/retention/operator authorization negatives. Record task evidence and execution updates under section 3.

### P05-S02-T007 — Implement atomic acquisition finalization and outbox recovery

- [ ] **P05-S02-T007** — Implement atomic acquisition finalization and outbox recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T002, P05-S02-T003, P05-S02-T006; P05-S01-T008.  
**Read:** D14 §14; D15 §§9–10/14; D25 §§13/17/20.  
**Expected files:** collection.service.ts; worker acquire/finalize handlers; observation/outbox repos.

**Steps:** Collect outside SQL; recheck live claim/source/target/control identity and eligible shared demand before publication. Commit accepted priced/availability fact or hold/failure, run/attempt state and stable invalidation/evaluation intent atomically. Reconcile lost commit result before new acquisition.

**Acceptance:** At most one accepted fact/run; equal price in new run remains new fact; late older quote cannot become current by commit order; deleted owner cannot publish private effect; B valid shared demand can survive A pause.

**Verification/evidence:** Real-PG duplicate/lost-commit/stale-generation and suspension/identity-change barriers, ordering/source-version cases and outbox rollback; no claim of exactly-once external requests. Record task evidence and execution updates under section 3.

### P05-S02-T008 — Implement typed failures, bounded source backoff and cancellation

- [ ] **P05-S02-T008** — Implement typed failures, bounded source backoff and cancellation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T007.  
**Read:** D14 §§8/15; D15 §§12–14/16–18; D25 attempts.  
**Expected files:** worker failure mapping/retry/cooldown/shutdown handlers and diagnostics.

**Steps:** Persist non-fact outcomes with sanitized provider guidance, fixed run lifetime and distinct source/SQL/broker counters. Handle credential/access/challenge errors without evasion; stop intake/cancel known work and retain recoverable intents on shutdown.

**Acceptance:** Failed extraction/network cannot create stock/zero price; no retry ceiling multiplication/hidden SDK loops; restart respects persisted not-before/suspension; canceled old work cannot finalize authoritatively.

**Verification/evidence:** Fault/timeout/429/block/parser exception/DB retry/broker-redelivery/shutdown tests with transport call counts and PG persisted outcomes; assert termination within configured ceilings. Record task evidence and execution updates under section 3.

### P05-S02-T009 — Implement current-fact, quality and permission read models

- [ ] **P05-S02-T009** — Implement current-fact, quality and permission read models.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T008.  
**Read:** D16 §§11–13/15; D12 use matrix; D25 §§13/21–22.  
**Expected files:** server current-fact/provenance/attempt read services; bounded invalidation projections.

**Steps:** Keep latest attempt/latest accepted state/last priced fact distinct. Apply time/source ordering, hold/review/identity and current use-right gates; preserve original evidence. Rebuild safe summary with no history baseline; fail unavailable if safe facts cannot be established.

**Acceptance:** Newer stock/unknown/barrier cannot fall back to older current price; transient failure leaves only existing nonexpired eligible fact; revoked permissions hide relevant retained/derived facts, no private follower leak.

**Verification/evidence:** Real-PG read-order/barrier/permission-change cases, equal-time sequence tie and query-budget checks; serialized no-price/last-known/current distinctions under DTO schemas. Record task evidence and execution updates under section 3.

### P05-S02-T010 — Verify normalization and durable fact gate

- [ ] **P05-S02-T010** — Verify normalization and durable fact gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T009; P01-S03-T003.  
**Read:** D28 PRICE/DATA/ADAPT families; D16 §§17–18.  
**Expected files:** Evidence/P05 normalization/persistence gate and affected fixes.

**Steps:** Run pure arithmetic/time/quality tests plus actual PG acquisition/finalization, quota/failure/rights and owner-race cases. Review source-vs-observed-vs-commit age and preserved immutable evidence.

**Acceptance:** No required deterministic priced/availability/failure distinction remains failed; core safety works before live test; full recurring load/recovery remains P06 qualification.

**Verification/evidence:** Execute DATA-01–04, applicable PRICE-01–07/ADAPT-05 and relevant JOB safety checks; inspect evidence, actual counters, schema/build and remaining scope. Record task evidence and execution updates under section 3.

## 6. Sprint P05-S03 — First-source presentation and live qualification

### P05-S03-T001 — Expose safe capability, metadata and current-price contracts

- [ ] **P05-S03-T001** — Expose safe capability, metadata and current-price contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S02-T010; P01-S03-T002; P04-S03-T003.  
**Read:** D26 §§6–8/10–12; D12 capability projection.  
**Expected files:** contracts/api-client price/capability DTOs; Fastify read/status routes.

**Steps:** Wire actual source capability/current fact and association metadata/status reads with current owner/transport and use permissions. Return documented exact amounts/provenance/stock/quality/freshness fields. Implement only routes backed by real services; history/signal/comparison scope stays in owning phases.

**Acceptance:** No internal target/queue/credential/selectors/followers; single-source fact is not global cheapest/buy signal; absent service returns documented unavailable rather than fake history/statistics.

**Verification/evidence:** Schema/OpenAPI/raw-wire and owner/account-context/receipt tests; no-store/redacted serialization; built web/native typed consumer checks. Record task evidence and execution updates under section 3.

### P05-S03-T002 — Integrate first-source evidence and collection-status UI

- [ ] **P05-S03-T002** — Integrate first-source evidence and collection-status UI.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T001; P04-S03-T006; P02-S03-T001, P02-S03-T002.  
**Read:** D22 §§16–20; D23 §§12–15/24; D07 data freshness.  
**Expected files:** web listings/evidence/price presentation and status hooks; native contract adapter tests.

**Steps:** Show attributable selected variant, checked/observed/source-age distinction, listed/conditional/unknown-fee basis, latest attempt and held/stale/stock/blocked states. Consume bounded backend data; no browser retailer access or per-card acquisition.

**Acceptance:** Failed latest attempt never says new price; old amount only last-known when current gates fail; planned next check remains estimated/unavailable until scheduling exists; no sample fills live account state.

**Verification/evidence:** Built web fixtures through actual isolated API for success/availability/unknown age/hold/block/loss of rights; keyboard/both-theme and generation-reset checks; native semantic test only. Record task evidence and execution updates under section 3.

### P05-S03-T003 — Validate retention, diagnostics and suspension behavior

- [ ] **P05-S03-T003** — Validate retention, diagnostics and suspension behavior.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T001; P05-S02-T008.  
**Read:** D12 rights/expiry; D14 §17; D20 §§17–19; D25 §22; D30.  
**Expected files:** redacted metrics/audit/retention maintenance; source-control and cleanup evidence.

**Steps:** Enforce permitted payload/evidence expiry across parser diagnostics, candidates, queue/dead-letter references and client projections. Expose per-source failure/lag/current-state metrics with no private follower counts; durable disable/suspend fences all replicas.

**Acceptance:** Probe health is not retailer health; raw bodies off by default; suspended source cannot publish through old job; history/derivation/notification rights are independently constrained.

**Verification/evidence:** PG two-worker suspend/permission/cleanup races and expiry tests, logs/bundle/telemetry secret audit; verify retained original observations remain governed by permitted use. Record task evidence and execution updates under section 3.

### P05-S03-T004 — Freeze the bounded first-source live test procedure

- [ ] **P05-S03-T004** — Freeze the bounded first-source live test procedure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S01-T002, P05-S01-T008, P05-S02-T010; current route/resource/credential evidence.  
**Read:** D14 §18; D28 §17; D12 validated use; D31 release gates.  
**Expected files:** Evidence/P05 predeclared live plan and safe expected-result ledger.

**Steps:** Specify authorized route/account/public INR context, actual representative selected variants, independently verified expected facts, sample count/duration/request budget, accuracy/failure/latency/capacity thresholds and stop criteria before execution. Include relevant supported failure coverage without bypassing access controls.

**Acceptance:** Plan is concrete and bounded, feasible at no new cost, separate from fixtures; no guessed universal sample count or retrofitted pass threshold; required data uses/resource controls are evidenced.

**Verification/evidence:** Review frozen procedure against provider limits, observed schema/profile coverage and mandatory source permissions. Missing route/authority/resources leaves this task BLOCKED; authoring plan itself sends nothing. Record task evidence and execution updates under section 3.

### P05-S03-T005 — Execute first-source live resolution and acquisition validation

- [ ] **P05-S03-T005** — Execute first-source live resolution and acquisition validation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T004; P05-S03-T002, P05-S03-T003; explicit authorized live target/action scope.  
**Read:** frozen live plan; D14 §18; D28 live gate.  
**Expected files:** Evidence/P05 actual source validation and measured resource report; permitted protected sample records.

**Steps:** Run predeclared bounded procedure through real manifest/safe transport/durable consumer. Establish selected identity/context and attributable price/stock/time, check independent expectations, same-run finalization and relevant failure outcomes. Stop at limits/blocks; retain only permitted evidence.

**Acceptance:** Actual facts and resources meet frozen thresholds; fixture replay cannot pass; forbidden/missing rights or unbounded source age prevent applicable current-price capability; no stealth/paid quota/notification.

**Verification/evidence:** Record actual route/adapter/parser/policy/runtime, times/budgets, independent accuracy and held/unknown/failure outcomes. Negative validation remains evidenced but this success-required task stays open/BLOCKED until resolved. Record task evidence and execution updates under section 3.

### P05-S03-T006 — Qualify narrowly demonstrated first-source capabilities

- [ ] **P05-S03-T006** — Qualify narrowly demonstrated first-source capabilities.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T005.  
**Read:** D12 validation/enablement; D14 §§3/18; D26 §6; D31.  
**Expected files:** first-source acceptance/enablement record; durable control/config changes within assigned scope.

**Steps:** Review current source results and exact collection/web/native/history/derivation/notification rights. Enable only validated supported profiles/context/interval/capability on authorized target; otherwise record recommendation with enablement pending. Preserve kill switch and revalidation triggers.

**Acceptance:** No API key/parser/probe self-enables source; missing required enablement authorization/evidence leaves task open; partial preview cannot satisfy full MVP; later policy/schema drift disables affected capability.

**Verification/evidence:** Audit durable version/controls, readiness and denied unsupported operations; recheck current fact after suspension/re-enable. Record exact executed enablement versus pending deployment, no implicit production rollout. Record task evidence and execution updates under section 3.

### P05-S03-T007 — Verify integrated first-source acceptance and handoff inputs

- [ ] **P05-S03-T007** — Verify integrated first-source acceptance and handoff inputs.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T006.  
**Read:** D10 first-source journeys; D28 ADAPT/DATA/PRICE and live gate; D32.  
**Expected files:** Evidence/P05 integrated first-source gate; evidence/test inventory and fixes.

**Steps:** Reconcile deterministic/live/enablement results with real source/profile/context limits and client presentation. Confirm durable attempt/fact separation, identity/current permissions and one-run acceptance. Review remaining schedule/second-store/history/rules/device obligations.

**Acceptance:** All mandatory P05 checks pass for claimed first-source scope; no closed-client interval reliability, second store, below-usual signal, native device or alert receipt is falsely claimed.

**Verification/evidence:** Review concrete tests/live/resource outcomes and safe API/web facts; run affected integrated checks after fixes only; absent live/enablement evidence keeps phase gate open. Record task evidence and execution updates under section 3.

### P05-S03-T008 — Reconcile traceability and prepare scheduling/source handoff

- [ ] **P05-S03-T008** — Reconcile traceability and prepare scheduling/source handoff.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P05-S03-T007 and all other 24 P05 tasks accepted.  
**Read:** protocol; master §6.6; D32; D14 §19.  
**Expected files:** phase/PROGRESS/HANDOFF; D32; Evidence/P05 closeout.

**Steps:** Audit 26 task/check records; supply exact manifest/schema/limits/rights, normalization/finalizer/read contracts, actual source validation and revalidation/disable controls. Identify safe P06/P07/P08/P09 integration tasks and unresolved platform/recovery gates.

**Acceptance:** 26/26 only from actual evidence; all success-required source tasks accepted; fixture progress survives a live blocker without phase completion; no full-MVP claim.

**Verification/evidence:** Verify counts/evidence paths/requirement bindings and next ready task; keep blocked tasks explicit with owner/next action if any mandatory source check remains open. Record task evidence and execution updates under section 3.

## 7. Verification interfaces and critical boundaries

Use actual P01 scripts/package selectors after inspecting source: lint/typecheck/import boundaries, pure parser/money/time/quality tests, safe transport/robots/parser-isolation tests, reviewed guarded migrations and real-PG/worker tests, API/schema/raw-wire checks, built-web journeys and native contract/bundle checks. Implement missing meaningful wiring in owning tasks; no empty-success check or ordinary-test live source traffic.

| Boundary | Required assertion |
|---|---|
| Source authority | Code presence, technical validation, provider rights and operational enablement remain distinct; every attempt/hop/finalization respects current durable controls |
| Resolution | Metadata can be known while price is absent; incidental response amount never creates hidden history; identity revalidation can proceed through permitted bounded resolver without circular fresh-match requirement |
| Money | Exact source lexical/integer roles and declared locale; INR minor-unit string output; MRP/discount/range/coupon/fees/total never substitute one another; unknown is not zero |
| Time | Trusted response completion for observed_at; five-second backend skew allowance and 120-second source skew handling per D16; conservative evidenced age anchor, no future freshness |
| Freshness | min(2×effectiveInterval+300, routeMaxAge,7200) seconds; equality stale; rights/identity expiry separately gates use; GET/304/cache/replay/review never extends recorded life |
| Current fact | Latest attempt differs from accepted availability and last price; later stock/unknown/hold/identity invalidation blocks misleading backward fallback; late commit is not newer source fact |
| Quality | Exact both-threshold 50% and INR 100 same-segment prior 24 hours hold; immediate persistent barrier; independent restricted review; correction preserves original acquisition meaning/time |
| Durability | One accepted observation per logical run, distinct attempts/retries; admission sequence preserved on replay; identical amount in new run is retained; no claim of exactly-once external HTTP |
| Ownership | Shared facts can serve another eligible owner after A pause; A private effects stop at correct boundary; public response reveals no other follower or global target identity |
| Failure | Challenge/error 200/403/404/429/timeout/malformed data typed separately; confirmed unavailable stock is not inferred from failed fetch; bounded retry/cooldown/cancellation persists |

D14 direct ceilings: 30-second total acquisition including DNS/dependencies/redirects; five-second connection; ten-second headers/five-second body idle; three ordinary or five robots redirects; eight total outbound requests ; 2 MiB compressed / 8 MiB decoded per response and 16 MiB total decoded; robots 1 MiB body ceiling with at least 500 KiB parser support; hard two-second parser task. Stricter provider/route limits win and all values remain measured planning ceilings, not proof that a source permits that traffic. If renderer is included, D14's separate 45-second/page/request/egress limits also apply; it is never automatic fallback.

D15 claim/quota/deadline/attempt safety is enforced before runtime acquisition. Implement tested scope now and hand it to P06; no fake unrestricted runner is allowed during first-source live acceptance. Isolated fault tests assert no prohibited socket or extra retry occurred, using controlled barriers rather than flaky wall-clock sleeps.

| Gate | Owner | Environment | Initial status |
|---|---|---|---|
| Source selection/route authority | P05-S01-T002 | Current P00 evidence and exact source dossier | NOT RUN |
| Adapter/transport/fixture policy | P05-S01-T008 | Synthetic or permitted inputs, controlled ports | NOT RUN |
| Persistence and runtime acquisition guards | P05-S02-T001–T003 | Isolated actual PG/queue/worker | NOT RUN |
| Exact money/time/quality/finalization | P05-S02-T010 | Independent vectors plus PG fault/race cases | NOT RUN |
| API/UI/retention controls | P05-S03-T001–T003 | Actual test backend/built client and fake external boundary | NOT RUN |
| Predeclared live procedure | P05-S03-T004 | Source/permission/resource review | NOT RUN |
| Actual source results | P05-S03-T005 | Permitted real route through application pipeline | NOT RUN |
| Capability qualification/enablement | P05-S03-T006 | Current evidence and authorized control target | NOT RUN |
| Integrated first-source gate | P05-S03-T007 | Combined attributable evidence | NOT RUN |

Screenshots and mock facts are separate from actual source accuracy/rights/resource results. Exact runtime/browser/source versions and untested cases accompany evidence. Reuse passing checks unless changed code, failure or unresolved concern justifies repetition. No live mail/Telegram, product checkout, unauthorized server mutation or deployment occurs in this phase by implication.

## 8. Traceability and later obligations

| Requirement area | P05 contribution | Later qualification |
|---|---|---|
| FR-LINK-002/003/004/005 | Attributable source locator/metadata, selected identity/review and source-state explanations | Independently validated second source and multi-store matching P07; native complete UX P11 |
| FR-COLLECT-001 | Manifest/policy/readiness, safe source validation and narrow enablement | Additional sources each need their own evidence |
| FR-COLLECT-004/005/006/008 | Shared target/context, minimum safe admission, attempts/facts, bounded failure and generation guards | Full cadence/coalescing/replica/restart/load policy and proof P06/P12 |
| FR-COLLECT-002/003/007 | Approved interval configuration, truthful timestamps/outcomes and due-data interfaces | Real recurring scheduling, clients-closed proof and manual-check UX P06 |
| FR-PRICE-001/003/004/005 | Exact labeled observed source/basis/age/stock, conditional/fee exclusions and safe source link | Full comparison rules P07 and final client/device parity P10/P11 |
| FR-PRICE-002/006 | Current fact eligibility and shared backend presentation contracts | Multiple-store ranks/ties and physical cross-client evidence P07/P11/P12 |
| FR-HIST / FR-ALERT | Immutable attributed observations, barrier/review/rights and stable outbox inputs | History/baseline/signals P08; rules/Telegram actual live alert P09/P12 |
| AS-006/010/013 | Honest observation freshness, safe connection and blocked source behavior | Broader production resources/security/retention recovery P12/P13 |

Bind actual D02/D10/D32 rows and concrete T28-ADAPT-01–05, DATA-01–04, applicable PRICE/JOB/OWN cases to implementation evidence. Do not invent test IDs or mark entire broader requirements DONE from a component/parser check. For live source sample scope, record exact supported profiles/context and data uses; a successful first store cannot satisfy the two-source cross-store MVP gate or predict future reliability.

P06 completes shared demand/cadence/manual admissions/coalescing, backlog/recovery metrics and measured closed-client scheduling. P07 validates second-store equivalence and compatible comparisons. P08 uses original observation/identity segments, source age and barriers for permitted history/coverage; it cannot backfill missing slots. P09 validates rules/dispatch freshness/source notification rights and real Telegram receipt. P11 proves device/session/UI semantics. P12/P13 verify load, deployed network boundaries, retention and isolated recovery with restored access/effects paused.

No global crawling, alternate-account discovery, proxy purchase, CAPTCHA solving, stealth renderer, private checkout/session scraping, bulk-feed acquisition, price correction endpoint for ordinary users or phone-side collection is introduced. Manual unsupported-entry alternatives require their own later contract and are not automated store validation.

## 9. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P05 state | NOT STARTED |
| P05-S01 | 0/8 accepted |
| P05-S02 | 0/10 accepted |
| P05-S03 | 0/8 accepted |
| Total | 0/26 accepted |
| Active task | None |
| Selected first store/route | Not selected by this plan; requires P00 evidence and S01-T002 |
| Production retailer/renderer enablement | Not established |
| Parser/database/transport/live checks | NOT RUN |
| Next execution task | P05-S01-T001 after entry prerequisites |

Close P05 only when all 26 tasks and mandatory source-specific deterministic/live/enablement checks pass and phase/control/D32 records agree. Negative store assessment can be a completed P00 assessment while the positive source integration task remains blocked. Preserve accepted independent foundational tasks, named blocker/owner/next action and ready downstream fixture work without certifying first-store or full-MVP completion.

Handoff supplies source selection/rights/schema/manifest, fixture provenance, exact safe ports and resource budgets, metadata/identity revision flow, minimum admission/claim/quotas, money/time/quality/finalization/read interfaces, retention/control behavior, actual live accuracy/resource evidence and pending recurring/second-store/history/alert/native/recovery obligations. No agent should infer operational readiness from the existence of this document.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
