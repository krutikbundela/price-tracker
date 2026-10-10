# 00 — Master Implementation Plan

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/Implementation/00_Master_Implementation_Plan.md`  
> Status: planning baseline; all phases and sprints NOT STARTED; implementation verification NOT RUN.  
> Plan size: 14 phases and 48 planned sprints; atomic tasks will be defined in their separately authored phase files.

## 1. Purpose and document authority

Provide a resumable implementation order for agents building Personal Price Tracker across sessions. Each phase produces a reviewable capability, each sprint groups related work, and each later phase file supplies dependency-aware atomic tasks with exact specification references and acceptance criteria.

This plan defines phase order, sprint boundaries, prerequisites, milestones and release qualification. It does not implement the application, create the other control/phase files, assign completed tasks or authorize unrequested external actions.

| Authority | Responsibility |
|---|---|
| [AGENTS.md](../../AGENTS.md) | Project-wide guardrails, startup order, authorization and task completion rules |
| [Documentation index](../README.md) | Agreed filenames, document authority and phase inventory |
| [01_Project_Overview.md](../01_Project_Overview.md), [02_Features_and_Requirements.md](../02_Features_and_Requirements.md) | Objectives and stable requirement/business-rule/decision identifiers |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md) | Release inclusion, limited milestones, zero-cost boundaries and G31 release gates |
| Documents 03–24 | Selected stack, repository, architecture, domain, security, design and client behavior |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) | Exact persistence, transaction and API contracts |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) | Coding and appropriate verification, test cases, environments and evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md) | Deployment, monitoring, retention, recovery and reconciliation |
| [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Requirement-to-phase/task/check/evidence mappings |
| Planned `AGENT_PROTOCOL.md` | Detailed execution workflow; must conform to AGENTS.md and domain specifications |
| This document | Phase/sprint scope and dependencies; it does not duplicate exact domain constants |
| Individual phase files | Actual task IDs, task acceptance, verification and task status |
| Planned `PROGRESS.md` | Consolidated phase/sprint status and task counts, derived from phase records |

References to numbered documents below are relative to `Documents/`; use the index for full filenames. “D28 §12” means document 28, section 12. T28, AS, UJ, Q and G31 identifiers preserve the definitions in documents 02, 10, 28, 31 and 32.

The uploaded Saar master plan and protocol are structural examples from another project. Do not import their phases, completion records, health features, seeded account, paid AI services, branch-merging rules or deferred task-verification policy. This project requires appropriate verification before marking a task DONE.

## 2. Fixed product outcome and limits

The complete private v1.0 MVP includes:

- A responsive React website and signed installable React Native Android application using one shared Node.js backend and persistence model.
- Restricted allowlisted email/password registration, actual email verification/recovery, secure sessions and account lifecycle, owner isolation and deletion.
- Private catalog items, flat categories, exact intended identity, manually supplied store links, lifecycle controls and actionable unsupported states.
- At least two independently permitted and live-validated stores collecting an equivalent packaged-supplement/consumable variant in supported public INR context.
- Backend collection independent of client activity; effective approved cadence, durable sharing/jobs/retries and truthful freshness.
- Exact labeled comparable prices, attributable history, explainable target/below-usual signals and honest insufficient-data states.
- Personal rules, in-app activity and verified private Telegram destination/delivery capability with an actual qualifying live price-alert receipt.
- Measured existing-host capacity, secure deploy/migration/rollback, bounded monitoring/retention and independently backed-up, isolated verified recovery within declared boundaries.

Preserve D03's TypeScript/pnpm, Node/Fastify, PostgreSQL/Drizzle/pg-boss, React/Vite and Expo/React Native selections. Follow D04's package layout and D09's API/worker boundaries. Exact versions and compatible patches are pinned and verified through the owning tooling tasks; this plan is not a framework upgrade request. PostgreSQL provides queue durability; no Redis or managed queue is a baseline dependency.

Amazon, Flipkart, Myntra and Nutrabay are candidates, not approved integrations. First/second-store labels are assigned by evidence. At least one exact purchase unit must be comparable across both approved sources; two unrelated products, two URLs from one retailer or fixture adapters do not satisfy this coverage.

Android is the first durable native target. Android 12+ is the initial project support target from D24/D31, subject to validating the owner's actual hardware. iOS remains conditional subsequent coverage. Web-on-phone does not complete React Native acceptance.

All OPT-001–OPT-010 capabilities remain deferred under D31. No automatic equivalent-link discovery, Google/phone sign-in, email/SMS/WhatsApp price alerts, push, imports, extensions/share-sheet, purchase reminders/budgeting, offline writes, extra currencies or forecasting is assigned here. Authentication email, existing history and below-usual signals remain core despite those related deferrals.

No required additional spending beyond evidenced existing resources is allowed. Do not purchase proxies, mail, monitoring, storage, build services, cloud databases or store enrollment to resolve a blocker. Unknown shipping is not zero; a public observation is not a personal checkout guarantee; historical signals are not guaranteed future discounts.

## 3. Execution records and session entry

### 3.1 Control files to author separately

| Planned file in this directory | Required use |
|---|---|
| `AGENT_PROTOCOL.md` | Session startup, task selection, execution, verification and handoff workflow |
| `PROGRESS.md` | Phase/sprint states, task counts, active task and release gate summary |
| `DECISIONS_LOG.md` | Decisions with rationale and synchronized affected specifications |
| `BLOCKERS_AND_OPEN_QUESTIONS.md` | Named dependencies, affected tasks/gates, owner, resolution evidence and next action |
| `HANDOFF.md` | Exact current state, checks, blockers and the next ready task |
| `PHASE_TEMPLATE.md` | Standard phase/sprint/task format and acceptance/evidence fields |
| `Evidence/README.md` | Evidence naming, required metadata, redaction and scope conventions |
| `Phase_00_*.md` through `Phase_13_*.md` | Actual task decomposition at the agreed full filenames in Section 6 |

Only this master plan is authored by the current request. Planned filenames are not claims of file availability. Before feature implementation, verify the required protocol, control records and assigned phase exist; search for moved files and record genuine missing dependencies. Do not generate unrequested placeholders to pretend the workflow is ready.

### 3.2 Required startup order

1. Read root AGENTS.md and applicable directory instructions.
2. Read the documentation index, overview and MVP scope.
3. Read the implementation protocol and this master plan.
4. Read current PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and relevant DECISIONS_LOG entries.
5. Read the assigned phase and identify a ready task within the user's authorized scope.
6. Read that task's domain/model/API/client/test sections, inspect real repository state, and locate its D32 requirement rows.

One agent owns one active task. Preserve unrelated changes. Under the user's 2026-10-10 direction and [GIT_WORKFLOW.md](GIT_WORKFLOW.md), create one `phase/<NN>-<phase-slug>` branch from verified local main for each assigned phase, commit every accepted task before starting the next, and perform a verified local `--no-ff` phase merge into main after every task/gate passes. Record integration before final phase closure; begin the next assigned phase on a new branch from updated main. These routine local actions need no repeated approval; remote pushes, deployment and unassigned next-phase execution remain separate. Pre-policy mixed work requires honest recovery, not fabricated task commits. Parallel writers still require explicit authorization and scoped ownership under D27.

## 4. Dependencies and safe progression

### 4.1 Two separate dependency questions

**Implementation readiness:** are the required contracts, foundations, data and verified predecessor behavior available for this task?

**Live/release readiness:** are provider rights, actual mail/Telegram routes, physical-device resources, measured capacity, backup/reconciliation and external execution conditions established for the claimed capability?

A deterministic parser task can complete with fixtures while its separately defined live enablement task is blocked. It cannot certify a store. Independent design/tooling/catalog work can proceed while a mail or second-store gate is unresolved, provided the assigned task does not depend on that capability and makes no production claim.

Default phase order is P00 through P13. Within that order, select the earliest ready task rather than executing a blocked task or guessing its dependency. Passing an entire preceding phase is not necessary for unrelated fixture-only work, but bypassing a real task prerequisite is prohibited. Record any cross-phase progression and unresolved gates in the handoff/progress records.

### 4.2 Capability dependency graph

Edges identify principal capability prerequisites, not blanket permission to mark a whole phase DONE or to enable external effects. Per-task dependencies and external gates remain authoritative.

```mermaid
flowchart TD
  F["P00 feasibility records"] --> B["P01 foundations"]
  B --> U["P02 design primitives"]
  B --> A["P03 account boundaries"]
  B --> R["P11 native parity"]
  U --> C["P04 catalog and links"]
  A --> C
  C --> S["P05 first source"]
  F --> S
  S --> Q["P06 durable collection"]
  Q --> M["P07 equivalent stores"]
  F --> M
  M --> H["P08 history and signals"]
  H --> N["P09 rules and delivery"]
  A --> N
  N --> W["P10 integrated web"]
  W --> R
  R --> V["P12 qualification"]
  V --> D["P13 release verification"]
```

P01 can start from a reviewed resource/contract inventory even if other P00 provider checks remain blocked. P05 source-specific production collection requires that source's permission/route evidence and safe transport/recording foundations. P07 can implement comparison against fixtures while the second source's live task stays blocked. P09 requires correct normalization/history predicates for its included rules; target and below-usual readiness remain separate assertions.

P11 native foundations and signed-build feasibility are explored in P00/P01, and reusable auth/UI interfaces are established in P02/P03. P11 completes and verifies parity against the integrated backend/web contract; it is not the first time native compatibility is considered.

P12 restore/performance rehearsals use isolated authorized resources. P13 deployment is eligible only after its prerequisite acceptance evidence exists and the target/action is within authorization. A diagram edge does not authorize a server mutation or real message.

## 5. Sprints, atomic tasks and verification units

This master defines **48 planned sprint work packages**. They are dependency groupings with an observable deliverable and verification boundary, not fixed weeks, estimates or staffing commitments. Sprint IDs such as `P04-S01` are stable planning keys; their later atomic tasks use `P04-S01-T001`.

Phase authors must decompose each sprint into small complete tasks, including necessary schema/API/backend/client/testing/operational work. Do not equate one sprint row with one task, assign task counts from these rows, or bind imaginary task IDs into D32 before those tasks exist in their phase file.

Each atomic task must contain:

| Field | Required content |
|---|---|
| Identity | Task ID, title, state, responsible owner if assigned |
| Goal and boundary | Concrete resulting behavior and included/excluded scope |
| Dependencies | Actual predecessor task IDs plus applicable Q/provider/resource gates |
| Reading | Exact owning specification sections and FR/NFR/BR/UJ/AS/G31 references |
| Expected implementation | Reviewed actual/planned source modules, schema/migration/API/component changes and affected consumers |
| Steps | Ordered implementation actions; values inherited from authoritative contracts |
| Acceptance | Observable success, boundary, negative and relevant failure/race conditions |
| Verification | Applicable command/procedure, safe environment, expected assertion and evidence type |
| Records | D32 bindings, phase/progress, decisions/blockers/handoff and evidence updates |

Create separate tasks when implementation and live acceptance have different prerequisites. A fixture parser task must not contain a hidden unchecked requirement to complete live retailer access; instead bind a distinct live-source task. Both remain required for the release where applicable.

Closeout tasks must review all sprint/phase acceptance, resolve introduced failures, reconcile traceability/progress and record remaining release gates. Reuse applicable passing evidence; rerun affected or failed checks when warranted. Do not tick implementation tasks and postpone their required verification until phase closeout.

## 6. Phase and sprint implementation plan

All 14 phase states and all 48 sprint states are initially **NOT STARTED**. “Entry” below describes necessary capabilities/evidence; phase authors translate it into exact task dependencies. Every phase also reads AGENTS.md, D01/D02/D31/D32, its relevant D25/D26 contracts, and D27/D28.

Expected areas refer to the D04 package layout. Inspect existing files before editing; these are scope locations, not proof that directories or scripts have been implemented.

### 6.1 P00 — Feasibility and Store Access Validation

**Phase file:** `Phase_00_Feasibility_and_Store_Access_Validation.md`  
**Entry:** current specifications and an inventory of resources actually available; external validation remains subject to permitted method and controlled scope.  
**Read:** D03, D11, D12, D14 §3/9–13/16/18, D19 §17, D24, D29/D30, D31 §5–6.  
**Expected areas:** feasibility/evidence records, owning integration/resource decisions; bounded prototypes only when a separately defined validation task needs them.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P00-S01 | Inventory existing host/domain, build hardware, owner phone, mail route, independent storage, keys and access responsibilities | Dated resource inventory, no-new-spending assessment and Q-002/004/005/009/010 dependencies |
| P00-S02 | Assess each candidate store's permitted routes, identity/context fields, limits and collection/history/derivation/notification rights independently | Candidate matrix, first/second-source selection based on evidence, unsupported/blocked results retained |
| P00-S03 | Perform authorized bounded feasibility checks for candidate sources, existing mail/Telegram routes, Android build/signing/install and backup destination | Dated capability samples/resource results; distinguish preliminary feasibility from later integrated live acceptance |
| P00-S04 | Record decisions/blockers, applicable limits and a dependency-aware go/no-go for each downstream capability | Updated owning specifications and explicit conditions for fixture development, live enablement and full MVP |

**Exit:** every assessed candidate/resource has an evidence-based disposition and actionable blockers; selected source route facts are available before dependent live adapter work. A negative assessment can complete its assessment task without passing the product gate. P00 is not DONE while a task specifically requiring positive validation remains blocked. G31-01/02/05/06/08 still need their later integrated verification.

If fewer than two candidates qualify, the full cross-store release remains blocked. Mail infeasibility blocks production account lifecycle; Android infeasibility blocks native release; absent independent storage blocks operational release. Continue only independent authorized work with those limits visible.

### 6.2 P01 — Foundation and Tooling

**Phase file:** `Phase_01_Foundation_and_Tooling.md`  
**Entry:** reviewed P00 resource/contract inventory and feasible local development environment; no live provider required for ordinary scaffolding.  
**Read:** D03–D07, D09, D20, D25/D26 global types/boundaries, D27 §3–7/10–11, D28 §3–6, D29.  
**Expected areas:** root tooling, `apps/*`, `packages/*`, `infra/`, `scripts/`, isolated test foundations.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P01-S01 | Establish strict TypeScript/pnpm workspace, locked compatible dependency families, package exports and import boundaries | Reproducible local install/build resolution for Node/web/native consumers; no server imports in clients |
| P01-S02 | Establish validated role/target configuration, API/worker startup, isolated PostgreSQL, reviewed migration plumbing and durable queue/outbox foundations | Effect-disabled developer services, database guards, safe probes and real transaction/queue test harness |
| P01-S03 | Establish shared scalar/envelope/error contracts, typed client transports, static/test interfaces and guarded synthetic fixtures | Executable relevant checks with real scope; no empty-success scripts, production seed or unsupported store approval |

**Exit:** package boundary/static/build checks applicable to the scaffold pass; shared contracts resolve in all consumers; real PostgreSQL isolation and target guards are verified. Feature tables/contracts are added incrementally by their owning phases. No production rollout or store polling is implied.

### 6.3 P02 — Design System and Shared Components

**Phase file:** `Phase_02_Design_System_and_Shared_Components.md`  
**Entry:** P01 shared-package/client foundations.  
**Read:** D07/D08, D21/D22, D23/D24 UI/state requirements, D28 §14.  
**Expected areas:** `packages/design-tokens/`, web/mobile primitives, layout/form/feedback/chart foundations.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P02-S01 | Implement exact documented tokens, supported themes and platform mappings | Web and native consume shared visual values through their approved styling approaches |
| P02-S02 | Build accessible navigation, form, button, modal/confirmation, feedback and loading/empty/error primitives | Demonstrable component states, deliberate actions, focus/labels/text scaling and long-content handling |
| P02-S03 | Build reusable price/status/time displays and chart/data-alternative foundations | Unknown/stale/held/unsupported/insufficient states remain distinguishable without invented facts |

**Exit:** applicable component/build checks and focused accessibility/visual review pass. Web styling is not copied into native DOM/CSS assumptions. Placeholders/demo fixtures remain clearly separate from production catalog data.

### 6.4 P03 — Authentication and App Shell

**Phase file:** `Phase_03_Authentication_and_App_Shell.md`  
**Entry:** P01 configuration/PG/contract foundations and P02 input/navigation primitives; actual mail gate required for live account qualification.  
**Read:** D19/D20, D07 auth ownership, D24 credential lifecycle, D25 §5–8/17–20/22, D26 §3–5, D28 §9–10.  
**Expected areas:** server account/session/proof/mail services, API auth routes, web auth shell and shared/native auth-controller interfaces.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P03-S01 | Restricted registration, canonical identity/password policy, verification challenges, durable abuse admission and mail intents | Correct pending/verified transitions, duplicate/proof races and non-enumerating public outcomes |
| P03-S02 | Browser/native sign-in, session lifetime, CSRF/transport rules, renewal replay/crash recovery and account switching | Server-authoritative credentials; fenced late responses/storage; isolated auth/renewal checks |
| P03-S03 | Recovery/password change, sensitive-action grants, session/logout controls and deletion/effect shutdown | Required revocation and single-use actions; deletion transactions and cleanup/reconciliation interfaces |
| P03-S04 | Integrate web account shell and typed native contracts; validate actual existing verification/recovery mail and owner isolation | Complete web account flows, real mail evidence and two-account negative coverage; native device gate remains separately tracked |

**Exit:** FR-AUTH-001–007 backend/web acceptance and applicable T28-AUTH/RENEW/OWN checks pass; no activation bypass. Native flow/device completion binds to P11. Purge/restore/effect races spanning later modules receive explicit P06/P09/P12/P13 tasks rather than being marked globally verified here.

### 6.5 P04 — Product Catalog and Store Links

**Phase file:** `Phase_04_Product_Catalog_and_Store_Links.md`  
**Entry:** P03 owned-resource boundary, P01 mutations/contracts and P02 form/state components.  
**Read:** D13, D20 §5–10, D25 §9/19–21, D26 §5–7/10, D07, D23/D24, D28 §9–10.  
**Expected areas:** server catalog/category/association/matching modules, API routes, typed queries and feature web screens.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P04-S01 | Owned items, flat categories, structured profile/intent and duplicate candidate behavior | Persisted drafts/no-link states; category removal uncategorizes; no automatic merge of variants |
| P04-S02 | Safe link intake/normalization, association revisions/lifecycle, support projections and resolution requests | Unsafe URLs rejected; unsupported links retained safely without fetch; attach success is not approval |
| P04-S03 | Search/filter/sort/cursors, edits, pause/archive/restore/remove and relevant web flows | Owner-safe pagination/conflicts; identity change fences old matches; lifecycle consequences explicit |

**Exit:** FR-CAT and FR-LINK intake/lifecycle checks pass against fixtures and actual PG; T28-CAT/OWN/API checks and SSRF intake/transport prerequisites verified. Live source metadata/matching evidence remains a P05/P07 dependency. Restore never silently enables alerts.

### 6.6 P05 — First Store Adapter and Price Collection

**Phase file:** `Phase_05_First_Store_Adapter_and_Price_Collection.md`  
**Entry:** selected source's positive P00 route/rights evidence, P04 owned associations and P01 safe transport/PG/outbox foundations for applicable execution. Fixture-only parser tasks can proceed with source limitations explicit.  
**Read:** D12–D16, D20 §8–10, D25 §10–13/20, D26 §6–8, D28 §7/8/11.  
**Expected areas:** server adapter registry/transport/normalization/repositories, resolution/collection worker consumers, metadata/attempt display.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P05-S01 | Implement versioned adapter manifest/contract and selected permitted route with safe bounded transport | Reviewed synthetic/source-rights-compliant fixtures, exact identity/context extraction and typed failure outcomes |
| P05-S02 | Resolve metadata separately from acquisition; normalize exact money/fees/stock/time, anomalies and immutable observation commits | Real PG run/fact/attempt separation, source/identity versions, no null-to-zero or false freshness |
| P05-S03 | Integrate first-source status/history inputs and execute authorized bounded live validation | Attributable actual source observation and confirmed variant/context; fixture tests remain distinct evidence |

**Exit:** relevant T28-ADAPT/DATA/PRICE checks and source-specific live acceptance pass for enabled support. Durable controlled work must respect admission/cancellation even before P06 completes advanced scheduling. A renderer is disabled unless separately approved under D14; CAPTCHA or blocking is a degraded result, not a bypass task.

### 6.7 P06 — Scheduling and Collection Reliability

**Phase file:** `Phase_06_Scheduling_and_Collection_Reliability.md`  
**Entry:** P05 attributed acquisition/finalization capability and P01 durable queue, transaction/outbox and environment guards.  
**Read:** D15, D14 §14–15, D16 freshness, D18 evaluation handoff, D25 §11–13/17/20, D30 monitoring/admission, D28 §12/16.  
**Expected areas:** server scheduler/coordinator/quota/leases/outbox, worker recovery, collection diagnostics and tracking projections.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P06-S01 | Derive eligible shared demand/effective cadence, stable occurrence identity and due admission | Deduplicated targets; owner pause does not stop another owner; validated interval choices |
| P06-S02 | Implement claims/generations/heartbeats, observation fences, outbox/broker coordination and restart reconciliation | Actual PostgreSQL/pg-boss race and crash assertions; stale workers cannot finalize |
| P06-S03 | Implement global quotas/backpressure, bounded source/SQL/broker retries, cooldown/dead letters and cancellation | Separate attempt counters, durable delays and explicit capacity/expiry outcomes; no multiplied fetch loops |
| P06-S04 | Integrate truthful freshness/attempt/estimated schedule UI, metrics and closed-client/load verification | Backend jobs continue without clients; visible backlog/old timestamps; measured approved cadence |

**Exit:** T28-JOB-01–10, AS-006/009/011 and applicable load/freshness checks pass. Source calls and delivery effects remain separately guarded. Requested 30-minute/hourly options cannot override approved retailer limits or measured resources.

### 6.8 P07 — Multiple Stores and Price Comparison

**Phase file:** `Phase_07_Multiple_Stores_and_Price_Comparison.md`  
**Entry:** P04 matching intent/associations and P05/P06 collection boundaries; second source requires its own P00 approval before live enablement.  
**Read:** D12–D16, D25 identity/quality/query contracts, D26 §8, D23/D24 comparison, D28 §8/11/17.  
**Expected areas:** second source adapter, matching evidence/reviews, comparison service/API and web comparison entries.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P07-S01 | Implement independently approved second adapter and evidence-based exact matching | Same purchase unit across two sources; contradictions/unknowns excluded; review cannot override contradiction |
| P07-S02 | Implement common-basis/context/freshness/stock eligibility, exclusions and stable ties | Correct lowest eligible observation; conditional/unknown totals never masquerade as ordinary payable price |
| P07-S03 | Integrate comparison/external safe store links and perform actual two-source comparison | Attributable source/time/basis UI and separate live equivalent-product evidence for G31-01 |

**Exit:** FR-PRICE-001–006 applicable server/web checks, T28-CAT/DATA/PRICE and two-store live evidence pass. A first-source-only result is a limited pilot; unsupported remaining candidates stay visible without auto-fetching.

### 6.9 P08 — Price History Charts and Buying Signals

**Phase file:** `Phase_08_Price_History_Charts_and_Buying_Signals.md`  
**Entry:** P05–P07 immutable attributable observations, identity/context eligibility and comparison contracts.  
**Read:** D16/D17, D25 §13/16/21–22, D26 §8/10, D07, D22–D24, D28 §8/14/16.  
**Expected areas:** history query/aggregation/calculation/evidence modules, bounded API and web charts/data alternatives.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P08-S01 | Implement owner-authorized series/range/cursor queries, versioned scope, gap handling and query bounds | No invented history or incompatible segments; explicit narrow-scope/resource outcomes |
| P08-S02 | Implement supported-time weighting, prior-window readiness, exact median/summaries/current signal and retained decision evidence | Independently checked arithmetic; duplicate polling cannot bias usual price; corrections/rights honored |
| P08-S03 | Integrate charts, selected-period summaries and explainable cold-start/buying-signal UI | Accessible data alternative, real gaps and period/basis labels; no all-time/future guarantee |

**Exit:** FR-HIST-001–006, T28-HIST-01–07, T28-PRICE-05, T28-API-04 and bounded-query checks pass. Real history can remain insufficient at launch; implemented readiness must explain it. Do not fabricate weeks of observations to satisfy a live statistical signal.

### 6.10 P09 — Alert Rules and Telegram Notifications

**Phase file:** `Phase_09_Alert_Rules_and_Telegram_Notifications.md`  
**Entry:** P03 account/sensitive-action/effect gates, P06 durable jobs, P07/P08 eligibility/formulas and P00 viable Telegram feasibility for actual delivery.  
**Read:** D17/D18/D20, D25 §14–20, D26 §6/9, D30 delivery/recovery, D28 §12–13/17.  
**Expected areas:** rule/episode/evaluation/evidence/delivery/destination modules, durable update receiver, API/UI controls and notification transport.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P09-S01 | Implement versioned target/below-usual rules, fixed basis/scope and deterministic qualification | Inclusive target, documented readiness, one enabled condition per item and correct candidate selection |
| P09-S02 | Implement atomic episodes/events, cooldown/edit/resume policy, pause/quiet hours/expiry and in-app activity | One logical episode event, no unknown rearm, current cancellation and honest in-app-only routing |
| P09-S03 | Implement private-chat ownership, durable update inbox/offset, confirm/relink/unlink and bounded explicit test | Single-use proof, unique ownership and version fences; dedicated test is not a fake product alert |
| P09-S04 | Implement current dispatch authorization, bounded transport/composition/outcomes and actual qualifying live receipt | Safe escaped message; terminal uncertainty; old work cannot reroute or resurrect; G31-05 evidence |

**Exit:** FR-ALERT/NOTIFY applicable acceptance; T28-ALERT/SEND/TG cases; AS-004/005/007 and qualifying LIVE receipt pass. A bot configuration, mocked accepted response or connection test cannot close the real price-alert gate. Sending rules recheck source rights, owner/item/rule/destination/version/time before authorization.

### 6.11 P10 — Web Dashboard and User Settings

**Phase file:** `Phase_10_Web_Dashboard_and_User_Settings.md`  
**Entry:** P03–P09 included backend/feature UI contracts and P02 components; live limitations remain reflected in capabilities.  
**Read:** D07/D08, D21–D23, D26 consumer/contracts, D28 §14/16, D31 included journeys.  
**Expected areas:** integrated web dashboard/navigation/preferences/catalog/detail/history/activity/security flows and typed query wiring.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P10-S01 | Integrate owner dashboard and full catalog/detail/comparison/history/alert navigation | Real actionable counts/states, direct paths to review/fix/enable and no production demo records |
| P10-S02 | Complete timezone/notification/Telegram/security preferences, refresh/conflict and failed/lost-write flows | Backend-authoritative settings and safe status recovery; no offline mutation queue |
| P10-S03 | Qualify complete responsive web journeys, accessibility, query/cache privacy and performance | Built web/API evidence on declared browser matrix; narrow/long-content/error states |

**Exit:** applicable FR-CLIENT/web journeys, AS-012 web-side behavior, D28 §14.2/14.4/16 checks pass. Full native parity still belongs to P11. WebKit automation alone is not evidence of actual Safari/device coverage.

### 6.12 P11 — React Native Mobile App

**Phase file:** `Phase_11_React_Native_Mobile_App.md`  
**Entry:** P00/P01 native resources/toolchain/signing feasibility, P02/P03 native primitives/auth interfaces and P03–P10 stable included API workflows.  
**Read:** D07/D08, D21/D22/D24, D19/D20 native security, D25/D26, D28 §10/14/16, D29 compatibility.  
**Expected areas:** `apps/mobile/`, shared client/tokens, native storage/transport/navigation and local build/install/update procedures.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P11-S01 | Complete native account/navigation and secure credential lifecycle, recovery/logout/deletion and network states | Verified transports/storage/generation fences; no browser-cookie assumption or unsafe restored session |
| P11-S02 | Complete catalog/category/link/comparison/history/rules/activity/preferences/Telegram parity | Same committed server values, exclusions and safe actions; forms accessible and stateful on failures |
| P11-S03 | Build/sign/install Android release, verify primary physical device plus declared emulator matrix and compatible upgrade | Existing-resource APK distribution, recorded model/OS/build, lifecycle/accessibility/performance and cross-client evidence |

**Exit:** FR-CLIENT-001–006 native acceptance and all included native user journeys pass; AS-012 cross-client conflicts verified; signed-device/storage/install/update evidence closes G31-06's native obligation. Expo Go/emulator/component mocks cannot substitute for the primary physical release test. No native push, phone collection or iOS completion claim is introduced.

### 6.13 P12 — End-to-End Testing and Hardening

**Phase file:** `Phase_12_End_to_End_Testing_and_Hardening.md`  
**Entry:** included capability tasks and their relevant deterministic/live/device evidence from P03–P11; actual recovery/load prerequisites from P00/operational tooling.  
**Read:** D10/D20/D25/D26, D28–D32 and all affected domain boundaries.  
**Expected areas:** integration/E2E/native/operational tests, owning defect fixes, capacity/recovery evidence and traceability records.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P12-S01 | Run integrated AS-001–AS-013 and complete web/native journeys against built applications/real isolated PG | Cross-client owner/conflict, variant, money, gaps, rule/delivery and closed-client behavior verified |
| P12-S02 | Exercise auth/replay/SSRF/rights/deletion/key/lease/dispatch interleavings and failure boundaries | Actual durable-state assertions; secrets/owner caches safe; uncertainty and effect linearization honest |
| P12-S03 | Measure actual host/client workload and retention/headroom; freeze compatible admission/performance limits | Q-005/009/010 resource decisions backed by metrics; no test-dataset capacity guarantee |
| P12-S04 | Rehearse isolated independent backup/restore, privacy reconciliation and compatible upgrade/rollback; audit requirement coverage | AS-015 evidence, bounded measured RPO/RTO, full D32 task/check bindings and defect/blocker disposition |

**Exit:** integrated qualification passes with applicable evidence; no unresolved mandatory introduced defect or falsely passed gate. LIVE AS-014 and target-deployment verification remain explicitly tracked through P13 where not already applicable. Reuse valid earlier evidence rather than repeatedly running every suite without a changed risk.

### 6.14 P13 — Deployment and Release Verification

**Phase file:** `Phase_13_Deployment_and_Release_Verification.md`  
**Entry:** P12 candidate acceptance; G31 prerequisite readiness; existing target identity/resources/secrets/storage/artifacts; authorized concrete deployment/validation scope.  
**Read:** D29/D30, D20 incident/key/recovery constraints, D24 updates, D25/D26 migration/compatibility, D28 §17, D31/D32.  
**Expected areas:** `infra/`, reviewed migration/role/build/runtime scripts, operator runbooks, release/native artifacts and final evidence.

| Sprint | Work package | Reviewable result |
|---|---|---|
| P13-S01 | Prepare target/configuration/key/role/network/probe/backup prerequisites and release artifact plan | Concrete reviewable existing-host rollout with compatible schema/mobile clients and safe effect settings |
| P13-S02 | Execute authorized guarded deployment/migrations, readiness and bounded independent backup/monitoring setup | Running identified release on existing domain, no production seed/reset, actual capacity and operational checks |
| P13-S03 | Revalidate approved source/mail/Telegram capabilities and perform controlled complete shopping-loop/device acceptance | Current two-store equivalent facts and qualifying receipt; closed-client operation and actual client matrix evidence |
| P13-S04 | Verify target recovery/rollback boundaries, finalize all G31/AS evidence, release notes and operator/user handoff | Truthful v1.0 classification or named limited/blocked status; no blind backlog replay after restore |

**Exit:** all included requirements, AS-001–015 and G31-01–09 pass with applicable evidence; target configuration/native installation/update instructions and operational limitations are documented. If a required action lacks authorization or resource conditions, its task remains blocked while concrete local preparations remain reviewable.

## 7. Cross-cutting work allocation

Feature rows are not permission to defer required invariants. Plan explicit work across these boundaries:

| Concern | First established | Extended and qualified |
|---|---|---|
| Account ownership, request validation and exact wire contracts | P01/P03 | Every owned feature; P12 integrated negative cases |
| Versioned mutations, concurrency and lost outcomes | P01/P03/P04 | Rules/preferences and both clients; real PG races and AS-012 |
| Safe URL/DNS/redirect/resource transport | P04/P05 before external acquisition | Every adapter/optional fetch route; P12; remote images remain governed by D20 |
| Durable queue/outbox/quota/lease foundations | P01/P05 | P06 global scheduling and P09 transport/evaluation; P12 interruption tests |
| Exact money, identity/context/rights and quality | P04/P05 | P07 comparison, P08 history, P09 dispatch and all clients |
| Retention, deletion, keys and restore authority | P01/P03 data/security foundations | Feature-owned records and P06/P09 effects; P12/P13 purge/restore evidence |
| UI state, accessibility and query privacy | P02/P03 | Every feature, integrated web/native and actual supported matrix |
| Metrics and diagnostics | P01 process baseline | P06 collection, P09 delivery, P12 measured budgets and P13 operator acceptance |
| API/schema/installed-client compatibility | P01 contract exports/migrations | Every changed contract, P11 signed update and P12/P13 release paths |

Implement tables, constraints, revisions, exact enums and transactions from D25; endpoint schemas/auth/errors from D26. Each feature owns its necessary migration/contracts and client updates. Do not implement the entire data model as untested empty tables, add hidden operator endpoints or mutate historical evidence to simplify an API response.

Model circular FKs, lock order, nonce/key durability and deletion/reconciliation boundaries need real persistence tests where required. A migration file alone is not a safe deployment. App rollback and database restoration are distinct procedures; a destructive schema reset is not routine release rollback.

## 8. Requirements-to-work allocation

D32 provides individual rows for all 63 FR, 15 NFR and 12 BR entries plus 26 UJ, 15 AS, 10 Q and 10 OPT records. The following summary guides phase authors; exact task/test/evidence bindings must be added there after real phase tasks exist.

| Requirement family | Primary implementation allocation | Completion evidence |
|---|---|---|
| FR-AUTH-001–007 | P03; P11 native; P06/P09/P12/P13 effect/deletion/recovery extensions | T28-AUTH/RENEW/OWN, actual mail lifecycle and both-client security |
| FR-CAT-001–007 | P04; P06/P09 lifecycle propagation; P10/P11 integrated clients | T28-CAT/OWN/API, category/search/lifecycle/conflict journeys |
| FR-LINK-001–006 | P04 intake; P05/P07 metadata/matching; P11 native | URL safety, profile contradictions, support/lifecycle and source evidence |
| FR-COLLECT-001–008 | P00 feasibility; P05 acquisition; P06 durability; P07 second source | T28-ADAPT/DATA/JOB, actual approved cadence and closed-client restart |
| FR-PRICE-001–006 | P05 normalization; P07 comparison; P10/P11 display | T28-PRICE/CAT/DATA and equivalent-context live comparison |
| FR-HIST-001–006 | P08; P10/P11 charts; P12/P13 retention/recovery | T28-HIST/API, independent calculations, gaps and bounded queries |
| FR-ALERT-001–007 | P09; P10/P11 controls/activity | T28-ALERT/SEND, current evidence, episode/quiet/pause boundaries |
| FR-NOTIFY-001–006 | P09; P11 controls; P13 live qualification | T28-TG/SEND plus actual qualifying Telegram receipt |
| FR-CLIENT-001–006 | P02/P03 foundations; feature UI; P10/P11 integration | Built web/native journeys, AS-012, accessibility and signed physical device |
| FR-OPS-001–004 | P01 safe tooling; P06/P09 diagnostics/controls; P12/P13 operations | Guarded deploy, bounded metrics/admission/retention and isolated restore |
| NFR-001–015 | Across P00–P13 according to D32's individual rows | Real resource/cost, security, precision, resilience, compatibility and evidence gates |
| BR-001–012 | Constraints on each affected feature | Positive/negative/boundary/race checks from D32; no optional bypass |

No core FR/NFR/BR entry is deferred by this plan. OPT entries stay excluded from the core completion denominator. Full source/device/provider/restore gates cannot be replaced with unit coverage percentages.

## 9. Milestones and release gate ownership

### 9.1 Capability milestones

Retain D31's labels. Phase contributions below are indicative; each milestone requires its applicable safeguards and evidence.

| Milestone | Principal contribution | Qualification |
|---|---|---|
| M0 — Feasibility decision | P00 | Dated dispositions/resources/blockers; no product claim |
| M1 — Fixture preview | P01–P04 plus isolated feature fixtures | Developer preview with clearly synthetic prices and no live support claim |
| M2 — First-store pilot | P03–P06 and applicable operational safety | Useful private one-store capability; full cross-store MVP incomplete |
| M3 — Web shopping loop | P07–P10 plus applicable account/operational/live gates | Two-store web comparison/history/rules and qualifying Telegram; native incomplete |
| M4 — Full MVP candidate | P11/P12 plus included earlier evidence | Web/Android candidate; final target/release qualification pending |
| M5 — Verified v1.0 | P13 | Complete included product with all mandatory gates and truthful limitations |

An early real-data pilot still needs applicable owner/auth/rights/URL/security/retention/backup/effect safeguards. The label does not waive them. A provider blocker can leave a useful fixture preview; it cannot justify false production tracking or silently shrinking the original user outcome.

### 9.2 Gate responsibility

G31 IDs identify D31's gate groups. Each phase file adds its real task/evidence bindings. All gate verification starts NOT RUN.

| Gate | Principal implementation/verification ownership | Required closeout evidence |
|---|---|---|
| G31-01 — Store rights/coverage | P00/P05/P07/P13 | Current independent source approvals and same-variant two-store live acquisition/comparison |
| G31-02 — Account lifecycle | P00/P03/P11/P12 | Real verification/recovery mail, owner isolation and session/deletion lifecycle |
| G31-03 — Domain correctness | P04/P05/P07/P08/P09/P11/P12 | Exact attributable money/identity/context/history/formula and truthful client states |
| G31-04 — Durable scheduling | P06/P12/P13 | Real queue/database sharing/restarts, global bounds and measured cadence/freshness |
| G31-05 — Alerts/live channel | P09/P11/P12/P13 | Rule/destination/current-dispatch boundary checks and actual qualifying Telegram receipt |
| G31-06 — Web/Android | P02/P03/P10/P11/P12 | Complete supported client journeys, actual browser/device/build/update/accessibility/performance |
| G31-07 — Secure deployment | P01/P12/P13 | Existing target/config/roles/TLS/secrets/probes/migrations and compatible rollback |
| G31-08 — Operations/recovery | P00/P06/P09/P12/P13 | Independent usable encrypted backup, retention/metrics, reconciled isolated restore and measured bounded objectives |
| G31-09 — Scope/evidence | All phases; final P12/P13 audit | Frozen workload/admission, complete real task/check/evidence bindings and no unresolved mandatory gate |

AS-014 requires actual two-source equivalent comparison and a legitimately qualifying live price-alert receipt. A connection test or mocked acceptance is insufficient. AS-015 requires isolated restore with effects disabled and reconciled security/privacy state, not merely an artifact checksum.

Fresh accounts may have insufficient real history. Implement and deterministically verify below-usual readiness/formula behavior; do not delay launch artificially until every possible signal appears, invent history, or claim a live below-usual discount before genuine coverage qualifies.

## 10. Progress, completion and resuming work

### 10.1 Initial phase register

| Phase | Planned sprints | Implementation state | Task count | Acceptance |
|---|---:|---|---|---|
| P00 | 4 | NOT STARTED | TBD | NOT RUN |
| P01 | 3 | NOT STARTED | TBD | NOT RUN |
| P02 | 3 | NOT STARTED | TBD | NOT RUN |
| P03 | 4 | NOT STARTED | TBD | NOT RUN |
| P04 | 3 | NOT STARTED | TBD | NOT RUN |
| P05 | 3 | NOT STARTED | TBD | NOT RUN |
| P06 | 4 | NOT STARTED | TBD | NOT RUN |
| P07 | 3 | NOT STARTED | TBD | NOT RUN |
| P08 | 3 | NOT STARTED | TBD | NOT RUN |
| P09 | 4 | NOT STARTED | TBD | NOT RUN |
| P10 | 3 | NOT STARTED | TBD | NOT RUN |
| P11 | 3 | NOT STARTED | TBD | NOT RUN |
| P12 | 4 | NOT STARTED | TBD | NOT RUN |
| P13 | 4 | NOT STARTED | TBD | NOT RUN |
| Total | 48 | Planning baseline | TBD | No executed acceptance |

The table initializes this plan, not a permanent competing progress ledger. After control files exist, PROGRESS owns consolidated actual status, phase files own task records and D32 owns bindings. Do not rewrite the master table after each task; record the evolving facts in those files.

### 10.2 Status semantics

- **NOT STARTED:** no implementation work has begun for that unit.
- **IN PROGRESS:** some work exists or required implementation/verification remains.
- **BLOCKED:** a named dependency prevents the required task/gate from completing; independent work elsewhere may continue.
- **DONE:** implementation and all applicable acceptance for that unit pass with dated evidence and synchronized records.

Use these meanings consistently with AGENTS.md. Partial work stays unchecked. If applicable required verification cannot run, the affected task is not DONE. A passing fixture task can coexist with a blocked separately scoped live task; the phase and product remain incomplete if that task is required for their exit.

A sprint closes only when its assigned task set and sprint checks pass. A phase closes only when required sprints/closeout checks pass. If a closeout reveals a substantive implementation defect, reopen the owning task as well as the relevant gate. Do not count authoring a phase file as implementation completion.

### 10.3 Percentages and reconciliation

Once phase tasks are authored, compute task progress as accepted DONE tasks divided by the approved included task set. Declare the denominator and added/removed task decisions. A cancelled/deferred task is not DONE. Do not divide completed sprints by 48 and call it implemented feature coverage; sprint sizes differ.

Requirement planning coverage, actual task bindings, passed verification and release readiness remain separate under D32. The 90 FR/NFR/BR entries are the baseline normative requirement denominator; AS/UJ/Q/OPT/G31 records do not inflate it.

At handoff, record current branch/revision, active task, actual changed files, checks and evidence, introduced/unrelated failures, blockers, any unsafe-to-resume effect state and the next ready task. Inspect real code and task records after context loss; do not replay a mutation or send based only on a conversational memory.

## 11. Verification and evidence standards

### 11.1 Appropriate layers

| Work | Required type of verification |
|---|---|
| Documentation-only authoring | Authority, filenames, counts, links, dependencies and contract consistency; no unrelated app rebuild |
| Tooling/shared exports/configuration | Applicable locked install, static/import/build and affected Node/web/Metro consumers |
| Money/matching/history/rule predicates | Independent deterministic expected values, exact boundaries, unknown/invalid inputs and ordering |
| API/auth/mutations | Schema/wire/injection checks, owner/CSRF/transport/revision/replay/lost-outcome behavior |
| Persistence/queues/leases/outbox | Real isolated PostgreSQL/pg-boss constraints and committed crash/concurrency assertions |
| Web/native UI | Meaningful states/actions/forms/conflicts/privacy/accessibility; built journeys and native lifecycle |
| Live store/mail/Telegram | Separately authorized bounded actual capability evidence; no default real calls in tests |
| Device/build/distribution | Signed release on actual physical device, recorded OS/model, install/update and supported emulator coverage |
| Deployment/retention/keys/restore | Owning target guards and isolated operational rehearsal with disabled external effects and reconciliation |

### 11.2 Required script interfaces

These are D27/D28's **planned interfaces to implement**, not evidence that package.json or runners exist. Phase tasks specify the exact supported arguments and safe environment.

| Interface | Planned responsibility |
|---|---|
| `pnpm run check:static` | Formatting/lint/type/boundary aggregate for implemented maintained scope |
| `pnpm run verify:environment` | Target/role configuration validation without secrets in output |
| `pnpm run build` | Included shared/Node/web artifacts in dependency order; not deployment or signing |
| `pnpm run test:unit` | Relevant pure/component/API-injection checks |
| `pnpm run test:integration` | Guarded isolated real PG/queue/transaction checks |
| `pnpm run test:web-e2e` | Built web/API journeys |
| `pnpm run test:mobile` | Native component/controller tests; not physical-device certification |
| `pnpm run db:migrate` | Reviewed explicit-target migration interface; production authority remains D29 |
| `pnpm run db:seed:development` | Guarded synthetic development fixtures; forbidden production target |

D27 separately defines `format`, `format:check`, `lint`, `typecheck` and `verify:boundaries`. Missing required scripts are NOT RUN/BLOCKED, not skipped success. Do not add `--if-present`, an empty successful script or a floating download to manufacture passing evidence. Native binary/signing, live checks and deploy/backup commands must come from their implemented owning procedures; do not infer them from this table.

### 11.3 Evidence

Each task binds D32 requirement IDs to actual checks and dated `Evidence/` artifacts. Record actual revision/build/config/schema/environment, command/procedure and expected/actual assertions, outcomes, measured workload/time, limitations and follow-up tasks. Use PASS/FAIL/NOT RUN/BLOCKED per check with the actual reason.

Redact passwords, OTPs, session/mail/bot secrets, chat identifiers, private message content and unneeded product/private account records. Source rights/retention apply to adapter fixtures and diagnostics. Production synthetic prices and fake receipt claims are prohibited.

Default tests do not query live stores, send messages or perform destructive production operations. Live procedures use controlled targets/destinations and respect existing authorization. External provider acceptance is distinct from confirmed acceptance-test receipt and ordinary human read; no exactly-once/read guarantee is introduced.

## 12. Risks, blockers and recovery boundaries

| Risk/dependency | Initial state | Planned resolution and fallback |
|---|---|---|
| Q-001 store access/coverage | Candidates unverified by this plan | P00/P05/P07 evidence; disable failed routes; choose other approved candidate; fewer than two blocks full MVP |
| Q-002 mail/account lifecycle | Policy specified, actual existing route unverified | P00 feasibility and P03 actual verification/recovery; no activation/code-exposure bypass |
| Q-003 cadence/freshness | Policies specified, effective source/load behavior unverified | P06/P12 measurement; expose only approved choices and truthful delay |
| Q-004 native/client matrix | Android target selected, actual resources/coverage unverified | P00/P01 build feasibility and P11 signed physical acceptance; report native blocker explicitly |
| Q-005 existing capacity/storage | Actual resource/independent destination evidence pending | P00/P12/P13 inventory/load/restore; no automatic paid fallback |
| Q-006 domain correctness | Exact contracts specified, implementation unverified | P04/P05/P07/P08 independent fixtures and actual versioned facts |
| Q-007 Telegram/delivery | Policies specified, actual route/qualifying receipt unverified | P00/P09/P13 linkage, bounded transport and live price-alert acceptance |
| Q-008 deletion/retention | Policy specified, purge/restore/effect behavior unverified | Feature-owned lifecycle tasks plus P12/P13 reconciliation rehearsals |
| Q-009 budgets/recovery/synchronization | Required measurements pending | P10–P13 workload/device/conflict/restore evidence; keep prerequisite boundary explicit |
| Q-010 release/admission | Feature scope selected; deployment-specific numeric admission pending | P12 measured limits, synchronized configuration/contracts and P13 final evidence audit |

Each actual blocker record must include affected task/gate IDs, dependency owner, evidence/date, concrete resolution condition and next safe action. A failure is not silently converted into a supported store, substituted authentication method or waived native/backup requirement.

Retain D30/D31's initial ordinary-data RPO target of at most 24 hours and core RTO target of at most four hours when existing recovery resources, usable independent backup/keys and complete reconciliation authority exist. Routine backup cadence/transfer budgets and retention are inherited from D30; do not create conflicting values here.

The initial deployment has one host/database failure domain. Same-disk copies do not meet independent-backup readiness. Whole-host loss with an unknown uncopied security-journal tail requires affected private access/effects to remain quarantined; an old valid password cannot prove an account was not deleted. No unconditional private recovery promise, automatic failover, zero ordinary-data loss or point-in-time recovery is included.

Planned/isolated restores must reconcile deletion, revocation, source rights, destinations, rule/effect versions and accepted/uncertain attempts before reopening. Do not replay old bargains or reset secrets/keys to reuse nonce state. A stronger independent synchronous security-authority design requires separately approved synchronized contracts and existing-resource feasibility; it is not an implied new service in this plan.

If existing independent storage, recovery keys or required reconciliation evidence are unavailable, G31-08 remains blocked even for the full private release. Developer preview can continue within safe fixture boundaries; it cannot claim production recovery.

## 13. Change control, authorization and release discipline

Routine reversible implementation and verification within an authorized task proceed under AGENTS.md/D27. This plan adds no blanket confirmation gate. Where an external/destructive operation is outside existing authorization, complete the concrete local preparation and present its exact reviewable result/action under those rules before execution.

Do not send another person an email/message, purchase a service, deploy, push/merge, reset a production database or enable live collection merely because a sprint mentions that capability. Existing explicit authorization persists; do not ask again for the same already-authorized action. Source rights, target identity, effect isolation and resource readiness are technical prerequisites independent of authorization.

For a material scope/architecture/contract change, document the trigger, user outcome, affected requirement/task/gate IDs, budget/privacy consequences and verification impact. Update owning requirements/release/model/API/client documents with the decision log, D32, affected phase and progress/handoff records. Preserve stable IDs and add new ones for new obligations.

A phase plan may refine task order and implementation locations after inspecting the real repository; it cannot change domain constants or drop a mandatory gate. Optional roadmap research is not authority to implement a new feature in an MVP sprint. Do not silently renumber phases or repurpose task IDs with existing evidence.

Before verified release, confirm all included requirements, actual two-store support, mail/Telegram capability, signed Android parity, frozen admission/resource budgets and supported backup/restore evidence. If any mandatory result is blocked, use the appropriate limited-pilot/candidate status from D31 and name the remaining original user outcome.

## 14. Next planning action and agent handoff

This document supplies the phase/sprint baseline only. The subsequent requested implementation-control documents should define the execution workflow and initialized progress/blocker/decision/handoff/evidence records. Then author each phase file from Section 6, with atomic tasks, exact dependencies, source references, real verification and closeout conditions.

Before starting a requested phase, the agent must have its actual phase file and required control records, inspect the code/workspace, and select the next ready task. Bind those real tasks into D32; do not infer work completed from this plan or the attached Saar reference.

The initial implementation starting point is **P00-S01: establish the available resource and prerequisite inventory**, once its task/protocol/control records are separately authored and the user assigns execution. All phases/sprints remain NOT STARTED and verification NOT RUN at this plan's creation. No app implementation, live provider action, production mutation or task completion is performed by authoring this file.

## Website-first order — approved 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.

Order: policy alignment → P02 web → P03 accounts → P04 catalog → P05 generic collection → P06 scheduling → P07 comparison → P08 history → P09 alerts → P10 web integration → applicable P12 hardening → P13 reusable deployment preparation. P01 is reused; P00 resource gates and P11 native obligations remain separate.
