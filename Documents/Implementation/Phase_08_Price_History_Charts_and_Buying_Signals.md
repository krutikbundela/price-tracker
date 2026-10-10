# Phase 08 — Price History Charts and Buying Signals

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_08_Price_History_Charts_and_Buying_Signals.md`  
> Phase: P08  
> Status: NOT STARTED  
> Plan: three sprints, 30 atomic tasks; accepted tasks 0/30.  
> History, arithmetic, snapshot, API, replay, browser and resource checks: NOT RUN.

## 1. Goal and authority

Expose attributable recorded history and bounded chart/data views. Compute each listing's own lower time-weighted median over eligible supported time, publish a current below-usual signal only after every readiness gate passes, and preserve truthful decision replay under source rights and deletion rules. Explain empty history, incomplete coverage, gaps and unavailable calculations without inventing prices or future predictions.

This request creates this plan only. It changes no application, schema, calculation record or progress control file, collects no prices and sends no notification. Synthetic arithmetic demonstrates neither actual retained store history nor a live bargain.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project constraints, reading order and document identity |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.9 | Execution/evidence workflow, three sprints and phase exit |
| [Phase 05](Phase_05_First_Store_Adapter_and_Price_Collection.md), [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md) | Immutable source facts, current barriers, durable knowledge and comparable purchase scope |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-HIST-001–006 and historical/buying-signal journeys |
| [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Shared server calculations, package boundaries and private client state |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md) | Source-use permissions, identity segments, exact basis, source age and critical barriers |
| [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md) §§3–18 | Historical eligibility, support intervals, readiness, lower weighted median, summaries, signals and replay |
| [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Later rule candidate policy, effect publication and dispatch boundary |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Owned historical access, deletion and privacy |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) §§18/21, [23_Web_Application_Spec.md](../23_Web_Application_Spec.md) §§13–14/24–27, [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Chart/data alternative, explanation, client lifecycle and device obligations |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§2/4/13/16/20–22, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§8/10–12 | Millisecond precision, exact knowledge/evidence, history DTOs, limits/cursors/errors |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§6–8/14/16–19 | Independent golden results, actual PG/snapshot/API/browser and resource checks |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Existing-host bounds, permitted retention/recovery and traceability |

Dxx denotes a numbered specification. D17 owns formula semantics, D25 exact durable records and D26 exact public schemas/errors. Attached Saar files are structural references; their health analytics and progress are not this project's requirements or implementation evidence.

## 2. Entry, executable gaps and work boundaries

Read actual PROGRESS, HANDOFF, DECISIONS_LOG and BLOCKERS_AND_OPEN_QUESTIONS; inspect applicable instructions, source/tests and Git state, preserving unrelated changes. Verify P05–P07 attributable identity segments, accepted facts/reviews/barriers, source-use rights, deterministic trusted ordering, knowledge revisions and current eligibility. Search for relocated contracts and reuse existing repositories/client components before adding modules.

Pure formula, fixture and isolated database work may proceed with synthetic data while real store history remains insufficient or a live route is blocked. Actual source history display/derivation requires independently permitted retention/use and current lifecycle checks. A live below-usual claim additionally requires legitimate sufficient retained coverage; no waiting-period shortcut or fabricated backfill is authorized. Phase exit requires correct cold-start/readiness behavior, not seven days of live signal-ready history at launch. Unresolved P07 live coverage remains its own product gate.

Resolve these executable details in P08-S01-T001 before dependent implementation:

| Gap/boundary | Resolution obligation |
|---|---|
| Signal explanation DTO | D17 requires requested/effective dates, coverage, observed-low classification and explanation; D26 BuyingSignal has limited status/duration fields. Freeze approved representations or reviewed metadata derivations and synchronize D26/D22–D24 before UI work. No undeclared fields, invented reason enums or client reconstruction of statistical policy |
| Evidence role and candidate | D25 decision_evidence supports trigger/dispatch roles and DecisionV1 requires a candidate. Ordinary history/signal endpoints are reads with no business effect. Implement reusable bounded evidence construction/persistence for legitimate effect consumers; do not persist every page view, create fake alert events or silently add a UI/history role. Any needed new role/schema must be explicitly reconciled first |
| Historical event order | Freeze segment-consistent ordering of observations, holds/reviews, identity and policy boundaries at millisecond precision; distinguish time represented from knowledge committed at cutoff. A maximum sequence is not a committed knowledge snapshot |
| Gap representation | D26 raw gaps max500/page with gapsTruncated; aggregate bins carry durations/barrier flags. Define conservative rendering of internal unsupported time and bounded detail lookup; do not assume endpoint values establish continuous coverage |
| Query/resource policy | Freeze statement timeout, bounded read/recheck/recalculation budget and query/pool/index configuration through D25/D29 after existing-host measurement. Domain caps never authorize an unlimited scan or indefinitely open transaction |
| Retention/replay | Source/evidence physical expiry and deletion constraints must be explicit. Full calculation can exceed the5000 retained-input or JSON-size evidence bounds; downgrade replay honestly, never truncate statistics or copy prohibited source data |

One shared server implementation owns history eligibility, support, readiness, arithmetic and current signals. Baselines remain per source target/identity/context/basis, never pooled stores or row-count averages. Chart period is separate from the fixed current signal window. No paid analytics/time-series service, predictor, discovery, unit-price substitution or checkout is introduced. Alert episodes, serialized publication/dispatch and actual Telegram receipt belong to P09; full native UI/device parity to P11; restore/release gates to P12/P13.

## 3. Sprint register and common task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P08-S01 | Authorized series/range/cursor queries, support/gaps and bounds | 10 | NOT STARTED |
| P08-S02 | Complete-day readiness, exact weighted statistics/signals and evidence | 10 | NOT STARTED |
| P08-S03 | Charts, data alternative, explainable states and integrated verification | 10 | NOT STARTED |
| Total | Price history and buying signals | 30 | 0 accepted |

Every task starts NOT STARTED, owner unassigned, with one unchecked checkbox. One active task per agent; dependencies decide readiness. Task verification must pass before DONE. A source-rights blocker affects source-use work, while independent synthetic calculations can continue within scope.

Record actual files/tests, commands/runtime versions, fixture origin/clock/interleavings, independently expected assertions, outcomes, timestamps and limitations at `Evidence/P08/<task-id>_<subject>.md`. During implementation synchronize the phase, PROGRESS, HANDOFF and actual D32 task/test/evidence bindings, plus owning specifications/decisions/blockers as affected. This authoring request changes none of those execution records.

Use synthetic owners and separately labeled historical datasets. Evidence must preserve source-permitted content only; redact credentials, private association searches, retail sessions/addresses/coupons and other-owner data. A fingerprint is not full replay evidence. Planned checks do not become passing results or existing evidence paths merely because this plan lists them.

## 4. Sprint P08-S01 — Authorized history, snapshots and bounded queries

### P08-S01-T001 — Establish history baseline and freeze executable contracts

- [ ] **P08-S01-T001** — Establish history baseline and freeze executable contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P05-S02-T009; P07-S02-T008.  
**Read:** D17; D25 §§2/4/13/16/20–22; D26 §8; D29/D30.  
**Expected files:** Evidence/P08 baseline and reviewed contract/decision amendments.

**Steps:** Inspect current facts, interpretation overlays, match segments, rights, knowledge and comparison APIs. Resolve section 2 DTO/evidence/order/gap/resource gaps and record separate synthetic/live readiness. Freeze supported bases/formula/version and applicable source-use limits.

**Acceptance:** Model/domain/API/client meanings agree; unapproved fields or evidence roles block affected work; source acquisition permission is not assumed to permit history.

**Verification/evidence:** Review exact schemas, predecessor evidence and executable snapshot/retention policy; no application/store/message effect. Record task evidence and execution updates under section 3.

### P08-S01-T002 — Complete missing history indexes and evidence mappings

- [ ] **P08-S01-T002** — Complete missing history indexes and evidence mappings.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T001; P01-S02-T003, P01-S02-T004; P05-S02-T001.  
**Read:** D25 §§13/16/21–23; D17 §13.  
**Expected files:** Reviewed missing migrations/repositories and exact JSON/bigint/time mapping tests.

**Steps:** Add only missing approved segment/time/order, review/knowledge and evidence access paths. Preserve existing immutable observations and queue schema; enforce owned/segment-consistent references and millisecond UTC/exact decimal-string serialization.

**Acceptance:** History infrastructure does not rewrite past facts or migrate during imports/startup; indexes and replay constraints match frozen D25.

**Verification/evidence:** Guarded fresh/supported-upgrade real PG tests, FK/index/constraint checks and exact driver mappings; no production reset. Record task evidence and execution updates under section 3.

### P08-S01-T003 — Resolve owned historical scopes and retained identity segments

- [ ] **P08-S01-T003** — Resolve owned historical scopes and retained identity segments.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T002; P04-S03-T003; P07-S02-T001.  
**Read:** D13 §§14–16; D17 §3; D26 §§8.2–8.3.  
**Expected files:** Server history scope/segment resolver and contracts.

**Steps:** Validate explicit all_eligible/selected item scope or sole association history. Item-wide scope uses current compatible segments; explicit retained detached/replaced association history and SegmentSelection use original identity while permitted. List owned segments with documented ordering/cursor bounds.

**Acceptance:** Selected 1–8 unique owned IDs, >8 applicable all-eligible 422; no former global target access; all three segment revisions required together; old 2 kg segment never relabeled 1 kg.

**Verification/evidence:** API/service cases for foreign/missing/wrong-parent IDs, detached/replaced bindings, partial segment selectors, expired rights, segment pagination and identity edit. Record task evidence and execution updates under section 3.

### P08-S01-T004 — Load bounded consistent historical facts and knowledge

- [ ] **P08-S01-T004** — Load bounded consistent historical facts and knowledge.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T003; P05-S02-T006; P07-S02-T007.  
**Read:** D17 §§4–6/13–14; D25 §§13/20–21; D26 §8.2.  
**Expected files:** History repository snapshot loader and query-budget tests.

**Steps:** Use one short read-only Repeatable Read or equivalent single-statement snapshot with trusted DB cutoff; load bounded eligible facts and barriers, required before-start carry and knowledge vectors. Count relevant inputs across series under 100,000 cap and close transaction before pure calculations.

**Acceptance:** No partial scan produces a summary; retain immutable input/version set then recheck current owner/rights/identity/quality before publishing; conflict uses frozen bounded retry/error policy.

**Verification/evidence:** Actual PG snapshot/review/late-commit races;100,000/100,001 records, statement timeout, pooled resources and revocation recheck; no max-ID knowledge shortcut. Record task evidence and execution updates under section 3.

### P08-S01-T005 — Construct exact supported-time intervals and real gaps

- [ ] **P08-S01-T005** — Construct exact supported-time intervals and real gaps.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T004.  
**Read:** D17 §§5–6/12; D16 §§10–15; D25 precision/order.  
**Expected files:** Shared interval builder and independently timestamped unit fixtures.

**Steps:** Order facts/barriers by trusted frozen semantics. Begin support at actual observation; end at next authoritative event, recorded expiry, evidence/use boundary or query end. Clip positive intervals, union without double counting, coalesce only compatible adjacent equal amounts and preserve contributing IDs.

**Acceptance:** No support before observation, across gap/hold/identity barrier or past expiry; failed attempt alone does not replace fact; at most one qualifying pre-window carry/series is not an in-range point.

**Verification/evidence:** Millisecond edge/window/expiry cases, short source-age support, newer stock loss, same-time ordering, failure metadata, clipped carry and unchanged-supported-union duplicate invariance. Record task evidence and execution updates under section 3.

### P08-S01-T006 — Implement stable raw history pagination and cursor fencing

- [ ] **P08-S01-T006** — Implement stable raw history pagination and cursor fencing.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T005.  
**Read:** D26 §8.2 raw ordering/cursors/gaps; D17 §13; D20 ownership.  
**Expected files:** Raw-history service, authenticated cursor codec and tests.

**Steps:** Return raw points in stable ascending observedAt/associationId/observationId order after interpretation. Bind cursor to owner, exact scope/segments/basis/range/limit and knowledge/versions; fixed 15min snapshot expiry without renewal. Clip up to500 gaps to page coverage and signal truncation.

**Acceptance:** Default 100/max 500 points across scope; any selected-target knowledge change, even a new fact, invalidates continuation 409 HISTORY_CONTEXT_CHANGED; expired/foreign/tampered cursor cannot expose data.

**Verification/evidence:** Actual API/PG pagination with same-time points, pages spanning series, rights revocation, new observation, review, expiry and >500 gaps; no duplicated/omitted frozen-scope points. Record task evidence and execution updates under section 3.

### P08-S01-T007 — Implement UTC anchored aggregate bins and provenance

- [ ] **P08-S01-T007** — Implement UTC anchored aggregate bins and provenance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T005.  
**Read:** D17 §12; D26 §8.2 HistoryBin; D28 HIST-05.  
**Expected files:** Aggregate history service and golden bins/extrema tests.

**Steps:** Choose smallest 1h/6h/1d/7d auto bucket meeting 1,000 total bins across series; Monday 00:00 UTC anchors weekly bins. Clip edges, calculate actual in-bin min/max/last/count and exact supported/uncovered durations/barrier flags from full inputs.

**Acceptance:** Empty bins have null amounts/count 0; extrema retain real IDs/time; internal gaps remain indicated; raw inputs never silently sliced or chart aggregates used as baseline.

**Verification/evidence:** Exact partial edges, Monday/week/timezone boundaries,8 series/366 days, bin cap equality/overflow, tied extrema and carry-only bin with support but no observed point. Record task evidence and execution updates under section 3.

### P08-S01-T008 — Expose bounded history and segment-list APIs

- [ ] **P08-S01-T008** — Expose bounded history and segment-list APIs.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T006, P08-S01-T007.  
**Read:** D26 §§5/8.2–8.3/12; D20; D17 §§9/13.  
**Expected files:** Item/association history and history-segments routes, contracts/api-client.

**Steps:** Wire POST item history, POST association history and GET history-segments with exact strict schemas/public projections. Validate half-open range≤ 366 elapsed days/end ≤ server-now; reject raw bucket or aggregate limit/cursor combinations. Return whole-snapshot series summaries independent of raw page.

**Acceptance:** Owned POST calculations are reads with no idempotency/business acquisition effect; scope/range/bin/scan errors are explicit; no secrets/raw targets or first-page extrema masquerading as complete summaries.

**Verification/evidence:** Raw-wire/schema/authorization tests, exact error codes, default/max limits, whole-window summaries on page1, carry versus count and zero retailer calls. Record task evidence and execution updates under section 3.

### P08-S01-T009 — Invalidate historical projections on correction and rights changes

- [ ] **P08-S01-T009** — Invalidate historical projections on correction and rights changes.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T008; P05-S03-T003; P07-S01-T008.  
**Read:** D17 §14; D25 §§21–22; D26 §11; D20 lifecycle.  
**Expected files:** History cache/projection invalidation and correction/retention race tests.

**Steps:** If a measured cache is needed, bind it to owner/scope/segment/basis/range/formula/knowledge/rights with bounded expiry. Recompute corrections/late inputs as currently known; exclude revoked uses immediately and preserve original permitted decision meaning separately.

**Acceptance:** No cached result survives prohibited source use/account deletion; stale current price can remain valid permitted history; collection suspension alone does not erase separately permitted history; repairs send no historical alert.

**Verification/evidence:** Actual PG correction/revoke/read interleavings and two-owner shared-history cases; changed minima/coverage, source-use expiry and old identity segment preservation. Record task evidence and execution updates under section 3.

### P08-S01-T010 — Pass authorized bounded history query gate

- [ ] **P08-S01-T010** — Pass authorized bounded history query gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T008, P08-S01-T009.  
**Read:** D28 T28-API-04/HIST-05/06; D26 history gates; D32.  
**Expected files:** Evidence/P08 history query gate and actual bindings.

**Steps:** Run task-specific scope/schema/cursor/snapshot/interval/aggregation/query-budget checks and affected existing regressions. Review query access paths, carry/gap semantics and conditional/total/currency exclusions.

**Acceptance:** Attributable bounded series and honest gaps/summaries pass; required PG and negative privacy/resource checks are not replaced by mocks.

**Verification/evidence:** Record exact commands/runtime/dataset/results; any inconsistent snapshot, silent bound truncation or forbidden use leaves gate open. Record task evidence and execution updates under section 3.

## 5. Sprint P08-S02 — Readiness, exact signals and retained evidence

### P08-S02-T001 — Freeze independent timestamped golden calculation datasets

- [ ] **P08-S02-T001** — Freeze independent timestamped golden calculation datasets.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T001; P08-S01-T005.  
**Read:** D17 §§7–10/17; D28 §8.  
**Expected files:** packages/test-support historical fixtures and hand-reviewed expected intervals/results.

**Steps:** Create synthetic complete/insufficient datasets with actual per-fact lifetimes under D16; long same-price intervals consist of enough valid observations. Hand-calculate duration unions, median, day/recent coverage, extrema and predicate terms before using production helpers.

**Acceptance:** Formula-only 72h example remains unready; no single quote is given artificial 12/36h freshness; rights/availability/holds and competing-source histories are explicit.

**Verification/evidence:** Review independent expectations and seeded generators; preserve 1,000-extra-row unchanged-union case without violating run dedup semantics. Record task evidence and execution updates under section 3.

### P08-S02-T002 — Implement prior complete UTC-day baseline windows

- [ ] **P08-S02-T002** — Implement prior complete UTC-day baseline windows.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T001; P08-S01-T004.  
**Read:** D17 §7; D25 time precision; D26 signal policy.  
**Expected files:** Baseline window/scope resolver and UTC boundary tests.

**Steps:** At cutoff t set E to current UTC midnight and R=E−30days. Find first currently usable eligible automated observation F in this segment; S=min(E,max(R,first UTC midnight at/after F)), or E if none. Load/clip supported inputs for [S,E) and recent [E−48h,E).

**Acceptance:** Current incomplete UTC day never lowers own baseline; midday F starts next midnight; requested/effective windows are disclosed; chart period and owner timezone do not change formula.

**Verification/evidence:** Exact midnight/midday/30day clipping/empty windows, DST/local-date displays, missing retained beginning and segment/source additions; no fabricated earlier F. Record task evidence and execution updates under section 3.

### P08-S02-T003 — Implement exact coverage and all readiness gates

- [ ] **P08-S02-T003** — Implement exact coverage and all readiness gates.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T002; P08-S01-T005.  
**Read:** D17 §7; D26 Coverage/BuyingSignal.  
**Expected files:** Coverage/readiness service with exact duration tests.

**Steps:** Calculate union supported milliseconds over requested/effective spans, per-complete-day coverage and fixed recent48h period. Require effective span ≥ 7days, effective coverage ≥ 70%, ≥ 7 complete days each ≥ 50%, and recent coverage ≥ 50%, plus compatible permitted inputs.

**Acceptance:** Every gate is necessary; unknown time has no price weight; rounding cannot pass69.999% as70%; shortened effective window never hides requested-window gaps.

**Verification/evidence:** Equality/one-ms-below tests for all duration gates, six versus seven qualifying days, strong old/weak recent coverage, rights/quality exclusions and zero-span safe nulls. Record task evidence and execution updates under section 3.

### P08-S02-T004 — Implement exact lower time-weighted median

- [ ] **P08-S02-T004** — Implement exact lower time-weighted median.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T003.  
**Read:** D17 §8; D28 HIST-01–03; D25 exact numeric types.  
**Expected files:** Shared weighted-statistics module and golden/property tests.

**Steps:** Group eligible clipped durations by exact canonical amount; sort amounts and select first with 2×cumulative≥total. Use exact integer money/millisecond durations, preserve contributing references and handle zero support without a statistic.

**Acceptance:** Exactly half selects lower amount; no average/sample count median or cross-store pooling; unready internal median is not published as ready baseline.

**Verification/evidence:** Independent12h2000/36h1800/24h1900 example→1800; half boundary, ordering, large amounts/durations, same-union duplicates and gap/barrier invariance. Record task evidence and execution updates under section 3.

### P08-S02-T005 — Implement observed summaries and honest recorded-low classification

- [ ] **P08-S02-T005** — Implement observed summaries and honest recorded-low classification.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T002; P08-S01-T008.  
**Read:** D17 §9; D26 reconciled summaries/low representation; D28 HIST-07.  
**Expected files:** Observed extrema/current-low calculation and public projection tests.

**Steps:** Compute in-range eligible observed min/max/count with actual references separately from time model. Classify current strict new low/tied low/first recorded price against eligible earlier same-segment/basis observations in named retained 30-day period, excluding current fact and respecting same-time order.

**Acceptance:** Carry can affect median but not in-range extrema/count; no previous price means first recorded; tie is not strict low; no selected-period or incomplete retention claim becomes lowest ever.

**Verification/evidence:** Carry-only range, earlier-equal minimum, single first fact, same-time facts, invalidated low, different variant/source and low-versus-below-usual counterexamples. Record task evidence and execution updates under section 3.

### P08-S02-T006 — Compute current per-listing signals and cheapest-candidate policy

- [ ] **P08-S02-T006** — Compute current per-listing signals and cheapest-candidate policy.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T004, P08-S02-T005; P07-S02-T004.  
**Read:** D17 §§10–11; D26 BuyingSignal/ItemBuyingSignals; D18 candidate policy.  
**Expected files:** Shared current signal service and comparison-policy adapter.

**Steps:** Use P07 current eligibility and each candidate's own ready same target and basis median. Predicate10×P≤9×B is inclusive 1,000bps. Return documented unavailable/no_current_price/insufficient_history/below_usual/not_below_usual states, with nullable baseline and exact coverage.

**Acceptance:** Cheapest listing without ready history remains unassessed; another store's baseline is not borrowed. Retain per-listing tie readiness and stable dashboard representative; current price never comes from last chart point.

**Verification/evidence:** Baseline 200000/current 180000 qualifies, 180001 does not;180000/162000 vs162001 with truncated 9.99% display; cheaper-unready/expensive-ready, tied and stale/conditional/fee cases. Record task evidence and execution updates under section 3.

### P08-S02-T007 — Build versioned reproducible decision evidence and bounded writer

- [ ] **P08-S02-T007** — Build versioned reproducible decision evidence and bounded writer.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T006; P08-S01-T002.  
**Read:** D17 §16; D25 §§4/16; D18 publication/dispatch boundary.  
**Expected files:** Decision/knowledge evidence builder, permitted input snapshot writer and replay tests.

**Steps:** Construct exact scope/current references, cutoff/knowledge/formula/candidate policy, windows, duration measurements, predicate terms and permitted contributing intervals. Use frozen trigger/dispatch roles for legitimate consumers; retain max 5,000 inputs and exact JSON limits. Ordinary read endpoints remain side-effect-free.

**Acceptance:** Full replay requires retained eligibility/version evidence, not hash or weight values alone; bounds overflow selects summary_only while calculation stays complete. No fake event, invented role or artificial source input is created to satisfy evidence.

**Verification/evidence:** Isolated actual PG candidate-bearing evidence round-trip and independent replay;5,000/5,001 input and JSON-size/rights limits, unready summaries, original observed time and all version references. Record task evidence and execution updates under section 3.

### P08-S02-T008 — Enforce evidence downgrade, erasure and revised-result semantics

- [ ] **P08-S02-T008** — Enforce evidence downgrade, erasure and revised-result semantics.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T007; P08-S01-T009.  
**Read:** D17 §§14/16; D25 §22; D20/D30 deletion/retention.  
**Expected files:** Evidence cleanup/downgrade service and allowed correction status tests.

**Steps:** Before referenced input purge, downgrade or erase dependent evidence transactionally according to rights/deadlines. Preserve original permissible decision and mark corrected context without improving old price. Unavailable erases decision/input content; owner deletion removes private scope.

**Acceptance:** No copied snapshot defeats revocation; full/summary_only/unavailable claims match remaining evidence; late facts do not prove prior decision knew them or trigger retrospective bargain sends.

**Verification/evidence:** Actual PG expiry/purge FK handling, correction after saved decision, rights loss and owner erasure with another owner's allowed shared facts preserved; P12 restore remains distinct. Record task evidence and execution updates under section 3.

### P08-S02-T009 — Expose buying-signal API and bounded dashboard-summary inputs

- [ ] **P08-S02-T009** — Expose buying-signal API and bounded dashboard-summary inputs.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T006, P08-S02-T008; P08-S01-T008.  
**Read:** D26 §§8.1/8.3/11; D17 §§11/13; D23 §9.  
**Expected files:** POST buying-signals route, contracts/api-client and rebuildable signal summary service.

**Steps:** Return exact ItemBuyingSignals plus approved explanation metadata under bounded owned scope. Recheck current knowledge/rights before response. Supply invalidated/version-bound current-signal summaries for dashboard integration without calculating every full history on each dashboard render.

**Acceptance:** Read creates no evidence/event/notification effect; current cutoff/expiry respected; over-budget/unavailable dashboard summary follows503 SUMMARY_UNAVAILABLE rather than false zero; unrelated rule/delivery counters await actual owning integration.

**Verification/evidence:** Schema/raw-wire/owner/bounds tests, API-versus-golden signal equality, changed rights/holds during read and versioned summary invalidation; counted zero provider/business effects. Record task evidence and execution updates under section 3.

### P08-S02-T010 — Pass weighted signal, evidence and correction gate

- [ ] **P08-S02-T010** — Pass weighted signal, evidence and correction gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S02-T009.  
**Read:** D28 HIST-01–07/PRICE-05; D17 §18; D32.  
**Expected files:** Evidence/P08 arithmetic/replay gate and actual traceability.

**Steps:** Run complete independent interval/window/readiness/median/extrema/signal and actual PG evidence/cleanup/recheck cases. Compare current signal results to full-resolution inputs regardless of chart bucket/page selection.

**Acceptance:** Every formula/readiness/replay assertion passes; only ready baseline is public; exact threshold and honest candidate/low semantics demonstrated without a live signal claim.

**Verification/evidence:** Record golden expected and actual terms/durations, API and full/summary/unavailable outcomes; missing permissible evidence cannot be labeled full replay. Record task evidence and execution updates under section 3.

## 6. Sprint P08-S03 — Charts, data alternatives and explainable cold start

### P08-S03-T001 — Implement owner-fenced history and signal query state

- [ ] **P08-S03-T001** — Implement owner-fenced history and signal query state.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T010, P08-S02-T009; P07-S03-T001.  
**Read:** D07; D26 §11; D23 §§14/24–25; D24 state/lifecycle.  
**Expected files:** packages/api-client history/signals operations and web query/controllers.

**Steps:** Key private queries by owner/auth-generation/item/scope/basis/segment/range/mode/bucket and appropriate revision context. Cancel obsolete reads and clear chart/tooltips on owner/item changes. Refresh boundedly after collection/review/lifecycle changes; history cursor restart does not silently combine pages.

**Acceptance:** Old owner/period response cannot overwrite current screen; theme change needs no data refetch; backend collection is not driven by chart timers; offline data is dated and does not renew price or signal.

**Verification/evidence:** Controller tests for logout/multitab owner change, rapid period/segment selection, late pages,409 restart, expiry/refocus/offline and bounded active work completion. Record task evidence and execution updates under section 3.

### P08-S03-T002 — Implement bounded period, series and original-segment controls

- [ ] **P08-S03-T002** — Implement bounded period, series and original-segment controls.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T001.  
**Read:** D17 §§3–4/12; D22 HistoryControls; D23 §14; D26 selectors.  
**Expected files:** apps/web history controls and retained-segment selection.

**Steps:** Default chart to 30 trailing days with 7/30/90 presets, custom≤ 366 elapsed-day range and explicit 1–8 series. Request bounded aggregate auto resolution; raw detail is separate. Show original segment attributes and collection versus personal tracking start where supported.

**Acceptance:** No hidden first-eight selection or unsupported retained scope; selected chart range does not alter fixed buying-signal baseline; timezone labels do not shift UTC formula.

**Verification/evidence:** Keyboard/form/validation cases,9-series overflow, DST/local date range conversion, retired variant selection and safe private URL/request-body behavior. Record task evidence and execution updates under section 3.

### P08-S03-T003 — Render truthful lazy-loaded aggregate and raw chart views

- [ ] **P08-S03-T003** — Render truthful lazy-loaded aggregate and raw chart views.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T002.  
**Read:** D17 §12; D21 chart tokens; D22 §21; D23 §14.  
**Expected files:** Approved Recharts wrapper, chart chunk and series adapters.

**Steps:** Plot actual point/extremum times and labeled min/max/last aggregation with eight stable color/dash/marker slots. Break continuous paths across known or conservatively unresolved gaps/barriers; label modeled support separately. Keep edges/resolution/timezone/source/currency visible.

**Acceptance:** No smoothing/backfill/interpolation or synthetic bin-boundary observation; empty bins remain null; internal unsupported time/gapsTruncated cannot look fully continuous; large money coordinates do not affect exact reported values.

**Verification/evidence:** Component/visual golden states for carry-only/empty/partial bins, internal outages, coincident series/extrema, theme/reduced motion and lazy-load error; no client baseline from plotted rows. Record task evidence and execution updates under section 3.

### P08-S03-T004 — Provide bounded accessible history table and point detail

- [ ] **P08-S03-T004** — Provide bounded accessible history table and point detail.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T003.  
**Read:** D22 HistoryDataView; D17 §15; D23 §§14/27; D28 §14.  
**Expected files:** HistoryDataView, keyboard/touch detail and paginated table.

**Steps:** Offer source/amount/absolute time/basis/interpretation text and whole-window summary alternative. Load raw pages deliberately within API bounds, explain gap/detail limits and distinguish supported coverage from observed count. Make pointer hover optional.

**Acceptance:** Screen-reader/keyboard/touch users can inspect equivalent meaningful data; no unbounded fetch-all/in-memory table; carry/time model is not listed as an invented observation.

**Verification/evidence:** Accessible name/order/focus/detail navigation and pagination tests, empty/error/truncated/revoked states, actual assistive procedure and bounded request counts. Record task evidence and execution updates under section 3.

### P08-S03-T005 — Render explainable current signal and recorded-period summary

- [ ] **P08-S03-T005** — Render explainable current signal and recorded-period summary.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T001; P08-S02-T010.  
**Read:** D17 §§9–11/15; reconciled D26; D22 BuyingSignalPanel.  
**Expected files:** Product-detail signal panel and recorded summary components.

**Steps:** Render server status, own listing/basis/current amount, ready median, requested/effective complete-day dates, coverage/readiness/threshold/formula and fee caveats. Format exact percentage display with reviewed truncation only; expose below/at/above baseline descriptions without changing classification.

**Acceptance:** Unready baseline is null/unavailable advice; chart-period extrema stay distinct from default signal; first/tied/new recorded low wording names period; cheaper-unready and tied readiness remain honest.

**Verification/evidence:** Golden panel cases at 10% and 9.99%, six-day/low-recent coverage, first price, total unknown, current unavailable, changed chart period and ready non-cheapest store. Record task evidence and execution updates under section 3.

### P08-S03-T006 — Handle cold start, retained gaps and limit/conflict recovery

- [ ] **P08-S03-T006** — Handle cold start, retained gaps and limit/conflict recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T004, P08-S03-T005.  
**Read:** D17 §15; D26 errors; D23 offline/conflict; D20 ownership.  
**Expected files:** History/signal state views and safe recovery intents.

**Steps:** Distinguish no data, limited history, insufficient coverage, current unavailable, held review, rights/retention truncation, offline dated data and request-limit errors. Offer explicit narrower selection/range/resolution or restart on409; preserve allowed history when signal is unavailable.

**Acceptance:** No 0/neutral guessed signal or secret draft in URLs/logs; rights/owner loss clears prohibited views; retry does not extend cursor/freshness; changing chart range never bypasses readiness.

**Verification/evidence:** API-driven component/controller error states, cursor expiration/context change, revoked/detached segments and narrower-scope acceptance; loading/error focus announcements. Record task evidence and execution updates under section 3.

### P08-S03-T007 — Verify complete built-web history and signal journeys

- [ ] **P08-S03-T007** — Verify complete built-web history and signal journeys.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T006.  
**Read:** D10 UJ-015/017; D23 §30; D28 §14; D32 AS-008.  
**Expected files:** tests/e2e history/signal flows and actual browser evidence.

**Steps:** Using actual built web/test API/PG and isolated synthetic history, verify cold start and independently ready scenario, period/series/segment changes, raw table, aggregation, own-store signals, source corrections and owner isolation. Compare displayed summaries to API/golden values.

**Acceptance:** No spoofed weeks of production history; every exercised state is attributable; same-input shared contract behavior is recorded without claiming full native device parity.

**Verification/evidence:** Actual declared browser/version/viewport matrix, keyboard/screen-reader procedures, source/time/fee/gap screenshots if safe, late-response and correction/revoke E2E assertions. Record task evidence and execution updates under section 3.

### P08-S03-T008 — Measure bounded query and chart workload on the existing host

- [ ] **P08-S03-T008** — Measure bounded query and chart workload on the existing host.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S01-T010, P08-S02-T010, P08-S03-T007; P06-S04-T004.  
**Read:** D17 §13; D23 §26; D28 §16; D29/D30.  
**Expected files:** Evidence/P08 query plans, resource/bundle/chart measurements and approved limits.

**Steps:** Use synthetic representative owners/history and fake sources, eight-series 90-day views and separate 366-day/scan-bound extremes. Measure cold/warm query/pool/memory behavior and chart chunk/render. Freeze unresolved server thresholds before acceptance; optimize only evidenced bottlenecks.

**Acceptance:** No provider load test or paid infrastructure;≤500KiB initial compressed JS+CSS with chart deferred, bounded received-chart update p95≤500ms and applicable private-read p95≤2s; limits errors remain truthful under pressure.

**Verification/evidence:** At least 30 samples per percentile scenario with all failures, nearest-rank method and host/runtime/build/network details; actual PG EXPLAIN and cache rebuild/invalidation tests if introduced. Record task evidence and execution updates under section 3.

### P08-S03-T009 — Pass integrated history and buying-signal acceptance

- [ ] **P08-S03-T009** — Pass integrated history and buying-signal acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T007, P08-S03-T008.  
**Read:** Master §6.9; D28 HIST-01–07/PRICE-05/API-04; D32.  
**Expected files:** Evidence/P08 integrated acceptance and actual test/task/evidence bindings.

**Steps:** Review all scoped results and rerun changed/failed affected checks. Verify query bounds, snapshot/recheck, independent arithmetic, replay/cleanup and built-browser accessible cold-start/full-state behavior. Reconcile schemas and safe current summary integration.

**Acceptance:** Applicable FR-HIST-001–006 server/web checks and resource gates pass; real history may legitimately remain insufficient. No full AS-014, delivered alert, ready live history or native parity claim follows.

**Verification/evidence:** Record deterministic/PG/API/browser/resource results separately; required NOT RUN/FAIL/BLOCKED item or contract mismatch prevents phase acceptance. Record task evidence and execution updates under section 3.

### P08-S03-T010 — Close phase records and hand off versioned calculation inputs

- [ ] **P08-S03-T010** — Close phase records and hand off versioned calculation inputs.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P08-S03-T009.  
**Read:** AGENT_PROTOCOL; D17/D18/D25/D26/D32; master downstream phases.  
**Expected files:** Phase execution notes, PROGRESS/HANDOFF, decisions/blockers and traceability.

**Steps:** Reconcile 30 tasks and sprint evidence. Supply precise interval/window/readiness/median/predicate, candidate/version and replay/retention interfaces to P09, bounded summaries to P10 and renderer/data/controller obligations to P11. State actual source-use/live coverage limitations.

**Acceptance:** Only verified task outcomes close; source-specific insufficient real history remains honest supported state; missing source rights/resources remain explicit blockers rather than canceled DONE tasks.

**Verification/evidence:** Check real paths/counts/contracts/results and next ready task; P09 effect locking/provider receipt and P12 restore obligations stay open. Record task evidence and execution updates under section 3.

## 7. Frozen formula, scope and query reminders

Follow D17/D25/D26; the following are project acceptance boundaries, not measured outcomes or permission to retain source content for those durations.

| Rule | Required behavior |
|---|---|
| Series | One attributable source target/identity/context/currency/basis segment, accessed through an owned association |
| Historical eligibility | Dependable at acquisition, accepted exact amount/availability, current permitted history/derived use; current staleness alone does not invalidate valid permitted history |
| Time/order | UTC millisecond precision; one consistent knowledge cutoff and trusted fact/barrier ordering; late receipt is not historical knowledge at an earlier decision |
| Support | Starts at observedAt; ends at earliest next authoritative event, stored expiry, evidence/use limit or window end; clip, union and preserve gaps |
| Boundary carry | At most one qualifying pre-window support interval/series; contributes duration, no fabricated in-range point/extremum/count |
| Baseline window | E=current UTC-day midnight; R=E−30days; S=min(E,max(R,first UTC midnight at or after F)) or E if no eligible F; use [S,E), disclose shortening |
| Readiness | Effective span ≥ 7 complete days; coverage ≥ 70%; ≥ 7 complete days each ≥ 50% support; recent [E−48h,E) support ≥ 50%; all compatible rights/versions usable |
| Weighted median | Group exact amount-duration weights; first ascending amount with 2×cumulative≥total; exactly half selects lower amount; zero support has no median |
| Current signal | Own target/basis ready B and current eligible P; 10×P≤9×B is inclusive 10%; classify from exact integers, not formatted percentage |
| Wire values | Money, revisions and exact durations follow D26 decimal-string types; no floating-point authoritative statistics |
| Extrema/low | Actual eligible observations inside named period; current excluded from earlier-minimum test; first/tied/strict new low remain distinct |
| Series/range | Max 8 selected compatible series;≤ 366 elapsed days; end ≤ server-now; item all-eligible overflow 422 SCOPE_LIMIT_EXCEEDED |
| Raw pages/cursor | Default 100/max 500 points across scope; ascending observedAt/associationId/observationId; owner/version-bound 15min expiry without renewal |
| Gap output | Max 500 raw page-clipped gap summaries, gapsTruncated explicit; conservative chart rendering when exact gap location incomplete |
| Aggregate | Max 1,000 bins total; 1h/6h/1d/7d UTC anchors, weekly Monday 00:00 UTC; auto smallest fitting width; explicit overflow 422 HISTORY_BIN_LIMIT |
| Scan | Max 100,000 relevant observation/barrier records across calculation; overflow 422 CALCULATION_LIMIT_EXCEEDED; never biased result from a partial scan |
| Evidence | Input ordinals max 5,000/evidence plus exact D25 JSON-size caps; exceeding retention representation uses truthful summary_only, not partial full replay |
| Correction/rights | Current read recheck, version invalidation and evidence downgrade/erasure; copying into a snapshot cannot extend permission |

Whole-window history summaries are independent of raw page size and chart bucket. Empty/carry-only range can have positive modeled support but zero observed count and null observed extrema. Aggregate supportedMs+uncoveredMs equals clipped bin duration; empty observed bins keep null monetary extrema even when carry contributes modeled support.

All lowest current ties retain their meaning. The stable dashboard representative is assessed using its own baseline; tied listings can have different readiness. An expensive listing's qualifying signal does not make the cheapest unready listing a proven bargain. Alert candidate policy is separately versioned under D18.

Chart selection uses trailing 7/30/90-day informational windows and custom bounds; default current signal uses prior complete UTC days. Retention loss can legitimately shorten effective history or revoke readiness. Explain both requested/effective coverage rather than implying a complete 30-day baseline from seven recorded days.

## 8. Independent arithmetic and verification gates

All examples below are synthetic. Build long-duration support from enough real-shaped bounded-lifetime fixture facts; never give one observed quote a lifespan beyond D16's ceiling.

| Golden case | Independently expected result |
|---|---|
| 12h at INR 2000, 36h at 1800, 24h at 1900 | Lower weighted median 1800; 72h example remains insufficient readiness |
| Exactly half supported duration at lower amount | Lower weighted median is that lower amount |
| 1000 extra unchanged rows with same supported union | Same duration weights, coverage and median; no row-count voting |
| Seven-day span/six qualifying days | Unready even with aggregate coverage ≥ 70% |
| Seven-day span/seven qualifying days/exact 70% support/recent≥ 50% | Ready if every other gate also passes |
| One millisecond below any applicable coverage boundary | Unready; rounded display cannot rescue it |
| B=200000 minor; P=180000 versus 180001 | First qualifies; second does not under exact 10% predicate |
| B=180000; P=162001 | Predicate false; truncated reduction 9.99% |
| No prior facts/current alone; current ties prior minimum | First recorded price; tied recorded low respectively, no strict/all-time-low claim |
| Cheapest A unready; B more expensive and ready | A's assessment unavailable; B does not supply A's baseline |
| Carry enters window; no eligible in-range observations | Modeled duration can exist; extrema null/count 0; no fabricated boundary point |
| Current unavailable after earlier low; correction removes low | Current signal unavailable; separately permitted history remains; corrected outputs recompute |

Use actual P01 commands/package selectors after inspecting source. Meaningful task checks include pure exact arithmetic, guarded migrations, actual PG snapshots/races/query plans, strict API/raw-wire and owner isolation, bounded client/controller and built-browser accessibility, and measured host/chart resources. Reuse still-valid predecessor evidence; rerun failures or changed scope, not unrelated expensive checks.

| Gate | Owning task | Environment | Initial status |
|---|---|---|---|
| Executable DTO/evidence/order/query contracts | S01-T001–T002 | Specification/source review, guarded PG mappings | NOT RUN |
| Authorized series/cursors/gaps/aggregation/query limits | S01-T010 | Real isolated PG/API, clocks and interleaving barriers | NOT RUN |
| Readiness/median/extrema/current predicates | S02-T010 | Independently reviewed golden datasets and exact arithmetic | NOT RUN |
| Decision replay/rights/correction/erasure | S02-T007–T010 | Actual isolated PG and permitted synthetic evidence | NOT RUN |
| Shared state, chart/table/signal and browser journeys | S03-T007 | Built web/test API/PG and recorded browser/assistive versions | NOT RUN |
| Existing-host query/chart workload | S03-T008 | Synthetic representative workload, bounded real runtime | NOT RUN |
| Integrated phase acceptance | S03-T009 | Attributable combined evidence | NOT RUN |

Bind actual T28-HIST-01–07, T28-PRICE-05 and T28-API-04 assertions and applicable CAT/DATA/PRICE/privacy cases. Snapshot/cursor tests must include any selected target knowledge increment, new fact/review, source-use expiry and owner deletion. Query/page/bin/scan bounds are distinct: a 500-point page cannot disguise a 100,001-record summary scan.

Resource evidence follows D28: representative 10 owners×100 items×4 associations, five foreground clients across at least two owners with three tabs in one browser context, page size 25 where applicable, eight-series 90-day history, existing network plus 10 Mbps downstream/100 ms RTT. Record at least 30 samples per declared percentile scenario, cold/warm conditions, nearest-rank method, all failures, hardware/configuration and artifact versions. This is a synthetic workload, not retailer capacity or guaranteed server scale. Unfrozen server memory/query thresholds must be decided before closure, not selected after seeing results.

No live-ready median is a mandatory phase exit. If actual retained history is insufficient, the genuine screen must explain that state. Any optional live signal demonstration requires current independently approved source history/derivation/display rights and genuinely qualifying coverage; it never substitutes synthetic rows or triggers external messages in this phase.

## 9. Traceability and downstream obligations

| Requirement/scenario | P08 contribution | Remaining obligation |
|---|---|---|
| FR-HIST-001 | Owned attributable original-segment history, safe ranges/cursors, bounded API/chart/table | Full native history journey/device coverage P11 |
| FR-HIST-002 | Honest empty/limited/gapped states and conservative chart support | Native accessible gaps/data alternative P11 |
| FR-HIST-003 | Exact period/basis extrema and lower weighted median with independent expectations | Full cross-client presentation and release binding |
| FR-HIST-004; T28-PRICE-05 | All readiness gates and exact inclusive 10% current signal, no guessed advice | P09 rule candidate/episode evaluation and actual qualifying signal when genuine data exists |
| FR-HIST-005 | Duration weighting, knowledge/formula versions and truthful full/summary/unavailable evidence | P09 serialized trigger/dispatch evidence integration; no read-only page-view event |
| FR-HIST-006 | Corrections, separate incompatible segments, source rights/retention and scoped-low wording | P12 restore/deletion reconciliation, P13 final operational/release evidence |
| T28-HIST-01–07 | Independent median/duplicate/readiness/gap/segment/recorded-low assertions | Reuse actual evidence in later integrated native/alert tests |
| T28-API-04 | Owned bounded history/range/cursor/query semantics | Complete later API/native/release regression scope |
| AS-008; UJ-015/017 | Insufficient real history and explainable current recorded-baseline behavior | Exact current D02/D10 scenario bindings, native and rule journeys |
| FR-PRICE-001/002/006; BR-001–005 | Source/basis/time/conditional explanations and same backend eligibility | Complete web/native parity P11 and current source qualification P13 |
| FR-ALERT-002 | Reusable exact below-usual calculation/evidence inputs | P09 thresholds, episodes, lifecycle revalidation and provider delivery |
| G31-03 | Applicable history/formula correctness with genuine cold-start semantics | Alert/native/integrated release gates; no fabricated sufficient live history |

Read current D02/D10/D28/D32 rows before binding tests/scenarios. D32 points to real tasks, executed checks and existing evidence paths only during implementation. Contribution to a requirement does not close its missing native/effect/operations obligations. AS-014 qualifying Telegram receipt and G31-05 remain outside this phase.

P09 consumes exact immutable bounded inputs/results and evidence builders, then rechecks current rule/scope/knowledge/rights under serialized publication and per-attempt dispatch authorization. A read snapshot is not a license to send after revocation. Historical repair/late data never automatically replays past price crossings. P10 integrates bounded current dashboard summaries without recalculating every listing history per render. P11 renders the same authoritative values in platform UI with device/accessibility/lifecycle checks. P12/P13 prove restored access and expired/erased evidence cannot be revived and finalize release source/retention/resource gates.

## 10. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P08 state | NOT STARTED |
| P08-S01 | 0/10 accepted |
| P08-S02 | 0/10 accepted |
| P08-S03 | 0/10 accepted |
| Total | 0/30 accepted |
| Active task | None |
| All implementation, arithmetic, API, browser and resource checks | NOT RUN |
| Real retained-history readiness | Not established; insufficient coverage is supported |
| Next execution task | P08-S01-T001 after entry prerequisites |

Close P08 only when all 30 task acceptances, FR-HIST applicable server/web assertions, HIST-01–07/PRICE-05/API-04 checks, bounded-query/resource and evidence/retention gates pass and control records agree. Missing required check keeps its task and phase open. Real insufficient history alone is not a failure when truthful implemented readiness is verified; missing permission must remain a visible capability restriction, never a claim that source data can be used.

Handoff supplies exact millisecond event ordering, segment/scope/snapshot/cursor semantics, support windows/gaps, complete-day/readiness/median/predicate versions, observed summary/low meanings, rights/replay/cleanup limits, API/state/chart/data interfaces, actual verification/resource results and remaining live/native/effect/recovery obligations. Identify next ready task and blocker owner/action. This plan establishes no recorded price, ready live baseline, delivered alert or complete mobile workflow.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
