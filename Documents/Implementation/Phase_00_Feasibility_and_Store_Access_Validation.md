# Phase 00 — Feasibility and Store Access Validation

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/Implementation/Phase_00_Feasibility_and_Store_Access_Validation.md`  
> Phase: P00  
> Status: BLOCKED (2026-10-08; six required positive checks unavailable)
> Plan: four sprints, 22 atomic tasks; accepted tasks 15/22 (68.2%).
> Verification: inventories/assessments and 54 offline guard checks PASS; live/device/storage checks NOT RUN; phase closeout BLOCKED.

## 1. Goal, scope and authority

Determine which existing resources and independently permitted store routes can support the private price-tracking MVP without required new spending. Give later agents evidence-based prerequisites, disabled/unsupported outcomes, safe validation procedures and actionable blockers before they build dependent features.

This is a feasibility phase, not the application scaffold. Production workspace/tooling belongs to P01, account implementation to P03, production adapters to P05/P07, scheduling to P06, history to P08, rules/delivery to P09 and native parity to P11. Bounded isolated prototypes are allowed only where a task below requires them; they do not become alternate application implementations.

**Authoring the original phase file executed none of its tasks.** The user's 2026-10-08 assignment now covers folder skeleton/guides and ready P00 execution. Application foundations remain P01; exact live targets require confirmation before effects.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project instructions, actual document availability and reading order |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [00_Master_Implementation_Plan.md](00_Master_Implementation_Plan.md) | Execution, four P00 sprint boundaries, dependency progression and completion |
| [01_Project_Overview.md](../01_Project_Overview.md), [02_Features_and_Requirements.md](../02_Features_and_Requirements.md) | Goals, requirements, Q dependencies and AS acceptance |
| [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](../11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md) | Existing-resource feasibility and spending constraints |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md) | Source rights, route records, safe transport, evidence and enablement |
| Documents 13, 15–20, 24–30 | Matching, cadence, prices/history, delivery/auth/security, native/contracts/testing/deployment/recovery |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Included outcomes, G31 gates and task/check/evidence links |

Numbered references below identify documents under `Documents/`. Task-specific sections supplement this reading list. Exact fields/enums/limits remain in D25/D26 and the owning domain specifications; the evidence headings here are documentation fields, not new API/model contracts.

The attached Saar `Phase_00_Foundation.md` is a structural reference. Its MERN tooling, completed checkboxes, task numbering and foundation scope do not apply. Use this project's P00 feasibility phase and P01 foundation phase separately.

## 2. Entry prerequisites and completion meaning

### 2.1 Before executing tasks

- P00 execution was assigned by the user on 2026-10-08, after the original document-authoring stage.
- Required protocol/master, PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and DECISIONS_LOG are available and inspected according to AGENTS.md. Search for moved files; record a genuinely missing execution prerequisite instead of creating an unrequested placeholder.
- Relevant specifications are present and consistent; the agent knows the repository/worktree, actual existing changes and task ownership.
- Live/remote/device actions have declared targets and existing authorization, source permission and technical safety controls. Routine read-only/reversible work already authorized proceeds without repeated confirmation.
- Credentials are provided through protected existing mechanisms; missing credentials/resources become named blockers, never invented values or secrets in documentation.

Inventory/assessment tasks may conclude with missing resources or unestablished permission if they accurately record evidence, unknowns and the downstream blocker. Tasks whose acceptance requires a successful live/build/storage result remain BLOCKED when that result is unavailable. A negative assessment is not a positive capability verification.

### 2.2 What P00 can and cannot establish

P00 establishes current route/resource feasibility and bounded capability samples. It does not close integrated G31 release gates or AS-014/015: full application collection/comparison/qualifying Telegram receipt, actual account lifecycle, signed product-app parity and database/security-reconciled restore are later obligations.

P00 DONE requires all 22 tasks, including the positive checks assigned in Sprint 03, to meet their acceptance and the phase closeout to pass. An evidence-based no-go can complete the decision/report tasks while P00 remains BLOCKED. M0 feasibility decisions can be available without a complete MVP or a fully accepted P00.

Independent P01/local fixture work may proceed when its actual prerequisites are met and the assigned scope permits it. Do not waive positive P00 checks, relabel Android optional, replace email verification, count one store as cross-store support or buy a service to force a green phase.

## 3. Sprint register and task conventions

| Sprint | Master-plan work package | Tasks | Current state / accepted |
|---|---|---:|---|
| P00-S01 | Existing-resource and prerequisite inventory | 5 | DONE / 5 of 5 |
| P00-S02 | Independent store-access and data-use assessments | 6 | DONE / 6 of 6; selection no-go |
| P00-S03 | Safe bounded positive capability checks | 7 | BLOCKED / 1 of 7 |
| P00-S04 | Decisions, limits, downstream handoff and closeout | 4 | BLOCKED / 3 of 4 |
| Total | Phase feasibility | 22 | 15 accepted; seven blocked; closeout NOT RUN |

Each task began unchecked/NOT STARTED at authoring; current execution states and evidence follow. Claim one task at a time. The dependencies below are task prerequisites; additional live conditions must be satisfied before external effects. An inventory that records an unknown does not satisfy a later positive-resource prerequisite.

Expected output filenames are preserved; all 22 task evidence records now exist, including explicit NOT RUN records for blocked positive checks and closeout. Each task also updates its phase record, PROGRESS, HANDOFF and D32 bindings when execution occurs; update blocker/decision records and owning specifications when relevant. Actual evidence must follow the existing [Evidence/README.md](Evidence/README.md) policy and remain redacted.

Inspect real code/resources before adding a prototype. Expected paths guide work; investigate wherever a dependency requires it. Do not install the production stack, add hidden tables/endpoints or change package families as part of P00.

## 4. Sprint P00-S01 — Existing-resource inventory

### P00-S01-T001 — Establish the execution baseline

- [x] **P00-S01-T001** — Confirm specifications, control records and task ownership.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S01-T001_Execution_Baseline.md).


**Depends on:** phase entry prerequisites; no predecessor task.  
**Read:** AGENTS.md; protocol §§2–4/9–11; master §§1–5/6.1; D01/D02/D31/D32.  
**Expected files:** `Evidence/P00/P00-S01-T001_Execution_Baseline.md`; control/traceability records, only during execution.

**Steps:** inspect current repository/worktree and changes; confirm required documents/control files and versions; locate the P00 task IDs; identify authorized target/action scope and known unverified Q dependencies. Record missing prerequisites and existing related artifacts without importing Saar progress.

**Acceptance:** the agent can identify current authority, one active task, safe existing workspace and which actions are covered. Missing contracts/resources are explicit; no false application or gate completion is recorded.

**Verification/evidence:** focused file/heading/identifier checks and relevant Git status/diff review if a Git repository exists. Record actual availability/results; no app tests, provider traffic or server mutation is required.

### P00-S01-T002 — Inventory the existing server and domain

- [x] **P00-S01-T002** — Record hosting resources, access and shared workloads.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S01-T002_Host_And_Domain_Inventory.md).

**Depends on:** P00-S01-T001.  
**Read:** D03/D04/D09; D11 capacity/hosting sections; D29 target/configuration; D30 §§2–3; D31 §§5–6.  
**Expected files:** `Evidence/P00/P00-S01-T002_Host_And_Domain_Inventory.md`.

**Steps:** identify the actual server/domain and custodian; inventory existing OS/architecture, CPU/RAM/storage/network, hosting limits, current services, DNS/TLS control and administrative access. Use authorized read-only host information or attributable owner-provided measurements. Separate known measurements, reported facts and unavailable access.

**Acceptance:** records identify the resource actually available, its shared workloads and constraints, without exposing host credentials or declaring an unmeasured supported load. Unknown capacity/access remains a Q-005/009 blocker for dependent checks. No package installation, firewall/DNS change, reset or deployment occurs in this inventory task.

**Verification/evidence:** record exact read-only procedure, time, source and relevant safe output. Do not dump environment variables, private paths/content or secret-bearing configuration. Inventory completion does not certify production readiness.

### P00-S01-T003 — Inventory local build resources and the owner device

- [x] **P00-S01-T003** — Identify viable Android build, signing, install and update resources.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md).

**Depends on:** P00-S01-T001.  
**Read:** D03 compatibility; D24 §§2–5 and build/distribution sections; D28 §14.3; D31 §2.1.  
**Expected files:** `Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md`.

**Steps:** record available local OS/hardware/storage, compatible build tooling and actual owner phone model/OS/region; identify local signing-key custody and direct-install/update route. Validate the Android 12+ initial project target against the real phone. Record iOS resources separately if already available; iOS remains conditional.

**Acceptance:** required resources are either evidenced or explicitly missing. Framework minimum, proposed project floor, emulator and physical-device coverage are not conflated. No paid cloud build or public-store enrollment becomes required.

**Verification/evidence:** attributable local version/resource/device facts and current official compatibility/distribution references when needed. Do not print signing keys, passwords, device account identifiers or personal phone content. Actual build/install is T006 in Sprint 03.

### P00-S01-T004 — Inventory mail, Telegram and independent backup resources

- [x] **P00-S01-T004** — Identify existing delivery and recovery routes.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S01-T004_Delivery_And_Backup_Inventory.md).

**Depends on:** P00-S01-T001.  
**Read:** D11 mail/notification/resource sections; D18 §§13–17; D19 §17; D20 §§14–19; D30 §§2–3; D31 §6.  
**Expected files:** `Evidence/P00/P00-S01-T004_Delivery_And_Backup_Inventory.md`.

**Steps:** identify existing authorized transactional mail route/sender, bot/private test-chat access, independent storage destination, encryption/key custody and independently recoverable configuration/security records. Record eligibility, limits, expiry/billing conditions, permissions and access responsibility; protect correspondence/credential references.

**Acceptance:** mail service is distinguished from a sending library; bot configuration from verified delivery; storage product from actual usable independent capacity. Same-host/same-disk copies do not count as independent protection. Missing resources have specific Q-002/005/007/008/009 consequences.

**Verification/evidence:** inventory and current applicable primary-source conditions, with source/date and explicit unknowns. Do not send messages, expose token/chat addresses or upload private data in this inventory task.

### P00-S01-T005 — Create the resource, workload and cost baseline

- [x] **P00-S01-T005** — Compile measured prerequisites and unresolved capacity decisions.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S01-T005_Resource_And_Cost_Baseline.md).

**Depends on:** P00-S01-T002, P00-S01-T003, P00-S01-T004.  
**Read:** D11; D15 bounds; D28 §16; D29/D30; D31 §§5.2/6; D32 §8.1.  
**Expected files:** `Evidence/P00/P00-S01-T005_Resource_And_Cost_Baseline.md`; relevant blocker records.

**Steps:** combine available resources and constraints; classify required dependencies as existing/evidenced, unavailable or not established; record preliminary host/build/storage headroom and the D28 measurement workload. Identify quotas, growth, authentication-hash concurrency, source cadence and recovery/admission decisions that need later measurements.

**Acceptance:** every baseline dependency has a no-additional-spending path or a named blocker. A free-tier/trial or test dataset is not a capacity guarantee. Deployment-specific production admission and final performance measurements remain Q-005/009/010 work for P12/P13 where appropriate.

**Verification/evidence:** reconcile the three inventory records and the exact D28 workload with owning specifications. Document source/assumption distinctions and proposed later measurements; do not invent production defaults or claim the resource gate passed.

## 5. Sprint P00-S02 — Independent store assessments

### 5.1 Common store-assessment contract

Every candidate record must answer D12 §§5–6 and D14 §3 independently:

| Field group | Required assessment |
|---|---|
| Source identity | Store/market/route/version, official sources and check dates, responsible account/operator |
| Access | Entitlement, approved API/feed/page method, hosts/path/method, public context, redirects and credentials |
| Required uses | Acquisition, metadata, private web/native display, cross-store comparison, retained history, derivation/decision evidence, permitted internal reuse and external Telegram content |
| Optional/nonessential uses | Image and raw fixture/evidence rights assessed independently; unavailable images can remain app placeholders |
| Product meaning | Intended exact brand/line/flavor/quantity/package/formulation, selected retailer variant/seller where material, INR, stock, fee/conditional-price roles |
| Limits | Provider/project quotas, minimum cadence, concurrency/retry/time/byte constraints, context and cache/retention deadlines |
| Budget | Actual existing entitlement, billing defaults/expiry, quota-exhaustion behavior; no paid fallback |
| Technical state | Not tested/fixture-only/pending live/validated scope, attributable facts and limitations |
| Operational state | Production disabled until later implementation/enablement gates; validation scope separate |
| Review | Evidence revision, invalidation triggers and next required review |

Use D12's descriptive permission/validation/control dimensions; actual runtime fields/enums belong in D25/D26. Unknown permission is unavailable for that use. HTTP success, robots allowance, page visibility or an API key cannot independently establish full intended-use permission.

Check current primary policy/API/license/account information when executing these tasks. D12's earlier candidate research is a starting record, not a timeless support claim. Do not request collection where acquisition is disallowed or unestablished. Do not fall back to HTML, rendering or undocumented app endpoints without independently permitted scope.

### P00-S02-T001 — Define the assessment and bounded validation procedure

- [x] **P00-S02-T001** — Specify source-record fields and safe evidence collection.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T001_Assessment_And_Validation_Procedure.md).


**Depends on:** P00-S01-T001.  
**Read:** D12 §§3–6/8–18/19; D13 §§5–11; D14 §§3/6–13/18; D16; D20; D28 §§7.3/11/17.  
**Expected files:** `Evidence/P00/P00-S02-T001_Assessment_And_Validation_Procedure.md`.

**Steps:** define the common candidate record, supported public INR/product profile and allowed source-use questions; predeclare controlled validation target, approved method, bound sources of limits, stop conditions and retained evidence restrictions. Identify required safe transport tests before any real request.

**Acceptance:** permission, technical validation and runtime enablement stay separate; blocked/unknown use defaults unavailable; no arbitrary fetching or production enablement follows research. Exact request ceilings come from applicable D14/approval limits, using the stricter constraint.

**Verification/evidence:** document consistency review against D12/D14/D20 and a malicious/unknown-route walkthrough. No actual store call or protocol/model enum is created by defining this procedure.

### P00-S02-T002 — Assess Amazon India

- [x] **P00-S02-T002** — Complete an independent Amazon route/use assessment.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T002_Amazon_Access_Record.md).

**Depends on:** P00-S02-T001.  
**Read:** D12 §7 Amazon record and §§5–6/8/18; D14 §16; D31 §§2.1/5.  
**Expected files:** `Evidence/P00/P00-S02-T002_Amazon_Access_Record.md`; protected evidence references where applicable.

**Steps:** check the current official route/account/license conditions relevant to the recorded India candidate; verify actual existing entitlement and each required data use. Assess exact-variant/context fields and quotas; distinguish researched availability from an obtainable account and usable route. Record a permitted scope or explicit unavailable/unestablished outcome.

**Acceptance:** every common assessment field has evidence or a named unknown/restriction. Restricted history/native/comparison/alert rights are not bypassed through HTML, derived tables or another region's terms. A documented unsupported result can complete this assessment but cannot select Amazon as a full-MVP-qualified source.

**Verification/evidence:** dated primary references, safe account-condition evidence and field-by-field review. No live price request until acquisition and validation-scope prerequisites permit it.

### P00-S02-T003 — Assess Flipkart

- [x] **P00-S02-T003** — Complete an independent Flipkart route/use assessment.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T003_Flipkart_Access_Record.md).

**Depends on:** P00-S02-T001.  
**Read:** D12 §7 Flipkart record and §§5–6/8/18; D14 §16; D31 §§2.1/5.  
**Expected files:** `Evidence/P00/P00-S02-T003_Flipkart_Access_Record.md`.

**Steps:** verify current official API/feed/page and account conditions, actual existing entitlement, obtainable credentials and supported contexts. Assess all required use rights and identity/price/stock/retention/cadence fields without assuming documented registration proves access.

**Acceptance:** record permitted scope or a complete negative/unestablished assessment. A failed API does not authorize a page/private-app fallback; a copied amount does not prove exact equivalence. No provider billing or paid account is introduced.

**Verification/evidence:** current applicable primary sources, entitlement evidence and common-record consistency review. Positive live acquisition belongs to the selected-source task after its prerequisites pass.

### P00-S02-T004 — Assess Myntra India

- [x] **P00-S02-T004** — Complete an independent Myntra route/use assessment.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T004_Myntra_Access_Record.md).

**Depends on:** P00-S02-T001.  
**Read:** D12 §7 Myntra record and §§5–6/8/18; D13 profiles; D14 §16; D31 §2.1.  
**Expected files:** `Evidence/P00/P00-S02-T004_Myntra_Access_Record.md`.

**Steps:** establish current applicable Indian policy and any usable authorized route/account; record inaccessible or inconclusive policy evidence. Assess whether that route covers the initial packaged-consumable product and exact intent, rather than treating apparel coverage or store recognition as equivalent-product support.

**Acceptance:** uncertainty remains unapproved; all required uses/limits/profile fields have evidence or explicit blockers. A maintenance wall or absence of a clear route does not justify private API discovery or authenticated retail-session collection.

**Verification/evidence:** dated official sources and field-by-field record review. A truthful unsupported assessment can pass this task; it cannot pass live collection or cross-store acceptance.

### P00-S02-T005 — Assess Nutrabay

- [x] **P00-S02-T005** — Complete an independent Nutrabay route/use assessment.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T005_Nutrabay_Access_Record.md).

**Depends on:** P00-S02-T001.  
**Read:** D12 §7 Nutrabay record and §§3–6/8/18; D14 §16; D13 initial profile; D31 §2.1.  
**Expected files:** `Evidence/P00/P00-S02-T005_Nutrabay_Access_Record.md`.

**Steps:** review the restrictions already recorded in D12 and current applicable official conditions. Determine whether an independently authorized route covers the user's intended product and required uses. Treat separate authorization as an evidence dependency; do not send retailer correspondence unless explicitly authorized.

**Acceptance:** the brand-site example does not imply scraping permission. Prohibited/unestablished page collection stays disabled; an alternate route needs its own rights, retention, context, quota and budget evidence. Every assessment field is explicit even when the conclusion is no qualifying route.

**Verification/evidence:** primary-policy/authorization references and sanitized record review; no prohibited probing, CAPTCHA solving or invented permission claim.

### P00-S02-T006 — Select validation candidates and an exact reference purchase

- [x] **P00-S02-T006** — Record first/second-source selection or the cross-store blocker.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S02-T006_Candidate_Selection.md).

**Depends on:** P00-S01-T005; P00-S02-T002, T003, T004 and T005.  
**Read:** D13 §§4–11; D16 context/bases; D31 §§2/5; D32 G31-01 mapping.  
**Expected files:** `Evidence/P00/P00-S02-T006_Candidate_Selection.md`; relevant decision/blocker records.

**Steps:** compare the four independent records; select sources by permitted required uses, obtainable no-cost entitlement, fields and preliminary resources. Specify one exact intended purchase unit and approved public context shared by both, with source-specific locators/evidence and significant parameters. Record any narrower scope explicitly.

**Acceptance:** first/second roles reference distinct actual stores and completed assessment records. Full-MVP suitability requires all required data uses; optional unavailable images need not disqualify app-placeholder display. If fewer than two qualify, record selection unavailable and Q-001/G31-01 blocked; this selection assessment can still complete, while positive T002/T003 in Sprint 03 cannot pass.

**Verification/evidence:** independently review the material attributes, pack structure, rights/context and currency. Never select sources on title similarity/popularity. Assessing another candidate requires an explicit new task/record; do not repurpose these fixed candidate IDs or silently claim coverage.

## 6. Sprint P00-S03 — Safe bounded capability checks

### 6.1 Bootstrap boundary

These checks precede the production P01/P03/P05/P09/P11 stack. Use existing compatible tools and isolated prototypes with pinned dependencies where necessary. Review safety/effect behavior first; no production queue, account table, destination record or store enablement is created to perform a probe.

Expected prototype scope is `scripts/feasibility/` only if needed and justified. Builds, secret-bearing attempt ledgers, test artifacts and temporary native project bytes belong in a private task workspace outside tracked source. Later phases inspect/reuse suitable safe logic under D04/D27 rather than importing a prototype as an unreviewed production dependency.

Each effectful procedure records target/method/action, authorization, rights/configuration revision, stricter request limits, timeout/bytes/redirect policy, intended attempts, stop conditions and safe result retention **before** execution. Persist minimal protected attempt state before calls so an interrupted/uncertain message is not resent blindly. This is validation bookkeeping, not a new production database contract.

A successful sample proves only the tested route/context/time. Repeated sampling follows approved spacing/quotas; do not manufacture historical backfill, benchmark a retailer aggressively or promise permanent access. An interrupted or unknown outcome requires inspection, not an automatic fresh attempt.

### P00-S03-T001 — Establish the isolated safe validation harness

- [x] **P00-S03-T001** — Verify transport and effect guards before live probes.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S03-T001_Validation_Harness.md).


**Depends on:** P00-S01-T005; P00-S02-T001.  
**Read:** D14 §§9–13/17–18; D20 §§8–11/14/17; D27 boundaries; D28 §§5–7/10.4/11/17.  
**Expected files:** `scripts/feasibility/` minimal runner/guard tests if necessary; `Evidence/P00/P00-S03-T001_Validation_Harness.md`; private local attempt/configuration records.

**Steps:** inspect existing tools for safe reuse; implement only missing bounded validation behavior. Require explicit role/action/approved route and secret references; default live effects off. For source HTTP, enforce approved methods/hosts/path, actual validated DNS/connection/TLS, each redirect, deadlines and byte bounds. Disable renderer and hidden SDK retries. Add fake-resolver/run-owned endpoint checks and secret-redaction/effect-ledger inspection.

**Acceptance:** no request occurs for unapproved/missing configuration, prohibited destination or default test execution. Unknown provider transmission stays non-replayable until resolved. Source limits derive from D14/current route approval; protected credentials never enter tracked output. No full application scaffold or floating tool install is required.

**Verification/evidence:** meaningful guard tests equivalent to applicable T28-ADAPT-04 and D28 §10.4, including unsafe DNS/redirect, bounded response and live-off cases. Record actual tools/results. A raw redirect-following request command or production SDK with hidden network behavior is insufficient.

### P00-S03-T002 — Validate the first selected source

- [ ] **P00-S03-T002** — Demonstrate a permitted attributable source sample.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-006 / Q-001. [Evidence](Evidence/P00/P00-S03-T002_First_Source_Validation.md).

**Depends on:** P00-S03-T001; P00-S02-T006; positive current permission/entitlement and declared bounded validation scope for the first selected candidate.  
**Read:** that candidate's S02 record; D12 §§5–6/18; D14 §§6–10/18; D13/D16; D28 §17.  
**Expected files:** `Evidence/P00/P00-S03-T002_First_Source_Validation.md`; candidate record update; permitted sanitized fixture only if rights allow it.

**Steps:** bind the actual candidate/route/approval and exact reference intent; acquire a bounded real response using the reviewed procedure. Independently verify source identity/selected variant, currency, price roles, stock, observed time and context against the expected purchase unit. Record missing/ambiguous fields, block signals and rights-retention limits; stop on disallowed scope or blocking.

**Acceptance:** actual approved acquisition returns interpretable attributable required fields for the intended supported profile/context, with no contradictory identity or fabricated amount. Required-use suitability and no-new-spending entitlement remain evidenced. No selected qualifying route or missing material evidence leaves the task BLOCKED/FAIL as appropriate; fixture success alone cannot pass it.

**Verification/evidence:** actual method/route/policy version, request bounds, observation time, safe extracted values/provenance and independently checked identity. Respect permitted evidence retention. Production adapter/run/queue and long-term cadence acceptance remain P05/P06 work.

### P00-S03-T003 — Validate the independently selected second source

- [ ] **P00-S03-T003** — Demonstrate the same reference purchase from a second store.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-006 / Q-001. [Evidence](Evidence/P00/P00-S03-T003_Second_Source_Validation.md).

**Depends on:** P00-S03-T001; P00-S02-T006; positive current second-source permission/entitlement/validation scope. P00-S03-T002 is not required to run this independent source probe.  
**Read:** second candidate record; D12/D14 live-validation sections; D13 exact matching; D16 common context/basis; D28 §17.  
**Expected files:** `Evidence/P00/P00-S03-T003_Second_Source_Validation.md`; candidate record update.

**Steps:** perform the second source's independently approved bounded acquisition; verify it against the same intended brand/line/flavor/quantity/package/context as T002. When both accepted samples exist, compare material identity and available price bases; preserve shipping/eligibility unknowns and acquisition times.

**Acceptance:** a distinct store supplies interpretable actual facts matching the reference intent within permitted scope. Two 500 g packages are not one 1 kg package; another flavor, seller/context distinction or missing required attribute prevents equivalence. Missing second approval/live evidence leaves the task open, even if a first-store pilot is useful.

**Verification/evidence:** independent second-source response/identity/rights records; combined equivalence review is required at closeout. These samples do not establish the application's ranking, history or AS-014 end-to-end alert behavior.

### P00-S03-T004 — Prove existing authentication-mail route feasibility

- [ ] **P00-S03-T004** — Verify actual authorized transactional message receipt.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-003 / Q-002. [Evidence](Evidence/P00/P00-S03-T004_Mail_Route_Validation.md).

**Depends on:** P00-S01-T004; P00-S03-T001's applicable secret/effect/attempt guards; an existing authorized sender/route and owner-controlled test inbox.  
**Read:** D11 email feasibility; D19 §17 and challenge purpose/abuse rules; D20 secret/logging policy; D28 §17; D31 G31-02.  
**Expected files:** `Evidence/P00/P00-S03-T004_Mail_Route_Validation.md`; protected sender/route references.

**Steps:** verify current transactional-use eligibility, sender/domain/network requirements, limits and no new charge; send a deliberately requested innocuous feasibility message to the controlled inbox using a protected attempt record. Confirm actual receipt and useful sender/content behavior; record known rejection or uncertainty distinctly. Assess whether the same route can carry specified verification/recovery messages within budgets.

**Acceptance:** evidenced existing route/sender and confirmed receipt, not SMTP acceptance alone; credentials and test proofs are redacted. Missing delivery/account access remains BLOCKED. Do not print a production OTP, activate an account manually or substitute Telegram recovery.

**Verification/evidence:** actual route configuration identity, bounded transmission outcome and redacted receipt confirmation, quotas and constraints. This proves carrier feasibility only; purpose-bound challenges, registration/recovery/session/security behavior and actual application emails remain P03/G31-02 acceptance.

### P00-S03-T005 — Prove Telegram transport to a controlled private chat

- [ ] **P00-S03-T005** — Verify actual bounded bot-message feasibility.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-003 / Q-007. [Evidence](Evidence/P00/P00-S03-T005_Telegram_Route_Validation.md).

**Depends on:** P00-S01-T004; P00-S03-T001's applicable guards; authorized bot and deliberately proven owner-controlled private chat.  
**Read:** D18 §§13–17; D20 destination/secret rules; D26 §9 connection/test distinction; D28 §§13/17; D31 G31-05.  
**Expected files:** `Evidence/P00/P00-S03-T005_Telegram_Route_Validation.md`; private proof/attempt records outside tracked documentation.

**Steps:** check current applicable Bot API conditions/limits and existing bot identity. Use a controlled proof/update procedure to establish the intended private test chat; an arbitrary typed username/chat ID is not proof. Send one explicit innocuous feasibility message within documented bounds and confirm receipt; record accepted/rejected/uncertain outcomes without blind resend.

**Acceptance:** actual intended private chat receives the authorized test through the evidenced no-additional-spending route. No public broadcast, retail price claims, account credentials or product event is fabricated. Unknown transmission remains unresolved, not repeated as a new attempt.

**Verification/evidence:** sanitized bot identity reference, proof/procedure revision, bounded attempt result and receipt. No production user/destination/event is marked verified. Full single-use linkage/relink/unlink/quiet/episode/dispatch and qualifying live price alert remain P09/AS-014/G31-05 obligations.

### P00-S03-T006 — Prove local signed Android build and installation

- [ ] **P00-S03-T006** — Demonstrate a durable native build route using existing resources.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-004 / Q-004. [Evidence](Evidence/P00/P00-S03-T006_Android_Build_Validation.md).

**Depends on:** P00-S01-T003 and resource compatibility; existing authorized physical phone/install route. Use P00-S03-T001's applicable artifact/secret handling where relevant; no retailer/message capability is needed.  
**Read:** D03 selected native family; D24 build/signing/distribution/update sections; D28 §14.3; D29 compatibility; D31 G31-06.  
**Expected files:** `Evidence/P00/P00-S03-T006_Android_Build_Validation.md`; minimal pinned inert prototype/build artifacts in a private task workspace, not the production `apps/mobile/` scaffold.

**Steps:** use compatible existing local tooling to build a minimal inert native validation app under the selected family; protect a reusable local signing key. Install the signed release on the recorded owner phone and verify launch. Where the procedure permits, build/install a higher-version replacement with the same key and record the update result. Verify current region/device distribution conditions.

**Acceptance:** actual signed release builds and installs/launches, with signing/update custody and no required cloud build/store payment. Missing hardware/toolchain/access leaves this positive task blocked. Expo Go, component mocks or emulator-only output do not meet physical acceptance.

**Verification/evidence:** tool/package versions, artifact hashes/signing identity reference, exact physical model/OS, install/launch/update results and limits. No private device content/keys are recorded. This is build-route feasibility; product-client journeys, secure storage and parity remain P11.

### P00-S03-T007 — Prove independent encrypted storage and key recovery

- [ ] **P00-S03-T007** — Verify a bounded synthetic backup round trip.

**Execution state (2026-10-08):** BLOCKED; owner Codex; BLK-002 / BLK-005 / Q-005/008/009. [Evidence](Evidence/P00/P00-S03-T007_Backup_Resource_Validation.md).

**Depends on:** P00-S01-T002/T004/T005; existing authorized independent destination, capacity and independently recoverable keys.  
**Read:** D20 §§14–19; D29 backup prerequisites; D30 §§2–3 and backup/key/reconciliation procedures; D28 §16.3; D31 §5.3.  
**Expected files:** `Evidence/P00/P00-S03-T007_Backup_Resource_Validation.md`; private encrypted synthetic test bundle/key material outside tracked source.

**Steps:** verify actual storage independence/failure domain, access, capacity/retention and no new charge. Encrypt a small synthetic non-production bundle, transfer it within the approved bounded procedure, independently retrieve/decrypt and verify its contents/hash. Prove key/configuration recovery without relying only on the source host. Record custody and the remaining security-journal coverage boundary.

**Acceptance:** usable existing independent destination and recoverable keys complete a real round trip. Same-disk storage, checksum-only success, inaccessible keys or a new paid quota do not pass. Never upload a production dump or test host destruction. Clean up only task-owned synthetic bytes through the approved procedure.

**Verification/evidence:** destination independence/custody reference, bundle identity, actual round-trip measurements and recovery procedure outcome, with secrets omitted. This is storage/key feasibility; database snapshot, deletion/revocation reconciliation, cadence/RPO/RTO and AS-015 remain P12/P13 evidence.

## 7. Sprint P00-S04 — Decisions and downstream handoff

These assessment/report tasks can record blockers without pretending that the positive Sprint 03 checks passed. Their dependencies require completed inventories/assessments and inspection of available probe outcomes; they do not waive unresolved positive tasks.

### P00-S04-T001 — Compile cadence, context and resource readiness

- [x] **P00-S04-T001** — Record supported proposals and unresolved numerical acceptance.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S04-T001_Cadence_And_Readiness_Report.md).

**Depends on:** P00-S01-T005; P00-S02-T006; inspect the current Sprint 03 outcomes, including missing/blocked results.  
**Read:** D12 limits; D14 bounds; D15/D16 cadence/freshness; D17 history; D28 §16; D30; D31 §§5–6.  
**Expected files:** `Evidence/P00/P00-S04-T001_Cadence_And_Readiness_Report.md`.

**Steps:** compile each assessed route's supported public context/required uses/cadence/quotas/retention and actual sample limitations. Relate those limits to the requested 30-minute/hourly choices, expected bounded catalog workload, history readiness and existing resource inventory. Identify which budgets/production admission require later real load/restore measurements.

**Acceptance:** no unsupported interval is promised; unavailable proposals remain explicit. Source limits use stricter approval/project constraints. D28 workload is not an admitted capacity maximum; history/cache restrictions are not overridden by append-only storage. Q-003/005/006/009/010 states distinguish specified policy, observed feasibility and later unverified behavior.

**Verification/evidence:** reconcile source records/probe outcomes with exact D15/D16/D17/D28/D30 values. This report can pass with no feasible cadence if the no-go and affected gates are explicit; it cannot enable a route.

### P00-S04-T002 — Synchronize feasibility decisions and blockers

- [x] **P00-S04-T002** — Publish the authoritative scope/resource disposition.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S04-T002_Decision_Synchronization.md).

**Depends on:** P00-S04-T001; completed Sprint 01/02 assessment records; current Sprint 03 results reviewed.  
**Read:** D11/D12/D14 records; D25/D26 capability projections; D31/D32; protocol §§9–11.  
**Expected files:** existing `DECISIONS_LOG.md`, `BLOCKERS_AND_OPEN_QUESTIONS.md`, D11/D12/D14 and materially affected D31/D32; `Evidence/P00/P00-S04-T002_Decision_Synchronization.md`.

**Steps:** record each selected/unsupported/unestablished route and resource with evidence/date, owner, conditions and resolution action. Update relevant owning specification records without duplicating exact contracts. Keep production adapters/capabilities disabled until their later implementation/enablement gates. Identify any material scope decision rather than silently replacing core outcomes.

**Acceptance:** Q-001–010 and affected G31 gates have consistent statuses and actionable dependencies. Passing feasibility is not a PASS on integrated release gates; failed positive checks remain open. No new spending, auth bypass, guaranteed recovery or optional feature becomes a runtime default.

**Verification/evidence:** cross-document decision/contract/identifier consistency review and safe diff inspection. Bind these now-defined P00 tasks to their applicable D32 rows during execution; documentation authoring alone does not update D32 task state.

### P00-S04-T003 — Produce a dependency-aware implementation handoff

- [x] **P00-S04-T003** — Tell downstream agents exactly what can proceed.

**Execution state (2026-10-08):** DONE; owner Codex; narrow task acceptance; no integrated release gate passed. [Evidence](Evidence/P00/P00-S04-T003_Downstream_Handoff.md).

**Depends on:** P00-S04-T002.  
**Read:** master §§4/6/9/12; protocol task/handoff rules; D31 limited milestones; D32.  
**Expected files:** `HANDOFF.md`, `PROGRESS.md`; `Evidence/P00/P00-S04-T003_Downstream_Handoff.md`.

**Steps:** list ready fixture/local development capabilities and blocked live/resource prerequisites separately. Give P01/P03/P05/P07/P09/P11/P12/P13 agents exact records, allowed route/profile/context, limits and next tasks; record branch/diff/prototype locations and checks. Describe no-go alternatives that preserve scope labels, including safe unsupported bookmarks and fixture preview.

**Acceptance:** a downstream agent can proceed without reselecting architecture or assuming unresolved permission. Missing mail blocks production account lifecycle, missing second source blocks full comparison, missing native proof blocks Android release and missing independent storage blocks operational release. Independent ready work remains available within authorization.

**Verification/evidence:** review every handoff claim against actual task/check/evidence state; no guessed task IDs for future unauthored phases, fake percentages or production-ready label. Handoff completion can coexist with a blocked phase.

### P00-S04-T004 — Run the phase closeout gate

- [ ] **P00-S04-T004** — Accept P00 only when every required task passes.

**Execution state (2026-10-08):** BLOCKED; owner Codex; all preceding 21 tasks required; six positive checks lack evidence. [Evidence](Evidence/P00/P00-S04-T004_Closeout.md).

**Depends on:** all preceding 21 P00 tasks DONE with applicable evidence, including every positive Sprint 03 check.  
**Read:** AGENTS.md completion rule; protocol §§7/9–10/15; master P00 exit; D28 §19; D31/D32.  
**Expected files:** `Evidence/P00/P00-S04-T004_Closeout.md`; phase/PROGRESS/HANDOFF/D32 records.

**Steps:** audit checkboxes and individual evidence; independently compare the two accepted source samples' material variant/public INR context and approved required uses; verify mail/Telegram/native/storage proof scope and resource/cost conditions. Reconcile all decisions, limits, blockers and downstream prerequisites. Reuse applicable evidence; rerun affected/failed checks only where justified.

**Acceptance:** all 22 task conditions pass, actual first/second routes and resource proofs exist, scope/records agree and no missing mandatory positive result is hidden. Integrated application gates remain separately pending. If a required result is unavailable, leave this task unchecked and P00 BLOCKED/IN PROGRESS as appropriate; record M0/no-go decisions without claiming phase completion.

**Verification/evidence:** full phase traceability/record audit and combined exact-variant review, with dated closeout outcome and remaining P01–P13 gates. No automatic branch merge, push, production enablement or deployment follows closeout.

## 8. Dependency index and progress calculation

The grouped references below mean the individual IDs defined above; they are not new tasks.

| Ready-work group | Principal dependency |
|---|---|
| S01-T001 baseline | Phase execution prerequisites |
| S01-T002/T003/T004 inventories | S01-T001; actual available information/access |
| S01-T005 resource baseline | S01-T002/T003/T004 |
| S02-T001 assessment procedure | S01-T001 |
| S02-T002–T005 candidate assessments | S02-T001; each independently assessed |
| S02-T006 selection | S01-T005 and four candidate assessments |
| S03-T001 guarded harness | S01-T005, S02-T001 and compatible existing tooling |
| S03-T002/T003 source probes | S03-T001, S02-T006 and each source's positive rights/entitlement/validation scope |
| S03-T004/T005 mail/Telegram | Relevant inventory/guard/proof/resource and authorization prerequisites |
| S03-T006 native build | Existing compatible build/signing/device route |
| S03-T007 storage round trip | Existing independent destination/key/resource prerequisites |
| S04-T001/T002/T003 reports | Completed assessments and reviewed available results; blockers remain explicit |
| S04-T004 closeout | All other tasks DONE; every positive required check passed |

At authoring on 2026-10-05, accepted progress was **0/22 tasks**; current acceptance is recorded above. Update each checkbox only after its applicable acceptance passes. Sprint states derive from their actual task records; phase state follows the closeout conditions. A completed research record, submitted permission question, emitted APK, mocked delivery or planned backup is not equivalent to positive verification.

Control records own consolidated evolving status; this phase owns its task checkboxes. Do not count a negative selection/no-go report as a successful source probe or close a phase merely because its documentation is complete. All 14 phase files now exist; the unchanged project denominator is 423 tasks.

## 9. Requirement and release traceability

| P00 task group | Requirement/dependency contribution | Later mandatory qualification |
|---|---|---|
| S01 resource inventory | NFR-001/008/010; FR-OPS-003/004; Q-002/004/005/009/010 | P01/P11/P12/P13; G31-02/06/07/08/09 |
| S02 per-store records/selection | FR-COLLECT-001/002; FR-LINK-003/004/005; BR-001/010/011; Q-001/003/006 | P05/P06/P07; G31-01/03/04 |
| S03-T001 harness | NFR-003/004/011/012; FR-LINK-002; safe preconditions for AS-010 | Production transport/integration tests P04/P05/P12 |
| S03-T002/T003 actual sources | FR-COLLECT-001/005; FR-PRICE-001/002; AS-014 prerequisite | Actual application observation/ranking and qualifying delivery P05/P07/P09/P13 |
| S03-T004 mail | FR-AUTH-001/002/004; NFR-001; Q-002 | Application lifecycle/challenge/recovery/session security P03/P11/P12 |
| S03-T005 Telegram | FR-NOTIFY-001/002/004; NFR-001; Q-007 | Full linking/rules/current dispatch/price-alert receipt P09/P13 |
| S03-T006 Android | FR-CLIENT-001; NFR-001/009/014; Q-004 | Complete product client/physical lifecycle/parity/update P11/P12 |
| S03-T007 backup resources | FR-OPS-003; NFR-010/012; Q-005/008/009 | Actual independent DB backup, reconciled restore and measured AS-015 P12/P13 |
| S04 decisions/handoff/closeout | NFR-015; FR-OPS-004; Q-001–010; G31-09 prerequisite | Complete real task/check/evidence audit at release |

These are contributions, not completion of every linked requirement. Each future execution binds actual task/check/evidence references into D32. Full G31-01–09 and AS-001–15 remain unverified by this phase-plan authoring and are closed only through their actual application/device/live/OPS procedures.

## 10. Evidence, stop conditions and final handoff

Every execution record identifies actual task/requirement references, owning policy/contract versions, tool/build/context, safe target/procedure, expected and observed outcomes, timestamps, limitations and next action. Store permissions and retained-fixture/evidence rules remain applicable; do not keep raw pages/price history beyond approved use simply because they are test artifacts.

Keep secrets, OTPs, mail/bot configuration, chat IDs, signing/encryption keys, private correspondence and production dumps out of tracked documentation. Reference protected records through safe IDs. Evidence/prototype ledgers are not production account or destination proof.

Stop the affected operation on unapproved/expired acquisition rights, unexpected host/redirect/private address, quota/billing change, access block, unsafe payload, missing material identity, unknown transmission or target mismatch. Record the actual outcome and resolve its prerequisite rather than trying another identity/proxy/private endpoint. A rejected source can remain an unsupported bookmark; it is not a zero-price observation.

The final execution handoff must state:

- Completed assessment tasks and accepted positive checks, each with evidence.
- First/second source identities or selection blocker, precise variant/context/required-use coverage, limits and revalidation conditions.
- Actual mail, Telegram, native and independent storage feasibility with the later tests still required.
- Existing resource/capacity facts and budgets/admission/recovery decisions awaiting later measurement.
- Current phase/task/check state, branch/revision/diff, private prototype locations and any uncertain effect outcome.
- Exact ready next work and blocked task/gate resolution conditions; no automatic external rollout.

If no qualifying source pair or resource path exists within the unchanged spending constraint, report that evidence-based result. Preserve a truthful limited preview/pilot option and the blocked original outcome. Do not guarantee future prices, unsupported store access or unconditional host-loss recovery to make the plan appear feasible.

At authoring on 2026-10-05, tasks were unstarted. On 2026-10-08, the assigned execution completed the scoped skeleton, inventories, independent assessments, offline harness and reports. P00 remains BLOCKED; resolve BLK-002–006 and confirm exact targets before positive checks. No active task, uncertain real effect, commit or remote action remains from this session.

### Current evidence review

Task definitions, dependencies, acceptance criteria and evidence filenames are unchanged. The 423-task project baseline remains intact. Directory creation does not accept P01 tasks. The [harness guide](../../scripts/feasibility/README.md), [readiness report](Evidence/P00/P00-S04-T001_Cadence_And_Readiness_Report.md), [progress](PROGRESS.md) and [handoff](HANDOFF.md) state exact scope and remaining prerequisites.
