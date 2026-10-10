# Phase 09 — Alert Rules and Telegram Notifications

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_09_Alert_Rules_and_Telegram_Notifications.md`  
> Phase: P09  
> Status: NOT STARTED  
> Plan: four sprints, 40 atomic tasks; accepted tasks 0/40.  
> Rule, episode, ownership, receiver, dispatch, browser and qualifying live-receipt checks: NOT RUN.

## 1. Goal and authority

Create owned target-price and below-usual rules, consume qualifying episodes once, record private in-app activity, and deliver explicitly routed Telegram messages through current authorization and bounded durable attempts. Prove private-chat ownership and separately demonstrate receipt of a genuine qualifying product alert. Preserve unknown, cooldown-suppressed, failed and uncertain outcomes honestly.

This request authors this plan only. It provisions no bot, starts no receiver, requests no link secret, enables no rule, queries no retailer and sends no message. An authored plan, configured token, fake provider response or connection test is not a delivered product alert.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project constraints, reading order and file identities |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.10 | Execution workflow, four sprint packages and phase exit |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 03](Phase_03_Authentication_and_App_Shell.md) | Telegram feasibility, action grants, account/effect gates and crypto |
| [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md), [Phase 08](Phase_08_Price_History_Charts_and_Buying_Signals.md) | Durable work, current eligibility, exact per-target statistics/evidence and source rights |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-ALERT/NOTIFY and UJ-016–020/AS acceptance |
| [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Shared backend, module boundaries and private client state |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md) | Independently permitted notification use, identity/current gates, exact baselines and replay |
| [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) §§3–21 | Durable wake transport versus rule episodes, link proof, message authorization, attempts and uncertainty |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Action-bound grants, ownership, encrypted addresses, lifecycle, rotation and privacy |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md), [23_Web_Application_Spec.md](../23_Web_Application_Spec.md) §§16–17/23–28, [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Rule/activity/settings states, safe secret flow and later native parity |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§4/14–22, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§5–6/9–12 | Exact records/locks, definitions, operation classes, grant/link/activity DTOs and limits |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§6/12–14/17–19 | Independent predicates, real PG/queue/provider-ledger races, browser and distinct live evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Runtime secret/network controls, numeric retention, restore and G31-05 |

Dxx denotes a numbered specification. D18 owns behavior; D25 owns exact persistence/lock contracts; D26 owns wire schemas/errors/operation classes. Supplied Saar files are structural references, not price-tracker rules or completed work.

## 2. Entry, executable gaps and effect boundaries

Read actual PROGRESS, HANDOFF, DECISIONS_LOG and BLOCKERS_AND_OPEN_QUESTIONS. Inspect applicable instructions, source/tests and Git state, preserving unrelated changes. Verify P03 eligible-session/grant/effect/crypto interfaces, P06 outbox/claims, P07 current scope and P08 exact calculations/evidence. Reuse these services instead of introducing independent client crossings, per-rule timers or adapter-owned alert logic.

Synthetic rule/episode/receiver/dispatch work can proceed with actual isolated PostgreSQL/queue and a counted fake provider while live Telegram resources are blocked. Live tasks require current P00 feasibility, intended controlled private-chat access, usable credentials/keys/host, independently permitted source notification use and explicitly assigned live linking/sending scope. A document-authoring request grants none of those effects. After live scope is authorized, routine steps within it need no repeated reconfirmation; lack of that scope keeps the live task open.

Resolve these details in P09-S01-T001 before dependent implementation:

| Gap/invariant | Required resolution |
|---|---|
| Durable notification controls | D18 defines bot/chat spacing, four outbound calls, flood not-before and generation-fenced channel breaker. Freeze missing D25 bot/permit/quota/breaker records, stable identities, finish/recovery reservations and half-open transitions; process-local counters or reused collection breaker records are insufficient |
| Receiver idle/recovery state | Freeze durable last-ingestion/offline/resynchronization and poll generation/deadline representation for seven-day reset, inbox retry/expiry and before-offset commit. Validate actual provider fixture/version contract at implementation |
| Evaluation work identity | Freeze initial/edit/resume intent, accepted-observation fan-out/consumption, bounded continuation/admission and restoration activation cutoff. Outbox payload is a reference, never a serialized authorization or proof |
| Cooldown-only edit | Align D18's cooldown-only behavior with D26's exception: preserve established deadline and explicitly freeze episode/reset/assessment semantics. Do not assume every version edit rearms or silently shorten an old cooldown |
| Rule disable vocabulary | D18 describes disable and pause; D26 inventories pause/resume/remove but no separate disable endpoint. Implement the approved exposed controls and synchronize any needed additional transition before adding a route |
| Trigger versus dispatch presentation | D26 AlertEvent projects original trigger plus delivery metadata; D18/client specifications require distinct later dispatch evidence. Freeze safe authorized DTO/detail representation and erasure behavior before UI; never overwrite original fields with a later price |
| Linearization and retention | Reconcile actual lock tiers/modes with publication, grant consumption, alias release, quota and source controls. Apply D30 numeric retention/physical purge with stricter source/owner limits; original authorization and terminal outcomes remain attributable |

Every effect requires current account/item/rule/source/destination/version/time gates. Authorization commit is the submission boundary: a pause committed before it prevents submission; afterward an authorized request may still arrive. Lease ownership alone is never permission to send. A successful provider response means accepted by Telegram; recipient receipt is separately observed in a live gate and does not imply human read or device notification behavior.

Initial channels are private in-app activity and explicitly routed Telegram. Email price alerts, push, WhatsApp/SMS, paid broadcasts/Stars and uncertain-message resend are outside scope. No automatic bot reply, public campaigns, webhook deletion, checkout or extra required spending is introduced. Full native devices and isolated backup restore remain P11/P12 obligations.

## 3. Sprint register and common task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P09-S01 | Versioned rules, bounded scope and exact qualification | 8 | NOT STARTED |
| P09-S02 | Atomic episodes/events, lifecycle/cooldown, quiet hours and activity | 10 | NOT STARTED |
| P09-S03 | Private-chat proof, durable receiver, confirm/relink/release and explicit test intent | 10 | NOT STARTED |
| P09-S04 | Current dispatch, bounded transport/outcomes and actual qualifying receipt | 12 | NOT STARTED |
| Total | Alert rules and Telegram notifications | 40 | 0 accepted |

Each task starts NOT STARTED, owner unassigned, with one unchecked checkbox. One active task per agent; dependencies decide readiness. Fixture tasks have their own checks, while live tasks and phase closeout remain open until actual live evidence exists.

Record actual files/tests, commands/runtime/provider-fixture versions, safe clocks/interleavings, independent expected assertions, outcomes, timestamps and limitations at `Evidence/P09/<task-id>_<subject>.md`. During execution update phase/PROGRESS/HANDOFF and D32 real task/check/evidence bindings, plus owning specifications/decisions/blockers as needed. Run task checks before DONE. This planning request changes no execution records.

No real messaging in ordinary tests/CI. Use synthetic accounts, fake provider ledger and safe internal event/work IDs. Redact link/action/session secrets, bot-token paths, raw chat/sender identifiers, private names/messages/source bodies and unintended recipients. Recipient receipt evidence uses a safe authorized acknowledgement form; screenshots require permission/content minimization and do not retain prohibited evidence.

## 4. Sprint P09-S01 — Rule definitions, bounded scope and qualification

### P09-S01-T001 — Establish alert baseline and freeze executable gaps

- [ ] **P09-S01-T001** — Establish alert baseline and freeze executable gaps.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P03-S03-T008; P06-S02-T007; P07-S02-T008; P08-S02-T010.  
**Read:** D18; D25 §§14–20; D26 §§6/9; D29/D30.  
**Expected files:** Evidence/P09 baseline and reviewed model/API/decision amendments.

**Steps:** Inspect actual auth/effect, source eligibility, evidence, queue and crypto interfaces. Resolve section 2 control/receiver/work/edit/DTO/lock gaps, inventory current Telegram/live/source-notification capabilities and freeze exact behavior before dependent code.

**Acceptance:** Domain/model/API agree; unknown resources and fixture/live scope are distinct; missing contracts block affected tasks rather than becoming arbitrary JSON or new endpoints.

**Verification/evidence:** Contract/entry/source review with actual evidence; confirm no receiver, link, fetch or send effect. Record task evidence and execution updates under section 3.

### P09-S01-T002 — Implement missing alert, destination and delivery persistence

- [ ] **P09-S01-T002** — Implement missing alert, destination and delivery persistence.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T001; P01-S02-T003, P01-S02-T004; P03-S01-T003.  
**Read:** D25 §§14–18/20–23; D30 §8.  
**Expected files:** Reviewed migrations/repositories for missing rules/evidence/destination/inbox/delivery/control records.

**Steps:** Add only frozen missing schema with owned composite references, immutable versions, enabled-condition uniqueness, work/event/delivery dedup, crypto envelopes and stable control/quota reservations. Preserve app/queue separation and existing evidence.

**Acceptance:** Fresh/upgrade schema agrees with D25; no runtime DDL, plaintext address/token columns, queue-table FK or new independent owner identity.

**Verification/evidence:** Guarded actual PG migration/index/FK/constraint tests and exact bigint/time/JSON/encryption mappings; no production reset. Record task evidence and execution updates under section 3.

### P09-S01-T003 — Implement exact rule definition and scope validation

- [ ] **P09-S01-T003** — Implement exact rule definition and scope validation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T002; P07-S02-T001.  
**Read:** D18 §§3–4; D26 §9.1; D25 §14.  
**Expected files:** RuleDefinition contracts and owned scope validator.

**Steps:** Validate INR, positive exact target or fixed 1,000bps below-usual, approved basis, whole-hour cooldown 1–168 and full supplied definitions. Selected 1–8 unique owned attached current bindings; all_eligible stores empty associationIds and resolves current tracking-enabled confirmed scope.

**Acceptance:** Default 24 is explicit client form value; condition immutable; >8 scope not truncated; unknown fees/conditional prices cannot satisfy incompatible basis; unsupported bookmark is not tracking scope.

**Verification/evidence:** Schema/owner cases for invalid/foreign/duplicate IDs, overflow, empty/changed selection, target bounds, cooldown and conditional/basis rejection. Record task evidence and execution updates under section 3.

### P09-S01-T004 — Implement owned disabled drafts and immutable semantic versions

- [ ] **P09-S01-T004** — Implement owned disabled drafts and immutable semantic versions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T003.  
**Read:** D18 §§3/7; D25 §14; D26 §9.1/10.  
**Expected files:** Rule create/update/list/remove service and repositories.

**Steps:** Create disabled drafts; enforce 100 nondeleted drafts/item transactionally. Full semantic replacement creates a new immutable version; route/preference/display-only changes do not. Preserve old cooldown/episode semantics from frozen policy and require expected owner revision.

**Acceptance:** At most one enabled condition/item when later enabling; changing condition creates separate draft; stale/foreign mutation cannot alter evidence or other rules. Draft creation sends no event.

**Verification/evidence:** Actual PG version/reference/100-draft boundary and concurrent edits; idempotent same-operation mutation recovery using P03/D26 contracts. Record task evidence and execution updates under section 3.

### P09-S01-T005 — Implement any-qualifying aggregate and exact candidate selection

- [ ] **P09-S01-T005** — Implement any-qualifying aggregate and exact candidate selection.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T003; P08-S02-T006.  
**Read:** D18 §§4–5; D16/D17; D28 ALERT-01/02.  
**Expected files:** Pure rule qualification and scope candidate service.

**Steps:** Reuse current eligibility and per-target ready baseline. Target P≤T and below-usual 10×P≤9×B use exact integers. Any qualifying candidate wins; choose lowest qualifying amount then stable store/association. All eligible definite failures establish nonqualifying; missing evidence with no qualifier gives unknown; invalid/empty/overflow scope gives waiting.

**Acceptance:** Cheapest unready store does not prevent a different ready store qualifying; no borrowed median. Out-of-stock/stale/held/insufficient data does not prove price recovery or rearm.

**Verification/evidence:** Independent 179900/180000/180100 target and 180000/180001 below-usual boundaries, mixed unknown/qualified scope, full nonqualifying and stable ties. Record task evidence and execution updates under section 3.

### P09-S01-T006 — Persist bounded activation assessments and observation fan-out intents

- [ ] **P09-S01-T006** — Persist bounded activation assessments and observation fan-out intents.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T004, P09-S01-T005; P06-S02-T003, P06-S02-T004.  
**Read:** D18 §§5/7–8; D25 §§14.5/17; D15 outbox.  
**Expected files:** Durable rule assessment/fan-out consumers and bounded work references.

**Steps:** Initial enable and semantic edit produce stable one-time assessment identities in the same future lifecycle transaction; observation acceptance fans out via bounded resumable private-rule enumeration. Resume stores activation boundary and waits for genuine newer current observations. Worker reads current scope/knowledge outside publication locks.

**Acceptance:** Queue duplicates/out-of-order facts cannot invent assessments; correction/date-driven baseline recomputation is not a fresh ordinary trigger; newly attached binding needs post-activation collection.

**Verification/evidence:** Actual PG/outbox/queue replay and continuation, two-owner enumeration, crash/restart and superseded current-fact cases; no provider work. Record task evidence and execution updates under section 3.

### P09-S01-T007 — Expose draft rule routes and freeze control contracts

- [ ] **P09-S01-T007** — Expose draft rule routes and freeze control contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T004, P09-S01-T006.  
**Read:** D26 §§5/9.1/9.4/10; D20 ownership.  
**Expected files:** Rule list/detail/create/update API and strict activation/routing contract schemas.

**Steps:** Wire completed owner-scoped draft create/read/list/update operations with R idempotency/expected revisions and safe projections. Freeze strict enable/pause/resume/routing/remove contract schemas for S02 implementation; no fake handler reports successful control effects. Preserve explicit in_app_only versus telegram and source/history/capability waiting reasons.

**Acceptance:** No fabricated enabled state or inline calculation/send; draft/detail/list are bounded owned views. Missing external route is in-app-only, not destination failure; invalid requested route cannot silently fall back.

**Verification/evidence:** Contract/raw-wire/foreign filter and same-operation recovery checks for draft routes and negative control-schema cases. Runtime active-edit/control wiring and its acceptance belong entirely to P09-S02-T003. Record task evidence and execution updates under section 3.

### P09-S01-T008 — Pass rule qualification and versioned-scope gate

- [ ] **P09-S01-T008** — Pass rule qualification and versioned-scope gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T007.  
**Read:** D28 ALERT-01/02; D25 rule constraints; D26 rule schema; D32.  
**Expected files:** Evidence/P09 rule gate and actual traceability.

**Steps:** Verify completed draft/schema/version/scope/predicate/fan-out work and inspect exact lifecycle handoff. Run pure golden qualification and real PG mutation/identity tests without counting pending episode or dispatch implementation as done.

**Acceptance:** Every S01 task's defined checks pass; control contracts are frozen for S02 implementation without claiming enabled/send-ready runtime behavior; current predicate never derives from client chart.

**Verification/evidence:** Record actual results and unchanged/new constraints; missing executable intent/scope/version semantics leaves gate open. Record task evidence and execution updates under section 3.

## 5. Sprint P09-S02 — Episodes, activity and current lifecycle controls

### P09-S02-T001 — Implement deterministic episode and cooldown transitions

- [ ] **P09-S02-T001** — Implement deterministic episode and cooldown transitions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T005; P09-S01-T001.  
**Read:** D18 §§6–7/20; D25 §14.4.  
**Expected files:** Pure episode transition service and independent clocks.

**Steps:** Armed qualifying starts one episode; repeated qualifying/further drops consume no new event; established nonqualifying closes/rearms; unknown/waiting preserve state. Cooldown starts at event publication time; crossing inside it records consumed suppression without later catch-up.

**Acceptance:** At equality new recovered crossing can emit; suppressed episode is not queued to cooldown end; semantic/cooldown-only edits and resume follow frozen exceptions with nondecreasing episode identity.

**Verification/evidence:** Table-driven unknown/recovery/crossing at 23h59m/24h, repeated drops, independent condition rules and precise edit/resume cases. Record task evidence and execution updates under section 3.

### P09-S02-T002 — Publish event, evidence, consumption and delivery atomically

- [ ] **P09-S02-T002** — Publish event, evidence, consumption and delivery atomically.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T001; P09-S01-T006; P08-S02-T007; P06-S02-T003.  
**Read:** D18 §8; D25 §§14/16/17/20; D17 snapshot.  
**Expected files:** Serialized evaluation publication transaction and event/outbox repositories.

**Steps:** Calculate bounded snapshot outside locks; acquire frozen earlier controls then rule/state, recheck current lifecycle/scope/knowledge/rights, and commit consumption, episode/cooldown, original trigger evidence, event, frozen destination-version delivery and outbox together. In-app-only event has no delivery.

**Acceptance:** One committed event/rule episode across retries/concurrent stores; latest authoritative current facts drive state, not incoming old job. No external call or historical scan while publication locks held.

**Verification/evidence:** Actual PG two-worker races, rollback/unknown commit, changed scope/source/quality/account, duplicate assessment and crash before/after outbox; no orphan event or duplicate delivery. Record task evidence and execution updates under section 3.

### P09-S02-T003 — Integrate enable/edit/pause/resume/routing lifecycle fences

- [ ] **P09-S02-T003** — Integrate enable/edit/pause/resume/routing lifecycle fences.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T002; P09-S01-T007; P03-S03-T005; P04-S03-T002.  
**Read:** D18 §7/12; D26 §§6/9; D25 §20.  
**Expected files:** Rule control services, item/global preference fences and mutation intents.

**Steps:** Wire active semantic edits and exact enable/pause/resume/routing/remove routes; complete first-enable/edit one-time assessment, paused/previously-active resume boundaries and current routing/version validation. Preserve episode/cooldown; cancel unauthorized old-definition/scope/routing work and persist bounded cleanup. Restored item stays paused; selected replacement never inherits binding.

**Acceptance:** Pause acknowledgment fences future authorization; already authorized call may arrive. Routing/quiet/name/category edits create no episode; old events never retarget. No missing disable route invented.

**Verification/evidence:** Actual PG ordering of mutations/publication, initial enable replay, post-resume versus older quote, membership changes, account deletion and frozen-version delivery cancellation. Record task evidence and execution updates under section 3.

### P09-S02-T004 — Implement quiet-hour membership and next-open scheduling

- [ ] **P09-S02-T004** — Implement quiet-hour membership and next-open scheduling.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T003; verified P03 preference service.  
**Read:** D18 §9; D26 §6 preferences; D28 ALERT-08.  
**Expected files:** Timezone quiet policy and durable deferred deadlines.

**Steps:** Validate saved explicit IANA timezone and unequal minute endpoints when enabling; use half-open same-day/overnight membership. Compute next actual open instant from timezone database across repeated/nonexistent local times and persist wake; recompute preference/tzdata changes without extending expiry.

**Acceptance:** Quiet hours defer external product delivery only; activity/collection continue.22:00 quiet and 08:00 open; no fixed-offset/24h DST assumption. Deliberate test bypass is separately disclosed.

**Verification/evidence:** Controlled Asia/Kolkata overnight boundaries and DST fall-back/spring-forward, preference changes and next-open beyond event deadline. Record task evidence and execution updates under section 3.

### P09-S02-T005 — Implement fixed expiry, evidence deferral and due reconciliation

- [ ] **P09-S02-T005** — Implement fixed expiry, evidence deferral and due reconciliation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T004.  
**Read:** D18 §§10–11/19; D25 §16; D30 retention.  
**Expected files:** Event/delivery lifecycle service and bounded due reconciler.

**Steps:** Keep event lifetime≤24h with stricter evidence/source/lifecycle deadlines. Reconsider due rows every 30s/max 100; current evidence unknown defers within fixed lifetime, condition ended cancels through serialized recovery, invalid lifecycle/scope/version suppresses. Terminal expired/canceled work never revives.

**Acceptance:** Quiet release/new quotes/retry never extend original event; fresh qualifying dispatch may change candidate only inside frozen scope. Losing original evidence-use permission suppresses even if another current source qualifies.

**Verification/evidence:** Clock/evidence/rights cases at expiry, quiet release, newly attached source, original evidence revoked, missing fresh quote, terminal repeat and bounded backlog. Record task evidence and execution updates under section 3.

### P09-S02-T006 — Expose private activity with distinct trigger/dispatch evidence

- [ ] **P09-S02-T006** — Expose private activity with distinct trigger/dispatch evidence.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T002, P09-S02-T005; P08-S02-T008.  
**Read:** D18 §18; reconciled D26 §9.3/9.4/10; D30 §8.  
**Expected files:** Owned activity list/detail DTO projection and cursor filters.

**Steps:** Project original trigger and approved separate safe dispatch summary, delivery state/attempt counts/expiry/reasons. Use full/summary_only or UnavailableAlertEvent when retained mandatory evidence cannot be shown. Owner-bound filters/cursors never expose chat/message IDs or provider dumps.

**Acceptance:** delivery:null means in-app-only; accepted/uncertain history stays honest after archive/disconnect; no fake numeric zero in unavailable event or full replay from hash.

**Verification/evidence:** Raw-wire/union/filter/cursor/foreign-parent checks, rights erasure, same event with later dispatch candidate and paginated authorized activity. Record task evidence and execution updates under section 3.

### P09-S02-T007 — Implement exact rule editor and explicit enable/routing controls

- [ ] **P09-S02-T007** — Implement exact rule editor and explicit enable/routing controls.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T003; P09-S01-T007.  
**Read:** D22 rule controls; D23 §16; D26 RuleDefinition.  
**Expected files:** apps/web rule editor/list and owner-fenced query state.

**Steps:** Render disabled draft creation, exact target/basis/scope/cooldown forms and explicit enable choice for in-app-only/verified Telegram. Show waiting price/history/scope and current saved revision; edits/pause/resume explain episode/cooldown consequences.

**Acceptance:** No client threshold crossing/event; client form24h is explicit submitted default; no hidden first-eight scope; Telegram link is not implicit enrollment.

**Verification/evidence:** Component/API-backed UI for bounds, stale revision, unknown outcome recovery, waiting history and no-route rule; keyboard/accessibility/owner-switch checks. Record task evidence and execution updates under section 3.

### P09-S02-T008 — Integrate global/product pause and quiet preferences UI

- [ ] **P09-S02-T008** — Integrate global/product pause and quiet preferences UI.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T004; P09-S02-T007.  
**Read:** D23 §17; D26 §6; D18 §§7/9/12.  
**Expected files:** Web preference controls and saved-state coordinator.

**Steps:** Use actual preference/item APIs with explicit IANA/local time drafts; explain distinct pause scopes, saved canonical state and authorization boundary. Preserve draft on conflict and invalidate related rule/delivery views after commit.

**Acceptance:** Unsaved local controls do not operate backend; quiet hours do not pause tracking; product/global pause does not erase catalog or promise recall of in-flight messages.

**Verification/evidence:** API/component/browser boundary and error states, cross-midnight/equal endpoints, timezone display, stale drafts, multi-tab preference updates and account switch. Record task evidence and execution updates under section 3.

### P09-S02-T009 — Render accessible activity and honest delivery explanations

- [ ] **P09-S02-T009** — Render accessible activity and honest delivery explanations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T006; P09-S02-T007.  
**Read:** D22 activity; D23 §16; D18 §18.  
**Expected files:** Web activity list/detail and safe status components.

**Steps:** Show original qualification versus later dispatch price/source/time when retained, in-app-only, quiet/evidence wait, condition ended, cooldown latest state and accepted/failed/uncertain/expired outcomes. Do not append event rows for every unchanged/unknown poll.

**Acceptance:** Accepted by Telegram is standard success label; no inferred read/device receipt. Uncertain has no resend-old-bargain action; erasure/unavailable evidence preserves permitted minimal outcome only.

**Verification/evidence:** Accessible loading/empty/error/unavailable states, trigger/dispatch differences, no-route/unknown/suppression and owner-private pagination/filter checks. Record task evidence and execution updates under section 3.

### P09-S02-T010 — Pass episode, lifecycle and in-app acceptance gate

- [ ] **P09-S02-T010** — Pass episode, lifecycle and in-app acceptance gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T008, P09-S02-T009; P09-S01-T008.  
**Read:** D28 ALERT-03–08; AS-004/007; D25 transaction recipes; D32.  
**Expected files:** Evidence/P09 episode/activity gate.

**Steps:** Run golden transition/quiet/expiry cases and actual PG publication/mutation/ownership races with built-web controls/activity. Verify effects with provider still fake/disabled; do not claim dispatch or receipt.

**Acceptance:** One event/consumed episode and exact suppression/lifecycle behavior pass; in-app-only is functional with no fabricated delivery failure; all deferred state stays bounded.

**Verification/evidence:** Record actual commands/browser rows and transaction outcomes; missing lifecycle route implementation leaves its owning S02 task open. Record task evidence and execution updates under section 3.

## 6. Sprint P09-S03 — Private-chat proof, durable receiver and explicit tests

### P09-S03-T001 — Freeze provider manifest, runtime secret and isolated fixtures

- [ ] **P09-S03-T001** — Freeze provider manifest, runtime secret and isolated fixtures.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T001; P00-S01-T004 inventory; P03-S01-T003.  
**Read:** D18 §§13–17/19; D20 crypto/network; D29 runtime.  
**Expected files:** Telegram integration manifest, safe transport fixtures and secret/config readiness.

**Steps:** At implementation verify current official Bot API/link/poll semantics and reviewed response classifiers. Freeze fixed HTTPS origin, bot identity/username, permitted fields/bounds and disabled paid options. Validate key/secret-loading interfaces using test keys; no provisioning or live call.

**Acceptance:** Actual tokens stay runtime-only; fixed origin and logs redact credential path. Existing unrelated webhook is blocker, not automatically deleted; mocks do not qualify live capability.

**Verification/evidence:** Static/import/no-side-effect and config-missing/redaction tests; fixture/code versions and separate P00/live dependencies recorded. Record task evidence and execution updates under section 3.

### P09-S03-T002 — Implement secret link issuance and owner-scoped challenge APIs

- [ ] **P09-S03-T002** — Implement secret link issuance and owner-scoped challenge APIs.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T001; P09-S01-T002; P03-S03-T007.  
**Read:** D18 §13; D26 §§5/9.2/9.4; D25 §15.6.  
**Expected files:** Start/status/cancel challenge services and strict API contracts.

**Steps:** Explicit N-class start creates 32 random bytes/43-character base64url payload,10 minutes purpose-bound HMAC challenge, one pending/account with supersession and5/hour durable admission. Connect/replace validates owned current destination intent. GET/status/cancel never reissue deep link.

**Acceptance:** Raw secret only deliberate private noncached issuance; no ordinary replay/GET/cache/log/page URL retention or automatic start from mount. Duplicate/late token cannot extend challenge.

**Verification/evidence:** Owner/revision/admission/secret-shape/expiry/supersession cases and lost issuance safe recovery; no provider interaction. Record task evidence and execution updates under section 3.

### P09-S03-T003 — Implement generation-fenced long-poll ingestion and offset commit

- [ ] **P09-S03-T003** — Implement generation-fenced long-poll ingestion and offset commit.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T001; P09-S01-T002; P06-S02-T007.  
**Read:** D18 §14; D25 §§15.7–15.8; D20 untrusted inputs.  
**Expected files:** Receiver loop/state repository and counted fake polling port.

**Steps:** Use one receiver/bot 60s lease renewed 15s independently, one outstanding 25s poll/35s HTTP deadline, batch 100/message+my_chat_member. Persist bounded sanitized updates or ignored dispositions and next offset atomically before higher-offset acknowledgment; stale generation cannot commit.

**Acceptance:** No offset advance on failed persistence/oversize response, negative skip or drop_pending_updates. Failover waits saved old request deadline+5s; normal restart reuses offset;≥7 days idle/offline resync omits offset once under fences.

**Verification/evidence:** Actual PG fake-provider batch/duplicate/crash/persist failure/stale lease/long pause/randomized IDs tests;2MiB polling cap and no overlapping poll generations. Record task evidence and execution updates under section 3.

### P09-S03-T004 — Process provider proof and reachability from bounded inbox

- [ ] **P09-S03-T004** — Process provider proof and reachability from bounded inbox.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T003; P09-S03-T002.  
**Read:** D18 §§13–14; D25 inbound/link records.  
**Expected files:** Inbox processor, normalized command validator and protected proof repository.

**Steps:** Validate exact /start structure, configured bot, ordinary private matching nonbot sender/chat, nonforwarded supported interaction and plausible timestamp≤60s skew relative challenge issue. First valid chat binds pending proposal; duplicate harmless, different chat cannot replace. Retry DB processing max 5 with stored 1/5/30/60s delays.

**Acceptance:** Expired challenge cannot revive; proof is proposal, not consent. Unsupported messages ignored without reply/send. Permanent/expired update terminal, exhausted quarantined; no unrelated/raw command text persists.

**Verification/evidence:** Fake provider real PG invalid chat/sender/form/time/expiry, duplicates/competing proof, inbox crash/processing retry and original ten-minute deadline cases. Record task evidence and execution updates under section 3.

### P09-S03-T005 — Confirm destination with fresh bound grant and unique ownership

- [ ] **P09-S03-T005** — Confirm destination with fresh bound grant and unique ownership.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T004; P03-S03-T001; P03-S03-T007.  
**Read:** D19 action grants; D18 §13; D25 §15/20; D26 ConfirmLinkInput.  
**Expected files:** Confirmation transaction, ownership aliases/encrypted versions and API.

**Steps:** Require explicit proposed-chat acknowledgement and telegram_confirm grant bound challenge/revision or telegram_replace bound old destination/revision. Recheck account/session/security epoch/challenge/proof/bot/expiry, consume grant/challenge and reserve bot/chat uniqueness with encrypted derived address atomically.

**Acceptance:** Client cannot supply chat ID or overwrite proof; one account/chat per bot, conflict generic with no other-owner identity. Confirmation alone never enables price routing.

**Verification/evidence:** Actual PG competing owners/chat collision, last-millisecond expiry, stale grant/destination, wrong owner, response loss/recovery and key/envelope purpose binding. Record task evidence and execution updates under section 3.

### P09-S03-T006 — Implement replacement, release and blocked-state fences

- [ ] **P09-S03-T006** — Implement replacement, release and blocked-state fences.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T005; P09-S02-T003; P03-S03-T005.  
**Read:** D18 §§13–14/17; D26 release/routing; D25 §15; D20 deletion.  
**Expected files:** Replace/disconnect services and provider reachability transitions.

**Steps:** Replacement freezes new business version and fences old unauthorized work; release consumes destination_release grant and acknowledgement before aliases/reservation release. Process valid time/revision-bound blocked/unblocked updates; unreachable retains ownership and requires explicit review/reverification.

**Acceptance:** Old events/tests never retarget; late old update cannot corrupt new destination; unblock does not auto-resume/reroute/replay. Authorized prior send may still complete.

**Verification/evidence:** Real PG dispatch/link/release hint races with fake calls, same-chat idempotence, retained blocked reservation, old-version provider updates and account cleanup. Record task evidence and execution updates under section 3.

### P09-S03-T007 — Verify crypto rotation, uniqueness aliases and proof retention

- [ ] **P09-S03-T007** — Verify crypto rotation, uniqueness aliases and proof retention.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T006; P03-S01-T003; P08-S02-T008.  
**Read:** D20 §§14–15/19; D25 §§15/18/22; D30 §8.  
**Expected files:** Destination/proof cleanup and crypto-only migration tests.

**Steps:** Reuse AES-GCM purpose/owner/record/envelope binding and durable nonce allocation. Rotate encrypted address without business version changes; dual-key alias lookup/backfill before new fingerprint writes. Purge terminal/nonterminal inbox/proofs/obsolete addresses under D30 shortest deadlines.

**Acceptance:** Rotation cannot create second chat owner, reset budgets or retarget. Physical erasure occurs; permitted minimal dedup/outcome markers remain only through allowed horizons; restore does not reuse old nonce namespace.

**Verification/evidence:** Actual PG concurrent alias backfill/new binding/release, wrong-key/AAD/tampered envelope and cleanup FK tests; ordinary isolated rotation, not claimed backup restore rehearsal. Record task evidence and execution updates under section 3.

### P09-S03-T008 — Admit dedicated bounded connection-test intents and status

- [ ] **P09-S03-T008** — Admit dedicated bounded connection-test intents and status.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T006; P09-S01-T002; P09-S02-T005.  
**Read:** D18 §17; D26 §9.4; D25 §§16.4–16.5.  
**Expected files:** POST destination tests/GET test status, durable test/delivery/outbox.

**Steps:** R-class explicit request validates owned verified destination/revision/account and admits one/minute/five rolling 24h account/destination budget. Commit test/delivery/outbox with fixed 5 minutes expiry; use common later dispatch machinery but no rule/event/price evidence.

**Acceptance:** 202 means queued; test bypasses quiet/product/global price pause only as disclosed, never account/destination/transport limits. GET/mount/link confirmation cannot send.

**Verification/evidence:** Real PG duplicate idempotency, two-client rolling limits, expired/replaced destination and fixed lifetime; isolated work stays pending until S04 transport exists. Record task evidence and execution updates under section 3.

### P09-S03-T009 — Implement secure link confirmation, disconnect and explicit-test UI

- [ ] **P09-S03-T009** — Implement secure link confirmation, disconnect and explicit-test UI.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T008; P09-S03-T002; P09-S03-T005.  
**Read:** D23 §17; D26 §§6/9; D07 private flow; D22.  
**Expected files:** Web Telegram settings/proposal/grant flow and owner-fenced test polling.

**Steps:** Explicit click issues challenge; keep deep link only active flow memory. Poll safe proposal until deadline, show intended identity/sharing warning, obtain fresh bound reauth grant and deliberate confirm. Replace/disconnect explain revision boundary; test button explains immediate bypass and bounded status.

**Acceptance:** Mount/reopen never issues secret/test; logout/item/account replacement clears portals/drafts/link and callbacks. Verified display follows server confirmation, not Telegram interaction; no secret in history/query keys/analytics.

**Verification/evidence:** Component/API-backed fake-provider flows, expiry/cancel/supersede, stale grant/lost response, collision and keyboard/screen-reader/privacy assertions. Record task evidence and execution updates under section 3.

### P09-S03-T010 — Pass Telegram proof, receiver and dedicated-test gate

- [ ] **P09-S03-T010** — Pass Telegram proof, receiver and dedicated-test gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S03-T007, P09-S03-T009.  
**Read:** D28 TG-01–04; D25 uniqueness/inbox/crypto; D32.  
**Expected files:** Evidence/P09 Telegram deterministic gate.

**Steps:** Run actual PG/queue/fake-provider receiver/inbox-before-offset, proof/grant/reservation/rotation/release/test-intent and built-web privacy cases. Verify old-work fences and all configured disabled/live limitations.

**Acceptance:** Single-use consent/ownership and durable ingestion pass; dedicated test functionality admits legitimate work without fake product alerts; no live receipt or completed transport claim yet.

**Verification/evidence:** Record actual fixtures/runtime/API/UI/races and pending S04 integration; any secret leak, alias collision or offset loss leaves gate open. Record task evidence and execution updates under section 3.

## 7. Sprint P09-S04 — Current dispatch, transport outcomes and actual receipt

### P09-S04-T001 — Compose bounded plain-text price and test messages

- [ ] **P09-S04-T001** — Compose bounded plain-text price and test messages.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S02-T006; P09-S03-T001; P08-S02-T007.  
**Read:** D18 §16; D20 safe content; D26 safe projections.  
**Expected files:** Pure Telegram serializer and safe configured app/store link builders.

**Steps:** Price text uses immutable dispatch candidate, material variant/store/basis/amount/actual time, threshold or own effective baseline/coverage, fee caveats and safe authenticated app link; disclose quiet delay. Normalize/bound untrusted names, strip controls/bidi and break URL-like display text. Test text says Requested connection test.

**Acceptance:** No parse_mode/entities/source HTML/remote images or preview; max 3,000 scalars and UTF-16 units, optional text at grapheme boundaries. Required fields preserved, optional URL dropped whole; composition failure causes no call attempt.

**Verification/evidence:** Malicious HTML/URL-like/bidi/newline names, exact money/Unicode length and required-content overflow; app origin/owned ID/store variant safe URL and no credentials in links. Record task evidence and execution updates under section 3.

### P09-S04-T002 — Enforce durable bot/chat quotas, permits and channel breaker

- [ ] **P09-S04-T002** — Enforce durable bot/chat quotas, permits and channel breaker.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S01-T002; P09-S03-T010; P09-S02-T005; P09-S03-T001.  
**Read:** D18 §§15/19; frozen D25 controls; D29 pools.  
**Expected files:** Bot/channel/chat reservations and breaker/deferral services.

**Steps:** All replicas/tests/retries share≥100ms bot authorization spacing, one unresolved bot/chat call and≥1s after resolved/recovered finish, max 4 concurrent bot calls. Durable flood not-before and3 definite transient rejections/5min→15min breaker with single fenced half-open existing-intent attempt; credential failure suspends for repair.

**Acceptance:** Unknown submissions not refunded/probed; waiting consumes no new provider attempt; no unsolicited test as recovery probe. New key/process/restart does not reset guards or concurrency; source collection limits independent.

**Verification/evidence:** Real PG competing workers/chats, uncertain-held permit recovery, provider retry_after, repeated restart, half-open race, credential suspension and all-message quota tests. Record task evidence and execution updates under section 3.

### P09-S04-T003 — Authorize current dispatch with claims, evidence and saved deadlines

- [ ] **P09-S04-T003** — Authorize current dispatch with claims, evidence and saved deadlines.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T001, P09-S04-T002; P09-S02-T010; P09-S03-T010.  
**Read:** D18 §§10–12/15; D25 §§16/20; P08 evidence.  
**Expected files:** Delivery claim/authorization transaction and transport-boundary interface.

**Steps:** Claim 30s/heartbeat 10s but separately load/recompute current lowest qualifying within event's frozen scope; recheck original/current source-use rights, current account/preferences/item/rule/destination/versions/expiry. Acquire frozen compatible locks; commit fresh dispatch snapshot, attempt, quotas/permits and 2s start/10s send deadlines before any provider call.

**Acceptance:** Lease alone never sends; invalid/changed scope cancels, unknown defers, fixed deadline expires. Newly attached store cannot enter old event. Tests use separate validity gates/no price evidence.

**Verification/evidence:** Actual PG provider-ledger pause/revoke/quiet/disconnect before versus after authorization, claim loss, candidate change and late activation; no network in SQL locks. Record task evidence and execution updates under section 3.

### P09-S04-T004 — Implement fixed-origin no-retry transport and structured outcomes

- [ ] **P09-S04-T004** — Implement fixed-origin no-retry transport and structured outcomes.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T003; P09-S03-T001.  
**Read:** D18 §15; reviewed current provider manifest; D20 runtime boundary.  
**Expected files:** Telegram send port and response classifier fixtures.

**Steps:** Decrypt exact frozen address only trusted boundary; POST allowlisted JSON to verified fixed HTTPS origin, no redirects/automatic HTTP retries. Enforce monotonic saved start/send deadlines before transmission, max 256KiB response, previews disabled and paid broadcasts false. Validate expected chat/message identity on success.

**Acceptance:** Definite nonsubmission/rejection versus possible transmission uncertain distinguished; English description alone not classifier. Malformed/oversize/unclassified/mismatched success is uncertain, no payload experiment or alternate host.

**Verification/evidence:** Counted fake provider bytes/redirect/reset/timeout/response-code/identity fixtures and paused-process deadline; secret/token-path/body redaction and paid flag injection checks. Record task evidence and execution updates under section 3.

### P09-S04-T005 — Persist outcomes, safe retries and crash recovery without resending uncertainty

- [ ] **P09-S04-T005** — Persist outcomes, safe retries and crash recovery without resending uncertainty.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T004; P06-S03-T004.  
**Read:** D18 §§11/15/17; D25 attempts/claims/outbox.  
**Expected files:** Outcome finalization, saved retry/recovery and delivery consumer.

**Steps:** Persist accepted/definite rejection/failed/uncertain outcomes separately from provider call. Safe retries max 5 authorized attempts, delays 30/60/120/240s+stored 0–20% jitter, provider/local/quiet deadlines take maximum. SQL outcome retry never repeats send; queue duplicates consume persisted identity.

**Acceptance:** After lease loss unresolved authorization recovers uncertain only after latest send deadline+5s unless durable result proves outcome. Late response is evidence, never new call/rights revival; accepted/uncertain terminal markers stay monotonic.

**Verification/evidence:** Actual PG/queue two-worker crash before transmission/after provider accept/before outcome commit, stale lease, late success, unknown commit, exhausted retry and no-call-at-expiry tests. Record task evidence and execution updates under section 3.

### P09-S04-T006 — Verify bounded delivery diagnostics, outage isolation and safe repair

- [ ] **P09-S04-T006** — Verify bounded delivery diagnostics, outage isolation and safe repair.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T005; P09-S02-T005; P09-S03-T007.  
**Read:** D18 §19; D30 §§5–9/16; D29 existing host.  
**Expected files:** Sanitized metrics/runbooks, runtime outage/repair tests.

**Steps:** Measure due/deferred age, expiry/suppression/safe retry/uncertainty, receiver lease/cursor/inbox age and channel waits with safe IDs. Keep receiver/evaluation/delivery/collection pools independent. Operator repair revalidates existing nonexpired work; no generic accepted/uncertain redrive or expired catch-up.

**Acceptance:** Catalog/auth/current facts/collection remain independently usable during channel outage; bounded backlog/pool/timeouts and retention preserved. Metrics/logs contain no private names/messages/chat IDs/token URLs.

**Verification/evidence:** Actual runtime synthetic outage/restart/malformed poll and resource-pressure tests; admitted-terminal identity retention,5,000 evidence-input downgrade and ordinary recovery evidence; P12 backup restore still separate. Record task evidence and execution updates under section 3.

### P09-S04-T007 — Verify complete fake-provider browser and closed-client alert journeys

- [ ] **P09-S04-T007** — Verify complete fake-provider browser and closed-client alert journeys.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T006; P09-S02-T010; P09-S03-T010.  
**Read:** D28 §§12–14; D23 alert/settings journeys; D32.  
**Expected files:** Built-web end-to-end and actual closed-client worker evidence.

**Steps:** Link/confirm with fake provider, create/enable exact rules, observe atomic event and safe transport outcomes through real test API/PG/queue. Exercise current-price refresh at quiet release, pause/routing/expiry/unknown and activity trigger/dispatch differences. Close clients while backend processes legitimate synthetic work.

**Acceptance:** No foreground polling required for delivery; owner/private UI invariants and all prescribed outcome states pass. Fake accepted proves behavior only, not Telegram receipt or actual store readiness.

**Verification/evidence:** Actual declared browser/version/accessibility matrix and worker/provider-ledger counts, concurrent owner tabs, interrupted mutations and no-resend assertions. Record task evidence and execution updates under section 3.

### P09-S04-T008 — Freeze authorized live linking, test and qualifying-alert procedure

- [ ] **P09-S04-T008** — Freeze authorized live linking, test and qualifying-alert procedure.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T007; P00-S03-T005; P07-S03-T007; current source notification-use approval.  
**Read:** D18 §21; D28 §17; D12 source rights; D31/D32 G31-05/AS-014.  
**Expected files:** Evidence/P09 live procedure and current recipient/bot/source/scope readiness.

**Steps:** Before effects identify intended controlled recipient, current bot/keys/config limits, authorized linking/test/product sending scope, actual permitted exact source observations and safe retained receipt proof. Freeze steps/budgets/stop conditions and legitimate rule qualification; target rule can use true observed price without invented historical readiness.

**Acceptance:** Two-store comparison portion is actual P07 evidence; qualifying alert uses its source's independently permitted notification fields. Existing bot/webhook/credential gaps or absent recipient authorization keep live work blocked.

**Verification/evidence:** Review current official provider/cost conditions at execution, exact recipient ownership intent, source rights, host and actual procedure; no live effect in this planning task. Record task evidence and execution updates under section 3.

### P09-S04-T009 — Validate actual private-chat linking and deliberate connection-test receipt

- [ ] **P09-S04-T009** — Validate actual private-chat linking and deliberate connection-test receipt.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T008.  
**Read:** D18 §§13–17; D28 §17; D26 link/test/grant contracts.  
**Expected files:** Dated LIVE proof/link/test receipt evidence and narrow channel status.

**Steps:** Within frozen scope execute actual challenge→provider interaction→safe proposal→fresh grant/explicit confirm. Explicitly request one bounded connection test through durable shared transport; verify intended recipient receipt and attributable outcome. Leave routing enrollment deliberate.

**Acceptance:** Actual two-stage linkage and connection-test receipt verified; no token/chat/message body exposed. A test does not qualify product source/episode/price delivery or close AS-014.

**Verification/evidence:** Record safe challenge/destination-version/test/attempt refs, timestamps/runtime/provider acceptance and separately authorized receipt confirmation; blocking/unknown/uncertain outcome remains honest. Record task evidence and execution updates under section 3.

### P09-S04-T010 — Receive actual qualifying price alert through the complete pipeline

- [ ] **P09-S04-T010** — Receive actual qualifying price alert through the complete pipeline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T009; P09-S04-T008.  
**Read:** D18 §21; D28 §17; D31 G31-05; D32 AS-014.  
**Expected files:** Evidence/P09 LIVE qualifying product event/dispatch/receipt.

**Steps:** Create or use legitimate explicitly routed owned target/below-usual rule. Obtain truthful current permitted exact observation and qualifying predicate, commit episode/event and fresh dispatch, and receive actual message in intended verified chat with clients closed where procedure specifies. Below-usual requires genuine ready history; target can demonstrate path without it.

**Acceptance:** Actual product event—not connection test—has source/time/amount/basis/rule/episode/dispatch identity and recipient receipt. No fabricated price/history, reused test event or provider-accepted-only completion.

**Verification/evidence:** Independently reconcile safe live observation/trigger/dispatch/event/delivery refs, exact predicate and receipt; uncertain/missing receipt leaves task open without automatic resend. AS-014 closes only when P07 live portion also remains valid. Record task evidence and execution updates under section 3.

### P09-S04-T011 — Pass integrated alert, Telegram and live acceptance

- [ ] **P09-S04-T011** — Pass integrated alert, Telegram and live acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T007, P09-S04-T010.  
**Read:** Master §6.10; D28 ALERT/SEND/TG; D32 AS-004/005/007/014; G31-05.  
**Expected files:** Evidence/P09 integrated gate and actual traceability.

**Steps:** Review all task checks and current source/provider/runtime versions; rerun affected failures/regressions. Combine exact rules/episodes, PG lock/grant/receiver/outcome races, browser/closed-client and separate live connection/product receipts. Assess source-use/retention/deletion gates.

**Acceptance:** Applicable server/web FR-ALERT/NOTIFY, T28-ALERT-01–08/SEND-01–05/TG-01–04 and genuine qualifying receipt pass; no native/read/exactly-once/restore claim inferred.

**Verification/evidence:** Record deterministic/PG/API/browser/runtime/LIVE separately; required NOT RUN/FAIL/BLOCKED result or stale scope evidence prevents acceptance. Record task evidence and execution updates under section 3.

### P09-S04-T012 — Close phase records and hand off truthful delivery authority

- [ ] **P09-S04-T012** — Close phase records and hand off truthful delivery authority.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P09-S04-T011.  
**Read:** AGENT_PROTOCOL; D18/D25/D26/D30/D32; master P10–P13.  
**Expected files:** Phase execution notes, PROGRESS/HANDOFF, decisions/blockers and actual evidence bindings.

**Steps:** Reconcile 40 tasks, source-specific notification limitations, exact episode/cooldown/activation/receiver/dispatch/quota/outcome contracts and actual live dates. Supply P10/P11 owned UI/API states and P12 recovery/deletion/terminal-attempt reconciliation obligations.

**Acceptance:** Close only when all required checks and actual qualifying receipt agree; blocked live work does not cancel itself into DONE; preserved fixture achievements do not become channel/product readiness.

**Verification/evidence:** Check real task/sprint counts, schema/test/evidence paths and next ready task; outbound effects after restore remain paused until separate P12 reconciliation passes. Record task evidence and execution updates under section 3.

## 8. Rule and effect invariants

Use D18/D25/D26 as authority; the following are acceptance boundaries, not executed results. Numeric wire money/revisions/durations remain exact decimal strings.

| Boundary | Required behavior |
|---|---|
| Rule draft/definition | Disabled draft; immutable target/below-usual condition; whole-hour cooldown 1–168; explicit 24-hour form default; max 100 nondeleted drafts/item |
| Enabled uniqueness | At most one enabled rule per condition/item; two independent conditions keep separate episodes/cooldown |
| Scope | All-eligible has empty stored selection; selected 1–8 owned current bindings; >8 applicable evaluation gives waiting/limit uncertainty, never first-eight truncation |
| Predicate/candidate | Target P≤T; below-usual 10×P≤9×B with own ready per-target baseline; any qualifying wins, lowest qualifying amount then stable store/association tie order |
| Aggregate recovery | Only nonempty fully eligible definitive failure across scope rearms; missing/stale/unavailable/held/unready evidence is unknown |
| Episode | Repeated qualifying/further drops/retries create no new event; unknown preserves state; suppressed cooldown episode consumed without catch-up |
| Activation/edit/resume | First enable/edit one durable current assessment where specified; preserve cooldown; resume requires post-commit genuine current observation; cooldown-only exception frozen explicitly |
| Routing | In-app-only event has no external delivery; link/quiet/routing edit creates no episode; frozen destination/version/scope cannot retarget |
| Quiet hours | Half-open saved IANA local window; overnight/DST supported; 22:00 quiet/08:00 open; fixed lifetime and current evidence rechecked at release |
| Event expiry | ≤24 elapsed hours from original creation, shortened by source/evidence/lifecycle; quiet/retry/current quote never renews deadline |
| Trigger/dispatch | Original trigger immutable; each attempt has new current qualifying dispatch evidence inside unchanged frozen scope and rule/destination versions |
| Authorization | Current compatible locks/rights/lifecycle/quiet/quota, durable snapshot/attempt then provider call outside SQL; pause before commit stops submission, after commit call may complete |
| Uncertainty | Possible transmission without valid attributable response is terminal uncertain, no automatic/user old-message resend |

D18's any-qualifying alert candidate differs deliberately from P08's cheapest-current dashboard candidate. An unready cheaper listing can coexist with a ready more expensive alert qualifier. Explain the qualifying store without claiming overall cheapest. Product messages must preserve ordinary versus conditional/unknown-fee meaning and material purchase identity.

The episode is consumed by its logical event regardless of route/delivery success. Delivery failure, unlink/relink or outage does not create a new price crossing. Established recovery cancels unauthorized pending delivery; source/quality/correction uncertainty can suppress/defer but cannot manufacture recovery. Current displays may update from corrections/date changes without replaying historical bargain messages.

## 9. Telegram, attempt and retention policy

| Setting | Frozen project boundary |
|---|---|
| Link secret | 32 random bytes→43-character base64url; keyed purpose-bound digest only; 10 minutes expiry; one pending/account; 5/hour durable admission |
| Proof/confirmation | Exact supported private nonbot sender/chat; first proposal fixed;≤60s provider-time skew; deliberate current grant-bound confirmation within original deadline |
| Ownership | One active account/chat per bot; blocked retains reservation; fingerprint rotation preserves aliases/uniqueness; release fences old work before reuse |
| Receiver | One active generation; 60s lease/15s renewal; 25s long poll/35s HTTP deadline; max 100 updates; old request deadline+5s failover wait |
| Offset/restart | Persist normalized/ignored batch and cursor before acknowledgment; normal saved offset;≥7 days idle/offline fenced resync without offset; no negative offset/drop_pending_updates |
| Inbox execution | Max 5 DB executions with1/5/30/60s saved delays; nonterminal expires by ingestion+24h; proof erased by terminal+24h or earlier strict expiry/deletion policy |
| Explicit test | Dedicated test record and outbox, not event; one/rolling minute and five/rolling 24h account/destination; 5 minutes fixed expiry; disclosed price-pause/quiet bypass |
| Outbound quotas | Bot authorizations≥100ms apart; one unresolved bot/chat; next chat authorization≥1s after resolved/recovered finish; max 4 bot calls across replicas/tests/retries |
| Delivery claim | 30s lease,10s heartbeat; lease does not grant effect permission |
| Attempt deadlines | Start≤2s after authorization; send≤10s total; shorter event/evidence/source limits win; monotonic checks before transmission |
| Retry | Max 5 authorized calls; safe delays 30/60/120/240s+stored 0–20% jitter; provider/quota/quiet later boundary wins; no automatic HTTP retry |
| Crash recovery | Latest saved send deadline+5s safety; unresolved attempt uncertain unless durable proof; SQL outcome retry never repeats provider call |
| Transport bounds | Fixed verified HTTPS origin, no redirects; send response≤256KiB/poll response≤2MiB; malformed send uncertain, oversized poll does not advance offset |
| Composition | Plain text, no entities/parse_mode; cap 3,000 Unicode scalars and 3,000 UTF-16 units; previews disabled; paid broadcasts false; required fields/links intact |
| Channel breaker | 3 definite transient rejections/5min→15min pause; one fenced half-open existing-intent attempt; flood not-before durable; credentials suspend until repair |
| Reconsideration | Every30s, max 100 due rows/batch; no per-rule timer or exact delivery-time promise |
| Retention | D30 event/activity summary≤90 days from creation; safe dispatch/test attempt outcomes≤30 days from terminal; superseded/released address≤24h after safe release; source/deletion limits can be earlier |

Rights/deletion/proof validity windows beat retention ceilings. D30 distinguishes immediate ineligibility from physical purge deadlines; apply both. Minimal dedup/accepted/uncertain markers survive only the permitted replay horizon without retaining forbidden private address/message/source content. Do not hide content in logs/events/backups to preserve a replay label. Full evidence depends on permitted retained inputs; downgrade/erase consistently with P08.

An accepted/uncertain historical attempt does not become canceled merely because current sending permission ended. A valid late result can refine attributable outcome under frozen monotonic rules, but cannot authorize another call. Destination replacement/rotation/recovery never transfers or resurrects old business intent.

## 10. Verification gates and separate live evidence

Use actual P01 repository commands/package selectors after inspecting source. Run pure predicate/episode/time/composition checks, guarded migrations, real PG/queue/inbox/alias/authorization races, strict API/raw-wire owner isolation, built-web secure-flow/accessibility and bounded runtime/provider-ledger faults. Ordinary tests use no retailer, bot reply or real notification.

| Gate | Owner | Environment | Initial status |
|---|---|---|---|
| Executable rule/control/receiver/evidence contracts | S01-T001–T002 | Specification/source review and guarded PG | NOT RUN |
| Rule/qualification/versioned scope | S01-T008 | Independent exact fixtures, actual PG/API | NOT RUN |
| Episodes/activity/lifecycle/quiet/expiry | S02-T010 | Real PG locks, clocks, built web | NOT RUN |
| Ownership/inbox/offset/crypto/test intent | S03-T010 | Fake provider with real PG/queue and secure web flow | NOT RUN |
| Dispatch/outcome/quota/recovery/outage | S04-T002–T007 | Actual PG/queue/runtime and counted provider ledger | NOT RUN |
| Actual link and connection-test receipt | S04-T009 | Authorized intended private chat/current bot | NOT RUN |
| Actual qualifying product-alert receipt | S04-T010 | Permitted actual observation, owned rule and verified private chat | NOT RUN |
| Integrated acceptance | S04-T011 | Attributable combined deterministic/browser/runtime/LIVE | NOT RUN |

Independently expected cases include target 1799/1800/1801; below-usual 1800 baseline versus 1620/1620.01; concurrent qualifiers; unknown instead of recovery; cooldown at 23h59m versus 24h; consumed episode after resume; both DST repeated quiet instants; changed dispatch price after quiet release; first-proof binding/chat collisions; duplicate update/offset persistence failures; and crashes after possible provider acceptance before outcome persistence.

Provider-ledger barriers test both authorization race orderings with pause, revocation, quiet closure, account deletion and destination release. Test unresolved-permit holding and stopped old process past start deadline, one half-open caller, exact retry_after/expiry, malformed/oversized send versus poll behavior and known acceptance with lost database response. A queue job ID or mocked promise cannot establish durable episode/idempotency/cancellation boundaries.

LIVE evidence is split before execution. Connection testing proves that dedicated attempt only. Product-alert evidence binds actual source/variant/current amount/time, rule/version/predicate, episode/trigger and current dispatch, frozen destination version and recipient receipt within permitted retention. Provider acceptance alone is not receipt; recipient receipt is not a read guarantee. No synthetic backfill is used to force a below-usual rule ready; a legitimate target rule can verify delivery with truthful observation instead.

If a qualifying outcome is uncertain or receipt is absent, record it and keep acceptance open. Do not resend the uncertain delivery to make the gate green. A future separately authorized legitimate new episode may provide new attributable evidence under actual rules; it cannot erase the prior uncertain outcome.

## 11. Traceability and downstream obligations

| Requirement/scenario | P09 contribution | Remaining obligation |
|---|---|---|
| FR-ALERT-001–003 | Owned versioned definitions, exact scope/basis/candidate and waiting/readiness semantics | Full native rule workflow/device checks P11 |
| FR-ALERT-004 | Serialized episode/consumption/cooldown/edit/resume, bounded duplicate processing | Later release-scale/integrated system checks |
| FR-ALERT-005/006 | Current pause/effect boundary, half-open quiet/DST and fixed expiry/revalidation | Native controls P11 and restore/integrated lifecycle P12 |
| FR-ALERT-007 | Owner-safe original/dispatch activity and honest provider states | Native activity/detail parity P11 and final retention operations |
| FR-NOTIFY-001/002 | Private proof/explicit grant confirmation, unique reservation/release and dedicated deliberate test | Native secure-flow coverage P11; continued current bot/provider scope |
| FR-NOTIFY-003 | Bounded plain text/Unicode/variant/basis/time/conditions and safe links | Final release payload/source-use review P13 |
| FR-NOTIFY-004/005 | Durable logical attempt, current lock/evidence/version authorization and terminal uncertainty | Isolated backup/terminal reconciliation P12 and final runtime gate P13 |
| FR-NOTIFY-006 | Channel failure isolation, finite retries/backlog/repair with healthy collection/catalog | Final resource/recovery/release measurements |
| T28-ALERT-01–08/SEND-01–05/TG-01–04 | Actual exact/PG/receiver/provider-ledger/browser assertions | Wider native/restore/release coverage remains explicit |
| AS-004/005/007 | Target, repeat/retry and pause/quiet behavior under actual scenario definitions | Bind current D02/D10 rows, native and release scope without inflation |
| AS-014 | Actual qualifying Telegram product alert receipt, combined with P07 actual two-source comparison | Full scenario closes only when both current live portions pass; test connection insufficient |
| G31-05 | Current private ownership, explicit test and genuine product receipt evidence | Final release gate review/current configuration P13 |

Read current D02/D10/D28/D32 rows before binding checks. During execution D32 references real tasks, actual checks and existing evidence only. A server/web contribution does not mark native UI/device gates passed. In-app-only is useful private activity and is not phone push. Live proof remains date/source/route/context/bot/runtime/recipient scoped.

P10 integrates real dashboard/settings/navigation, including waiting history, destination problems and provider uncertainty without fabricated counters. P11 uses shared safe contracts/controllers and proves installed native linking/grants/rule/activity/quiet states. P12 restores in isolation with outbound and linking mutation paused, reconciles independent deletion/revocation/consumed-proof/accepted/uncertain state, establishes fresh activation/keys and proves no old send resurrection. P13 closes current source/provider/native/resource/release bindings. Ordinary restart tests in this phase do not replace that restore gate.

## 12. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P09 state | NOT STARTED |
| P09-S01 | 0/8 accepted |
| P09-S02 | 0/10 accepted |
| P09-S03 | 0/10 accepted |
| P09-S04 | 0/12 accepted |
| Total | 0/40 accepted |
| Active task | None |
| All implementation/browser/runtime/live checks | NOT RUN |
| Telegram/source notification capability | Not established by this plan |
| Qualifying product-alert receipt | Not established |
| Next execution task | P09-S01-T001 after entry prerequisites |

Close P09 only when all 40 task acceptances, applicable FR-ALERT/NOTIFY and T28-ALERT/SEND/TG/API/privacy/browser/runtime checks, AS-004/005/007 and actual qualifying LIVE receipt agree with current contracts and execution records. Missing live scope/chat/source rights/resources/receipt keeps its task and phase open; fixture achievement remains credited separately. A configured bot, mock provider acceptance or connection test cannot close G31-05/AS-014 product receipt.

Handoff includes immutable definitions, current controls/scope/activation, episode/cooldown/consumption, exact qualification/evidence, quiet/deadline behavior, proof/grant/reservation/receiver/offset semantics, crypto/retention, dispatch/quota/permit/retry/outcome authority, safe UI/API status, actual commands/results/live dates and unresolved native/restore/release gates. Identify the next ready task and blocker owner/action. This file establishes no enabled rule, claimed recipient, sent message or completed feature.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
