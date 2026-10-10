# Phase 07 — Multiple Stores and Price Comparison

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_07_Multiple_Stores_and_Price_Comparison.md`  
> Phase: P07  
> Status: NOT STARTED  
> Plan: three sprints, 26 atomic tasks; accepted tasks 0/26.  
> Adapter, matching, comparison, API, browser and two-store live checks: NOT RUN.

## 1. Goal and authority

Add a second independently approved store through the existing collection pipeline. Compare the exact intended purchase across current matched associations on one explicit compatible price basis, with stable ties, truthful exclusions and safe external listing actions. Demonstrate actual equivalent-variant observations from two independent stores before closing this phase.

This request authors this plan only. It implements no adapter, contacts no store, enables no source, sends no message and changes no execution status. Candidate store names and synthetic test prices establish no supported integration or live result.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project constraints, reading order and exact filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.8 | Task workflow, three sprint packages and phase exit |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md), [Phase 05](Phase_05_First_Store_Adapter_and_Price_Collection.md), [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md) | Independent source approval, private matching, first adapter and durable collection |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-PRICE-001–006, exact variant and compare/open journeys |
| [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Shared backend and package/client authority |
| [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](../11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md), [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md) | Per-source access, rights, limits, context, review and suspension |
| [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md) §§5–11/14–19 | Direct identity evidence, package structure, review and drift |
| [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md) | Versioned adapter/route contract and shared acquisition authority |
| [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md) §§4–15/17–18 | Money/components, freshness, current barriers, compatibility and ties |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Owned reads, source boundaries, untrusted content and URL safety |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md), [23_Web_Application_Spec.md](../23_Web_Application_Spec.md) §§12–13/21/24–28, [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Comparison states, accessible presentation, refresh and cross-client contract |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§2/7–8/11 | Exact identity/quality/query records, bounded scopes and public DTOs |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§7–11/14/17–19 | Fixture provenance, independent expected results, API/web and live evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Existing-host limits, safe controls, G31-01 and requirement evidence |

Dxx denotes the numbered specification. D25 owns exact persisted contracts; D26 owns endpoint schemas/errors. Resolve conflicts by synchronizing owning specifications during implementation before dependent code, not by adding undocumented response fields.

## 2. Entry, contract reconciliation and execution boundaries

Inspect actual PROGRESS, HANDOFF, DECISIONS_LOG, BLOCKERS_AND_OPEN_QUESTIONS, applicable instructions, source/tests and Git state. Preserve unrelated changes and search for moved prerequisites. Confirm P04 private intent/association/review contracts and P05/P06 adapter, transport, fact, quality, claim, quota and finalization evidence. Extend those boundaries without duplicating their services.

A second source is not selected by this plan. Amazon, Flipkart, Myntra and Nutrabay remain candidates until their own P00 permission, technical and operational gates pass. Select an independently approved route supporting the same exact packaged supplement/consumable purchase and public INR context as the first source. Two URLs or sellers at one store do not establish two-store coverage. Availability of a webpage is not permission to acquire, retain, derive or display its data.

Deterministic common comparison work and clearly synthetic adapter-contract fixtures can progress while a source dossier or live route is blocked. Implementing a particular source parser requires a frozen source-specific contract and permissible fixture provenance. Synthetic fixtures do not complete that permission task. Actual access/enablement requires the assigned live scope, current source approval, tested shared pipeline, existing-host limits and usable controls. Record the blocker on affected tasks and continue independent work; live obligations and phase closeout stay open.

Resolve these gaps in P07-S01-T001 before dependent work:

| Contract detail | Required resolution |
|---|---|
| Compatible partitions | D16 requires separate incompatible contexts; D26 Comparison represents one currency/basis without partition fields. Freeze the supported public INR comparison context and explain incompatible rows. If multiple partitions must be returned/selected, synchronize D26 and clients before implementing that representation; never choose a context by whichever contains the smallest number |
| Ties and scope metadata | D16 describes equal rank, counts and requested/effective scope; D26 has ordered candidates, exclusions and one cheapestAssociationId. Retain every equal minimum and treat the stable cheapest ID as a representative, not a unique winner. Specify which metadata is safely derived and which needs an explicit contract change |
| Scope and reason vocabulary | Freeze selected/all-eligible interpretation, >8 behavior and deterministic public reason codes in D26. Include scope revisions, current binding/source identity, rights/quality knowledge and public-context compatibility; arbitrary strings cannot become runtime enums |
| Consistent calculation | Specify D25 snapshot/read validation and any rebuildable projection version vector. One server cutoff must govern ownership, source rights, identity, quality, amount and expiry; mixed revisions cannot yield a valid cheapest price |
| Source-use expiry | Acquisition permission, identity evidence, retained facts and derived/client uses can have different expiry. Reuse current P05 capability enforcement and define the exact comparison/display gates without treating one permitted use as all uses |

The phase excludes discovery, currency conversion, unit-price substitution, checkout, personalized retailer sessions, history/signals, alert episodes/delivery and complete native screens. P08/P09/P11 retain those obligations. No paid API, proxy, CAPTCHA workaround, stealth route or new required rupee spending is introduced. Rendering stays conditional on previously validated production isolation and source permission.

## 3. Sprint register and common task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P07-S01 | Second adapter and evidence-based exact matching | 9 | NOT STARTED |
| P07-S02 | Common-basis eligibility, scoped comparison, exclusions and ties | 8 | NOT STARTED |
| P07-S03 | Web comparison, safe external links and actual two-store verification | 9 | NOT STARTED |
| Total | Multiple stores and price comparison | 26 | 0 accepted |

Every task starts NOT STARTED, owner unassigned, with one unchecked checkbox. Keep one active task per agent. Dependencies decide readiness; a blocked source-specific task does not automatically block unrelated synthetic comparison work.

For each task, record actual changed files/tests, commands/runtime versions, fixture origin, independently expected assertions, results, limitations and timestamps at `Evidence/P07/<task-id>_<subject>.md`. Update the phase, PROGRESS, HANDOFF and D32 during execution, plus owning specifications/decisions/blockers when changed. Task verification runs before DONE. This planning request creates none of those execution records.

Evidence uses synthetic owners and safe attributable references. Source-derived fixtures, screenshots and live facts require their own retention permission and redaction. Never retain credentials, retail sessions, private addresses/coupons, raw unsafe URLs or another owner's associations. Planned test names/paths become D32 evidence bindings only when those files and results actually exist.

## 4. Sprint P07-S01 — Second adapter and exact matching

### P07-S01-T001 — Establish baseline and freeze comparison contract gaps

- [ ] **P07-S01-T001** — Establish baseline and freeze comparison contract gaps.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P04-S02-T006; P05-S01-T003; P05-S02-T009; P06-S01-T001.  
**Read:** D12–D16; D25 identity/quality/query; D26 §§7–8; D32.  
**Expected files:** Evidence/P07 baseline; reviewed specification/decision changes.

**Steps:** Inspect existing adapter/matching/current-price services and real evidence. Resolve section 2 partition, tie, scope, reason, snapshot and expiry gaps. Inventory second-source candidates without granting support or changing controls.

**Acceptance:** One documented executable comparison contract agrees across domain, model and API; independent generic/source/live dependencies are identified.

**Verification/evidence:** Review exact schemas and entry evidence; unresolved invariant blocks dependent work; confirm no runtime or provider effect. Record task evidence and execution updates under section 3.

### P07-S01-T002 — Freeze independent second-source dossier and route manifest

- [ ] **P07-S01-T002** — Freeze independent second-source dossier and route manifest.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T001; second-source P00 permission/technical assessment.  
**Read:** D11/D12 §§3–8/15–18; D14 §§3/16/18; D31 G31-01.  
**Expected files:** Second-source integration record, reviewed manifest and rights references.

**Steps:** Select an independently permitted method/profile capable of the first source's exact purchase context. Freeze locators, seller/default offer semantics, fields/time/cache rules, route limits, attribution, fixtures/retention and separate acquisition/derived/web/native/notification capabilities.

**Acceptance:** Dated independent rights/technical evidence and reviewed manifest exist; unknown rights stay disabled; renderer/credentials are not inherited from another source.

**Verification/evidence:** Verify current official/source permission evidence at execution and compare to approved zero-cost scope; absence of an eligible route leaves this task BLOCKED. Record task evidence and execution updates under section 3.

### P07-S01-T003 — Build permitted or synthetic second-source contract fixtures

- [ ] **P07-S01-T003** — Build permitted or synthetic second-source contract fixtures.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T001; P05-S01-T004; P07-S01-T002 for source-derived fixtures.  
**Read:** D14 §§6–8/17; D28 §§7.3/11.  
**Expected files:** packages/test-support/fixtures/stores/; provenance index and golden expected envelopes.

**Steps:** Create labeled synthetic contract cases independently of live readiness. Add retained source fixtures only when permitted. Cover exact purchase, changed variant, missing fields, multiple sellers, ordinary/MRP/conditional prices, unknown fees, stale source timestamps and blocking responses.

**Acceptance:** Each fixture has origin, date/version, rights and independently reviewed expected identity/roles/outcome; live observations are not fabricated from these values.

**Verification/evidence:** Offline fixture/schema checks and provenance review; synthetic-only evidence explicitly leaves actual source extraction qualification open. Record task evidence and execution updates under section 3.

### P07-S01-T004 — Implement versioned second-store recognition, resolution and extraction

- [ ] **P07-S01-T004** — Implement versioned second-store recognition, resolution and extraction.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T002, P07-S01-T003; P05-S01-T005, P05-S01-T006.  
**Read:** D14 §§2–13/16; D13 §§6/10–11; D16 §§5–10.  
**Expected files:** packages/server/src/collection/stores/<validated-store-key>/; registry/manifest and adjacent tests.

**Steps:** Use injected safe transport to recognize allowed locators, resolve selected variant/seller and produce source-attributable metadata/QuoteV1 or typed non-fact outcomes. Preserve raw field roles internally and reject ambiguous extraction; reuse common money and time normalization.

**Acceptance:** Parser has no SQL, timers or alert logic; import starts no traffic; incompatible variant/default-offer switches, challenge/schema failures and unknown values cannot manufacture facts.

**Verification/evidence:** Permitted fixture parser tests including malicious HTML/JSON, decimals, discounts, cache age, redirects and unsupported routes; no default live network. Record task evidence and execution updates under section 3.

### P07-S01-T005 — Wire the second adapter through shared collection controls

- [ ] **P07-S01-T005** — Wire the second adapter through shared collection controls.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T004; P05-S02-T007; P06-S02-T007; P06-S03-T007.  
**Read:** D14 §§14–15; D15; D25 work/claims/control/quality records.  
**Expected files:** Registry composition, resolution/collection worker wiring and isolated integration tests.

**Steps:** Reuse durable admission, transport-hop budgets, claims, quotas, finalization, retention and diagnostics. Keep second-source control/quota identity independent while enforcing global caps. Test two-source activity and suspension without enabling production.

**Acceptance:** No cloned scheduler, retry pool, freshness policy or owner fact store; suspension of one route stops its work without erasing or starving the other valid route.

**Verification/evidence:** Actual isolated PG/queue with counted fake transports; replay/lease loss/late result/source kill-switch and shared global-cap assertions. Record task evidence and execution updates under section 3.

### P07-S01-T006 — Verify direct intended-variant matching across both sources

- [ ] **P07-S01-T006** — Verify direct intended-variant matching across both sources.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T001, P07-S01-T003; P04-S01-T002, P04-S02-T006.  
**Read:** D13 §§5–8/11/16/19; D16 §13; D28 CAT/DATA cases.  
**Expected files:** Shared matching/profile tests and only justified matcher amendments.

**Steps:** Evaluate each source independently against current private intent using attributable brand/line/flavor, dimension/net quantity, package count/structure and other profile attributes. Preserve unknown versus approved not_applicable. Test same-mass incompatible packs and changed selected variants.

**Acceptance:** 1000 g and 1 kg can match with identical package semantics; 2×500 g and 1×1 kg remain distinct; title similarity, low price or A≈B≈C is not proof of intent matching.

**Verification/evidence:** Independent golden profile matrix including kg/g, L/kg, flavor/model/condition contradictions, absent attributes and source identity expiry. Record task evidence and execution updates under section 3.

### P07-S01-T007 — Integrate revision-bound match review and evidence explanations

- [ ] **P07-S01-T007** — Integrate revision-bound match review and evidence explanations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T006; P04-S02-T006, P04-S03-T006.  
**Read:** D13 §§8–9/14/18; D25 match records; D26 §7.  
**Expected files:** Match evidence projection, existing review service and web review integration.

**Steps:** Show intended/source attributes and current decision reasons from safe DTOs. Bind review to current intent, binding and source evidence versions. Preserve review audit and require new decision after material changes.

**Acceptance:** Owner cannot override contradiction, invent missing source evidence or waive rights; foreign/stale review is rejected under current contracts; no review alone enables acquisition.

**Verification/evidence:** Owned API/service checks for stale revisions, source drift during confirmation, missing evidence and contradiction; accessible review-state checks. Record task evidence and execution updates under section 3.

### P07-S01-T008 — Invalidate dependent matches and current views on source drift

- [ ] **P07-S01-T008** — Invalidate dependent matches and current views on source drift.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T006; P05-S02-T003, P05-S02-T006; P04-S01-T006.  
**Read:** D13 §§14–16; D16 §§12/15; D25 identity/knowledge/lock records.  
**Expected files:** Source identity finalization, dependent match invalidation and rebuildable projections.

**Steps:** On material selected variant/seller/offer identity change, fence old current eligibility for every affected owner and persist revalidation/projection work under existing lock order. Preserve original attributable history segments without relabeling.

**Acceptance:** A changed source cannot remain cheapest through stale review/cache; one owner edit does not authorize another; retained old facts never silently become the new purchase.

**Verification/evidence:** Real isolated PG interleavings with two owners, delayed parser results, concurrent review/read and duplicate/replaced bindings; immutable segment assertions. Record task evidence and execution updates under section 3.

### P07-S01-T009 — Pass second-adapter and exact-match deterministic gate

- [ ] **P07-S01-T009** — Pass second-adapter and exact-match deterministic gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T005, P07-S01-T007, P07-S01-T008.  
**Read:** D13 §19; D14 §18; D28 §§9/11; D32.  
**Expected files:** Evidence/P07 adapter/matching gate and actual traceability bindings.

**Steps:** Run changed-package/static/import checks and attributable adapter/match/pipeline cases. Review first-source regression, disabled candidates, source isolation, fixture rights and reviewed controls.

**Acceptance:** All sprint task-specific deterministic checks pass; source-specific adapter scope is explicit; live source qualification remains separately open.

**Verification/evidence:** Record actual parser, API, PG/queue and fixture results; passing this gate alone never marks G31-01 or AS-014 complete. Record task evidence and execution updates under section 3.

## 5. Sprint P07-S02 — Scoped comparison and eligibility

### P07-S02-T001 — Implement bounded owner-scoped comparison selection

- [ ] **P07-S02-T001** — Implement bounded owner-scoped comparison selection.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T001; P04-S03-T001, P04-S03-T003.  
**Read:** D25 query/ownership; D26 §§2/7/8; D28 §9.  
**Expected files:** packages/server comparison scope resolver; packages/contracts calculation schemas.

**Steps:** Accept explicit all_eligible or selected scope, default basis per D26 and validate unique selected attached owned IDs. Resolve scope under current item/binding revisions. Enforce eight applicable associations before any silent filtering/truncation; preserve exclusions within the effective scope.

**Acceptance:** Foreign/missing/wrong-parent IDs use the same `404 NOT_FOUND`; duplicates/invalid selections follow frozen validation; >8 all-eligible returns `422` SCOPE_LIMIT_EXCEEDED; selected 1–8 is deliberate.

**Verification/evidence:** API/service boundary cases for 1/8/9 IDs, duplicate/foreign/detached/replaced selections, scope mutation and archived/deleted items. Record task evidence and execution updates under section 3.

### P07-S02-T002 — Build consistent current-fact eligibility projection

- [ ] **P07-S02-T002** — Build consistent current-fact eligibility projection.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T001; P05-S02-T009; P07-S01-T006, P07-S01-T008.  
**Read:** D16 §§9–13/15; D12 use rights; D25 quality/knowledge/query.  
**Expected files:** Server comparison/current-price repository projection and eligibility service.

**Steps:** At one trusted server cutoff resolve current authorized binding, direct current match, rights/use expiry, compatible purchase context, accepted amount, current availability and source-age expiry. Reuse current-fact barriers; do not independently select the minimum old observation.

**Acceptance:** Stale/held/unknown/unavailable/unsupported/match-required rows are excluded with reasons; latest critical hold or newer stock loss blocks older price; failed attempt alone does not replace a still-fresh fact.

**Verification/evidence:** Golden clock boundaries and actual PG snapshots: exact expiry, older late arrival, HTTP304, failed latest attempt, latest availability-only fact, hold and rights expiry. Record task evidence and execution updates under section 3.

### P07-S02-T003 — Project exact common-basis amounts and offer explanations

- [ ] **P07-S02-T003** — Project exact common-basis amounts and offer explanations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T002; P05-S02-T004, P05-S02-T005.  
**Read:** D16 §§4–8/13; D26 Observation/CurrentPrice/Basis; D28 §8.  
**Expected files:** Shared comparison amount projection, safe fee/offer DTO tests.

**Steps:** Choose unconditional_listed or known_mandatory_total as frozen in D26. Retain MRP, conditional offers and fee completeness separately. Use exact integer arithmetic for canonical minor amounts and D26 decimal-string Minor serialization, with approved currency/context; totals require every mandatory component established.

**Acceptance:** Unknown fee remains null; explicit free fee can be zero; coupons/bank/membership unknown eligibility never reduce ordinary ranking; no currency conversion, pack substitution or double discount.

**Verification/evidence:** Independently calculated INR1750 unknown shipping versus INR1700+100 example; exact boundary/overflow, conditional1600 versus ordinary 1800, tax/context incompatibility checks. Record task evidence and execution updates under section 3.

### P07-S02-T004 — Implement partition-safe ordering, exclusions and all lowest ties

- [ ] **P07-S02-T004** — Implement partition-safe ordering, exclusions and all lowest ties.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T003.  
**Read:** D16 §13; reconciled D26 Comparison; D13 §11; D28 DATA/PRICE.  
**Expected files:** Server comparison calculation and deterministic ordering tests.

**Steps:** Calculate only within the frozen compatible public purchase partition. Preserve every scoped authorized row as candidate or excluded. Sort exact amounts then stable store code/association ID. Retain all equal minima and select a stable representative cheapestAssociationId.

**Acceptance:** No numerical minimum across currencies/bases/material contexts; tied rows have equal lowest meaning; no eligible rows gives no_eligible_price, empty candidates and null cheapest ID.

**Verification/evidence:** Shuffle repository input and tie permutations; lower invalid/conditional/incompatible rows, all-excluded and mixed-context cases; assert representative is not advertised as uniquely cheapest. Record task evidence and execution updates under section 3.

### P07-S02-T005 — Expose safe read-only comparison API and contract client

- [ ] **P07-S02-T005** — Expose safe read-only comparison API and contract client.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T004; P04-S03-T003.  
**Read:** D26 §§5/8.1/8.3; D20 owner/privacy; D07.  
**Expected files:** POST /catalog-items/{itemId}/comparison route; contracts/api-client operation.

**Steps:** Expose bounded Comparison with itemIdentityRevision, scopeRevision, asOf, basis/currency, candidates/exclusions and public_observed_only. Authorize observation/store references through owned associations; use strict public projection and existing error envelope.

**Acceptance:** POST is a scoped read with no idempotency key/business acquisition effect; calls never refresh observedAt or contact stores; raw targets, source fields/private seller IDs and secrets are omitted.

**Verification/evidence:** Schema and raw-wire checks plus unauthorized/foreign lifecycle/error cases; repeated calls preserve facts; bounded arrays/labels and counted zero acquisition calls. Record task evidence and execution updates under section 3.

### P07-S02-T006 — Align catalog summaries with the same current comparison policy

- [ ] **P07-S02-T006** — Align catalog summaries with the same current comparison policy.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T004; P04-S03-T001.  
**Read:** D26 §7.1 CatalogSummary; D16 §§12–13; D25 query/index.  
**Expected files:** Catalog/detail summary projection and bounded repository queries.

**Steps:** Reuse current eligible unconditional listed policy for cards/detail. Return source/time/expiry of the selected candidate and null prices for no eligible candidates. More than eight applicable bindings produces scope_overflow and selection-required reason.

**Acceptance:** Summary and comparison agree for the same data/cutoff/basis; no first-eight cheapest, zero-price fallback, history baseline computation or per-card unbounded fetch fan-out.

**Verification/evidence:** Actual PG query-count/index evidence and0/8/9/32 binding cases, tied/stale/held/context-incompatible summaries; test inability to obtain safe current result follows D26. Record task evidence and execution updates under section 3.

### P07-S02-T007 — Fence comparison caches and reads against lifecycle and rights races

- [ ] **P07-S02-T007** — Fence comparison caches and reads against lifecycle and rights races.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T005, P07-S02-T006; P04-S03-T002; P06-S02-T006.  
**Read:** D25 knowledge/lock/projection; D26 §11; D20 lifecycle; D16 §15.  
**Expected files:** Comparison projection invalidation, version checks and PG race tests.

**Steps:** Bind any server cache to current owner lifecycle, item/scope/bindings, match/source knowledge, quality/normalization policy, rights/use context and cutoff expiry. Withdraw on detach, identity change, source suspension, hold and account deletion. Recheck/return defined conflict or service-unavailable when consistent knowledge is unavailable.

**Acceptance:** Cache TTL never outlives relevant evidence/use/price expiry; obsolete cache cannot win after revocation; no invalid old fact is served to preserve availability; one owner's selection stays private.

**Verification/evidence:** Controlled PG read-versus-revoke/hold/edit races and two-owner shared-target cases; cache-hit results undergo required current gates; rights sweep is not sole protection. Record task evidence and execution updates under section 3.

### P07-S02-T008 — Pass server comparison and API correctness gate

- [ ] **P07-S02-T008** — Pass server comparison and API correctness gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T005, P07-S02-T006, P07-S02-T007.  
**Read:** D28 §§8–11; D26 G26-09 applicable comparison checks; D32.  
**Expected files:** Evidence/P07 comparison gate; actual test and API/schema references.

**Steps:** Run task-specific golden money/identity/current selection, owner/schema/raw-wire, PG race/query and summary checks using independent expectations. Reuse valid P05/P06 evidence and rerun only affected regressions.

**Acceptance:** Server produces one bounded current honest comparison; every exclusion and tie has explainable tested semantics; no history/signal/native/live claim is made.

**Verification/evidence:** Record CAT/DATA/PRICE and API case outcomes with actual commands and fixture versions; unresolved partition/schema or required race failure leaves the gate open. Record task evidence and execution updates under section 3.

## 6. Sprint P07-S03 — Comparison experience and live qualification

### P07-S03-T001 — Add owner-fenced shared comparison query/controller state

- [ ] **P07-S03-T001** — Add owner-fenced shared comparison query/controller state.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S02-T005; verified existing P02/P03 client transport and owner-cache interfaces.  
**Read:** D07; D26 §§8/11; D23 §§24–25; D24 shared state.  
**Expected files:** packages/api-client comparison operation; web query/controller and shared contract tests.

**Steps:** Use owner/auth-generation, item identity, scope/basis and revisions in private cache keys. Keep selection local/request-body state. Invalidate on collection terminal outcome, binding/match/lifecycle changes and rights-related responses; bounded polling only for explicit active work.

**Acceptance:** Late A-owner or prior-scope response cannot repopulate B/current views; network refetch cannot renew retailer time; offline cached amount is not a new verified winner.

**Verification/evidence:** Controller tests for switched owner/item/basis, late request, expiry/refocus/reconnect, logout and manual request completion; request/cache/log privacy checks. Record task evidence and execution updates under section 3.

### P07-S03-T002 — Render accessible source, basis, ties and exclusion entries

- [ ] **P07-S03-T002** — Render accessible source, basis, ties and exclusion entries.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T001; P07-S01-T007; P07-S02-T006.  
**Read:** D21/D22 price/status components; D23 §§12–13; D16 §17.  
**Expected files:** apps/web product-detail/comparison views and existing price components.

**Steps:** Render backend candidate order and equal-minimum labels, safe source/variant context, actual observation time, freshness and public-observed disclaimer. Show ordinary/conditional roles, unknown mandatory fees and all scoped exclusion reasons; support explicit basis/association selection and scope overflow.

**Acceptance:** Loading/empty/error/offline/pending/stale/held/mismatch/unsupported/no-comparable states are distinct; changing total basis never relabels listed amounts; cheapest wording names eligible tracked population.

**Verification/evidence:** Component and built-browser checks for ties, fee example, all-excluded/overflow and narrow layout; keyboard/focus/screen-reader/state contrast, theme and locale formatting verification. Record task evidence and execution updates under section 3.

### P07-S03-T003 — Implement validated external listing actions

- [ ] **P07-S03-T003** — Implement validated external listing actions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T002; P04-S02-T001.  
**Read:** D20 §§8/12/13; D23 §§13/21/28; D26 SafeUrl/listing DTO; D29.  
**Expected files:** Existing safe external-link component, URL projection and web delivery policy.

**Steps:** Use the current authorized validated intended HTTPS listing from the listing DTO, not a raw parser URL or client reconstruction. Enforce external navigation/referrer/opener policy and preserve intended variant/context. Render source text safely.

**Acceptance:** Click opens the intended store without tracker bearer/cookie/OTP/query secrets; no tracking API token appended, unsafe script/redirect/internal URL accepted or tracker checkout created.

**Verification/evidence:** Malicious source label/URL and changed-binding cases, keyboard activation, real browser target/referrer/opener inspection against a controlled external test destination; do not probe private networks. Record task evidence and execution updates under section 3.

### P07-S03-T004 — Verify complete fixture-backed compare and open-store web journey

- [ ] **P07-S03-T004** — Verify complete fixture-backed compare and open-store web journey.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T009, P07-S02-T008, P07-S03-T003; P06-S04-T001, P06-S04-T002.  
**Read:** D10 UJ-014; D23 §30; D28 §§9–11/14; D32.  
**Expected files:** tests/e2e comparison journey and Evidence/P07 browser matrix.

**Steps:** With built web and actual test API/PG, create an owned exact item, attach two synthetic permitted-mode associations, resolve/review, collect through fake ports, compare, switch scope/basis and open controlled destinations. Exercise failure, drift, expiry, pause/detach and logout.

**Acceptance:** Client shows authoritative backend amounts/exclusions and owner boundaries; paused acquisition is not confused with fact invalidity—apply actual lifecycle/freshness contract; unsupported extra candidates remain visible without auto-fetch.

**Verification/evidence:** Record actual supported browser/version rows and accessibility evidence; synthetic flow cannot satisfy real stores or native device parity; close missing browser assertions before DONE. Record task evidence and execution updates under section 3.

### P07-S03-T005 — Freeze bounded two-source live verification procedure

- [ ] **P07-S03-T005** — Freeze bounded two-source live verification procedure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S01-T002, P07-S01-T009, P07-S02-T008; P05-S03-T005, P05-S03-T006; P06-S04-T005.  
**Read:** D12 §18; D14 §18; D28 §17; D31 G31-01; D32 AS-014.  
**Expected files:** Evidence/P07 live procedure and reviewed route/context/control inventory.

**Steps:** Identify two independently approved stores and the same exact intended purchase, current rights/use limits, public INR/basis, safe controlled owner, source-age requirements, budgets, stop conditions and retention. Freeze assertions before observing results; schedule within existing-host/source allowances.

**Acceptance:** First-source qualification is current; second-source limited validation has explicit assigned live scope; procedure measures actual acquisition/comparison without assuming both prices or stock will qualify.

**Verification/evidence:** Review dated independent rights, manifest/controls, host evidence and exact identity checklist; missing scope/resources/access keeps live tasks BLOCKED without extra provider requests. Record task evidence and execution updates under section 3.

### P07-S03-T006 — Validate and narrowly qualify actual second-source collection

- [ ] **P07-S03-T006** — Validate and narrowly qualify actual second-source collection.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T005; P07-S01-T005.  
**Read:** D12 §§8/17–18; D14 §18; D16 current facts; D28 §17.  
**Expected files:** Dated second-source LIVE evidence, integration status and reviewed operational controls.

**Steps:** Execute only frozen permitted bounded acquisitions through shared worker controls. Validate actual identity, fields/components, source age, time/availability and failure stop behavior; record actual diagnostics within allowed retention. Qualify only tested route/profile/context and enable only that reviewed operational scope.

**Acceptance:** Actual accepted attributable second-source fact exists for supported scope; a block/challenge/unknown permission stops work. Tested code is not broad store support; notifications/native/history rights remain independently gated.

**Verification/evidence:** Actual live worker/admission/finalization evidence with safe references and source/runtime date; no fixture substitution or fabricated price; missing valid fact leaves task open. Record task evidence and execution updates under section 3.

### P07-S03-T007 — Demonstrate actual equivalent-variant two-store comparison

- [ ] **P07-S03-T007** — Demonstrate actual equivalent-variant two-store comparison.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T006; P07-S03-T004.  
**Read:** D13 exact match; D16 §13; D28 §17; D31 G31-01; D32 AS-014.  
**Expected files:** Evidence/P07 live same-purchase comparison and browser/source evidence.

**Steps:** Acquire or use still-current permitted actual observations from both independently approved sources. Confirm each directly against current intent; compare within one currency/context/basis at an attributable server cutoff. Inspect built-web source/time/fee/exclusion presentation and safe intended destinations.

**Acceptance:** Two actual matching fresh available eligible source observations substantiate comparison; timestamps need not be simultaneous but both satisfy expiry. Unknown charges/conditional offers are honestly labeled; one qualifying source or unrelated products cannot pass.

**Verification/evidence:** Cross-check safe observation IDs/identity revisions and exact arithmetic independently against permitted live evidence. Stock/rights/freshness preventing two eligible observations leaves this gate BLOCKED; no invented outcome. Record task evidence and execution updates under section 3.

### P07-S03-T008 — Pass integrated phase acceptance and evidence review

- [ ] **P07-S03-T008** — Pass integrated phase acceptance and evidence review.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T004, P07-S03-T007.  
**Read:** D28 CAT/DATA/PRICE/API/web/live gates; D32; master §6.8.  
**Expected files:** Evidence/P07 integrated gate and real requirement/task/test bindings.

**Steps:** Review all task results and changes since their verification. Run affected integrated adapter/match/comparison/API/web regressions; confirm live two-store evidence still corresponds to current tested route/code/policies. Check source suspension/exclusions and unsupported candidate behavior.

**Acceptance:** Applicable server/web FR-PRICE-001–006 checks and actual two-store obligation pass; AS-014 is credited only for its collection/comparison portion, not Telegram receipt or full native parity.

**Verification/evidence:** Record deterministic/browser/LIVE separately; implementation gaps reopen owning tasks; required NOT RUN/FAIL/BLOCKED checks prevent acceptance. Record task evidence and execution updates under section 3.

### P07-S03-T009 — Close phase records and hand off attributable comparisons

- [ ] **P07-S03-T009** — Close phase records and hand off attributable comparisons.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P07-S03-T008.  
**Read:** AGENT_PROTOCOL; D25/D26/D32; D31; master P08/P09/P11 boundaries.  
**Expected files:** Phase execution notes, PROGRESS/HANDOFF, decisions/blockers and traceability.

**Steps:** Reconcile 26 task states and evidence, source-specific qualified limitations, exact comparison contract and live dates. Supply P08/P09 immutable segments/current barriers/version boundaries and P11 safe DTO/query/render obligations; list remaining release/provider/device gates.

**Acceptance:** Close only when every task acceptance and required actual two-store evidence agree; one-store pilot remains limited. No authoring, fixture gate or partial AS contribution is recorded as full product readiness.

**Verification/evidence:** Check task/sprint totals, real test/evidence paths and current contract consistency; next dependency-ready task and unresolved owners/actions are explicit. Record task evidence and execution updates under section 3.

## 7. Comparison invariants and deterministic examples

Use frozen D13/D16/D25/D26 as authority. The following examples are synthetic acceptance cases, not actual market observations or validated provider quotas.

| Boundary | Required result |
|---|---|
| Exact purchase | Same material variant, dimensional quantity and package structure; source-specific identifiers need not be equal across stores |
| Unknown material attribute | Does not match as a wildcard; owner review cannot supply unsupported source evidence |
| One1 kg versus two 500 g | Excluded substitution even when total mass is equal; no automatic unit-price optimization |
| Scope bounds | Attached associations max32/item; selected 1–8 unique owned current bindings; >8 applicable all-eligible comparison returns `422`; card summary uses scope_overflow and null prices |
| Money/basis | Exact canonical minor amounts and decimal-string Minor wire values, initial INR scale 2; ordinary listed and complete mandatory total are distinct; no cross-currency min |
| Fees | Established zero differs from unknown; required component missing means no eligible known mandatory total |
| Offers | MRP 2500, ordinary 1800 and bank 1600 retain distinct roles; ordinary candidate remains 1800; no assumed coupon/bank membership or stacking |
| Fee example | A listed 1750/unknown shipping; B listed 1700+100 known fees. Listed basis selects B 1700; complete-total basis can show B 1800 with A excluded, without a lowest final-cost guarantee across both |
| Stock/barriers | Newer unavailable/unknown or unresolved critical quality hold prevents old-price fallback; newer failed attempt alone preserves still-valid fact with unchanged age |
| Freshness | Expiry uses trusted source-age evidence and stored expiry; at exactly expiry the amount is stale; refetch/304/replay/review never renews acquisition |
| Quality review | Existing≥50% and≥INR100 jump rule within 24h stays in shared normalization; repetition of same parser is not independent release evidence |
| Ties | Equal lowest amounts all retained; stable representative cheapest ID/order does not make one tied store cheaper |
| No candidate | no_eligible_price, null cheapest ID, empty candidates and scoped exclusion reasons; no zero or previous winner placeholder |
| Source controls | Separate route/quota/rights identity; common global admission ceilings; one source failure does not become another source's fact |
| Public projection | Bounded reason/context/offer/fee fields; no raw target identity, source extraction fields, personal retail context or acquisition credential |

A selected scope is not proof of eligibility. Scope/basis revisions and current identity/rights/quality knowledge determine usable facts. Pausing collection does not automatically rewrite fact times or invent availability; apply the documented lifecycle gates and explain when observations age out. Older permitted facts can appear with dated historical context only when their use remains permitted; they never bypass a current critical barrier.

Comparison is lowest among tracked eligible listings in the named compatible scope at the server cutoff. It is not a whole-market search or personal checkout guarantee. Different compatible partitions cannot be merged numerically. Resolve their explicit representation before implementing support beyond the frozen initial public context.

## 8. Verification gates and evidence scope

Use actual P01 repository commands/package selectors after inspection. Run static/import/type checks for changed packages; independent golden matcher/normalization/order tests; isolated real PG/queue controls and snapshot races; API/schema/raw-wire checks; shared query/controller and built-browser journeys. Live access is a separate frozen bounded procedure. Ordinary tests fetch no retailer and send no notification.

| Gate | Owning task | Environment | Initial status |
|---|---|---|---|
| Contract/source dossier | S01-T001–T002 | Specification/current source evidence review | NOT RUN |
| Adapter, transport wiring and direct match/review/drift | S01-T009 | Permitted/synthetic fixtures; isolated PG/queue | NOT RUN |
| Bounded common-basis comparison and summary | S02-T008 | Independent golden cases, actual test API/PG and race barriers | NOT RUN |
| Shared controller and safe built-web journey | S03-T004 | Built web, test API/PG, controlled external destination | NOT RUN |
| Actual second-source qualification | S03-T006 | Independently approved live route and existing host | NOT RUN |
| Actual two-store exact comparison | S03-T007 | Two current independently approved live routes and built web | NOT RUN |
| Integrated acceptance | S03-T008 | Attributable deterministic, browser and LIVE evidence | NOT RUN |

Applicable deterministic bindings include T28-CAT-01/02/05/06, T28-DATA-01–04 and T28-PRICE-01–03/06/07. Target-threshold and weighted-baseline qualification cases T28-PRICE-04/05 belong to P08/P09; this phase can supply exact amounts without closing their rule/formula assertions.

Source-specific extraction tests require permissible provenance. Pure matching/amount tests must use independently expected results, not the same production helper to compute expectations. Query/race assertions run on actual isolated PostgreSQL, with explicit barriers for read-versus-revocation/hold/identity changes. A mock repository cannot prove snapshot, lock or index behavior.

Browser evidence names tested browser/version, viewport and assistive procedure. Automated engine coverage is distinct from an actual device. Shared contract/controller tests establish suitable inputs for mobile; they do not close React Native UI, secure lifecycle, actual Android/iOS device or distribution gates.

Live verification must retain source attribution and actual observation identity/time, route/profile/variant/context, permitted rights and limitations, exact basis and cutoff. Do not persist prohibited raw bodies merely to provide proof: freeze an allowable evidence form first. A permitted source with unavailable stock can demonstrate honest degradation but cannot satisfy the two-current-eligible-source comparison requirement. Keep the gate open until legitimate observations qualify within source budgets.

## 9. Traceability and downstream obligations

| Requirement/gate | P07 contribution | Remaining obligation |
|---|---|---|
| FR-PRICE-001 | Source/basis/currency/time/stock/fee and conditional labels in safe server DTOs and web | Full native presentation/device checks P11 |
| FR-PRICE-002; BR-001/003 | Current exact matches, compatible partition eligibility, exclusions, all ties and no-candidate state | Continued current-source revalidation and full native/release scope |
| FR-PRICE-003/004; BR-002 | Ordinary versus conditional roles, exact amounts and incompatible pack/currency safeguards | Actual rule eligibility P09 and complete native parity P11 |
| FR-PRICE-005; BR-012 | Validated intended external HTTPS link and tested web credential/referrer/opener handling | Native external navigation/platform checks P11; no checkout scope |
| FR-PRICE-006 | Authoritative common contract/controller and server/web agreement | Real web/native same-scope comparison and device evidence P11 |
| FR-LINK-004; CAT/DATA/PRICE cases | Direct current identity/review, drift/expiry barriers and deterministic arithmetic | Source-specific profile expansion needs independent fixtures/approval |
| AS-002/003/006 | Exact variant, unknown-fee honesty and preserved source-time/current barriers | Broader history/signal/notification integration P08/P09 |
| UJ-014 | Owned compare, interpret exclusions and open intended listing in built web | Native end-to-end journey P11 |
| G31-01 | Independently approved second store plus actual matching two-store comparison | Current release source review and final release binding P13; approvals are dated/scope-limited |
| AS-014 | Actual permitted collection and equivalent live comparison portion | Qualifying Telegram price alert and receipt P09; this phase cannot close the complete scenario |
| G31-03 | Applicable comparison/matching/money correctness | Weighted history/buying signals P08, alert predicates P09, native/integrated release verification |

Read exact D02/D10/D28/D32 rows before binding requirement/test/evidence IDs. Update D32 with actual P07 tasks, real checks and existing evidence during execution, not invented test filenames or a passing phase label. A native or provider obligation remains open even if its server contribution passes.

P08 receives immutable attributable observation segments, binding/source identity revisions, basis/context, accepted quality knowledge and use-expiry boundaries. It must not stitch changed variants or fabricate historical coverage. P09 receives reusable eligibility inputs; current comparison representative is not necessarily a rule's qualifying candidate. It owns rule episodes, stale revalidation, delivery rights, provider attempts and actual qualifying alert receipt. P10/P11 integrate later dashboard/native workflows with the same backend values and exclusions. P12/P13 retain restore, release-scale resource and final gate obligations.

## 10. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P07 state | NOT STARTED |
| P07-S01 | 0/9 accepted |
| P07-S02 | 0/8 accepted |
| P07-S03 | 0/9 accepted |
| Total | 0/26 accepted |
| Active task | None |
| All implementation/browser/live checks | NOT RUN |
| Second source | Not selected or approved by this plan |
| Next execution task | P07-S01-T001 after entry prerequisites |

Close P07 only when all 26 task acceptances, applicable CAT/DATA/PRICE/API/browser checks, independently current source rights and actual two-store equivalent comparison evidence pass and records agree. Missing live route, matching purchase, permissions, eligible observations or resources leaves the affected task and phase open. Independently accepted fixture work remains credited; a one-store pilot is explicitly limited.

Handoff supplies source-specific versioned manifests and tested coverage, exact matching/review/drift rules, compatible basis/context policy, scoped API/snapshot/version semantics, safe current projections/query invalidation, tie/exclusion/external-link behavior, actual commands/evidence dates and unresolved downstream gates. Identify the next dependency-ready task and blocker owner/action. This document's existence establishes no implementation, approved source, live price, notification or mobile readiness.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
