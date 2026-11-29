# 32 — Requirements Traceability Matrix

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/32_Requirements_Traceability_Matrix.md`  
> Status: baseline plus actual P00/P01 task/check/evidence bindings (2026-10-10); integrated application qualification pending.

## 1. Purpose and authority

Connect the approved product requirements to their authoritative specifications, planned implementation phases, user journeys, verification procedures and eventual evidence. Agents and reviewers must be able to trace a requirement forward to its implementation and checks, and trace a change or test backward to the requirement it serves.

This document records baseline planned coverage and dated accepted foundation contributions. It does not certify an application, store integration, delivery route, native build, deployment or backup. It creates no code, tests, phase plans, task completion records or external effects.

| Source | Authority |
|---|---|
| [AGENTS.md](../AGENTS.md), [README.md](README.md) | Agent workflow, document index and authority |
| [01_Project_Overview.md](01_Project_Overview.md) | Objectives O01–O07 and product direction |
| [02_Features_and_Requirements.md](02_Features_and_Requirements.md) | Stable FR, NFR, BR, OPT, Q and AS identifiers and their complete wording |
| [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md) | UJ-001–UJ-026 and complete acceptance journeys |
| Documents 03–24 | Architecture, store access, domain, security, design and client specifications |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Exact persistence, transaction, scalar, endpoint and consumer contracts |
| [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) | Implementation and progress obligations |
| [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md) | Existing T28 verification case IDs, test layers, datasets and evidence policy |
| [29_Deployment_and_Environment_Standards.md](29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](30_Monitoring_Backup_and_Recovery.md) | Deployment, operational measurements, recovery and privacy reconciliation |
| [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md) | Inclusion, limited-pilot labels, release gates G31-01–G31-09 and roadmap |
| Planned `Implementation/` control and phase files | Actual tasks, progress, blockers, decisions, handoffs and evidence artifacts |

Requirement summaries below are navigation aids. They do not narrow the complete acceptance criteria in document 02 or override the exact contracts. Where a contract carries more detail than the summary, implement and verify that detail. Resolve material conflicts through the documented decision process rather than choosing the easier requirement.

The attached Saar files demonstrate documentation structure. Their task IDs, progress, technology decisions and tests do not establish Price Tracker coverage. Use this project's planned phase inventory, not the attached reference project's phases.

## 2. Scope, identifiers and initial state

### 2.1 Baseline inventory

| Inventory | Count | Initial disposition |
|---|---:|---|
| Functional requirements, FR | 63 | Included in v1.0 within document 31's declared coverage |
| Non-functional requirements, NFR | 15 | Included release obligations |
| Business rules, BR | 12 | Mandatory constraints on included implementation |
| Acceptance scenarios, AS | 15 | Required scenario coverage; live and operational cases have separate gates |
| User journeys, UJ | 26 | Included journeys on the release's supported clients and operator surfaces |
| Optional capabilities, OPT | 10 | Deferred; not part of the core implementation denominator |
| Decision/dependency records, Q | 10 | Policies may be specified while external verification or capacity decisions remain open |
| Release gates, G31 | 9 | Mandatory gate groups defined in document 31; none passed by this document |

FR + NFR + BR comprise **90 included normative entries**. AS, UJ and G31 organize acceptance; they are not extra feature requirements to add to that denominator. OPT and Q track future scope/dependencies and must not inflate completion.

Document 31 requires responsive React web, a signed React Native Android application, one shared Node.js backend, at least two independently validated stores covering an equivalent packaged-consumable variant, attributable history and personal Telegram capability. INR/public-context scope, restricted email/password registration, verified email/recovery and zero additional spending remain applicable.

Android 12+ is the initial project support target, subject to existing owner-device validation. iOS is conditional subsequent coverage. Amazon, Flipkart, Myntra and Nutrabay remain candidates until independently approved. A one-store or web-only pilot cannot pass full MVP acceptance.

### 2.2 How to read the matrices

- `D13 §7–9` means document 13, sections 7 through 9; use the README for the full filename. References identify primary anchors, not every applicable section.
- `P04` means the planned phase identified in Section 3. Phase references are planning allocations, not existing task IDs or executed work.
- `T28-*` IDs are the documented cases in document 28. A range such as `T28-AUTH-01–03` includes 01, 02 and 03. These are verification specifications, not claims that test files exist or have run.
- `D28 §14` means additional procedure coverage from that section where no individual T28 ID was assigned. Later tasks must bind it to actual test/procedure identifiers.
- `UJ-*` and `AS-*` refer to document 10 and documents 02/28 respectively. Journey coverage supplements focused checks; it does not replace negative, boundary or race tests.
- `G31-* (LIVE)` or `(OPS)` identifies a required external or operational gate. Deterministic tests alone cannot satisfy it.
- `TBD / none` in the task/evidence column means no real task ID or executed evidence has been bound. It is not a skipped check or a passing result.

At authoring, every included row started with **implementation NOT STARTED; verification NOT RUN; no evidence; no assigned task**. Current P00 feasibility contributions are bound in §13; integrated application requirements remain NOT STARTED/NOT RUN. Future agents must inspect actual code and control records before updating coverage. Current task acceptance is derived in PROGRESS; it does not establish a feature or release completion percentage.

### 2.3 Keep scope, work and evidence separate

| Dimension | Allowed record | Meaning |
|---|---|---|
| Applicability | Included / Deferred / Excluded | Determined by document 31, with a recorded decision for material changes |
| Implementation | NOT STARTED / IN PROGRESS / BLOCKED / DONE | Follows AGENTS.md and actual task records; DONE requires applicable acceptance evidence |
| Verification outcome | NOT RUN / PASS / FAIL / BLOCKED | Each required check has its own outcome; unexecuted checks are never PASS |
| Evidence | None, or dated artifact/reference | Must identify what ran, against which revision/environment and within which scope |

These are documentation states, not new runtime enums. An included feature can have passing unit tests and blocked live acceptance. Keep both results; do not flatten them into a success badge. A specified policy can have an unresolved resource dependency. Code existence and documentation completion are separate from release readiness.

## 3. Phase allocation and objective mapping

### 3.1 Planned phase keys

All filenames below are relative to `Documents/Implementation/`. This document does not create them.

| Key | Planned phase file | Primary responsibility |
|---|---|---|
| P00 | `Phase_00_Feasibility_and_Store_Access_Validation.md` | Source rights, mail/device/build/backup feasibility and existing-resource gates |
| P01 | `Phase_01_Foundation_and_Tooling.md` | Repository, shared contracts, configuration and service foundations |
| P02 | `Phase_02_Design_System_and_Shared_Components.md` | Accessible visual primitives and reusable states |
| P03 | `Phase_03_Authentication_and_App_Shell.md` | Account lifecycle, transports and owner isolation |
| P04 | `Phase_04_Product_Catalog_and_Store_Links.md` | Catalog, categories, identity and safe associations |
| P05 | `Phase_05_First_Store_Adapter_and_Price_Collection.md` | First approved source and attributed observations |
| P06 | `Phase_06_Scheduling_and_Collection_Reliability.md` | Durable collection, sharing, quotas, retries and restart |
| P07 | `Phase_07_Multiple_Stores_and_Price_Comparison.md` | Independently approved second source and equivalent comparison |
| P08 | `Phase_08_Price_History_Charts_and_Buying_Signals.md` | Bounded history and explainable calculations |
| P09 | `Phase_09_Alert_Rules_and_Telegram_Notifications.md` | Rules, episodes, private destinations and delivery |
| P10 | `Phase_10_Web_Dashboard_and_User_Settings.md` | Integrated responsive web flows and preferences |
| P11 | `Phase_11_React_Native_Mobile_App.md` | Native parity, signing, physical device and updates |
| P12 | `Phase_12_End_to_End_Testing_and_Hardening.md` | Integrated acceptance, security, performance and recovery verification |
| P13 | `Phase_13_Deployment_and_Release_Verification.md` | Authorized deployment, live release verification and operational handoff |

Security, tests and UI acceptance apply in each affected feature phase. P12 is integrated qualification, not permission to delay all testing. P10 integrates web flows already built with features. P00 checks native feasibility before P11 depends on it. P01 establishes shared foundations; it does not replace the contracts each later phase must implement.

### 3.2 Product objectives

| Objective | Requirement coverage | Principal release evidence |
|---|---|---|
| O01 — Personal catalog | FR-CAT-001–007; FR-LINK-001–006; FR-AUTH-006 | UJ-004, UJ-006–011, UJ-021; G31-02/03 |
| O02 — Useful comparison | FR-PRICE-001–006; FR-LINK-004; BR-001–003 | UJ-014; AS-002/003/014; G31-01/03 |
| O03 — Recorded history | FR-HIST-001–006; FR-COLLECT-005; BR-004/005 | UJ-015; AS-006/008; G31-03 |
| O04 — Relevant alerts | FR-ALERT-001–007; FR-NOTIFY-001–006; BR-008 | UJ-016–020; AS-004/005/007/014; G31-05 |
| O05 — Shared experience | FR-CLIENT-001–006; FR-AUTH-003/005/006; NFR-014 | UJ-022–024; AS-012; G31-06 |
| O06 — Budget compliance | NFR-001; FR-COLLECT-001/002/008; FR-OPS-004; BR-010 | Q-001–005; existing-resource inventory; G31-01/02/04/06/07/08 |
| O07 — Maintainable delivery | FR-OPS-001–004; NFR-011–015 | UJ-025/026; AS-015; task/evidence bindings; G31-07/08/09 |

Objective coverage is a navigation summary. The individual matrices below own the detailed requirement mappings.

## 4. Functional requirements matrix

All 63 rows are Included. Initial task/evidence bindings are pending and all verification is NOT RUN. Every user-facing included flow also requires web and Android coverage under D28 §14 and FR-CLIENT-001; listing an API check below never waives native parity.

### 4.1 Accounts and access — 7 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-AUTH-001 | Restricted email/password registration; validation and concurrent duplicate prevention; no private access before verification | D19 §2–8; D25 §5,7,8; D26 §4 | P00, P03, P11 | UJ-001; T28-AUTH-01–03; D28 §10 registration races; G31-02 (LIVE mail) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-AUTH-002 | Purpose-bound verification; expiry, reuse, supersession, resend and proof-attempt limits | D19 §6–8,17; D25 §6–8; D26 §4 | P00, P03, P11 | UJ-001; T28-AUTH-02/03/07; D28 §10; G31-02 (LIVE mail) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-AUTH-003 | Verified sign-in and logout; correct web/native transport; revoked sessions rejected | D19 §9,11,12,16; D20 §13; D26 §3,4 | P03, P11 | UJ-002; T28-AUTH-01/05/06; D28 §10.2/14 owner-switch/logout | TBD / none |
| FR-AUTH-004 | Non-enumerating recovery and password change; single-use proof and required session invalidation | D19 §14–17; D25 §6–8; D26 §4 | P03, P11 | UJ-003; T28-AUTH-02/03/07; D28 §10.4 sensitive actions; G31-02 (LIVE mail) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-AUTH-005 | Shared expiry/renewal policy; transport-specific recovery, rejected replay and safe failure state | D19 §10–13; D25 §6,7,20; D26 §3,4 | P03, P11 | UJ-002; T28-AUTH-04; T28-RENEW-01–06; D28 §10.2/10.3 | TBD / none |
| FR-AUTH-006 | Server-enforced ownership across all private API, jobs, history, receipts and destinations | D20 §5–7,13; D25 §19,20; D26 §3 | P03–P11, P12 | UJ-004; T28-OWN-01–03; AS-001/009; D28 §9/10 owner-switch races | TBD / none |
| FR-AUTH-007 | Authenticated deletion; transactional effect shutdown/revocation, bounded purge and safe shared facts/restore | D19 §18; D20 §19; D25 §17,22; D30 | P03, P06, P09, P11–P13 | UJ-005; D28 §10.4 deletion races; AS-009/015; G31-08 (OPS) | TBD / none |

### 4.2 Catalog and categories — 7 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-CAT-001 | Persist owner item and intended identity; incomplete/no-link state remains truthful across reopen | D13 §4–6; D25 §9; D26 §7 | P04, P10, P11 | UJ-006; T28-CAT-01; T28-OWN-01; D28 §14 reopen/create | TBD / none |
| FR-CAT-002 | Cosmetic edits preserve facts; identity changes fence old matching, calculations and alerts | D13 §14; D16 §15; D25 §9,20; D26 §5,7 | P04, P07–P09, P11 | UJ-008; T28-CAT-02; T28-API-03; T28-HIST-06; T28-SEND-02 | TBD / none |
| FR-CAT-003 | Private flat-category CRUD/assignment; removal uncategorizes without deleting items | D13 §13; D25 §9; D26 §7 | P04, P10, P11 | UJ-007; T28-CAT-04; T28-OWN-01; D28 §14 category forms | TBD / none |
| FR-CAT-004 | Owner-scoped search, combined filters, stable sorting/cursors; empty differs from no matches | D13 §13; D25 §21; D26 §7,10 | P04, P10, P11 | UJ-007; T28-OWN-01; T28-API-01/02; D28 §9/14 catalog pagination | TBD / none |
| FR-CAT-005 | Pause preserves history and suppresses owner effects; resume requires documented fresh assessment | D13 §15; D15 §4,16; D18 §7,12; D26 §7 | P04, P06, P09, P11 | UJ-018; T28-OWN-02; T28-JOB-09; T28-ALERT-06; T28-SEND-02 | TBD / none |
| FR-CAT-006 | Archive/restore/removal preserve shared dependencies; restore does not silently resume alerts | D13 §15; D20 §19; D25 §9,22; D26 §7 | P04, P06, P09, P11 | UJ-021; T28-OWN-02; T28-JOB-09; D28 §9/10 lifecycle; AS-009 | TBD / none |
| FR-CAT-007 | Duplicate candidates visible without auto-merging variants; repeated associations resolved safely | D13 §12; D25 §9,20; D26 §7 | P04, P11 | UJ-006; T28-CAT-03; D28 §9 duplicate warnings and concurrent attach | TBD / none |

### 4.3 Links and matching — 6 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-LINK-001 | Multiple owned associations; independent validation/outcomes; failed link does not discard saved item | D13 §10; D25 §9; D26 §7 | P04, P05, P11 | UJ-009; T28-OWN-01; T28-CAT-05/06; D28 §9/14 multi-link intake | TBD / none |
| FR-LINK-002 | Safe URL normalization preserves variant; schemes, hosts, DNS and redirects enforced before fetch | D14 §9–13; D20 §8–10; D26 §7 | P04, P05, P12 | UJ-009; T28-ADAPT-04; D28 §10.4 SSRF; AS-010 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-LINK-003 | Attributed supported metadata; missing facts remain unknown; metadata is not a current quote | D14 §5–8; D13 §6,10; D26 §7 | P05, P07, P11 | UJ-009; T28-ADAPT-01/02; D28 §11/14 unknown metadata | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-LINK-004 | Exact material attributes; uncertainty excluded; known contradiction cannot be reviewed into equivalence | D13 §5–9,16; D25 §9; D26 §7 | P04, P05, P07, P11 | UJ-008/010; T28-CAT-01/02; T28-DATA-04; AS-002 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-LINK-005 | Explain support/review/pause/failure states; safe unsupported bookmark causes no collection | D13 §8,10,18; D14 §8; D26 §6,7 | P04–P07, P10, P11 | UJ-009; T28-CAT-05; T28-ADAPT-03/05; AS-013 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-LINK-006 | Detach suppresses effects; replacement changes binding/history identity without relabeling earlier facts | D13 §14,15; D18 §10,12; D25 §9; D26 §7 | P04, P08, P09, P11 | UJ-011; T28-CAT-02; T28-HIST-06; T28-SEND-01; D28 §9 lifecycle | TBD / none |

### 4.4 Collection and scheduling — 8 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-COLLECT-001 | Only currently approved/enabled sources collect; disabled capability cannot be bypassed via API | D12; D14 §3,16,18; D26 §6 | P00, P05, P07, P13 | UJ-012; T28-CAT-05; T28-ADAPT-03/05; AS-013/014; G31-01 (LIVE) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-COLLECT-002 | Expose validated interval choices and effective limits; reject unsupported choices with reason | D15 §4,11,12; D26 §6,7; D31 §2,4.3 | P00, P04, P06, P11 | UJ-012; T28-JOB-03/08; D28 §12/16 cadence/load; G31-04 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-COLLECT-003 | Durable due work continues with clients closed; restart avoids lost demand or uncontrolled duplicates | D15 §2,5–10,16; D25 §11,17 | P06, P12 | UJ-012; T28-JOB-01/02/10; AS-011 | TBD / none |
| FR-COLLECT-004 | Deduplicate equivalent target/context work while separating material variant/location/context differences | D13 §11; D15 §4,7; D25 §10–12 | P05–P07, P12 | UJ-012; T28-JOB-01/09; T28-OWN-02; T28-DATA-04; AS-009 | TBD / none |
| FR-COLLECT-005 | Immutable valid observations separate from failed attempts; stock result differs from timeout; retries do not duplicate | D14 §7,8,14; D16 §9–12; D25 §13 | P05, P06, P08 | UJ-013; T28-DATA-01/02; T28-JOB-04/05; AS-006 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-COLLECT-006 | Bounded source retries/backoff/suspension; throttle respected; no blocking bypass or nested retry explosion | D14 §15; D15 §13,14; D25 §11,12 | P05, P06, P12 | UJ-013; T28-ADAPT-03; T28-JOB-06/07; D28 §12 | TBD / none |
| FR-COLLECT-007 | Distinguish acquisition time and latest attempt; schedule estimate does not freshen stale price | D16 §10–12; D15 §18; D26 §7,8 | P06, P10, P11 | UJ-013; T28-DATA-01/02; D28 §14 stale/failed UI; AS-006 | TBD / none |
| FR-COLLECT-008 | Global queue/concurrency bounds, durable leases and recoverable claims; visible backlog/exhaustion | D15 §7,9–12,17,18; D25 §11,12,17; D30 | P06, P12, P13 | UJ-012/026; T28-JOB-04–08/10; D28 §16; G31-04/07 | TBD / none |

### 4.5 Price display and comparison — 6 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-PRICE-001 | Show source, basis, currency, acquisition time, availability and conditional/unknown components | D16 §6–12,17; D26 §8; D23, D24 | P07, P10, P11 | UJ-014; T28-PRICE-01–03/06; T28-DATA-02; D28 §14; AS-003/006 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-PRICE-002 | Rank only matching/fresh/available/context-compatible prices; explain exclusions, ties and no eligible result | D13 §16; D16 §12,13; D26 §8 | P07, P10, P11 | UJ-014; T28-CAT-01/02; T28-DATA-02/04; T28-ALERT-02; AS-002/014 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-PRICE-003 | Separate ordinary and conditional price; unknown membership/coupon/bank eligibility cannot satisfy ordinary rule | D16 §6–8,13; D18 §5; D26 §8,9 | P05, P07, P09, P11 | UJ-014/016; T28-PRICE-06; T28-ADAPT-02; AS-003 | TBD / none |
| FR-PRICE-004 | Exact currency/money and units; different purchase packs are not silently optimized or converted | D13 §5–7; D16 §4,7; D25 §2,4; D26 §2 | P01, P05, P07, P11 | UJ-014; T28-PRICE-01–07; T28-CAT-01; T28-DATA-04 | TBD / none |
| FR-PRICE-005 | Open validated intended external listing without auth-secret exposure; no tracker checkout | D20 §8,12,13; D23, D24; D26 §8 | P07, P10, P11 | UJ-014; D28 §10/14 external URL actions, malicious links and privacy | TBD / none |
| FR-PRICE-006 | Web/native render the same server eligibility, values and reasons for the same scope | D07; D16 §17; D23, D24; D26 §8,11 | P07, P10, P11 | UJ-014/023; D28 §14 cross-client comparison and formatting; AS-012 | TBD / none |

### 4.6 History and buying signals — 6 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-HIST-001 | Attributable item/listing series in selected range; no fabricated pre-collection data | D17 §3–5,12,13; D25 §13,21; D26 §8 | P08, P10, P11 | UJ-015; T28-API-04; T28-HIST-05/06; D28 §14 chart/data alternatives | TBD / none |
| FR-HIST-002 | Distinct empty/limited/gapped states; no misleading interpolation through unsupported intervals | D17 §6,7,12,15; D26 §8 | P08, P10, P11 | UJ-015; T28-HIST-01/04/05; D28 §14; AS-008 | TBD / none |
| FR-HIST-003 | Period/basis explicit; minima/maxima/baseline match independently calculated examples | D17 §8,9,11,17; D26 §8 | P08, P11 | UJ-015; T28-HIST-01–03/07; D28 §8 arithmetic | TBD / none |
| FR-HIST-004 | Current below-usual state follows formula and every readiness gate; insufficient data gives no guessed advice | D17 §7,10,15; D26 §8 | P08, P09, P11 | UJ-015/017; T28-HIST-04; T28-PRICE-05; AS-008 | TBD / none |
| FR-HIST-005 | Versioned reproducible evidence and exact duration weighting; frequent polling cannot bias usual price | D17 §6–8,16; D25 §16; D26 §8 | P08, P09 | UJ-015/017; T28-HIST-01–04/06; D28 §8 replay/evidence | TBD / none |
| FR-HIST-006 | Corrections/rights/retention retain historical meaning; incompatible segments excluded; no all-time claim | D16 §15; D17 §14,16; D25 §22; D30 | P08, P12, P13 | UJ-015/026; T28-ADAPT-05; T28-HIST-06/07; D28 §8/16 retention | TBD / none |

### 4.7 Personal alert rules — 7 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-ALERT-001 | Owned target-rule create/edit/disable/remove; fixed amount/currency/basis/scope; inclusive threshold | D18 §3–5,7; D25 §14; D26 §9 | P09–P11 | UJ-016; T28-PRICE-04; T28-ALERT-01/06; T28-API-03; AS-004 | TBD / none |
| FR-ALERT-002 | Below-usual rule uses prescribed baseline/formula; waits visibly when historical eligibility absent | D17 §7,10; D18 §3–5; D26 §9 | P08–P11 | UJ-017; T28-PRICE-05; T28-HIST-04; T28-ALERT-01; AS-008 | TBD / none |
| FR-ALERT-003 | Only qualified evidence triggers; event names observation and immutable rule version | D16 §16; D18 §4,5,8; D25 §14,16 | P09, P12 | UJ-010/016; T28-DATA-02/04; T28-ALERT-01/04; T28-SEND-02 | TBD / none |
| FR-ALERT-004 | Episode, crossing, cooldown, edits/resume and retries yield bounded nonduplicate logical alerts | D18 §6–8; D25 §14,16,20 | P09, P12 | UJ-016/020; T28-ALERT-03–06; T28-JOB-05/07; AS-005 | TBD / none |
| FR-ALERT-005 | Product/global pause preserves catalog; current cancellation enforced before authorization boundary | D18 §7,12,18; D25 §20; D26 §6,9 | P09–P11 | UJ-018/020; T28-ALERT-06; T28-SEND-01/02; D28 §13 dispatch races; AS-007 | TBD / none |
| FR-ALERT-006 | Timezone/overnight/DST quiet windows; expiry and revalidation at release; no indefinite stale backlog | D18 §9,10,12; D25 §5,16; D26 §6 | P09–P11 | UJ-018; T28-ALERT-08; T28-SEND-05; AS-007 | TBD / none |
| FR-ALERT-007 | Owner activity explains trigger and pending/suppressed/accepted/failed outcomes without private leakage | D18 §11,18; D25 §16; D26 §9 | P09–P11 | UJ-020; T28-OWN-01; T28-ALERT-07; T28-SEND-03; D28 §14 activity UI | TBD / none |

### 4.8 Telegram and delivery — 6 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-NOTIFY-001 | Single-use ownership-proving private-chat linking; invalid claim/duplicate updates/relink handled | D18 §13,14; D25 §15; D26 §9 | P00, P09, P11, P13 | UJ-019; T28-TG-01/02; T28-OWN-01; G31-05 (LIVE) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-NOTIFY-002 | Connection status, deliberate bounded test, disconnect and actionable blocked/unreachable state | D18 §13,17,18; D26 §9 | P09–P11 | UJ-019; T28-TG-02–04; T28-SEND-01; D28 §14 connection controls | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-NOTIFY-003 | Escaped bounded message identifies variant/store/amount/time/reason/conditions and safe destination | D18 §16; D20 §11,12; D26 §9 | P09, P13 | UJ-020; D28 §13 composition/injection; AS-014; G31-05 (LIVE price alert) | TBD / none |
| FR-NOTIFY-004 | Durable logical delivery and bounded attempts; distinct transient/permanent/uncertain outcomes | D18 §11,12,15; D25 §16,17,20 | P09, P12, P13 | UJ-020; T28-SEND-03/04; T28-JOB-05/07; AS-005/014 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-NOTIFY-005 | Current rule/item/account/rights/destination/version/expiry rechecked; no stale or rerouted bargain | D18 §10,12; D20 §7; D25 §20 | P09, P12 | UJ-020; T28-SEND-01/02/05; D28 §10.4 deletion race; AS-007 | TBD / none |
| FR-NOTIFY-006 | Delivery outage preserves catalog/facts and independent healthy account/collection functions | D09; D18 §19; D30 | P09, P12, P13 | UJ-020/026; T28-SEND-03; D28 §13/16 outage isolation and recovery | TBD / none |

### 4.9 Clients and settings — 6 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-CLIENT-001 | Included-flow parity on web and installed native Android; screen/journey coverage explicit | D23, D24; D26 §11; D31 §2,4.6 | P03–P11, P12 | UJ-022; D28 §14.2/14.3 all included user journeys; G31-06 (device) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-CLIENT-002 | Owner dashboard summarizes real catalog/actionable states with truthful empty/stale/paused/delivery views | D23, D24; D26 §7–9 | P10, P11 | UJ-022; T28-OWN-01; D28 §14.1/14.2/14.3 dashboard state fixtures | TBD / none |
| FR-CLIENT-003 | Backend-authoritative cross-client refresh; stale edits reject safely with reviewable conflict | D07; D25 §20; D26 §5,11 | P04, P09–P12 | UJ-008/023; T28-API-03; D28 §14 late-response/query/conflict; AS-012 | TBD / none |
| FR-CLIENT-004 | Failed/unknown writes and cached reads retain truthful outcome, input and freshness; no unsafe replay | D07; D26 §5,11; D23, D24 | P03–P11, P12 | UJ-023; T28-API-03; T28-RENEW-05/06; D28 §14.1 network/lost-response | [P02 presentation contribution](Implementation/Evidence/P02/P02-S03-T007_Web_Component_Handoff.md); full integrated acceptance pending |
| FR-CLIENT-005 | Owned timezone/notification preferences persist and control backend behavior consistently | D18 §9,18; D25 §5; D26 §6 | P09–P11 | UJ-018/023; T28-ALERT-08; T28-API-03; AS-012 | TBD / none |
| FR-CLIENT-006 | Loading/empty/success/validation/error states usable with keyboard, assistive tech, scaling and small screens | D08, D21, D22, D23, D24 | P02–P12 | UJ-024; D28 §14.1/14.4 accessibility and actual matrix; G31-06 | [P02 web contribution](Implementation/Evidence/P02/P02-S03-T006_Web_State_Coverage.md); native/full-browser/manual and feature acceptance pending |

### 4.10 Operator capabilities — 4 requirements

| ID | Acceptance obligation | Primary specification anchors | Planned phases | Journey and planned checks | Task / evidence |
|---|---|---|---|---|---|
| FR-OPS-001 | Restricted source enable/pause/disable preserves catalogs; no blind missed-job/alert replay | D12; D15 §16,17; D18 §19; D30 | P05–P07, P09, P13 | UJ-025; T28-ADAPT-03/05; T28-JOB-02/08; G31-01 | TBD / none |
| FR-OPS-002 | Bounded logs/metrics diagnose work without credentials, OTPs, tokens or unnecessary private messages | D20 §17; D15 §18; D18 §19; D30 | P06, P09, P12, P13 | UJ-025; D28 §10/16 diagnostic redaction and metrics; G31-08 (OPS) | TBD / none |
| FR-OPS-003 | Guarded deploy/migrate/rollback/restore; no production reset or external effects in rehearsal | D29; D30; D25 §23; D26 §12 | P01, P12, P13 | UJ-026; D28 §16.3/17; AS-015; G31-07/08 (OPS) | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |
| FR-OPS-004 | Frozen admission and retention limits; correct cleanup/references and visible capacity effects | D15 §12,17; D25 §21,22; D30; D31 §5.2 | P06, P08, P12, P13 | UJ-025; T28-JOB-08; T28-CAT-06; D28 §16 workload/retention; G31-08/09 | [P00 contribution](#13-phase-00-execution-bindings-2026-10-08); integrated acceptance pending |

## 5. Non-functional requirements matrix

Authoring baseline: all15 entries were Included with task bindings TBD and implementation/verification unexecuted. Subsequent executed P00/P01/P02 contributions are bound below; no complete requirement is accepted from a narrower contribution. These checks cut across feature rows and are not a final-phase substitute for secure/precise implementation.

| ID | Required quality outcome | Primary specifications | Planned phases | Planned verification and gate |
|---|---|---|---|---|
| NFR-001 | No required new spending for runtime, build, delivery, distribution or recovery; no trial dependency | D11; D24; D29; D30; D31 §6 | P00, P01, P11, P13 | UJ-026; existing-resource/cost inventory and failure modes; G31-01/02/06/07/08 |
| NFR-002 | Every private operation server-authorized, including nested identifiers and background effects | D20 §5–7; D25 §19,20; D26 §3 | P03–P12 | T28-OWN-01–03; AS-001/009; owner-switch/dispatch negative tests |
| NFR-003 | Actual outbound connection/redirect cannot reach private/prohibited targets; bounded resource use | D14 §9–13; D20 §8–10 | P04, P05, P12 | T28-ADAPT-04; D28 §10.4; AS-010; fake resolver/run-owned network |
| NFR-004 | Protected credentials/data in transit, persistence, logs and client caches; deletion/keys safe | D19; D20 §12–19; D25 §18,22; D29 | P03–P13 | T28-AUTH-05–07; T28-RENEW-05/06; D28 §10; AS-015 reconciliation |
| NFR-005 | Durable retries/restarts do not multiply observations or logical alerts | D15; D18; D25 §11,12,16,17,20 | P06, P09, P12 | T28-JOB-01–10; T28-ALERT-03; T28-SEND-03/04; AS-005/011 |
| NFR-006 | Exact deterministic money, time weighting, eligibility and formulas across clients | D13; D16; D17; D25 §2,4,16; D26 §2,8 | P01, P05, P07–P12 | T28-PRICE-01–07; T28-HIST-01–07; T28-DATA-04; independent expected values |
| NFR-007 | Measured freshness and visible delay/failure under approved cadence/load | D15; D16 §10–12; D30 | P06, P10–P13 | T28-DATA-01/02; D28 §16 workload; AS-006; G31-04 |
| NFR-008 | API/web/native meet frozen workload-based latency/resource budgets | D07; D23; D24; D28 §16; D30 | P00, P10–P13 | Measured API percentiles, client/database/queue resources and dataset; G31-06/07/09 |
| NFR-009 | Declared clients are accessible/responsive on tested browser/device coverage | D08; D21–24 | P02–P12 | UJ-024; D28 §14.4 keyboard, focus, labels, contrast, scaling and real device checks |
| NFR-010 | Usable independent backup and safe restoration meet bounded RPO/RTO targets | D29; D30; D31 §5.3 | P00, P12, P13 | AS-015; D28 §16.3; isolated OPS rehearsal and reconciliation; G31-08 |
| NFR-011 | Store extraction isolated from business logic/persistence/transport; deterministic fixtures per source | D09; D14 §2–8,17; D27 | P01, P05, P07, P12 | T28-ADAPT-01–05; D28 §4/7.3/11; no routine live network |
| NFR-012 | Separated environments/secrets and guarded effects prevent accidental real calls/destructive tests | D20; D27; D28 §5; D29 | P01–P13 | Target identity/DB isolation/effect guards; AS-015; D28 §5/17 |
| NFR-013 | Meaningful bounded metrics expose work, failures, observation age, delivery and storage growth | D30; D15 §18; D18 §19 | P06, P09, P12, P13 | UJ-025; D28 §16; diagnostic redaction, metric denominators and degraded-state checks |
| NFR-014 | Compatible API/schema/migrations and installed mobile versions survive supported releases | D24; D25 §23; D26 §12; D27–29 | P01, P03–P13 | T28-API-01/02; D28 §9/14/16; migration/rollback and signed Android upgrade |
| NFR-015 | Accepted requirements link to real tasks, checks and evidence; progress agrees | D27; D28 §19; this document; implementation records | P00–P13 | Bidirectional audit in Sections 10–12; G31-09; no placeholder interpreted as evidence |

NFR-008 is not passed by copying workload numbers into a document. NFR-010 is not passed by a checksum alone. NFR-001 is not passed by choosing an open-source library while required build, delivery or independent storage remains unavailable.

## 6. Business rules matrix

All 12 business rules are Included. They are constraints to bind to the same real tasks/checks as affected FR/NFR rows. Initial task/evidence bindings are TBD/none and every rule remains unverified.

| ID | Invariant | Affected requirement anchors | Specifications | Planned verification |
|---|---|---|---|---|
| BR-001 | Compare only exact variants and compatible currency/context/availability/freshness | FR-LINK-004; FR-PRICE-002; FR-ALERT-003 | D13 §7–9,16; D16 §9–13; D18 §5 | T28-CAT-01/02; T28-DATA-02/04; AS-002 |
| BR-002 | Distinguish price roles/components; unknown is not zero or known eligibility | FR-PRICE-001/003/004; FR-ALERT-003 | D16 §4–8; D26 §8 | T28-PRICE-01–03/06/07; AS-003 |
| BR-003 | Lowest means lowest among eligible tracked listings on one basis; ties remain ties | FR-PRICE-002/006; FR-ALERT-003 | D16 §13; D18 §4; D26 §8 | T28-DATA-04; T28-ALERT-02; D28 §14 tied/no-candidate presentation |
| BR-004 | Historical claims name period/basis; no complete-market or future-price guarantee | FR-HIST-003–006; FR-PRICE-001 | D17 §7–10,15; D31 §2.2 | T28-HIST-04/07; D28 §14 explanations; AS-008 |
| BR-005 | Attributable valid observation; failure/missing value never becomes zero price | FR-COLLECT-005/007; FR-HIST-001 | D14 §7,8; D16 §10–12; D25 §13 | T28-DATA-01/02; T28-PRICE-07; AS-006 |
| BR-006 | Shared public facts never expose private subscriptions, settings or destinations | FR-AUTH-006; FR-COLLECT-004; NFR-002 | D20 §5,6; D25 §19 | T28-OWN-01–03; AS-001/009 |
| BR-007 | Backend collection/evaluation independent of clients; one owner pause cannot cancel another | FR-CAT-005; FR-COLLECT-003/004 | D15 §2,4,16; D18 §8 | T28-JOB-09/10; AS-009/011 |
| BR-008 | Current valid rule/evidence at generation and current owner/destination/expiry at dispatch | FR-ALERT-003/005; FR-NOTIFY-005 | D18 §8,10,12; D25 §20 | T28-SEND-01/02/05; D28 §13 races; AS-007 |
| BR-009 | Removal/deletion preserves other owners' permitted dependencies and respects retention | FR-AUTH-007; FR-CAT-006; FR-LINK-006 | D20 §19; D25 §22; D30 | T28-OWN-02; T28-JOB-09; D28 §10.4; AS-009/015 |
| BR-010 | Only permitted access; visible degradation; no bypass or required paid fallback | FR-COLLECT-001/006; FR-OPS-001; NFR-001 | D11; D12; D14 §8,18 | T28-ADAPT-03/05; AS-013/014; G31-01 |
| BR-011 | Synthetic/manual/imported facts retain provenance; never claim live automation | FR-COLLECT-001/005; FR-HIST-001; NFR-012 | D14 §17; D28 §5,7,17; D31 §7 | Fixture/live separation; T28-DATA-01; AS-013/014; manual/import scope deferred |
| BR-012 | Inform purchases without checkout/payment execution or savings promise | FR-PRICE-005; NFR-001; O02 | D01; D23; D24; D31 §2.2,7 | UJ-014; external-link behavior and UI/content review; no checkout API/workflow |

## 7. User journeys and acceptance scenarios

### 7.1 Journey index and reverse requirement links

User journeys below retain document 10's identifiers. User-facing journeys require both supported clients; UJ-025/026 use authorized operator procedures. Isolated acceptance may use synthetic data where permitted, but cannot replace their applicable live/device/operational gates.

| Journey | Primary requirement links | Planned phases |
|---|---|---|
| UJ-001 — Register and verify | FR-AUTH-001/002 | P03, P11 |
| UJ-002 — Sign in, renew and sign out | FR-AUTH-003/005 | P03, P11 |
| UJ-003 — Recovery/password change | FR-AUTH-004 | P03, P11 |
| UJ-004 — Private workspace | FR-AUTH-006; NFR-002/004 | P03–P12 |
| UJ-005 — Account deletion | FR-AUTH-007; BR-009 | P03, P09, P11–P13 |
| UJ-006 — Save item/duplicates | FR-CAT-001/007 | P04, P11 |
| UJ-007 — Organize/find | FR-CAT-003/004 | P04, P10, P11 |
| UJ-008 — Edit identity safely | FR-CAT-002; FR-LINK-004; FR-CLIENT-003 | P04, P07–P09, P11 |
| UJ-009 — Attach links/support | FR-LINK-001/002/003/005; NFR-003 | P04, P05, P07, P11 |
| UJ-010 — Review variants | FR-LINK-004; FR-ALERT-003; BR-001 | P04, P07, P11 |
| UJ-011 — Detach/replace | FR-LINK-006; BR-009 | P04, P08, P09, P11 |
| UJ-012 — Closed-client scheduling | FR-COLLECT-001/002/003/004/008; BR-007 | P05–P07, P12 |
| UJ-013 — Failed checks/freshness | FR-COLLECT-005/006/007; BR-005/010; NFR-007 | P05, P06, P10, P11 |
| UJ-014 — Compare/open source | FR-PRICE-001–006; BR-001–004 | P07, P10, P11 |
| UJ-015 — History/signals | FR-HIST-001–006 | P08, P10, P11 |
| UJ-016 — Target rule | FR-ALERT-001/003/004 | P09, P11 |
| UJ-017 — Below-usual rule | FR-ALERT-002; FR-HIST-004/005 | P08, P09, P11 |
| UJ-018 — Pause/quiet hours | FR-CAT-005; FR-ALERT-005/006; FR-CLIENT-005 | P06, P09–P11 |
| UJ-019 — Telegram connection/test | FR-NOTIFY-001/002 | P09, P11, P13 |
| UJ-020 — Receive/inspect alerts | FR-NOTIFY-003–006; FR-ALERT-007 | P09–P13 |
| UJ-021 — Archive/restore/remove | FR-CAT-006; BR-009 | P04, P06, P09, P11 |
| UJ-022 — Both-client dashboard/flows | FR-CLIENT-001/002 | P10, P11 |
| UJ-023 — Synchronization/network loss | FR-CLIENT-003/004/005 | P03–P12 |
| UJ-024 — Accessible interactions | FR-CLIENT-006; NFR-009 | P02–P12 |
| UJ-025 — Integration operations | FR-OPS-001/002/004; NFR-011/013 | P05–P09, P13 |
| UJ-026 — Deploy/restore/qualify | FR-OPS-003; NFR-001/005/008/010/012/014/015 | P00, P01, P12, P13 |

### 7.2 Acceptance scenario matrix

All 15 scenarios start NOT RUN with no task/evidence binding. The T28 checks below reproduce the planning associations in document 28 §15, with supplemental journey/release links. Passing one check does not pass every step of the scenario.

| ID | Required outcome | Journeys | Planned checks/procedure | Evidence class |
|---|---|---|---|---|
| AS-001 | Two private workspaces and tampered-ID rejection | UJ-004/006 | T28-OWN-01/03; owner-switch journeys | Deterministic API/database/client |
| AS-002 | Exact variant; size/flavor/pack contradiction excluded | UJ-008/010/014/016 | T28-CAT-01/02; identity binding | Unit and real integration |
| AS-003 | Unknown shipping remains unknown; honest listed/payable comparison | UJ-014 | T28-PRICE-01–03; honest UI | Unit/API/components |
| AS-004 | Target boundary: eligible values at or below target qualify | UJ-016 | T28-PRICE-04; T28-ALERT-01 | Unit and real integration |
| AS-005 | Retry/repeat produces one logical alert; uncertain delivery explicit | UJ-016/020/026 | T28-JOB-05/07; T28-ALERT-03; T28-SEND-03 | Fault/restart integration |
| AS-006 | Failed refresh preserves acquisition time and cannot freshen old quote | UJ-013/023 | T28-DATA-01/02; UI freshness | Integration/client |
| AS-007 | Quiet-hours/cancellation/destination changes suppress invalid unsent work | UJ-018/020 | T28-ALERT-06/08; T28-SEND-01/02/05 | Controlled dispatch races |
| AS-008 | Insufficient history makes below-usual advice unavailable | UJ-015/017 | T28-HIST-01/04; UI state | Unit/API/components |
| AS-009 | One owner's archive does not stop or reveal another's shared demand | UJ-004/011/012/021 | T28-OWN-02; T28-JOB-09 | Shared-target integration |
| AS-010 | Dangerous URL/DNS/redirect blocked before connection | UJ-009 | D28 §10.4; T28-ADAPT-04 | Isolated resolver/network |
| AS-011 | Due backend work/delivery survives closed clients and worker restart | UJ-012/026 | T28-JOB-10; D28 §12/13 | Isolated durable runtime |
| AS-012 | Web commit appears on native refresh; stale edit follows conflict contract | UJ-008/023 | T28-API-03; D28 §14 | Cross-client; physical native qualification also required |
| AS-013 | Unsupported bookmark has no invented quote or automated fetch | UJ-009/025 | T28-CAT-05; T28-ADAPT-03/05 | API/transport ledger and UI |
| AS-014 | Two permitted live stores, equivalent comparison and qualifying Telegram alert received | UJ-012/014/019/020 | D28 §17; G31-01/05 | LIVE; fixtures/test-connection messages insufficient |
| AS-015 | Usable independent backup restores isolated core data safely with measured objectives | UJ-005/026 | D28 §16.3; D29/D30 procedures; G31-08 | OPS; effects disabled and security reconciliation verified |

Synthetic examples such as INR 1,799/1,800/1,801 are test cases, not actual store prices. The below-usual formula can pass deterministic verification while genuine real history still reports insufficient coverage. AS-014 may use a legitimately qualifying authorized target rule; it must not manufacture a market price or claim a fake historical discount.

## 8. Decisions, external dependencies and deferred scope

### 8.1 Q records and release dependencies

“Policy specified” describes a normative decision; it is not evidence that code, provider limits or existing resources satisfy it. Initial live/device/load/operational verification is unexecuted. Carry unresolved dependencies into the planned blocker and decision logs rather than treating this table as their resolution.

| ID | Decision and evidence still required | Owner specifications | Affected coverage | Release gates |
|---|---|---|---|---|
| Q-001 | Independently approved stores, route/context/profile/rights coverage and current live evidence; no source support claim yet | D11, D12, D14 | FR-LINK; FR-COLLECT-001; FR-PRICE-002; AS-014 | G31-01 |
| Q-002 | Restricted registration/OTP policy specified; actual existing mail route and full lifecycle/security verification pending | D19, D20, D26, D31 | FR-AUTH; native/web auth journeys | G31-02 |
| Q-003 | Documented schedule/retry/freshness limits implemented and measured against approved store cadence | D15, D16, D30 | FR-COLLECT; NFR-005/007; AS-006/011 | G31-04 |
| Q-004 | Actual browser/Android hardware/build/signing/update matrix and support-floor validation; iOS remains conditional | D23, D24, D31 | FR-CLIENT; FR-AUTH-003/005; NFR-009/014 | G31-06 |
| Q-005 | Existing host resources, storage/headroom, delivery limits and suitable independent backup destination | D03, D11, D29, D30 | NFR-001/008/010; FR-COLLECT-008; FR-OPS | G31-04/07/08 |
| Q-006 | Exact matching, normalization, eligibility/history/formula contracts specified; implementation and evidence pending | D13, D16, D17, D25 | FR-PRICE/HIST; FR-LINK-004; FR-ALERT-001–003 | G31-03 |
| Q-007 | Linking/episode/quiet/expiry/uncertainty policies specified; current provider and actual delivery validation pending | D18, D20, D26 | FR-ALERT/NOTIFY; AS-005/007/014 | G31-05 |
| Q-008 | Retention/deletion/shared-data/backup policies specified; cleanup and restore reconciliation unverified | D20, D25, D30 | FR-AUTH-007; FR-CAT-006; FR-HIST-006; FR-OPS-004 | G31-02/08 |
| Q-009 | Workload/resource budgets and compatibility/refresh/recovery policies require measured target/device results | D07, D23–26, D28–30 | NFR-007–010/014; FR-CLIENT-003/004; FR-OPS-003 | G31-04/06/07/08 |
| Q-010 | Release scope selected in D31; deployment-specific account/catalog admission limits and complete evidence bindings pending | D31; master plan; this document | All release acceptance; FR-OPS-004; NFR-015 | G31-09 |

The document 28 reference workload is a measurement definition, not a production admission guarantee. Missing numeric admission/budget decisions block their acceptance claim. Do not infer them from fixtures, manufacture defaults or silently change domain limits.

### 8.2 Optional requirements disposition

All optional capabilities remain Deferred under document 31 §7–8, with no current MVP task or acceptance obligation. Keep them out of core progress totals. Inclusion later requires detailed new requirements, feasibility, contracts, tasks and evidence; preserve these parent IDs.

| ID | Deferred capability | Future prerequisites and specification impact |
|---|---|---|
| OPT-001 | Equivalent-listing discovery | Permitted search route, measured exact matching, user review; D12–14, D23–26 |
| OPT-002 | Google sign-in | Provider conditions, identity linking/collision/recovery; D19, D20, D25, D26 |
| OPT-003 | Phone OTP sign-in | Validated no-additional-cost delivery and abuse controls; D11, D19, D20, D25, D26 |
| OPT-004 | Email price alerts | Alert-volume delivery/consent/preferences/outcomes independently validated; D18, D25, D26 |
| OPT-005 | SMS/WhatsApp price alerts | Current eligibility/cost/limits, ownership and privacy verified; D11, D18, D20, D25, D26 |
| OPT-006 | Web/native push | Platform permission/lifecycle/destination/uncertainty specification; D18, D23–26 |
| OPT-007 | Manual observations/history imports | Rights, provenance, correction and analytical eligibility; D12, D16, D17, D25, D26 |
| OPT-008 | Share-sheet intake/browser extension | Independent subset scope, safe capture/URL/privacy/distribution; D20, D23–26 |
| OPT-009 | Purchase logs/reminders/budget reports | New journeys, data, consent and reminder policy; D10, D18, D25, D26 |
| OPT-010 | Offline writes/extra markets/forecasting | Separate subset contracts for conflicts, monetary/context semantics or evaluated prediction evidence; D07, D16, D17, D23–26 |

Authentication email is included even though email price alerts are deferred. History/below-usual signals are included even though predictive forecasting is deferred. Cached reads do not include offline writes. A share-sheet task does not complete the browser-extension subset of OPT-008.

Durable iOS distribution, additional live profile coverage and optional platform conveniences also remain outside initial release coverage as stated in document 31. No unsupported platform or optional feature is counted as missing mandatory work. Conversely, a blocked Android native release cannot be relabeled optional without a material scope decision and a truthful limited-release label.

## 9. Release gate matrix

The nine G31 groups remain NOT RUN, with no task/evidence bindings. They aggregate obligations rather than replace individual FR/NFR/BR verification.

| Gate | Mandatory coverage | Required evidence | Planned phases |
|---|---|---|---|
| G31-01 — Store rights/coverage | Q-001; FR-LINK; FR-COLLECT-001; BR-010/011; AS-002/013/014 | Two independently permitted sources and actual same-variant/context collection/comparison; source-specific limitations | P00, P05, P07, P13 |
| G31-02 — Account lifecycle | Q-002/008; FR-AUTH; NFR-002/004 | Actual verification/recovery mail route, restricted lifecycle, two-owner isolation, revocation/deletion checks | P00, P03, P11, P12 |
| G31-03 — Price/domain correctness | Q-006; FR-PRICE/HIST; FR-LINK-004; NFR-006; BR-001–005 | Independent deterministic arithmetic/matching/weighted-history evidence, contracts and honest client states | P04, P05, P07, P08, P11, P12 |
| G31-04 — Durable scheduling | Q-003/005; FR-COLLECT; NFR-005/007 | Real queue/database sharing, crash recovery, bounded retries, effective cadence and actual load/freshness | P06, P12, P13 |
| G31-05 — Alerts/live channel | Q-007; FR-ALERT/NOTIFY; BR-008; AS-014 | Episode/race/expiry tests plus verified private destination and receipt of actual qualifying price alert | P09, P11–P13 |
| G31-06 — Web/Android | Q-004/009; FR-CLIENT; NFR-008/009/014 | Actual supported browser matrix; signed Android install, primary physical device, update/parity/accessibility/performance | P02–P12 |
| G31-07 — Secure deployment | Q-005/009; FR-OPS-003; NFR-001–005/012/014 | Existing target resources, TLS/roles/secrets, effect isolation, guarded migrations/probes and compatible rollback | P01, P12, P13 |
| G31-08 — Operations/recovery | Q-005/008/009; FR-OPS; NFR-010/013; AS-015 | Retention/admission/metrics, independent encrypted usable backup, isolated reconciled restore and measured bounded objectives | P00, P06, P09, P12, P13 |
| G31-09 — Scope/evidence | Q-010; NFR-015; all included obligations | Frozen admission/workload limits; complete real task/check/evidence links; no unresolved mandatory gate | P00–P13 |

For G31-08, retain document 30/document 31's recovery boundaries. The initial ordinary-data RPO target is at most 24 hours; core RTO is at most four hours when usable backup/keys, recovery resources and complete security reconciliation evidence exist. No unconditional whole-host-loss recovery, zero ordinary-data loss, automatic failover or point-in-time recovery is claimed.

An unknown uncopied security-journal tail keeps affected private access/effects quarantined after total-host loss. Recovery must not revive deleted owners, revoked sessions, prohibited sources, obsolete destinations or accepted/uncertain deliveries. A same-disk backup does not close independent-storage readiness. Missing existing backup resources leave the gate BLOCKED; do not waive it or buy a service automatically.

Historical cold start is a legitimate supported state. G31-03 requires implemented and verified readiness/formula behavior, not fabricated real history. A live below-usual claim still requires genuine sufficient coverage. A Telegram connection test closes only its connection-test obligation and cannot close AS-014/G31-05's qualifying price-alert receipt.

## 10. Task, test and evidence binding contract

### 10.1 Binding real work

When the implementation plans are separately authored, replace TBD with actual task IDs such as `P04-S01-T001` only after that task exists in its assigned phase file. Do not allocate apparently real tasks in this matrix ahead of the phase plan.

Each requirement binding must ultimately record:

| Field | Required content |
|---|---|
| Requirement and applicability | Stable ID; Included/Deferred/Excluded; scope decision reference where changed |
| Contract anchors | Authoritative document sections and versions governing the work |
| Task bindings | Actual one-or-more phase/sprint/task IDs; task owner where assigned; dependency/blocker references |
| Implementation locations | Actual source modules and contract/migration files after inspecting code; no guessed paths presented as existing |
| Verification bindings | Existing T28 case or named D28 procedure, actual test file/case or live/device/operator procedure, expected assertion and required environment |
| Outcomes | Per-check NOT RUN/PASS/FAIL/BLOCKED; implementation state consistent with tasks; reason for failure/blocker |
| Evidence references | Dated artifact paths, build/revision/environment, relevant output and scope/limitations |
| Change record | Decision/change identifier, affected scope/contracts/tests and date when materially changed |

One requirement may bind to several tasks and tests, especially backend/web/native/live work. One task/test may serve several requirements when its assertions demonstrate each one. Listing one broad test suite against many IDs without checking the actual assertions is insufficient.

Cross-cutting schema validation, owner authorization, sensitive-operation grants, mutation revisions, idempotency/outcome recovery, key handling and transaction fences must be assigned wherever the exact contracts require them. The summary FR row does not waive fields or races in D25/D26. Add detailed verification bindings beneath the parent requirement rather than inventing a parallel requirement meaning.

### 10.2 Evidence record

Store execution evidence under the planned `Documents/Implementation/Evidence/` directory when implementation begins. A proposed naming convention is `P04-S01-T001_<check>_<UTC-date>.md`; the protocol/master plan can refine it. The path is a planned convention, not an existing artifact.

An evidence record must identify:

1. Requirement IDs, actual task IDs, T28 IDs/journey/scenario/gate references and owning contract versions.
2. Application revision/build, relevant schema/configuration version, target identity and environment class; native model/OS/build and browser version where relevant.
3. Exact command or procedure, prerequisite resources/authorization, dataset, controlled time/fault conditions and independently expected outcomes.
4. Actual results and assertions, exit status where applicable, timestamps and redacted supporting output/screenshots/measurements.
5. Failure/dependency details, scope not covered, resource/provider conditions and follow-up task/blocker.
6. Operator/agent identity where appropriate, without exposing credentials or private customer data.

Do not include SMTP/bot secrets, OTPs, session tokens, private chat identifiers, unredacted private message payloads or retailer credentials in repository evidence. Record safe linkage/reference values according to D20/D28. Keep source retention/rights applicable to fixtures and diagnostics.

For LIVE evidence, record actual source URL/context, method/approval, identity, observed value/time, eligibility and rule/event/delivery references plus authorized receipt confirmation. Provider acceptance alone is not proof of recipient receipt or read. Existing evidence can be reused only if its revision, contract, environment and provider/resource scope remain applicable.

### 10.3 Coverage and completion

Report these separately:

- **Planned mapping coverage:** included requirements with specification/phase/check mappings divided by included requirement count. This document supplies a planning map; it does not supply executed coverage.
- **Task binding coverage:** included requirements with actual assigned task references divided by included count. Initial bindings are absent; do not report planned phase names as task coverage.
- **Verification coverage:** included requirements whose complete required check sets pass with applicable evidence divided by included count. NOT RUN/BLOCKED/FAIL remain outside the numerator.
- **Implementation progress:** calculate from actual accepted tasks using the master plan/progress definition. Do not infer it from requirement rows, authored pages or a gate count.
- **Release readiness:** every applicable mandatory gate and included acceptance obligation passes. A high percentage cannot override one failed source, native, account or recovery gate.

If reporting FR-only, NFR-only or BR-only figures, state the denominator explicitly: 63, 15 or 12 at this baseline. For the combined normative view use 90, and account for approved scope changes. Never add AS/UJ/OPT/Q/G31 records into a single inflated “total requirements completed” statistic. Deferred optional entries remain excluded, with their disposition visible.

## 11. Maintenance and agent rules

At task startup, read AGENTS.md, the documentation index, project overview, release scope and the required implementation control/phase files. Then locate the affected requirement rows, source specifications and existing implementation/tests. This matrix is an index, not sufficient context by itself.

For each implemented task:

1. Confirm actual dependencies, release applicability and contract anchors; record an active task through the protocol.
2. Bind the task and affected requirements before making a completion claim; search existing implementation and tests before adding new ones.
3. Implement against the exact contract and verify the complete affected assertions using the appropriate layer and environment.
4. Record per-check results and evidence. Keep live/device/restore gates separate from deterministic results.
5. Update this matrix's task/evidence/state bindings together with the phase, progress and handoff records; record unresolved blockers explicitly.
6. Recheck affected reverse links: task to requirement, test to requirement, scenario to checks and gate to evidence.

Material scope or contract changes require synchronized updates to the owning requirements/release/model/API/client documents and decision log. Keep IDs stable. New obligations receive new IDs; deleted/deferred obligations retain their disposition and rationale rather than disappearing from history. Adding an optional subset requires detailed requirements; it does not activate all capabilities under its parent OPT ID.

If a required file is missing, search for a moved/renamed version and record the unresolved dependency if still absent. Proceed only with independent authorized work. This document does not create the still-planned implementation files or import task completion from the attached reference project.

On failed checks, keep FAIL and its evidence until the corrective task and verification pass. On external blockers, use BLOCKED with an actionable dependency. Do not change the scope or expected output merely to make a failing test pass. Do not mark a requirement DONE while its included Android, live-provider or operational checks remain unexecuted.

## 12. Traceability audit and release review

Use this checklist when phase plans are authored, at phase acceptance, after material contract changes and before release:

- All 63 FR, 15 NFR and 12 BR IDs from document 02 remain represented individually and match document 31's disposition.
- Every Included entry has valid specification anchors, real task bindings, actual verification procedures and eventual applicable evidence; TBD is visible as a gap.
- Every actual task/test maps backward to requirements or a documented enabling dependency; there are no unexplained feature additions.
- All 26 UJ and 15 AS records are mapped; scenario completion includes its full applicable procedure, not just one passing T28 assertion.
- T28 references exist in document 28; actual code/test paths and evidence files exist before being cited as implementation proof.
- Web/Android coverage is explicit; signed physical-device and update verification remain distinct from component mocks, emulator or Expo Go results.
- At least two sources have independent current approval/live evidence for the same material variant/context; one source or fixture coverage cannot satisfy cross-store acceptance.
- Real challenge/recovery mail and qualifying Telegram price-alert receipt gates are satisfied without verification bypasses or fake price facts.
- Queue/concurrency/rights/deletion/version/dispatch races use durable-state assertions and the documented authorization boundary.
- Performance/admission targets are frozen and measured against the declared workload on actual existing resources; test datasets are not capacity guarantees.
- Independent backup, keys, reconciliation and isolated restore evidence match supported recovery boundaries; test effects are disabled and no deleted/revoked state resurrects.
- Scope deferrals, Q dependencies, failed/blocked checks and limitations agree across this matrix, decision/blocker logs, phases, PROGRESS and HANDOFF.
- All required G31 gates pass with appropriate evidence and no required additional spending; a limited pilot retains its truthful release label.

At this document's creation, task/code/test/evidence bindings remain pending and release verification is NOT RUN. Subsequent implementation planning must turn these mappings into reviewable tasks; it must not treat the existence of this completed documentation baseline as a completed product.

## 13. Phase 00 execution bindings (2026-10-08)

The following existing task IDs now bind actual assessment/guard/procedure evidence. DONE means the owning P00 task's narrow acceptance; no row completes the linked integrated requirement or release gate. Source selection completed with no qualifying pair. Blocked procedure records are evidence of a reviewed prerequisite gap, never positive observations. All G31 gates and AS-001–015 remain NOT RUN for integrated acceptance.

| Task | Requirement/dependency contribution | Task / check disposition | Actual evidence |
|---|---|---|---|
| P00-S01-T001 | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | DONE / assessment or record review PASS | [P00-S01-T001](Implementation/Evidence/P00/P00-S01-T001_Execution_Baseline.md) |
| P00-S01-T002 | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | DONE / assessment or record review PASS | [P00-S01-T002](Implementation/Evidence/P00/P00-S01-T002_Host_And_Domain_Inventory.md) |
| P00-S01-T003 | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | DONE / assessment or record review PASS | [P00-S01-T003](Implementation/Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md) |
| P00-S01-T004 | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | DONE / assessment or record review PASS | [P00-S01-T004](Implementation/Evidence/P00/P00-S01-T004_Delivery_And_Backup_Inventory.md) |
| P00-S01-T005 | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | DONE / assessment or record review PASS | [P00-S01-T005](Implementation/Evidence/P00/P00-S01-T005_Resource_And_Cost_Baseline.md) |
| P00-S02-T001 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T001](Implementation/Evidence/P00/P00-S02-T001_Assessment_And_Validation_Procedure.md) |
| P00-S02-T002 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T002](Implementation/Evidence/P00/P00-S02-T002_Amazon_Access_Record.md) |
| P00-S02-T003 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T003](Implementation/Evidence/P00/P00-S02-T003_Flipkart_Access_Record.md) |
| P00-S02-T004 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T004](Implementation/Evidence/P00/P00-S02-T004_Myntra_Access_Record.md) |
| P00-S02-T005 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T005](Implementation/Evidence/P00/P00-S02-T005_Nutrabay_Access_Record.md) |
| P00-S02-T006 | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | DONE / assessment or record review PASS | [P00-S02-T006](Implementation/Evidence/P00/P00-S02-T006_Candidate_Selection.md) |
| P00-S03-T001 | NFR-003/004/011/012; FR-LINK-002; AS-010 prerequisite | DONE / 54 offline checks PASS | [P00-S03-T001](Implementation/Evidence/P00/P00-S03-T001_Validation_Harness.md) |
| P00-S03-T002 | FR-COLLECT-001/005; FR-PRICE-001/002; AS-014 prerequisite | BLOCKED / NOT RUN | [P00-S03-T002](Implementation/Evidence/P00/P00-S03-T002_First_Source_Validation.md) |
| P00-S03-T003 | FR-COLLECT-001/005; FR-PRICE-001/002; AS-014 prerequisite | BLOCKED / NOT RUN | [P00-S03-T003](Implementation/Evidence/P00/P00-S03-T003_Second_Source_Validation.md) |
| P00-S03-T004 | FR-AUTH-001/002/004; NFR-001; Q-002 | BLOCKED / NOT RUN | [P00-S03-T004](Implementation/Evidence/P00/P00-S03-T004_Mail_Route_Validation.md) |
| P00-S03-T005 | FR-NOTIFY-001/002/004; NFR-001; Q-007 | BLOCKED / NOT RUN | [P00-S03-T005](Implementation/Evidence/P00/P00-S03-T005_Telegram_Route_Validation.md) |
| P00-S03-T006 | FR-CLIENT-001; NFR-001/009/014; Q-004 | BLOCKED / NOT RUN | [P00-S03-T006](Implementation/Evidence/P00/P00-S03-T006_Android_Build_Validation.md) |
| P00-S03-T007 | FR-OPS-003; NFR-010/012; Q-005/008/009 | BLOCKED / NOT RUN | [P00-S03-T007](Implementation/Evidence/P00/P00-S03-T007_Backup_Resource_Validation.md) |
| P00-S04-T001 | NFR-015; FR-OPS-004; Q-001–010; G31-09 prerequisite | DONE / assessment or record review PASS | [P00-S04-T001](Implementation/Evidence/P00/P00-S04-T001_Cadence_And_Readiness_Report.md) |
| P00-S04-T002 | NFR-015; FR-OPS-004; Q-001–010; G31-09 prerequisite | DONE / assessment or record review PASS | [P00-S04-T002](Implementation/Evidence/P00/P00-S04-T002_Decision_Synchronization.md) |
| P00-S04-T003 | NFR-015; FR-OPS-004; Q-001–010; G31-09 prerequisite | DONE / assessment or record review PASS | [P00-S04-T003](Implementation/Evidence/P00/P00-S04-T003_Downstream_Handoff.md) |
| P00-S04-T004 | NFR-015; FR-OPS-004; Q-001–010; G31-09 prerequisite | BLOCKED / NOT RUN | [P00-S04-T004](Implementation/Evidence/P00/P00-S04-T004_Closeout.md) |

**Executed check binding:** `node --test scripts/feasibility/harness.test.mts` contributes to applicable T28-ADAPT-04 and D28 §10.4 using fake resolvers/run-owned endpoints, with current nonsecret code hashes in P00-S03-T001. Actual application safe intake/transport and AS-010 remain later unverified obligations. The repository audit command in P00-S04-T002 checks defined IDs/counts, checkbox/state agreement, existing evidence/local Markdown links, D04 paths and tracked changes.

**Positive bindings:** P00-S03-T002/T003 (source observations), T004 (mail receipt), T005 (private Telegram receipt), T006 (signed physical install/update), T007 (independent encrypted round trip) are NOT RUN. Production collection/comparison/qualifying alerts, authentication lifecycle, client parity and database/security-reconciled recovery require their later tasks and distinct live/device/OPS gates.

Current aggregates: P00 15/22 accepted, overall 15/423 (3.5% rounded); six positive checks and P00 closeout BLOCKED. P01–P13 remain NOT STARTED. [Progress](Implementation/PROGRESS.md), [blockers](Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md) and [handoff](Implementation/HANDOFF.md) supply current scope and exact resolution conditions. No denominator or included release scope changed.

## P01 execution bindings — 2026-10-10

Foundation acceptance only; AS/G31/live/device obligations remain unverified. D03/D04/D25/D26/D27/D28/D29 own the exact foundation requirements.

| Task | State | Evidence |
|---|---|---|
| P01-S01-T001 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T001_Execution_Baseline.md) |
| P01-S01-T002 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T002_Toolchain_Matrix.md) |
| P01-S01-T003 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T003_Workspace_Tooling.md) |
| P01-S01-T004 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T004_Package_Exports.md) |
| P01-S01-T005 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T005_Client_Shells.md) |
| P01-S01-T006 | DONE | [Record](Implementation/Evidence/P01/P01-S01-T006_Import_Boundaries.md) |
| P01-S02-T001 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T001_Role_Configuration.md) |
| P01-S02-T002 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T002_Isolated_PostgreSQL.md) |
| P01-S02-T003 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T003_Application_Migrations.md) |
| P01-S02-T004 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T004_Connections_Transactions.md) |
| P01-S02-T005 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T005_Durable_Queue.md) |
| P01-S02-T006 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T006_Transactional_Outbox.md) |
| P01-S02-T007 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T007_API_Probes.md) |
| P01-S02-T008 | DONE | [Record](Implementation/Evidence/P01/P01-S02-T008_Worker_Lifecycle.md) |
| P01-S03-T001 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T001_Shared_Contracts.md) |
| P01-S03-T002 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T002_Client_Transport.md) |
| P01-S03-T003 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T003_Test_Interfaces.md) |
| P01-S03-T004 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T004_Fixtures_Seed_Guards.md) |
| P01-S03-T005 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T005_Developer_Setup.md) |
| P01-S03-T006 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T006_Foundation_Gate.md) |
| P01-S03-T007 | DONE | [Record](Implementation/Evidence/P01/P01-S03-T007_Records_Closeout.md) |

## P01 requirement-to-check bindings

These are accepted foundation contributions, not full NFR/FR, AS or G31 qualification. Exact contracts remain in the cited domain documents. Each task's execution row above binds its primary evidence; the checks below connect that evidence back to requirements and maintained artifacts.

| Task | Requirement/specification contribution | Actual check / maintained artifact |
|---|---|---|
| P01-S01-T001 | NFR-015; D27/protocol attributable execution | Git/document/P00/resource baseline inventory in its primary evidence |
| P01-S01-T002 | NFR-001/014; D03 compatible local pins | Official compatibility/peer review; actual frozen install and Expo check; [lockfile](../pnpm-lock.yaml) |
| P01-S01-T003 | NFR-012/015; D04/D27 workspace ownership | Fresh frozen install, strict compiler/lint/format, dynamic phase-aware [records audit](../scripts/feasibility/verify-repository.mts) |
| P01-S01-T004 | NFR-011/014; D04 portable/server boundaries | Explicit ESM/declarations and negative manifests in [export verifier](../scripts/foundation/exports.ts) |
| P01-S01-T005 | NFR-009/014 foundation only; D23/D24 shells | Built Chromium smoke, native render and actual Metro Android export; no signed-device claim |
| P01-S01-T006 | NFR-011/012; D04 import graph | [Boundary verifier](../scripts/foundation/boundaries.ts): AST/manifests/re-exports/dynamic negatives, actual client maps and inert emitted imports |
| P01-S02-T001 | NFR-012/014; D29/D20 role/secret/effect controls | [Configuration cases](../packages/server/tests/configuration.test.ts), [target preflight](../packages/server/tests/target.test.ts), actual protected-file CLI validation |
| P01-S02-T002 | NFR-012; D28/D29 isolated resource identity | Actual PG18 [provisioning/marker/cross-run cases](../packages/test-support/tests/postgres.integration.test.ts) and verified cleanup |
| P01-S02-T003 | NFR-012/014; D25/D29 app migration ownership | Actual fresh/repeat/concurrent/hash/DDL [migration cases](../packages/server/tests/migrations.integration.test.ts) |
| P01-S02-T004 | NFR-006/012; D25/D29 mappings/bounded pools | Real mapping/rollback/acquire/query/drain [transaction cases](../packages/server/tests/transactions.integration.test.ts); local connection budget |
| P01-S02-T005 | NFR-011/012/014; D15/D29 durable transport foundation | Restricted real broker/retry/restart/version/privilege [queue cases](../packages/server/tests/queue.integration.test.ts); domain scheduling later |
| P01-S02-T006 | NFR-012/014; exact D25 outbox plumbing | Real transaction/dedup/race/expiry/stale/lost-ack [outbox cases](../packages/server/tests/outbox.integration.test.ts); domain authorization later |
| P01-S02-T007 | FR-OPS-003 foundation; D26/D29 management protocol | [API injection](../tests/api.test.ts) and [emitted process integration](../tests/api.integration.test.ts); truthful not-ready/private no-store probes |
| P01-S02-T008 | FR-OPS-003 foundation; NFR-011/012; D29 lifecycle | Real queue/outbox [worker crash/restart/probe/drain cases](../tests/worker.integration.test.ts); no domain handler in production |
| P01-S03-T001 | NFR-006/014; exact D25/D26 globals | Independent scalar/null/UTF-8/unknown-key/OpenAPI [contract cases](../packages/contracts/tests/contracts.test.ts), Node/Vite/Metro consumers |
| P01-S03-T002 | NFR-014; D26 shared transport | Injected success/error/204/malformed/cancel/timeout/uncertain [transport cases](../packages/api-client/tests/transport.test.ts); platform credentials later |
| P01-S03-T003 | NFR-012/015; D28 executable layer checks | Four real nonempty suites; deliberate failure propagation; denied socket/provider egress; actual native and Chromium smoke |
| P01-S03-T004 | NFR-012/015; D28 synthetic provenance | [Fixture/seed cases](../tests/fixtures-seed.test.ts), deterministic independent values, unsupported seed nonzero, client graph exclusion |
| P01-S03-T005 | NFR-001/014/015; D27/D28/D29 repeatability | Fresh source-only frozen/offline install/build/export/static/four-suite checks; [setup guide](../README.md); explicit migration/queue/cleanup CLI |
| P01-S03-T006 | NFR-011/012/014/015 foundation | [Integrated G01–G09 evidence](Implementation/Evidence/P01/P01-S03-T006_Foundation_Gate.md), attributable actual database and Metro results |
| P01-S03-T007 | NFR-015; protocol/D32 record integrity | [G10 closeout](Implementation/Evidence/P01/P01-S03-T007_Records_Closeout.md): task/dependency/evidence/check/count/link audit and downstream handoff |

P00 remains 15/22 accepted with six positive checks and closeout blocked. Full zero-cost capacity, live access, authentication, product semantics, alerts, signed client parity, production security and recovery are still governed by their owning phases and BLK-002–006. No foundation test changes those dispositions.

## P02 requirement-to-check contributions

Presentation contribution only: FR-CLIENT-006, NFR-009/015; applicable exact display, scope isolation and freshness contributions to FR-CLIENT-001/004, NFR-004/006/007/014, AS-003/006. Integrated feature/release acceptance remains open. Tests and limitations are in each actual evidence record.

| Task | State | Evidence |
|---|---|---|
| P02-S01-T001 | DONE | [P02-S01-T001](Implementation/Evidence/P02/P02-S01-T001_Establish_The_Component_Execution_Baseline.md) |
| P02-S01-T002 | DONE | [P02-S01-T002](Implementation/Evidence/P02/P02-S01-T002_Implement_Canonical_Typed_Token_Records.md) |
| P02-S01-T003 | DONE | [P02-S01-T003](Implementation/Evidence/P02/P02-S01-T003_Generate_And_Verify_Web_Token_CSS.md) |
| P02-S01-T004 | DONE | [P02-S01-T004](Implementation/Evidence/P02/P02-S01-T004_Implement_Web_Theme_Resolution_And_Semantic_Styling.md) |
| P02-S01-T005 | BLOCKED | [P02-S01-T005](Implementation/Evidence/P02/P02-S01-T005_Implement_Native_Token_And_Theme_Adaptation.md) |
| P02-S01-T006 | BLOCKED | [P02-S01-T006](Implementation/Evidence/P02/P02-S01-T006_Create_Safe_Development_Galleries.md) |
| P02-S01-T007 | BLOCKED | [P02-S01-T007](Implementation/Evidence/P02/P02-S01-T007_Verify_Token_And_Theme_Gate.md) |
| P02-S02-T001 | BLOCKED | [P02-S02-T001](Implementation/Evidence/P02/P02-S02-T001_Implement_Action_Controls_And_Safe_Links.md) |
| P02-S02-T002 | BLOCKED | [P02-S02-T002](Implementation/Evidence/P02/P02-S02-T002_Implement_Responsive_Layout_And_Loading_Primitives.md) |
| P02-S02-T003 | BLOCKED | [P02-S02-T003](Implementation/Evidence/P02/P02-S02-T003_Implement_Accessible_Field_And_Selection_Composition.md) |
| P02-S02-T004 | BLOCKED | [P02-S02-T004](Implementation/Evidence/P02/P02-S02-T004_Implement_Exactmoney_Input_Foundation.md) |
| P02-S02-T005 | BLOCKED | [P02-S02-T005](Implementation/Evidence/P02/P02-S02-T005_Implement_Dialogs_And_Deliberate_Confirmation.md) |
| P02-S02-T006 | BLOCKED | [P02-S02-T006](Implementation/Evidence/P02/P02-S02-T006_Implement_Navigation_Primitives_And_Accessible_Collections.md) |
| P02-S02-T007 | BLOCKED | [P02-S02-T007](Implementation/Evidence/P02/P02-S02-T007_Implement_Feedback_Draftconflict_And_Scopereset_Interfaces.md) |
| P02-S02-T008 | BLOCKED | [P02-S02-T008](Implementation/Evidence/P02/P02-S02-T008_Verify_Primitive_Accessibility_And_Interaction_Gate.md) |
| P02-S03-T001 | BLOCKED | [P02-S03-T001](Implementation/Evidence/P02/P02-S03-T001_Implement_Typed_Status_And_Observationtime_Displays.md) |
| P02-S03-T002 | BLOCKED | [P02-S03-T002](Implementation/Evidence/P02/P02-S03-T002_Implement_Exact_Price_And_Signal_Presentation.md) |
| P02-S03-T003 | BLOCKED | [P02-S03-T003](Implementation/Evidence/P02/P02-S03-T003_Implement_Bounded_History_Controls_And_Renderer_Models.md) |
| P02-S03-T004 | BLOCKED | [P02-S03-T004](Implementation/Evidence/P02/P02-S03-T004_Implement_Web_Chart_And_Accessible_Data_Alternative.md) |
| P02-S03-T005 | NOT STARTED | NOT RUN |
| P02-S03-T006 | BLOCKED | [P02-S03-T006](Implementation/Evidence/P02/P02-S03-T006_Verify_Integrated_Component_And_Productionboundary_Gate.md) |
| P02-S03-T007 | BLOCKED | [P02-S03-T007](Implementation/Evidence/P02/P02-S03-T007_Reconcile_Traceability_And_Hand_Off_Design_Foundations.md) |

## P02 executed requirement contributions — 2026-10-24

These bindings establish presentation contributions only. No complete product requirement, G31 gate, native parity, live capability or full website qualification is closed by them.

| Requirement/scenario | Implemented task contribution | Actual checks/evidence | Remaining obligation |
|---|---|---|---|
| FR-CLIENT-006; NFR-009; UJ-024 | P02 token/theme, S02 controls, S03 exact presentations/history | [Integrated state/test inventory](Implementation/Evidence/P02/P02-S03-T006_Web_State_Coverage.md); [browser coverage](Implementation/Evidence/P02/P02-S03-T006_Browser_Coverage.md) | Full feature processes, native UI, D23 version/device matrix and human accessibility |
| FR-CLIENT-004; NFR-004 | P02-S02-T007 scope/conflict/uncertain interfaces; S03 scoped history cleanup | [Generation tests](../tests/generation.test.ts), [scope interactions](../tests/e2e/components/scope.spec.ts), [chart races](../tests/e2e/components/history-chart.spec.ts) | Actual authentication, query/cache/transport fencing and complete owner/server isolation |
| NFR-006; AS-003 | P02-S02-T004 exact INR helper/drafts; S03-T002 price/evidence; S03-T004 exact data alternative | [Portable money tests](../packages/contracts/tests/money.test.ts), [price cases](../tests/price-presentation.test.ts), [history plot cases](../tests/history-plot.test.ts) | Backend normalization, matching/comparison and authoritative history formulas |
| NFR-007; AS-006 | P02-S03-T001 independent status/time; T002 dated-price meaning | [Status/time](../tests/status-time.test.ts), [price interactions](../tests/e2e/components/prices.spec.ts) | Genuine observations, approved cadence and target-host freshness measurements |
| FR-CLIENT-001; NFR-014 | Shared token/scalar exports and web component consumers, unchanged compatible native foundation graph | P02 owning task evidence; [integrated gate](Implementation/Evidence/P02/P02-S03-T006_Verify_Integrated_Component_And_Productionboundary_Gate.md) | Complete cross-client journeys and supported signed-device/release compatibility |
| NFR-015 | Original22-task ledger, scoped evidence/commit coverage and integration audit | P02-S03-T007 handoff; EXECUTION_SCOPES and phase-aware records auditor | All423 original tasks/requirements and mandatory release gates retain their evidence obligations |

## Verified implementation integration — 2026-10-24

P02-web-foundations integrated locally as 8b328da77105acfe2c3c26994c64eb01017912d0 from 5fcc38c7cd115a999fb4a7c4f7cf966bbb3a9d3f into 8bebaaf4d649b56a8682e93a6b531073f6a36d97. [Actual integration evidence](Implementation/Evidence/P02/P02-S03-T007_Reconcile_Traceability_And_Hand_Off_Design_Foundations.md) binds16 committed web scopes and the reviewed matching tree. Full phase acceptance, website qualification and live readiness remain OPEN; original counts40/423 are unchanged.

## P03 execution bindings — 2026-10-24

Implementation is active; no account/mail/session capability has been accepted. Owning task evidence and future concrete checks determine acceptance.

| Task | State | Evidence |
|---|---|---|
| P03-S01-T001 | DONE | [P03-S01-T001](Implementation/Evidence/P03/P03-S01-T001_Account_Invariants_And_Execution_Baseline.md) |
| P03-S01-T002 | DONE | [P03-S01-T002](Implementation/Evidence/P03/P03-S01-T002_Account_And_Auth_Persistence.md) |
| P03-S01-T003 | DONE | [P03-S01-T003](Implementation/Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md) |
| P03-S01-T004 | DONE | [P03-S01-T004](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md) |
| P03-S01-T005 | DONE | [P03-S01-T005](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md) |
| P03-S01-T006 | DONE | [P03-S01-T006](Implementation/Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md) |
| P03-S01-T007 | DONE | [P03-S01-T007](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) |
| P03-S01-T008 | DONE | [P03-S01-T008](Implementation/Evidence/P03/P03-S01-T008_Registration_Gate.md) |
| P03-S02-T001 | DONE | [P03-S02-T001](Implementation/Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md) |
| P03-S02-T002 | DONE | [P03-S02-T002](Implementation/Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md) |
| P03-S02-T003 | DONE | [P03-S02-T003](Implementation/Evidence/P03/P03-S02-T003_Native_Transport_Separation.md) |
| P03-S02-T004 | DONE | [P03-S02-T004](Implementation/Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md) |
| P03-S02-T005 | DONE | [P03-S02-T005](Implementation/Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md) |
| P03-S02-T006 | DONE | [P03-S02-T006](Implementation/Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) |
| P03-S02-T007 | DONE | [P03-S02-T007](Implementation/Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) |
| P03-S02-T008 | DONE | [P03-S02-T008](Implementation/Evidence/P03/P03-S02-T008_Session_And_Isolation_Gate.md) |
| P03-S03-T001 | DONE | [P03-S03-T001](Implementation/Evidence/P03/P03-S03-T001_Action_Bound_Grants.md) |
| P03-S03-T002 | DONE | [P03-S03-T002](Implementation/Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md) |
| P03-S03-T003 | DONE | [P03-S03-T003](Implementation/Evidence/P03/P03-S03-T003_Password_Change_And_Profile.md) |
| P03-S03-T004 | DONE | [P03-S03-T004](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) |
| P03-S03-T005 | DONE | [P03-S03-T005](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md) |
| P03-S03-T006 | DONE | [P03-S03-T006](Implementation/Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md) |
| P03-S03-T007 | IN PROGRESS | NOT RUN |
| P03-S03-T008 | NOT STARTED | NOT RUN |
| P03-S04-T001 | NOT STARTED | NOT RUN |
| P03-S04-T002 | NOT STARTED | NOT RUN |
| P03-S04-T003 | NOT STARTED | NOT RUN |
| P03-S04-T004 | NOT STARTED | NOT RUN |
| P03-S04-T005 | NOT STARTED | NOT RUN |
| P03-S04-T006 | NOT STARTED | NOT RUN |

P03-S01-T001 contributes a reconciled FR-AUTH/session and NFR-004/015 contract baseline through DEC-032 and its [primary evidence](Implementation/Evidence/P03/P03-S01-T001_Account_Invariants_And_Execution_Baseline.md). Authentication behavior, server ownership and release acceptance remain open until implemented and exercised.

P03-S01-T002 contributes account/auth ownership and persistence controls to FR-AUTH and NFR-004/015 through its [real-PG evidence](Implementation/Evidence/P03/P03-S01-T002_Account_And_Auth_Persistence.md). It establishes schema/repository constraints only; authentication, encryption, delivery and release readiness remain their owning tasks.

P03-S01-T003 contributes reviewed password/crypto primitives and nonce/key controls through [primary evidence](Implementation/Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md). These are auth/security implementation inputs; account/session journeys, actual-host capacity, independent recovery and live/browser/native qualification remain open.

P03-S01-T004 contributes AUTH-07 durable rolling admission, network/proxy identity, rotation/restart preservation and equivalent rejected credential paths through [primary evidence](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md). Actual auth routes, target ingress, complete lifecycle and live delivery retain separate acceptance.

P03-S01-T005 contributes implement restricted signup and bound provisional credentials through [primary evidence](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S01-T006 contributes implement resend, atomic proof consumption and narrow receipts through [primary evidence](Implementation/Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S01-T007 contributes implement durable bounded account-mail delivery through [primary evidence](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S01-T008 contributes verify registration/proof/mail-intent gate through [primary evidence](Implementation/Evidence/P03/P03-S01-T008_Registration_Gate.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T001 contributes implement validated session issuance and private authorization through [primary evidence](Implementation/Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T002 contributes implement browser bootstrap, cookies and operation fencing through [primary evidence](Implementation/Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T003 contributes implement native issuance and strict transport separation through [primary evidence](Implementation/Evidence/P03/P03-S02-T003_Native_Transport_Separation.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T004 contributes implement atomic rotation, settling and encrypted replay through [primary evidence](Implementation/Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T005 contributes implement browser auth coordinator and multi-tab renewal through [primary evidence](Implementation/Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T006 contributes implement serialized native credential and renewal controller through [primary evidence](Implementation/Evidence/P03/P03-S02-T006_Native_Credential_Controller.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T007 contributes expose typed auth routes and validate the operation inventory through [primary evidence](Implementation/Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S02-T008 contributes verify session, renewal and owner-isolation gate through [primary evidence](Implementation/Evidence/P03/P03-S02-T008_Session_And_Isolation_Gate.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T001 contributes implement action-bound reauthentication grants through [primary evidence](Implementation/Evidence/P03/P03-S03-T001_Action_Bound_Grants.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T002 contributes implement recovery issuance and atomic password reset through [primary evidence](Implementation/Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T003 contributes implement authenticated password change and safe profile editing through [primary evidence](Implementation/Evidence/P03/P03-S03-T003_Password_Change_And_Profile.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T004 contributes implement owned session controls and online/offline logout through [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T005 contributes implement deletion admission, effect gate and narrow status receipt through [primary evidence](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

P03-S03-T006 contributes implement resumable auth cleanup and future-module contracts through [primary evidence](Implementation/Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md). Complete account journeys, actual provider/host and native/full-browser/manual/operations qualification retain their owning checks.

## Website-first scoped evidence

Implementation contributions only; original acceptance and integrated release qualification remain separate. Scope dependencies are exact in EXECUTION_SCOPES; evidence describes actual checks and missing coverage.

| Task | Scope | Result | Evidence |
|---|---|---|---|
| P02-S01-T006 | web | PASS | [P02-S01-T006](Implementation/Evidence/P02/P02-S01-T006_Create_Safe_Development_Galleries.md) |
| P02-S01-T007 | web | PASS | [P02-S01-T007](Implementation/Evidence/P02/P02-S01-T007_Verify_Token_And_Theme_Gate.md) |
| P02-S02-T001 | web | PASS | [P02-S02-T001](Implementation/Evidence/P02/P02-S02-T001_Implement_Action_Controls_And_Safe_Links.md) |
| P02-S02-T002 | web | PASS | [P02-S02-T002](Implementation/Evidence/P02/P02-S02-T002_Implement_Responsive_Layout_And_Loading_Primitives.md) |
| P02-S02-T003 | web | PASS | [P02-S02-T003](Implementation/Evidence/P02/P02-S02-T003_Implement_Accessible_Field_And_Selection_Composition.md) |
| P02-S02-T004 | web | PASS | [P02-S02-T004](Implementation/Evidence/P02/P02-S02-T004_Implement_Exactmoney_Input_Foundation.md) |
| P02-S02-T005 | web | PASS | [P02-S02-T005](Implementation/Evidence/P02/P02-S02-T005_Implement_Dialogs_And_Deliberate_Confirmation.md) |
| P02-S02-T006 | web | PASS | [P02-S02-T006](Implementation/Evidence/P02/P02-S02-T006_Implement_Navigation_Primitives_And_Accessible_Collections.md) |
| P02-S02-T007 | web | PASS | [P02-S02-T007](Implementation/Evidence/P02/P02-S02-T007_Implement_Feedback_Draftconflict_And_Scopereset_Interfaces.md) |
| P02-S02-T008 | web | PASS | [P02-S02-T008](Implementation/Evidence/P02/P02-S02-T008_Verify_Primitive_Accessibility_And_Interaction_Gate.md) |
| P02-S03-T001 | web | PASS | [P02-S03-T001](Implementation/Evidence/P02/P02-S03-T001_Implement_Typed_Status_And_Observationtime_Displays.md) |
| P02-S03-T002 | web | PASS | [P02-S03-T002](Implementation/Evidence/P02/P02-S03-T002_Implement_Exact_Price_And_Signal_Presentation.md) |
| P02-S03-T003 | web | PASS | [P02-S03-T003](Implementation/Evidence/P02/P02-S03-T003_Implement_Bounded_History_Controls_And_Renderer_Models.md) |
| P02-S03-T004 | web | PASS | [P02-S03-T004](Implementation/Evidence/P02/P02-S03-T004_Implement_Web_Chart_And_Accessible_Data_Alternative.md) |
| P02-S03-T006 | web | PASS | [P02-S03-T006](Implementation/Evidence/P02/P02-S03-T006_Verify_Integrated_Component_And_Productionboundary_Gate.md) |
| P02-S03-T007 | web | PASS | [P02-S03-T007](Implementation/Evidence/P02/P02-S03-T007_Reconcile_Traceability_And_Hand_Off_Design_Foundations.md) |
