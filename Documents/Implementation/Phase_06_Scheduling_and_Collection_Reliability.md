# Phase 06 — Scheduling and Collection Reliability

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_06_Scheduling_and_Collection_Reliability.md`  
> Phase: P06  
> Status: NOT STARTED  
> Plan: four sprints, 28 atomic tasks; accepted tasks 0/28.  
> Scheduling, concurrency, restart, load, host and live-cadence checks: NOT RUN.

## 1. Goal and authority

Complete the backend scheduling authority around P05's safe acquisition pipeline. Derive shared eligible demand, admit one bounded current logical run, preserve intent across queue/worker failures, and keep quotas, claims, retries and cancellation durable across replicas. Show requested/effective interval, actual observation age and estimated next check without promising an exact successful price.

This request authors only this plan. It starts no scheduler, changes no database, sends no retailer request or notification, and records no implementation progress. Queue delivery and accepted business effect are separate; an external request can remain uncertain after a crash even when accepted observations are deduplicated.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project rules, reading order and filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.7 | Task workflow, four sprint boundaries and phase exit |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 01](Phase_01_Foundation_and_Tooling.md), [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md), [Phase 05](Phase_05_First_Store_Adapter_and_Price_Collection.md) | Resource/route evidence, queue/PG foundations, private lifecycle and safe collection |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-COLLECT, lifecycle and AS-006/009/011 acceptance |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Pinned runtime/pg-boss, process layout and application authority |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md) | Source rights, eligible bindings and request budgets |
| [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md) | Cadence, occurrences, admission, claims, quotas, retries and reconciliation |
| [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md), [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md) | Fact freshness, later effect authority and separate account-mail policy |
| [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) §§5–10/17–19 | Worker/lifecycle ownership, safe acquisition and restore boundaries |
| [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [22_Component_Documentation.md](../22_Component_Documentation.md), [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Truthful asynchronous UI and bounded client polling |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§10–13/17/20–23, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§5–8/10–12 | Exact durable records, lock order, APIs, private receipts and bounds |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§6/12/16–19 | Coding, controlled faults, JOB-01–10 and load/evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Pool/capacity/configuration, operational recovery and traceability |

Dxx denotes a numbered specification; task readings supplement this table. Exact scheduling constants and source constraints belong to those documents. Missing contracts are resolved and synchronized before dependent implementation, not guessed from queue defaults.

## 2. Entry, schema reconciliation and execution boundaries

Read actual PROGRESS, HANDOFF, DECISIONS_LOG and BLOCKERS_AND_OPEN_QUESTIONS. Inspect current source, applicable instructions, Git state and unrelated changes; search for relocated prerequisites. Review P01's pinned queue API/schema/acknowledgement and real PG/outbox evidence, P04 lifecycle/control intents and P05 admission/claim/quota/finalization interfaces. Extend verified existing services rather than building a second scheduler.

Generic deterministic schedule/claim/retry work can progress with an explicitly synthetic route and actual PG/pg-boss while P05 live validation is blocked. Its evidence cannot establish actual retailer throughput or rights. Runtime live collection requires P05 source approval/limits/current controls and assigned external scope. P06-S04-T005 separately requires measured existing-host and real approved-cadence evidence; missing resources keep that task open.

Resolve executable model details in S01-T001/T002 before dependent work:

| Required detail | Resolution obligation |
|---|---|
| Durable scoped source breaker | D15 defines terminal-run failure count, cooldown and single recovery admission; D25 needs an explicit reviewed representation for scope, idempotent count and half-open ownership. Freeze exact records/constraints through D25, not mutable arbitrary policy JSON or process-local counters |
| Resolution/collection shared guard | Bind unresolved normalized locator/context and established target to compatible quota/concurrency guards so metadata refresh cannot overlap unchecked collection; specify transition/reconciliation |
| Manual run expiry and next regular occurrence | Align D15/D25/D26's fixed work lifetime, saved nominal due and minimum-spacing treatment for scheduled/manual/coalesced work; do not extend a run on later cadence edit |
| Queue wrapper behavior | Verify actual pinned pg-boss submit/dedup/ack/expiry/redelivery semantics; an empty return or timeout is not proof of submission |
| Lock and capacity order | Freeze actual source/quota/backlog/target/schedule/run/outbox ordering across new/terminal work, private lifecycle and reconciliation; no later-to-earlier lock acquisition |

No whole-phase approval authorizes unrelated deployment, credentials, bot receivers or messages. Price delivery, Telegram inbound and account email keep their own work-family policies. This phase validates collection scheduling and later evaluation inputs; it does not implement alert episodes, mail retries or notification redrive by applying collection rules to them.

One PostgreSQL application schedule/coordinator owns product cadence. A bounded process/queue wake-up may drive it; no per-target pg-boss recurring schedule, browser timer or native task duplicates that authority. Database UTC governs due/expiry; timezone is irrelevant to collection cadence. Renderer remains disabled unless P05's separate production gates passed.

## 3. Sprint register and common task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P06-S01 | Shared demand, cadence, occurrence identity and due/manual admission | 7 | NOT STARTED |
| P06-S02 | Claims, fencing, outbox/broker and restart reconciliation | 7 | NOT STARTED |
| P06-S03 | Global quotas/backpressure, separate retries, cooldown/dead letters and cancellation | 7 | NOT STARTED |
| P06-S04 | Truthful status/metrics, closed-client/load and live-cadence verification | 7 | NOT STARTED |
| Total | Scheduling and collection reliability | 28 | 0 accepted |

Every task starts NOT STARTED, owner unassigned, with one unchecked checkbox. One active task per agent. Within assigned scope choose dependency-ready work; task dependencies, not sprint rows, decide execution order. A check listed in a task is required before DONE, not delayed to closeout.

Every task records actual files/test paths, commands/runtime versions, timing/fault policy and outcomes at `Evidence/P06/<task-id>_<subject>.md`, then updates phase, PROGRESS, HANDOFF and D32 during implementation. Blockers/decisions and owning specifications are updated when needed. This document changes no execution record. Evidence uses synthetic owners/targets and safe work IDs; no real credentials/private search/URLs/source bodies/other-user activity.

## 4. Sprint P06-S01 — Demand, cadence and durable admission

### P06-S01-T001 — Establish scheduling baseline and reconcile executable contracts

- [ ] **P06-S01-T001** — Establish scheduling baseline and reconcile executable contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P01-S02-T005, P01-S02-T006; P05-S02-T002 interface evidence.  
**Read:** D15; D25 §§11–12/17/20; D26 §7.4; D29/D30.  
**Expected files:** Evidence/P06 baseline; exact contract-gap decisions and source/resource inventory.

**Steps:** Inspect implemented P05 guards and queue wrapper. Resolve section 2 scope/model/expiry/locking gaps through specification synchronization; inventory enabled source limits, synthetic harness and measurable host prerequisites.

**Acceptance:** One compatible scheduling/claim/quota authority exists; no undefined breaker/guard behavior or guessed queue option is implemented; fixture/live readiness separate.

**Verification/evidence:** Review contract/source/pinned-wrapper evidence and next ready tasks; unresolved invariant blocks affected task, no live traffic. Record task evidence and execution updates under section 3.

### P06-S01-T002 — Implement missing scheduling/control records and migration guards

- [ ] **P06-S01-T002** — Implement missing scheduling/control records and migration guards.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T001; P01-S02-T003, P01-S02-T004; P05-S02-T001.  
**Read:** D25 §§10–12/17/20–23; reconciled D15 records.  
**Expected files:** reviewed schedule/quota/backlog/breaker/guard/outbox migrations and repositories.

**Steps:** Add only missing frozen exact fields/constraints, including shared stable quota identity, capacity singleton, durable scope-breaker/idempotent failure count and recovery guard. Preserve current P05 records, original run/attempt authority and compatible migration ownership.

**Acceptance:** Policy edits cannot recreate guards/reset reservations; active-run/occurrence/count constraints agree; module imports/startup perform no schema migration.

**Verification/evidence:** Fresh/supported-upgrade isolated PG, FK/unique/partial/index/retention checks and transaction recipes; no production reset. Record task evidence and execution updates under section 3.

### P06-S01-T003 — Implement authoritative eligible shared-demand derivation

- [ ] **P06-S01-T003** — Implement authoritative eligible shared-demand derivation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T002; P04-S03-T002; P05-S02-T003.  
**Read:** D15 §4; D13 lifecycle; D12 rights; D25 §§9–11/20.  
**Expected files:** server demand/cadence service and lifecycle reconciliation consumer.

**Steps:** Derive current valid owner/item/association/match/context/rights demand; min eligible requested interval per equivalent target. Reconcile material changes through outbox while every admission/request rechecks current gates. Zero valid demand stops recurring work without deleting source/history.

**Acceptance:** A pause leaves B eligible work; alert-only pause leaves collection; unsupported interval suspends affected demand visibly; incompatible context never merges; stale follower count is not authority.

**Verification/evidence:** Real-PG A-hour/B-half-hour pause/detach/delete and expiry/profile/policy cases; no other-owner metadata in results; concurrent change/admission barriers. Record task evidence and execution updates under section 3.

### P06-S01-T004 — Implement stable anchors, generations and due arithmetic

- [ ] **P06-S01-T004** — Implement stable anchors, generations and due arithmetic.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T003.  
**Read:** D15 §§5–6; D25 §11.1–11.2.  
**Expected files:** pure occurrence policy; schedule repository/reconciliation.

**Steps:** Persist first-activation anchor with stable 0–30s target offset and exact occurrence index. Cadence/policy changes advance generation with last-admission constraints; valid cadence-only existing run retains bounded authority, identity/permission change does not.

**Acceptance:** Restart/poll never rerolls offset; no overflow; resume has current work only; expired/obsolete old generations cannot initiate; stored old expiry never grows.

**Verification/evidence:** Independent anchor/offset/equality/index/overflow fixtures and PG generation-change races including active cadence-only run and source cooldown. Record task evidence and execution updates under section 3.

### P06-S01-T005 — Implement bounded replica-safe due coordinator

- [ ] **P06-S01-T005** — Implement bounded replica-safe due coordinator.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T004; P01-S02-T006.  
**Read:** D15 §§6–7/12; D25 §20 admission recipe.  
**Expected files:** server coordinator; worker wake loop and due-index queries.

**Steps:** Select bounded hints ordered by due/target without wrong early locks. Acquire earlier guards and recheck each candidate; atomically reserve capacity, admit unique current occurrence/run/outbox and advance next due. Coalesce misses, leave due pending on no-admission capacity.

**Acceptance:** Two replicas admit one run; SKIP LOCKED is not uniqueness/fairness; downtime creates one latest check and no backdated observation; no provider call/queue submit inside transaction.

**Verification/evidence:** Real-PG concurrent due admission, held-lock/rollback/stale-demand cases; hourly 09:00→12:20 scenario; bounded query plans and no overlapping loop execution. Record task evidence and execution updates under section 3.

### P06-S01-T006 — Implement manual checks and metadata-overlap coalescing

- [ ] **P06-S01-T006** — Implement manual checks and metadata-overlap coalescing.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T005; P04-S02-T004; P05-S02-T002.  
**Read:** D15 §8; D25 §§11–12/20; D26 §7.4.  
**Expected files:** manual admission/receipt service; target/locator metadata guard bridge.

**Steps:** Authorize owned eligible association, join active target run with private receipt or admit one bounded manual run. Apply source/at-least 60 seconds spacing, saved regular due constraints and quota. Metadata refresh may establish expired identity but shares guard once target known.

**Acceptance:** Separate owners/keys can get private coalesced receipts without extra run/source request; unknown locators do not merge falsely; manual success is admitted work, not new price; no immediate scheduled duplicate.

**Verification/evidence:** PG manual/manual/scheduled/resolution overlap races, same-key and new-key behavior, lost 202/expiry/capability/rate cases; no follower/target leakage. Record task evidence and execution updates under section 3.

### P06-S01-T007 — Verify shared-demand and occurrence admission gate

- [ ] **P06-S01-T007** — Verify shared-demand and occurrence admission gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T006; P01-S03-T003, P01-S03-T004.  
**Read:** D28 JOB-01/02/03/08/09; D15 §19.  
**Expected files:** Evidence/P06 admission gate; affected service fixes.

**Steps:** Exercise exact demand/generation/coalescing/manual rules with actual PG and fake external boundary. Confirm lifecycle invalidation is immediately effective independent of delayed reconciliation.

**Acceptance:** All required demand/admission checks pass; source limits/rights are not inferred from synthetic cadence; no real retailer check or full load claim.

**Verification/evidence:** Run scoped JOB/OWN/API admission cases, query/lock and boundary checks; record implementation scope and later runtime/load obligations. Record task evidence and execution updates under section 3.

## 5. Sprint P06-S02 — Claims, queue transport and recovery

### P06-S02-T001 — Integrate leases, heartbeats and generation fencing

- [ ] **P06-S02-T001** — Integrate leases, heartbeats and generation fencing.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S01-T007; P05-S02-T007.  
**Read:** D15 §10; D25 §§11/20; D14 deadlines.  
**Expected files:** worker claim/renew/finalize service and cancellation port.

**Steps:** Claim current work transactionally with DB time, increment generation and lease owner; heartbeat 90 seconds authority every 20 seconds under expiry/revision bounds. Lost/uncertain renewal cancels known work and stops new outbound authorization; late heartbeat never revives.

**Acceptance:** Only current nonexpired generation may finalize; lease grants no source permission; expired claims record abandoned outcome and recover within separate ceiling; parser/direct/renderer fit claim/work deadlines.

**Verification/evidence:** PG two-worker claim/lease-loss/late-heartbeat/expired-owner barriers with injected acquisition; equality-expiry and database outage cancellation assertions. Record task evidence and execution updates under section 3.

### P06-S02-T002 — Verify fact finalization fences and unknown-commit recovery

- [ ] **P06-S02-T002** — Verify fact finalization fences and unknown-commit recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T001; P05-S02-T007, P05-S02-T009.  
**Read:** D14 §14; D16 ordering/freshness; D25 §20.  
**Expected files:** collection finalizer/reload interfaces and durable race tests.

**Steps:** Integrate current source/target/claim rechecks and atomic attempt/run/observation/outbox publication. Reuse P05 time/quality logic; after uncertain commit reload committed identity before further network authorization.

**Acceptance:** One accepted fact/run; old worker/source identity cannot overwrite new result; same amount new run is kept; commit order cannot refresh old source quote; finalization SQL retry cannot refetch.

**Verification/evidence:** PG commit-before-lost-response, deadlock and late-response tests; current watermark/quality/policy authority checks; counted external dispatches. Record task evidence and execution updates under section 3.

### P06-S02-T003 — Integrate leased outbox dispatch and stable wake identities

- [ ] **P06-S02-T003** — Integrate leased outbox dispatch and stable wake identities.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T002; P01-S02-T006.  
**Read:** D15 §9/14; D25 §17.1; pinned pg-boss binding.  
**Expected files:** server outbox dispatcher and typed queue wrapper.

**Steps:** Claim bounded outbox intents and submit outside SQL using stable work/wake revision. Verify equivalent-existing-job semantics before marking dispatched; unknown submission reconciles same key, later intentional retry keeps run but new wake revision.

**Acceptance:** No random dedup key on resend; queue disappearance cannot erase business intent; submission timeout/empty return never blindly becomes dispatched success.

**Verification/evidence:** Actual isolated pg-boss/PG with injected before/after-submit/record-write failures; inspect retained job/duplicate semantics, bounded 50 batch and minimal envelope. Record task evidence and execution updates under section 3.

### P06-S02-T004 — Implement consumer acknowledgements and broker duplicate handling

- [ ] **P06-S02-T004** — Implement consumer acknowledgements and broker duplicate handling.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T003.  
**Read:** D15 §§9/14; D25 work/outbox state; D28 JOB-07.  
**Expected files:** versioned envelope decoder/consumer wrapper and domain transition acknowledgement.

**Steps:** Reload current work, validate supported envelope/revision and choose completed/owned/deferred/eligible outcome. Ack only after durable safe state/future wake exists; unexpected failure uses independent bounded broker redelivery.

**Acceptance:** Terminal/owned duplicate does not consume acquisition attempt; deferred domain retry cannot vanish after ack; unsupported restored envelope cannot transmit or create a fresh run.

**Verification/evidence:** Real queue acknowledgement/expiry/redelivery tests, queue retention shorter than domain work, corrupt/versioned/duplicate payload and crash-between-transition/ack cases. Record task evidence and execution updates under section 3.

### P06-S02-T005 — Implement bounded restart reconciler and drift repair

- [ ] **P06-S02-T005** — Implement bounded restart reconciler and drift repair.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T004.  
**Read:** D15 §§16–17; D25 §§11–12/17/20; D30 recovery.  
**Expected files:** reconciler claims/permits/missing-wake/control handlers.

**Steps:** Repair eligible missing wakes with audited revisions, expire abandoned claims, reconcile active pointers/permits/backlog under same guards and retain original counters. Skip/coalesce overdue schedule positions; respect controls/expiry. Normal restart and backup restore use distinct gates.

**Acceptance:** Restart never resets budgets/offsets/suspension or redrives completed work; count mismatch blocks admission until repaired; restored private/effects state stays closed for owning recovery runbook.

**Verification/evidence:** PG/queue process-restart fault points and repeated reconciliation idempotency; obsolete/terminal/tombstone payload cases and isolated restored-effect-disable fixture. Record task evidence and execution updates under section 3.

### P06-S02-T006 — Integrate lifecycle changes and compatible lock ordering

- [ ] **P06-S02-T006** — Integrate lifecycle changes and compatible lock ordering.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T005; P04-S03-T002.  
**Read:** D15 §§7/16; D20 §7/19; D25 §20; D18 dispatch locks.  
**Expected files:** demand/source/account/item lifecycle reconciliation hooks and lock tests.

**Steps:** Wire pause/archive/detach/identity/source suspension/account deletion to durable withdrawal/recheck. Respect worker earlier guards and keep private shutdown transactions free of reverse shared-lock acquisition. Cadence-only changes preserve valid admitted work.

**Acceptance:** No new unauthorized acquisition/fact publication after material control boundary; another eligible owner can retain shared work; no physical external recall claim; future alert dispatch uses separate P09 boundary.

**Verification/evidence:** Controlled PG delete/pause/source-suspend versus coordinator/acquire/finalize barriers; lock-order/deadlock retries and shared-owner isolation; no lifecycle action secretly reenables alerts. Record task evidence and execution updates under section 3.

### P06-S02-T007 — Verify multi-worker crash and restart gate

- [ ] **P06-S02-T007** — Verify multi-worker crash and restart gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T006.  
**Read:** D28 JOB-04/05/07/09/10; D15 §19.  
**Expected files:** Evidence/P06 claim/outbox/restart gate and fixes.

**Steps:** Run real PG/pg-boss with two coordinator/consumer replicas through source-call/commit/outbox/ack/lease/restart faults. Reuse P05 fact integrity checks and demonstrate current business authority survives transport deletion.

**Acceptance:** No failed/missing required crash assertion; accepted effects unique and unknown external transmission honest; provider remains fake and live cadence separate.

**Verification/evidence:** Record transport ledgers, persisted rows/transitions and actual restart versions; run targeted claim/finalization/outbox/reconciliation tests. Record task evidence and execution updates under section 3.

## 6. Sprint P06-S03 — Quotas, separate retries and operational bounds

### P06-S03-T001 — Complete distributed request quotas and expiring permits

- [ ] **P06-S03-T001** — Complete distributed request quotas and expiring permits.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S02-T007; P05-S02-T002.  
**Read:** D15 §11; D14 budgets; D25 §12.  
**Expected files:** global/provider-account/store/route/target/locator permit and reservation service.

**Steps:** Represent real fixed/rolling/spacing rules faithfully, stable across policy versions. Reserve request units atomically before each hop/retry/dependency; respect transmission deadline/current claim and durable permit ownership. Proven unused differs from uncertain spent.

**Acceptance:** Replica/work-family concurrency cannot multiply allowance; stricter limit without retained history disables until safe; permits reclaimed only after saved deadline/margin, not just abandoned local process.

**Verification/evidence:** PG shared-scope windows, policy change, duplicate reservation and reserve/crash/send cases; actual counted requests for robots/redirects/resources; renderer conditional slot remains separately gated. Record task evidence and execution updates under section 3.

### P06-S03-T002 — Implement global backlog capacity, pool isolation and fair backpressure

- [ ] **P06-S03-T002** — Implement global backlog capacity, pool isolation and fair backpressure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T001; P06-S01-T005.  
**Read:** D15 §12; D25 §12.4; D29 pool config; D30 metrics.  
**Expected files:** durable backlog singleton transitions; coordinator fairness; worker-family pools.

**Steps:** Enforce 1000 nonterminal acquisition cap under durable guard with atomic admit/terminal counts. Bound scan/consumer/db pools and isolate control/auth/cleanup progress. Periodically reconcile counts and oldest delayed/source groups; preserve subscriptions while delayed.

**Acceptance:** Several replicas cannot each fill 1000; no admission-count drift bypass; manual checks cannot starve recurring work; no lock/sleep held while waiting provider capacity.

**Verification/evidence:** PG cap concurrency/rollback/terminal/drift cases and bounded fairness saturation tests; host-compatible pool allocation evidence and no unbounded queue growth. Record task evidence and execution updates under section 3.

### P06-S03-T003 — Implement bounded acquisition retry and durable scoped breakers

- [ ] **P06-S03-T003** — Implement bounded acquisition retry and durable scoped breakers.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T002.  
**Read:** D15 §13; D14 outcomes; frozen breaker model.  
**Expected files:** source retry/backoff/cooldown/half-open services.

**Steps:** Reuse logical work, count at most 3 authorized attempts, persist jitter/provider lower-bound delay and honor expiry. Count qualifying transient failure once per terminal run; after 3 impose 15-minute narrow scoped cooldown with one recovery check. Access/schema/credential suspensions need repair/revalidation.

**Acceptance:** Quota wait does not consume source attempt; uncertain started attempt counts; malformed guidance is conservative; no 15-minute endless parser/challenge probe; restart and policy change cannot reset failures.

**Verification/evidence:** PG multiple-follower/broker duplicate/half-open races; exact retry delay/expiry and once-per-run breaker tests; transport count and suspension reason assertions. Record task evidence and execution updates under section 3.

### P06-S03-T004 — Enforce separate SQL, broker and outbox retry budgets

- [ ] **P06-S03-T004** — Enforce separate SQL, broker and outbox retry budgets.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T003; P06-S02-T004.  
**Read:** D15 §14; D25 outbox/work fields; pinned queue wrapper.  
**Expected files:** transaction retry classifier; broker binding; outbox dispatch retries.

**Steps:** Bound eligible SQL executions to 3 with 50–250ms delay, broker deliveries to 3, outbox submissions to 10 with specified stored jitter and work expiry. Domain deferral writes future wake separately; exhaustion is visible and same counters never restart automatically.

**Acceptance:** Finalization deadlock retries SQL only; broker redelivery cannot authorize extra source loop; new audited wake does not reset logical run source/recovery ceilings.

**Verification/evidence:** Fault-injected SQL/broker/outbox combinations assert actual counters/dispatches and termination; unknown commit reload and stable wake-key reconciliation. Record task evidence and execution updates under section 3.

### P06-S03-T005 — Implement sanitized dead letters and guarded repair interfaces

- [ ] **P06-S03-T005** — Implement sanitized dead letters and guarded repair interfaces.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T004.  
**Read:** D15 §17; D20 logs/retention; D25/D30 terminal keys.  
**Expected files:** restricted dead-letter/audit/repair services and terminal retention maintenance.

**Steps:** Persist safe work/version/reason/timing, not raw bodies/secrets. Repair only current eligible domain work through audited new wake; enforce original expiry/counters/rights. Preserve business dedup keys across broker retention while replays remain possible.

**Acceptance:** No unrestricted queue SQL/API redrive; exhausted or expired work does not auto-resurrect; payload cleanup cannot leave valid secret/raw evidence beyond use rights; price-message uncertainty is never resend authority.

**Verification/evidence:** PG repair/retention tests with old broker envelopes and terminal/tombstone checks; restricted action authorization and redaction audit. Record task evidence and execution updates under section 3.

### P06-S03-T006 — Implement cancellation and bounded worker shutdown

- [ ] **P06-S03-T006** — Implement cancellation and bounded worker shutdown.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T005; P06-S02-T006.  
**Read:** D15 §§10/16/18; D14 §15; D29 shutdown contract.  
**Expected files:** worker intake/admission stop, cancellation/drain and readiness controls.

**Steps:** Stop new intake/outbound authorization, cancel known network/parser work and boundedly finalize valid outcomes. Preserve durable recoverable intents; at 60 seconds rely on fence/recovery. Protect independent operational pools and readiness states.

**Acceptance:** No waiting minutes through cooldown, forced replay, lease revival or promised transmitted-request recall; background halt remains observable and next start uses reconciler.

**Verification/evidence:** Process shutdown at pre-call/in-call/post-response/pre-commit points; deadline/authority and restart tests; SIGTERM-style procedure on isolated runtime with fake provider. Record task evidence and execution updates under section 3.

### P06-S03-T007 — Verify quota, retry and backpressure gate

- [ ] **P06-S03-T007** — Verify quota, retry and backpressure gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T006.  
**Read:** D28 JOB-06/07/08/10; D15 §19.  
**Expected files:** Evidence/P06 operational-bounds gate and fixes.

**Steps:** Review all request/domain/SQL/broker/outbox/recovery counters under saturation, policy changes and failures. Exercise permit/backlog reconciliation, scoped breaker, repair and shutdown with multiple replicas.

**Acceptance:** No multiplied attempts/quotas/unbounded backlog; resource safety evidence is attributable and provider fake; existing-host capacity and live pace require S04 checks.

**Verification/evidence:** Run real-PG/queue bounded recovery matrix, counted external ports and pool/fairness measurements; record exact pass/fail/open limitations. Record task evidence and execution updates under section 3.

## 7. Sprint P06-S04 — Status, metrics and scheduling qualification

### P06-S04-T001 — Expose owned manual-check/status/capability contracts

- [ ] **P06-S04-T001** — Expose owned manual-check/status/capability contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S03-T007; P01-S03-T002; P04-S03-T003.  
**Read:** D26 §§5–7/10–12; D15 §8; D20 ownership.  
**Expected files:** contracts/api-client manual request/status/control schemas; API routes.

**Steps:** Wire current supported interval/control mutations and private manual receipt admission/read. Distinguish request admitted/coalesced/deferred/result and observation/held/availability outcomes; enforce owner/account transport and R-class loss recovery.

**Acceptance:** 202 never promises new eligible price; known shared run exposes only owned receipt; GET never triggers collection/extends expiry; terminal receipt cannot authorize replacement/foreign binding.

**Verification/evidence:** API/raw-wire/PG idempotency and account-context/foreign receipt tests; exact interval/capability/rate/capacity errors and safe serialization. Record task evidence and execution updates under section 3.

### P06-S04-T002 — Integrate truthful tracking and bounded polling UI

- [ ] **P06-S04-T002** — Integrate truthful tracking and bounded polling UI.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T001; P05-S03-T002; P02-S02-T007.  
**Read:** D23 §15/24; D24 polling; D22 §20; D16 freshness.  
**Expected files:** web tracking/status/manual-check controller; native typed-controller coverage.

**Steps:** Show requested/effective interval, last accepted fact versus last attempt, missed/backlog/backoff and estimated next due. Reconcile uncertain mutations; poll only owned receipt at most once/5s, two active controllers, terminal/expiry/unmount/logout/10min stop.

**Acceptance:** Old observation remains old after failed check; unsupported interval is not silently rewritten; paused canonical state waits for response; client closed/offline is not collection pause; no global/retailer polling.

**Verification/evidence:** Built web/isolated API time/state/mutation-loss/poll dispatch counts and owner change tests; native schema/controller semantic checks, complete native UX P11. Record task evidence and execution updates under section 3.

### P06-S04-T003 — Implement bounded scheduler/queue/host diagnostics

- [ ] **P06-S04-T003** — Implement bounded scheduler/queue/host diagnostics.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T001; P06-S03-T005.  
**Read:** D15 §18; D30 monitoring/threshold sections; D29 private probes.  
**Expected files:** redacted metrics/logging/private diagnostics and readiness integration.

**Steps:** Measure due→admission, queue→start, observation cadence, eligible outbox age, claims/permits, quota/backlog/fairness/terminal outcomes and pool pressure. Separate planned pause/not-before from malfunction and process readiness from source health.

**Acceptance:** No follower/account/raw URL secrets; no new conflicting retry policy; alerts for telemetry are recorded/configured without automatic real messages in ordinary checks.

**Verification/evidence:** Synthetic fixed-clock metric definitions and threshold cases, restricted probe authorization/redaction and bounded cardinality; exact operational thresholds inherited from D30. Record task evidence and execution updates under section 3.

### P06-S04-T004 — Verify client-independent scheduling and representative synthetic load

- [ ] **P06-S04-T004** — Verify client-independent scheduling and representative synthetic load.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T002, P06-S04-T003.  
**Read:** D28 §§12/16.1–16.2; D15 §19.  
**Expected files:** Evidence/P06 synthetic multi-replica cadence/load/closed-client report.

**Steps:** Run real scheduler/PG/pg-boss with fake provider and clients disconnected. Exercise D28 bounded representative catalog load, supported due intervals, restart gaps, saturation/fairness and pools. Freeze missing resource thresholds from actual baseline under owning standards before pass.

**Acceptance:** Backend depends on no client ping; controlled clock proves policy but not live interval throughput; synthetic scale never creates corresponding real retailer load; all declared bounds/capacity behavior pass.

**Verification/evidence:** Count actual transport calls/committed facts, lag/pool/backlog percentiles and recovery transitions; use injected time for policy cases and real runtime measurement for resource behavior, labels explicit. Record task evidence and execution updates under section 3.

### P06-S04-T005 — Validate existing-host capacity and approved live cadence

- [ ] **P06-S04-T005** — Validate existing-host capacity and approved live cadence.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T004; P05-S03-T006 live-route evidence; current measured host/source rights/limits; authorized bounded target/actions.  
**Read:** D14 §18; D15 §12; D28 §16/17; D29/D30.  
**Expected files:** Evidence/P06 predeclared host/live-cadence plan and actual results.

**Steps:** Freeze target/source/context, duration/sample/request budgets, accuracy/lag/cadence/CPU-memory-pool thresholds and stop conditions before execution. Measure existing-host worker capacity and observe approved repeated actual scheduled checks with clients closed, including bounded stop/restart only within authorization.

**Acceptance:** Requested 30min/hour accepted only if permitted/measured; slower effective policy is truthful; unknown capacity/actual cadence leaves task BLOCKED; no new spend, synthetic fast-forward or unsafe live load substitutes.

**Verification/evidence:** Record real DB due/admission/attempt/observation/outbox/queue timestamps, independent source correctness, quotas and resource measurements against frozen criteria; long-running observation is supervised with progress, not a blocking tool sleep. Record task evidence and execution updates under section 3.

### P06-S04-T006 — Verify integrated scheduling/recovery acceptance

- [ ] **P06-S04-T006** — Verify integrated scheduling/recovery acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T005.  
**Read:** D28 JOB-01–10; D10 AS-006/009/011; D32.  
**Expected files:** Evidence/P06 integrated gate and concrete acceptance inventory.

**Steps:** Reconcile deterministic races, actual queue/process crashes, bounded synthetic load, host/live checks and API/UI evidence. Audit safety/lifecycle/rights/current-fact invariants and correct remaining defects.

**Acceptance:** All mandatory phase checks pass; actual allowed cadence/reliability scope is explicit; no guarantee of exactly-once requests, future provider access, Telegram receipt or full restore.

**Verification/evidence:** Review complete JOB matrix and scoped OWN/ADAPT/DATA/API outcomes; run only affected/failing checks after fixes; missing required host/live evidence leaves gate open. Record task evidence and execution updates under section 3.

### P06-S04-T007 — Reconcile traceability and hand off durable collection reliability

- [ ] **P06-S04-T007** — Reconcile traceability and hand off durable collection reliability.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P06-S04-T006 and all other 26 P06 tasks accepted.  
**Read:** protocol; master §6.7; D32; D15 §20.  
**Expected files:** phase/PROGRESS/HANDOFF; D32 bindings; Evidence/P06 closeout.

**Steps:** Audit 28 tasks and exact implemented schedule/claim/quota/retry/queue interfaces. Supply source/runtime/policy/capacity evidence, diagnostic/repair procedures and later store/history/rule/native/recovery obligations.

**Acceptance:** 28/28 only with evidence; counts/requirements/gates agree; live blocker does not erase completed independent fixtures or falsely close phase.

**Verification/evidence:** Review task/evidence/status mappings and next ready work; record blockers with owner/next action and actual configuration/version limits. Record task evidence and execution updates under section 3.

## 8. Scheduling invariants and numeric policy

Use frozen D15/D25/D26 rather than duplicating their policy in clients or queue defaults. The following reminders are acceptance boundaries, not measured outcomes.

| Setting/invariant | Required policy |
|---|---|
| Cadence | Minimum current eligible requested interval for one equivalent permitted target/context; unsupported request remains saved with suspended demand/reason; source/capacity gates still win |
| Anchor/occurrence | Database UTC, stable initial 0–30s offset, stored generation/index; missed slots skip/coalesce into one current check; no backdated facts |
| Coordinator/outbox | Nonoverlapping 5s/2s loops, at most 50 candidates/submissions per pass; DB application records own cadence and business completion |
| Concurrency/backlog | At most 4 retailer acquisitions globally; one logical current target/locator claim; renderer conditional at most 1 globally;1000 nonterminal acquisition work with durable capacity singleton |
| Claims |90 seconds lease/20 seconds heartbeat; current generation/owner/nonexpired lease and controls for heartbeat/finalize; at most 5 claim recoveries/work |
| Lifetime | At most 15min from admission, earlier saved applicable next nominal due/current material controls; later cadence change cannot extend old work |
| Acquisition retry | At most 3 authorized attempts including uncertain started; stored delay after k=min(60×2^(k−1),300)s with 1–1.5× jitter; later provider/quota/cooldown wins |
| Breaker |3 qualifying terminal work failures once each →15min scoped cooldown; one bounded recovery admission; access/credential/schema suspensions never automatically half-open |
| SQL/broker/outbox |3 eligible SQL executions with 50–250ms delay;3 broker deliveries;10 outbox submissions/wake with 1s base capped 60 seconds and specified jitter/expiry; counters remain distinct |
| Manual checks | At least 60 seconds target admission spacing, stricter source policy wins; existing active run coalesces owned receipts; no source request inline API |
| Reconciler/shutdown | Every 30s, at most 100 records/pass; at most 60 seconds shutdown grace; intents persist, transmitted requests cannot be recalled |
| Fact integrity | At most one accepted observation/run, original actual observed time and admission order retained; failed attempt/queue wake/GET/replay never refreshes facts |

Policy controls are versioned and durable across replicas/restart. Missing actual source quotas/windows/rights keep acquisition disabled; numerical project caps are not free-tier promises. Stricter policies cannot reset already spent reservations, create an extra permit pool or use incomplete purged history as zero use. Source calls, acquisition attempts, transaction executions, queue deliveries, outbox submissions and claim recoveries are separately counted.

A source/quota/backlog/target lock graph must agree with D25. Candidate selection may be a read hint; it cannot lock a schedule then take earlier control locks. Private lifecycle commits shutdown plus reconciliation intent without acquiring shared worker locks in reverse. All provider calls/queue submissions run outside their business SQL transactions.

## 9. Verification gates and evidence scope

Use actual P01 commands/package selectors after source inspection: static/import/type checks, pure policy/time tests, guarded migrations, actual PG/pg-boss concurrency and process-fault tests, API/schema/raw-wire, built-web status journeys and native contract/controller checks. Missing meaningful wiring is implemented in owning tasks; no empty-success script. Isolated quota/socket tests never probe live internal/metadata networks or stress real retailers.

| Gate | Owner | Environment | Initial status |
|---|---|---|---|
| Executable records/lock/queue contracts | S01-T001–T002 | Source/specification review and guarded PG | NOT RUN |
| Shared demand/occurrences/manual admission | S01-T007 | Actual PG, synthetic provider | NOT RUN |
| Claims/finalization/outbox/broker/restart | S02-T007 | Actual PG/pg-boss and two worker/coordinator replicas | NOT RUN |
| Quota/retry/breaker/backlog/repair/shutdown | S03-T007 | Isolated real queue/PG and counted fake ports | NOT RUN |
| Owned status/API/polling/metrics | S04-T001–T003 | Real test API/built web and safe diagnostics | NOT RUN |
| Client-independent/load/recovery matrix | S04-T004 | Real runtime, synthetic acquisition and bounded representative workload | NOT RUN |
| Actual host/approved cadence | S04-T005 | Existing authorized target and current validated source | NOT RUN |
| Integrated phase acceptance | S04-T006 | Combined attributable evidence | NOT RUN |

D28's initial synthetic workload is 10 owners×100 items×4 associations, with bounded client concurrency. This is a fixture size, not validated real retailer capacity. Keep source limits and 1000 active-work cap under overload; measure due/queue delays and control-pool progress. Host thresholds not already frozen must be measured, decided and synchronized under D29/D30 before acceptance, never invented after seeing results.

Fault coverage includes coordinator races, source request reserved but transmission uncertain, lease lost before/after response, successful commit with lost answer, queue submit succeeded with completion-write loss, broker entry removed/expired, finalization deadlock, concurrent manual checks, missing wake, old generation, source suspension, owner deletion, backlog drift and repeat restarts. Use injected clocks/jitter and barriers for deterministic boundaries; real runtime/process tests establish actual recovery and resource behavior. Record each layer separately.

Live cadence procedure is frozen before execution and remains bounded by actual route rights and quotas. No universal sample count proves every store; evidence qualifies only the tested route/profile/context/runtime. Actual continuous checking cannot be proven by a timer unit test or compressed simulated time. Provide progress during long runs and preserve checkpoints as needed.

## 10. Traceability and downstream obligations

| Requirement/acceptance | P06 contribution | Remaining obligation |
|---|---|---|
| FR-COLLECT-001/002 | Current source/capability/interval gating at every admission/hop plus truthful options | Each extra store retains independent permission/live evidence |
| FR-COLLECT-003/004 | Shared durable coordinator, dedup/cadence, actual closed-client/restart checks | Later source contexts and release-scale qualification |
| FR-COLLECT-005/006 | Preserved fact/attempt separation, separate finite retries/cooldown/suspension | Additional adapter failure schemas and later derived-effect integration |
| FR-COLLECT-007/008 | Owned status, timestamps/estimated due, quotas/backpressure/resource/claim evidence | Final native UX/device parity P11 and release operations P12/P13 |
| FR-CAT-005/006; BR-009 | Demand/lifecycle withdrawal with B valid shared work preserved | Real price-dispatch authorization/cancellation boundary P09/P12 |
| AS-006 | Actual observed/freshness time remains unchanged by failed checks/replay | Integrated history/signal/delivery revalidation P08/P09 |
| AS-009 — Shared listing | A archiving does not stop B's valid shared collection or expose settings | Real alert continuation/dispatch evidence P09/P12 |
| AS-011 — Closed clients and restart | Client-independent due processing, durable state and bounded restart duplication | Recorded live cadence and later release resource/recovery evidence |
| T28-JOB-01–10 | Concrete real-PG/queue fault, retry, owner and restart assertions | System-wide provider/message/backup recovery acceptance belongs to its owning phases |

Read actual D02/D10/D32 rows before binding task/test/evidence IDs. Contribution mappings do not close unimplemented provider/native/system obligations. Evaluation wake is a stable input to P08/P09, not a tested rule episode or delivered message. Collection retries cannot redrive uncertain Telegram price sends or change account-email retry policy. A backup restore remains a separate D30 reconciliation/revocation/activation-cutoff procedure, not ordinary worker restart.

P07 uses shared demand/admission and source isolation for independently validated second-store contexts. P08 consumes immutable fact/quality knowledge without backfill. P09 implements episode and provider authorization with independent budgets, expiry/quiet hours/destination controls. P11 verifies mobile no-background-polling behavior and complete asynchronous UI/device journeys. P12/P13 measure release workload/resources and prove isolated restored access/effects remain closed until deletion/revocation/terminal effects reconcile.

No Redis, paid queue, proxy/quota purchase, unrestricted operational redrive, automatic provider repair, client-owned collection timer or exactly-once external guarantee is introduced. Missing resources remain explicit blockers.

## 11. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P06 state | NOT STARTED |
| P06-S01 | 0/7 accepted |
| P06-S02 | 0/7 accepted |
| P06-S03 | 0/7 accepted |
| P06-S04 | 0/7 accepted |
| Total | 0/28 accepted |
| Active task | None |
| All deterministic/runtime/load/live checks | NOT RUN |
| Missing exact model details | Scoped breaker/guard/expiry/queue semantics reviewed and frozen by S01-T001–T002 before implementation |
| Next execution task | P06-S01-T001 after entry prerequisites |

Close P06 only when all 28 task acceptances, JOB-01–10/scoped AS checks, actual host/live-cadence evidence and execution/traceability records agree. Required check unavailable/failed means the task remains open. Preserve independently accepted synthetic work while live/host constraints are blocked, identify owner and next action, and continue only dependency-ready authorized tasks without certifying the phase.

Handoff supplies exact demand/cadence/generation/admission/claim/queue/quota/breaker/retry contracts, actual pinned pg-boss behavior, measured host/source limits, API/UI/diagnostic semantics, fault evidence, guarded repair/shutdown procedures and later rule/native/backup release obligations. Identify the next ready task from actual prerequisites; this document's existence establishes no implemented schedule.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
