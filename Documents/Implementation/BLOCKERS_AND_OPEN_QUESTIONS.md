# Blockers and Open Questions

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Snapshot date: 2026-10-06 (Asia/Calcutta)  
> Intended location: `Documents/Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md`  
> Status: initial prerequisite and qualification register; no executed provider/app failure recorded  
> Implementation: NOT STARTED; accepted tasks 0/423; active task None  
> Application, live, device, deployment and recovery verification: NOT RUN

## 1. Purpose and authority

Identify the exact dependency that prevents a task or claim, its affected scope and the evidence needed to resolve it. Keep missing records, undecided selections, external prerequisites, implementation defects and unexecuted qualification distinct. This document records current planning state; it does not begin application execution or declare all unstarted tasks BLOCKED.

Follow [AGENTS.md](../../AGENTS.md), [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md) §11 and the [master plan](00_Master_Implementation_Plan.md). [D31](../31_MVP_Scope_and_Future_Roadmap.md) owns included release scope; [D32](../32_Requirements_Traceability_Matrix.md) owns requirement/Q/scenario/gate references. [DECISIONS_LOG](DECISIONS_LOG.md) records settled choices and synchronized changes. [PROGRESS](PROGRESS.md) owns aggregates; phase files own atomic task checkboxes and acceptance.

D01–D32 references identify numbered files in the [documentation index](../README.md). Q identifiers retain their existing dependency meanings; BLK identifiers track concrete impediments. These record labels create neither new runtime enums nor new requirements. Attached Saar records supply no project execution evidence.

## 2. Initial snapshot and status meanings

| Category | Current record | Meaning |
|---|---|---|
| Confirmed control-record gap | BLK-001 OPEN | Required handoff and evidence-policy records are not yet authored; scope-specific execution prerequisites remain incomplete |
| Q-001–Q-010 | OPEN — UNVERIFIED | Existing policies/selections require actual implementation/resource/live/device/load/OPS qualification; no failed check is inferred |
| Executed application/provider defects | None recorded | No test result, outage, denial or implementation failure is established by this authoring sequence |
| Accepted partial task results | None; 0/423 | Document authoring is not atomic implementation acceptance |
| Active task / execution owners | None / unassigned | No task is claimed and no actual custodian is inferred |
| Mandatory G31-01–09 and AS-001–015 results | NOT RUN | All required acceptance remains open; none is passed or failed here |

**OPEN** means the record’s stated resolution evidence is absent. **UNVERIFIED** distinguishes a qualification not executed from an observed unavailable resource or failed check. On actual execution, record IN INVESTIGATION, BLOCKED or RESOLVED as appropriate, with dated evidence and affected scope. These are register labels; task status remains one of NOT STARTED, IN PROGRESS, BLOCKED or DONE under the protocol.

Mark a task BLOCKED only when its required acceptance is prevented by a named dependency in its actual assigned scope. Unwritten code is normally planned work; do not relabel every outstanding feature an external blocker. Fix owned defects rather than blaming providers. A narrow dependency blocks its dependent task/gate, not all independent work. A task needing a live result cannot become DONE because its fixture subset passed.

No due date, resource custodian, delivery entitlement or action approval is guessed. Qualification owners remain unassigned until execution establishes actual responsibility. A proposed solution, configuration value or completed inventory reporting “unknown” does not close a required positive-resource check.

## 3. Confirmed prerequisite record

### BLK-001 — Required execution context and evidence policy not yet authored

| Field | Record |
|---|---|
| State / class | OPEN — confirmed documentation prerequisite gap |
| First recorded / last reviewed | 2026-10-06 |
| Owner | Unassigned; future assigned implementation agent establishes startup context |
| Source | AGENTS §3; protocol §§3.3/9/11; P00 entry and task conventions |
| Observed evidence | Project file inventory and moved-name search at document authoring; no matching HANDOFF.md or Evidence/README.md found |
| Missing records | `Documents/Implementation/HANDOFF.md`; `Documents/Implementation/Evidence/README.md` |
| Present controls | AGENT_PROTOCOL, master, PROGRESS, DECISIONS_LOG, all 14 phase files and this blocker register |
| Other planned authoring aid | PHASE_TEMPLATE.md is not yet authored; it does not invalidate existing phase task lists |
| Affected work | P00-S01-T001 execution entry and tasks whose required startup/evidence records remain absent; later traceability/closeout records |
| Gate relation | G31-09 evidence completeness; all other gates still require their own actual evidence |
| Partial accepted results | None; no task checkbox changed |

**Resolution condition:** Required control/evidence records are available, contain truthful current state/policy consistent with D28/protocol, and have been read in the assigned execution context. Search again for relocated records before declaring continued absence. Establish actual owner, workspace/revision/changes, authorized task scope and safe environment when execution begins. Record the affected task and evidence; do not treat this draft as P00-S01-T001 completion.

**Next safe action:** Continue the requested one-file document-authoring sequence; create the missing documents only when requested or within an authorized implementation scope that covers the necessary records. This gap does not block drafting this file or routine independent review. Before feature execution, use complete prerequisites or record the precise remaining dependency and continue only independent authorized work.

**Closure limitation:** Authoring HANDOFF/Evidence policy would close this specific availability gap after review, not accept an app task, complete P00 or pass G31-09. The current filename request neither assigns application execution nor creates a pending permission request for future live actions.

Earlier PROGRESS availability notes are dated snapshots. DECISIONS_LOG now exists and this file is being authored; that historical text is not evidence of their current absence. No other file is edited by this request.

## 4. Open qualification register

All rows have **state OPEN — UNVERIFIED**, owner unassigned, last reviewed 2026-10-06, verification NOT RUN and no accepted partial implementation result. Evidence for this initial state is the authored specifications/task plans and current zero-acceptance ledger, not executed provider/device/host diagnostics. No confirmed external denial is recorded.

| ID | Dependency / evidence still required | Owning specs | Affected coverage | Gate |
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

These are initial tracking records for existing obligations. “Policy specified” means the decision is already normative; it does not prove code or resources meet it. Detailed task dependencies and accepted results must be checked before execution. D28’s dataset/workload is a measurement definition, not an admission guarantee.

## 5. Resolution records by dependency

Each record inherits the state, date, owner, initial evidence and partial-result fields in §4. Affected task groups are dependency/qualification pointers, not assignments or predecessor waivers. The owning phase plan remains authoritative for exact acceptance and ordering.

### Q-001 — Store permissions, first/second selection and live coverage

**Known / unverified:** No store is selected or approved by the current plans. Amazon India, Flipkart, Myntra India and Nutrabay are candidates. No independently qualified route, current rights record or same-variant live observation is established.

**Affected tasks/phases:** P00-S02-T001–P00-S02-T006; P00-S03-T002/P00-S03-T003; P05, P07; P13-S03-T003/P13-S03-T004.  
**Settled baseline references:** DEC-005/009/010; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Select two independently permitted sources using dated method/profile/context/limits and collection/history/derivation/notification rights evidence. Perform authorized bounded source checks and later actual integrated same-variant/context acquisition/comparison. Preserve rejected/unsupported candidates and required retention/deletion conditions.

**Next safe action:** During assigned P00 assessment, inspect current primary source policies and existing rights/resources, then define a bounded procedure and exact reference purchase before traffic. No automated-access support follows from a public page, popularity or a supplied URL.

**Independent work and limits:** Safe link validation, unsupported-bookmark presentation and synthetic adapter/matching fixtures can proceed with their own prerequisites. No live enablement, access-control bypass, credential capture or paid proxy fallback. Two unrelated products or two URLs from one store do not satisfy coverage.


### Q-002 — Existing authentication-mail route and full lifecycle

**Known / unverified:** Restricted allowlisted registration, email proof and password/recovery/session policy are selected. A viable existing no-additional-cost route and actual verification/recovery receipt have not been established; no account lifecycle has been implemented here.

**Affected tasks/phases:** P00-S01-T004; P00-S03-T004; P03; P11; P12; P13-S03-T002.  
**Settled baseline references:** DEC-006/007; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Identify the actual existing mail route/custodian, limits and suitable configuration. Verify real controlled-user challenge and recovery receipt, then integrated restricted admission, proof expiry/single-use, renewal/revocation, sensitive actions, deletion and two-owner isolation under the contracts.

**Next safe action:** Inventory existing mail resources without exposing credentials; separate preliminary transport feasibility from integrated lifecycle acceptance. Assess current delivery conditions before authorized sends.

**Independent work and limits:** Deterministic challenge/abuse/session tests may proceed using fake transports. Allowlisting is not mailbox proof. No operator verification toggle, shared default account, SMS substitution or mandatory paid provider closes this dependency.


### Q-003 — Permitted cadence, durable work and measured reliability

**Known / unverified:** D15/D16 specify schedule, retries and freshness. The actual source-approved cadence, queue/database behavior, closed-client work and measured effective timing are unverified. A requested interval is not an observed supported schedule.

**Affected tasks/phases:** P00-S04-T001; P06; P12-S03-T003; P13-S03-T008.  
**Settled baseline references:** DEC-012; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Verify source-specific permitted cadence, actual shared eligible demand, durable occurrence/claim fencing, bounded distinct attempts, restart recovery and cancellation. Measure backlog/load/effective cadence and truthful observation age against the actual admitted envelope.

**Next safe action:** Read the existing domain limits and qualified source records; establish real isolated PostgreSQL/pg-boss assertions before bounded measured/live acceptance. Freeze source and resource conditions with each result.

**Independent work and limits:** Independent scheduling/transaction fixtures and SQL tests can progress within authorized isolated scope. A client timer, in-memory queue, exact-clock promise or duplicate retry loop does not replace the required backend evidence.


### Q-004 — Browser and signed physical Android support

**Known / unverified:** Web plus signed Android is included; Android 12+ is the initial project target, pending owner-phone support-floor validation. Existing build/signing/device/update resources and accepted browser/assistive matrix are unknown. iOS remains conditional later scope.

**Affected tasks/phases:** P00-S01-T003; P00-S03-T006; P10; P11; P12-S01; P13-S03-T007/P13-S03-T009.  
**Settled baseline references:** DEC-003/005/007/016; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Inventory viable existing local tools/hardware, actual phone/OS and key custody. Resolve compatible pinned build dependencies; verify signed product-app physical install/update, lifecycle, included-flow parity, browser/native conflicts, accessibility and measured performance on recorded supported rows.

**Next safe action:** Establish actual resources and supported-device candidates, then follow P01 compatibility locking and P11 physical distribution procedures. Record a changed floor only through synchronized D24/D31 decisions and evidence.

**Independent work and limits:** Native components, typed transports and deterministic lifecycle work may progress when local prerequisites are met. A build/emulator/screenshot cannot close physical acceptance. No paid cloud builder, public-store fee or web-only relabeling is an automatic substitute.


### Q-005 — Actual host, reserves and independent storage resources

**Known / unverified:** The user has an existing server and domain. Concrete host/origin identity, administrator/DNS/TLS access, OS/architecture, shared workloads, measured reserve, delivery limits and suitable independent backup destination have not been inventoried or accepted.

**Affected tasks/phases:** P00-S01-T002/P00-S01-T004/P00-S01-T005; P00-S03-T007; P12-S03/P12-S04; P13-S01/P13-S02.  
**Settled baseline references:** DEC-001/018/019; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Record attributable existing-resource inventory, owners/access, workload reserve, storage/network/pool limits and suitable independent storage/key custody. Verify the installed target and recovery resources through capacity, deployment and restore tasks; stay within zero additional spending.

**Next safe action:** Collect authorized read-only measurements or attributed owner-supplied facts. Distinguish unknown access from unavailable resources. Prepare a concrete target plan while retaining unrelated workloads and current service ownership.

**Independent work and limits:** Local/isolated preparation can progress with its own resources. Do not infer capacity from a domain or require permanent staging without headroom. No global stop, blind host upgrade, new paid capacity or same-host backup substitute.


### Q-006 — Exact price, matching and historical-signal implementation

**Known / unverified:** D13/D16/D17 and D25/D26 already specify identity, money, exclusions, history/formulas and readiness. No applicable independent implementation acceptance is established. This is a qualification obligation, not a request to redesign settled policies.

**Affected tasks/phases:** P04/P05/P07/P08; P11; P12-S01-T007; P13-S03-T004/P13-S03-T009.  
**Settled baseline references:** DEC-010/011/013/015; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Verify exact identity/context/basis/currency eligibility, integer monetary arithmetic, unknown fees, anomaly and stale/failure semantics. Independently verify weighted-history/readiness, gaps, windows, corrections and reproducible signals; present accurate cold states and accessible chart alternatives.

**Next safe action:** Implement and verify the owning contracts using independent expected results and guarded synthetic fixtures. Preserve provenance and current knowledge/version boundaries. Accumulate genuine history where live readiness requires it.

**Independent work and limits:** Deterministic correctness work is independently possible with complete prerequisites. No MRP-as-usual-price, null-to-zero, manufactured history, frequency-biased mean or unsupported future-best-price claim. Insufficient live history can be an accepted honest cold state; never hide missing readiness.


### Q-007 — Private Telegram linkage and qualifying actual receipt

**Known / unverified:** D18/D20/D26 settle linkage, episode, quiet-hour, expiry and uncertainty policy. Current bot/private-chat configuration, provider conditions, ownership proof and real qualifying product-alert receipt have not been established.

**Affected tasks/phases:** P00-S01-T004; P00-S03-T005; P09; P11; P13-S03-T005/P13-S03-T006.  
**Settled baseline references:** DEC-014/017; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Validate current no-additional-cost provider configuration/limits and account-owned private destination with deliberate proof/confirmation. Verify episode/race/expiry/current-dispatch controls and an actual qualifying price-alert receipt from the integrated permitted-source path, attributed to the current event/destination.

**Next safe action:** Prepare bounded authorized controlled-chat procedures and safe evidence before real sends. Keep connection feasibility/tests separate from a legitimately qualifying target rule or truly ready below-usual signal.

**Independent work and limits:** Synthetic delivery/race tests may progress independently. Provider acceptance is not receipt/read evidence, a test message is not AS-014, and uncertain transport must not be blindly replayed. No unrelated recipient or general broadcast is authorized.


### Q-008 — Deletion, retention and security/effect restore reconciliation

**Known / unverified:** Retention/deletion, shared-data and recovery policies are specified. Actual cleanup, revocation, independently retained reconciliation inputs, crypto-writer safety and restored-effect suppression are unverified.

**Affected tasks/phases:** P03/P04/P08/P09; P12-S04; P13-S04-T002/P13-S04-T003/P13-S04-T004.  
**Settled baseline references:** DEC-007/008/017/019; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Verify deletion/retention and shared-fact rights consequences, credential/session revocation and complete recovery input coverage. Restore fresh isolated sensitive data; reconcile privacy/auth/source rights, key/counter state and historical/uncertain effects before selectively reopening access/effects under D30.

**Next safe action:** Define the actual recovery bundle and independently usable keys/security journals, then execute isolated negative/fault/reconciliation tests and actual OPS rehearsal with effects closed.

**Independent work and limits:** Isolated cleanup/security tests can proceed. A nominal journal interval does not prove the final tail exists. Unknown deletion/revocation/rights/attempt tails retain quarantine; an older valid password or queued historical event cannot justify reopening or resend.


### Q-009 — Measured workload, budgets, refresh and recovery limits

**Known / unverified:** Workload, compatibility, refresh and recovery policies are documented, but actual target/device measurements are absent. D28’s reference workload does not establish supported production capacity or admission maxima.

**Affected tasks/phases:** P00-S01-T005; P10/P11; P12-S03; P12-S04-T008; P13-S01/P13-S03/P13-S04.  
**Settled baseline references:** DEC-003/004/012/018/019; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Measure API/database/queue/hash/client resource contention, retention/storage pressure, closed-client cadence and headroom against the actual deployment/device rows. Freeze compatible explicit numerical admission/resource limits. Demonstrate usable independent reconciled restore and supported ordinary-data RPO ≤24h/core RTO ≤4h under D30’s prerequisites.

**Next safe action:** Establish isolated actual-resource measurement and representative bounded load, then record scope, samples/limits/reserve and justified numeric decisions in owning specifications. Include reconciliation time in recovery measurements.

**Independent work and limits:** Bounded local measurement can progress independently. Test-data size, average latency, a build or usable-looking file is not a guarantee. No blanket host-loss, PITR, HA or zero-downtime promise; incomplete keys/resources/reconciliation leave the affected claim open.


### Q-010 — Frozen admission and complete release evidence

**Known / unverified:** D31 selects private web/Android two-store MVP and defers OPT-001–010. Deployment-specific account/catalog admission and complete actual requirement/task/check/evidence bindings remain pending. Plans define 423 tasks; none is accepted.

**Affected tasks/phases:** P00-S04; P12-S03-T007/P12-S04-T011/P12-S04-T012; P13-S04-T007–P13-S04-T010.  
**Settled baseline references:** DEC-005/015/020; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Freeze evidence-based admission/workload/resource limits and synchronize affected specifications. Bind every included FR/NFR/BR, journey/scenario and G31 gate to actual accepted tasks/checks/current evidence; close mandatory defects/dependencies and record accurate supported limitations, release notes and operator/user handoff.

**Next safe action:** During execution, maintain actual D32 bindings and separate fixture, database, browser, physical, LIVE and OPS outcomes. Reconcile P12 qualification and P13 current target acceptance before full release classification.

**Independent work and limits:** Complete independent accepted tasks without inventing global release readiness. M1–M3 may be truthful preview/pilot labels; M4 is a candidate, M5 needs authorized verified deployment/operations. Optional scope is not a core blocker or an automatic assignment.


## 6. Which decisions are still questions?

Keep pending resource facts separate from settled product policy:

| Area | Settled baseline | Remaining selection or evidence |
|---|---|---|
| Budget / backend | Zero additional spending; one shared Node backend | Existing-resource feasibility, capacity and safe action scope |
| Store count / input | At least two qualified live stores; supplied URLs first | Actual first/second source, permitted route/profile/context/limits |
| Authentication | Restricted email/password, real email proof/recovery, defined web/native transports | Actual existing mail route and lifecycle/security acceptance |
| Mobile | Signed Android included; iOS conditional later | Physical phone/tool/signing/update route and measured support-floor/matrix |
| Signals | Exact money and D17 weighted baseline/readiness | Implemented independently verified arithmetic and genuine history/readiness |
| Notifications | Personal rules and proved private Telegram destination | Current provider configuration and actual qualifying receipt |
| Deployment/recovery | Existing single host, safe environment guards, independent backup/reconciled restore | Actual target/storage/keys, resource limits and measured objectives |
| Admission/release | Private full MVP and deferred OPT scope | Numeric measured limits, actual evidence bindings and current acceptance |
| Branding | Personal Price Tracker is the working title | Final name remains undecided; nonblocking for independent work |

Do not request the user to repeat confirmed requirements or choose a paid fallback. Routine reversible technical details can be resolved within the existing architecture. A material unresolved product choice needs concrete options/impacts after independent preparation; record its decision and synchronize specifications under protocol §11.2. Nothing in this register asks a new user question or grants new live-action authorization.

Optional/deferred requirements OPT-001–OPT-010 and conditional iOS release are not missing core dependencies. Promoting them requires explicit scope/contracts and budget/resource qualification. Do not add them to the 423-task baseline or label them failed. Product naming likewise receives no invented mandatory gate.

## 7. Updating, closing and reopening records

When a real impediment appears, allocate the next unused `BLK-NNN` and capture:

| Field | Required actual record |
|---|---|
| Identity / type | Specific missing contract, conflicting contract, unavailable resource, provider restriction, permission boundary or owned defect |
| State and dates | First observed, last reviewed and actual investigation/block/resolution state |
| Affected scope | Task/phase, requirement/Q/AS/G31 and precise acceptance prevented; avoid blanket project blocking |
| Observation | Safe reproducible procedure, revision/config/target/device/date and bounded redacted evidence; distinguish report, measurement and inference |
| Owner | Assigned resolver and actual resource custodian where known; use unassigned if unknown |
| Partial results | Accepted tasks/checks with evidence and limits; fixture/SQL/browser/physical/LIVE/OPS kept distinct |
| Resolution condition | Concrete result needed, not “investigate” or “ask permission” without its covered action/resource |
| Next action | Small safe step and dependent action boundary; list independent authorized work |
| Decision impact | Related DEC entry and owning specification/test/migration compatibility updates if material |
| Closure / revalidation | Actual evidence, remaining limits, review validity and triggers for reopening |

A failed app assertion is an owned defect until evidence establishes another cause. Record a source denial/limit only when observed or supported by applicable evidence, and keep the route disabled/degraded. Do not convert a CAPTCHA/access-control response into permission to bypass. Missing credentials/access is distinct from a demonstrated provider outage; keep secrets out of this record.

On resolution, review actual evidence against every stated condition. A preliminary P00 transport/storage/build result may close its narrow feasibility dependency while later integrated G31/AS acceptance stays open. Assign a new explicit scope record or retain unresolved conditions; do not mark the whole Q/gate closed from one partial result. Freeze current rights/configuration/device/target scope and revalidate if it changes.

Synchronize the owning task, D32 bindings, PROGRESS and HANDOFF during execution; update DECISIONS_LOG and owning domain/D25/D26/client/environment specifications for a material decision. Resolve contract conflicts before dependent code. Preserve stable identifiers and defect/evidence history. A changed task denominator requires a traceable decision; cancelled or deferred work is never DONE.

Do not delete a resolved record. Retain dated closure evidence and link later recurrence/reopening; invalidate affected previous PASS claims when acceptance is no longer supported. Keep current effect/target uncertainty explicit and follow persisted outcome reconciliation before replaying a mutation or external send. A provider-accepted but uncertain outcome is not automatically retryable.

## 8. Evidence and release boundaries

Use [D28](../28_Testing_Strategy_and_Test_Data.md), [D29](../29_Deployment_and_Environment_Standards.md), [D30](../30_Monitoring_Backup_and_Recovery.md) and the required evidence policy when available. Retain attributable safe evidence links and scope, not credentials, tokens, key material, raw cookies/headers, OTPs, signing secrets, private destinations or backup contents. Expected Evidence paths in phase plans are future outputs, not executed records.

All G31 gates remain NOT RUN. In particular, store support needs independent current permitted same-variant live evidence; mail needs real lifecycle receipt; Telegram needs actual qualifying product-alert receipt; Android needs signed physical install/update/parity; OPS needs independent usable backup and security-reconciled isolated restore. Configuration flags, mocks, connection tests, build output, checksums and monitor heartbeats cannot replace those outcomes.

M0–M5 are capability labels, not deadline or percentage commitments. An evidence-based no-go report can complete its report task without completing positive P00 checks or the full phase. Independent fixture tasks may be accepted while separate live tasks remain BLOCKED; phase exits still need all required acceptance. If a mandatory no-spending prerequisite cannot be met, retain a truthful preview/pilot/full-release limitation instead of silently weakening web-plus-Android/two-store/mail/Telegram/recovery scope.

## 9. Snapshot history and next use

| Date | Update | Implementation effect |
|---|---|---|
| 2026-10-06 | Initial BLK-001 and Q-001–Q-010 register authored from actual control inventory and project specifications; documented nonblocking final-name question | None; all 423 atomic tasks remain unstarted/unchecked and all application/release checks NOT RUN |

No application tests, store/provider traffic, notification, deployment, restore or external resource inventory is performed by authoring this file. No new decision, phase completion, commit, binary or live support is asserted.

During the next authorized implementation session, read the current controls and owning task, search moved records, update actual availability and assign one task/owner with satisfied prerequisites. P00-S01-T001 remains the planned execution-baseline candidate, not a currently claimed ready task. Keep narrow missing dependencies visible and continue only independently authorized work with complete contracts/resources; do not manufacture a BLOCKED or DONE state from planning text.
