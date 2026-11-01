# Blockers and Open Questions

> Project: Personal Price Tracker — working title
> Document version: 1.1.0
> Snapshot date: 2026-11-01 (Asia/Calcutta)
> Status: P00 positive checks BLOCKED; P02 Android component runtime pending
> Accepted tasks: 62/423; P01 DONE; P02 4/22, P03 22/30 (see PROGRESS for current execution)
> Live/device/deployment/recovery verification: NOT RUN

## 1. Purpose and authority

Track concrete impediments separately from integrated qualification obligations. [AGENTS](../../AGENTS.md), [protocol](AGENT_PROTOCOL.md), [phase plan](Phase_00_Feasibility_and_Store_Access_Validation.md), [D31](../31_MVP_Scope_and_Future_Roadmap.md), [D32](../32_Requirements_Traceability_Matrix.md) and owning specifications remain authoritative. [PROGRESS](PROGRESS.md) owns aggregates; [DECISIONS_LOG](DECISIONS_LOG.md) owns material selections.

OPEN means the stated resolution evidence is absent; RESOLVED preserves dated closure. A named dependency blocks its actual dependent task, not all independent work. Inventory/report acceptance with explicit unknowns cannot pass a positive check. The user's existing-resource ownership is preserved; unavailable details are not classified as absent resources.

## 2. Current snapshot

| Category | Current record |
|---|---|
| Historical control gap | BLK-001 RESOLVED |
| Concrete prerequisites | BLK-002–008 OPEN |
| P00 | 15 DONE, 7 BLOCKED; six positive checks NOT RUN and closeout not executable |
| Actual application/provider failures | None; public policy findings do not prove an attempted account denial |
| Narrow accepted work | P00 inventories/assessments/harness/reports plus P01 local foundation, 21/21; no live qualification |
| P02 | Four token/web-theme tasks accepted; native adapter automated checks are partial until Android runtime inspection |
| Integrated Q/G31/AS qualification | Q-001–010 OPEN; all G31 and AS results NOT RUN |

## 3. Concrete prerequisite records

### BLK-001 — Execution context and evidence-policy availability

**State:** RESOLVED on 2026-10-08; first recorded 2026-10-06. The historical inventory found HANDOFF/Evidence policy missing during authoring. Current HANDOFF, blocker/decision/progress controls, PHASE_TEMPLATE and Evidence/README exist and were inspected. See [P00-S01-T001](Evidence/P00/P00-S01-T001_Execution_Baseline.md). This closes availability only, not any application/release gate. No placeholder controls were needed.

### BLK-002 — Host/domain identity, access and capacity unknown

**State:** OPEN; reviewed 2026-10-08; follow-up owner Codex, resource custodian pending. [Host inventory](Evidence/P00/P00-S01-T002_Host_And_Domain_Inventory.md) passes with unavailable details. Server/domain remain confirmed existing resources.

**Affected:** P00-S03-T007's resource/independence review; Q-005/009/010; later P12/P13 capacity/deployment/recovery. Resolve with nonsecret host/domain identity, attributable OS/hardware/storage/shared-workload facts, DNS/TLS/administrative control, limits and protected access. Confirm exact targets before remote checks. Do not deploy or alter DNS/firewall during inventory.

### BLK-003 — Mail and Telegram routes/controlled destinations unknown

**State:** OPEN; reviewed 2026-10-08; follow-up owner Codex, service custodians pending. [Delivery inventory](Evidence/P00/P00-S01-T004_Delivery_And_Backup_Inventory.md) records no route or destination details.

**Affected:** P00-S03-T004/T005; Q-002/007; G31-02/05 prerequisites. Resolve mail with existing authorized service/sender, current transactional terms/quotas and a controlled inbox. Resolve Telegram separately with bot custody and deliberate private-chat control proof. Protected tokens/configuration and exact destination/message confirmation must precede reviewed transport and one intended send. Provider acceptance is not confirmed receipt; uncertainty requires reconciliation.

### BLK-004 — Compatible native tooling, physical phone and signing custody unverified

**State:** OPEN; reviewed 2026-10-08; follow-up owner Codex, device/key custodian pending. [Native inventory](Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md) identifies Node 24.13.1, pnpm 8.7.5, Java 8 and SDK API 32–34 outside PATH; compatible tooling is not established.

**Affected:** P00-S03-T006; Q-004/009; G31-06 prerequisite. Resolve with actual phone model/OS/region, compatible pinned Expo/native/JDK/SDK toolchain and protected reusable signing key. Confirm exact physical install/update target. Then build an inert private prototype and verify signed release launch plus same-key update. No paid build/public-store path is required by default.

### BLK-005 — Independent encrypted storage and recoverable keys unknown

**State:** OPEN; reviewed 2026-10-08; follow-up owner Codex, storage/key custodian pending.

**Affected:** P00-S03-T007; Q-005/008/009; G31-08 prerequisite. Resolve with actual existing independent destination/failure domain, usable capacity/retention/limits, protected access and independently recoverable encryption/configuration keys. Confirm exact synthetic object and cleanup scope, then perform the encrypted transfer/retrieve/decrypt/content round trip. Same-host copies or checksums alone cannot close it.

### BLK-006 — No independently qualifying source pair or exact purchase unit

**State:** OPEN; reviewed 2026-10-08; assessment owner Codex, entitlement custodian pending. Four independent [assessment records and selection](Evidence/P00/P00-S02-T006_Candidate_Selection.md) exist; no first/second source is assigned.

**Affected:** P00-S03-T002/T003, P00-S04-T004; Q-001/003/006; G31-01 and later AS-014. Resolve with actual existing route entitlement and current permission for acquisition, private web/native display, comparison, retained history, derivation/evidence, internal reuse and Telegram content as required. Establish safe route/limits, public INR context and one exact common packaged purchase unit with material attributes. Confirm exact bounded targets and review the appropriate transport before real samples.

Amazon's conditions, Flipkart's unknown actual entitlement, unavailable retrieved Myntra terms and Nutrabay's scraping restriction are separate findings. Do not infer global account impossibility or use undocumented HTML/rendering endpoints. Assessing other stores requires an explicitly scoped additional task; no new spending or provider outreach is authorized.

### BLK-007 — P02 Android component runtime inspection pending

**State:** OPEN; observed/reviewed 2026-10-10. Resolver Codex; runtime/resource scheduling with user. This is separate from BLK-004's physical signing/distribution obligation.

**Affected:** P02-S01-T005 native runtime inspection and the native/combined acceptance of dependent tasks. Approved website scopes use their separately recorded prerequisites. Native component tests and Metro export cannot replace runtime inspection or TalkBack review; Narrator belongs to separate web qualification.

**Observation:** Windows host has 7.83 GiB usable RAM, eight logical CPUs and about 44.2 GiB free on C:. Preflight measured free RAM between 0.8 and 1.44 GiB; subsequent bounded metadata capture measured 1.37 GiB. Existing emulator33.1.24 has no AVD/system image. Official [emulator guidance](https://developer.android.com/studio/run/emulator) recommends 16 GB for the best Android Studio emulator experience and warns that smaller hosts may run poorly; this is guidance, not a claim that this host cannot run an isolated emulator. After being offered a memory-preparation step, the user explicitly replied “Leave Android runtime verification pending”. No system image download, new AVD, emulator startup or device install was performed.

**Partial work:** Native numeric mappings, OS/explicit intent, safe-area/navigation/status-icon adaptation, enum-only namespaced storage and race/failure tests are implemented. [T005 evidence](Evidence/P02/P02-S01-T005_Implement_Native_Token_And_Theme_Adaptation.md) records actual automated outcomes and limits. Four preceding P02 task commits remain accepted.

**Resolution condition / next action:** When the user is ready for Android runtime verification, recheck free memory/storage/acceleration; provision only the approved task-owned API36 x86_64 emulator under `%LOCALAPPDATA%/PriceTracker/P02/`, with two CPUs and bounded memory, using official compatible tooling and Expo Go. Inspect both themes, live OS changes, chrome, safe areas, scrolling and large text; record actual results before accepting T005. Then create the galleries and supply guided assistive-technology review steps under their owning tasks. Do not alter BIOS/Hyper-V/global tooling or substitute a physical target without confirming it.

**Decision impact:** DEC-029 records native deferral; DEC-030 and the approved website-first overlay permit independently verified web scopes and implementation milestone merges. No acceptance contract or 423-task denominator is changed. Preserve the native checkpoint and do not merge P02 as completed while its original obligations remain open.

### BLK-008 — Remote Expo57 patch recommendations differ from the frozen baseline

**State:** OPEN; first observed/reviewed2026-10-29. Resolver Codex for a controlled toolchain compatibility task; no external custodian required. Affects the online latest-recommendation check and future P11 native qualification, not independently ready website/backend work or the injected P03 controller's actual-bundle acceptance.

**Observation:** `expo install --check` online returns nonzero for existing pins: metro-runtime57.0.16→~57.0.17, Expo57.0.27→~57.0.31, constants57.0.21→~57.0.22, linking57.0.12→~57.0.13, router57.0.25→~57.0.29, jest-expo57.0.5→~57.0.6. This is a current remote recommendation, not an observed runtime failure. The user-approved plan preserves verified P01 framework pins; no silent patch upgrade, forced peers or checker exclusion was applied. New SecureStore57.0.4/Crypto57.0.4 satisfy the installed57.0.27 map. [P03 controller evidence](Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) records actual installation/test/export results separately; an offline map pass cannot close this online row.

**Resolution:** review the exact same-family patch changes as a controlled maintenance scope, update the compatibility matrix/lock together if selected, and rerun required installation/static/Jest/Metro/runtime checks. Preserve prior attributed evidence; do not claim newest-patch compatibility or native device qualification meanwhile. Continue ready website/backend tasks without an emulator. Related implementation disposition: DEC-042; D03/D24 own affected documentation. No phase/task denominator changes.

## 4. Open qualification register

All Q records remain **OPEN — UNVERIFIED for integrated release**, reviewed 2026-10-08. Codex owns this session's assessment follow-up; actual resource custodians remain unassigned. Five inventories, six store/procedure assessments, the offline harness and three reports have narrow task acceptance. Public policy restrictions are recorded independently; no retailer request was made and no actual account-level denial is inferred. See the concrete BLK records and P00 evidence for partial findings.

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

**Known / unverified:** No store is selected or approved by the current plans. Amazon India, Flipkart, Myntra India and Nutrabay are candidates. Four dated public-policy assessments exist, but no independently qualifying route/full-use entitlement or same-variant live observation is established.

**Affected tasks/phases:** P00-S02-T001–P00-S02-T006; P00-S03-T002/P00-S03-T003; P05, P07; P13-S03-T003/P13-S03-T004.  
**Settled baseline references:** DEC-005/009/010; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Select two independently permitted sources using dated method/profile/context/limits and collection/history/derivation/notification rights evidence. Perform authorized bounded source checks and later actual integrated same-variant/context acquisition/comparison. Preserve rejected/unsupported candidates and required retention/deletion conditions.

**Next safe action:** Resolve BLK-006 with actual existing entitlement and full required-use permission; select two qualifying stores and an exact common purchase unit before any bounded traffic. No automated-access support follows from a public page, popularity or a supplied URL.

**Independent work and limits:** Safe link validation, unsupported-bookmark presentation and synthetic adapter/matching fixtures can proceed with their own prerequisites. No live enablement, access-control bypass, credential capture or paid proxy fallback. Two unrelated products or two URLs from one store do not satisfy coverage.


### Q-002 — Existing authentication-mail route and full lifecycle

**Known / unverified:** Restricted allowlisted signup, bound provisional credentials, atomic email proof and durable isolated fake-mail foundations are implemented with local evidence. Full session/recovery/action/deletion/client lifecycle and actual verification/recovery receipt remain pending. A viable existing no-additional-cost route/host has not been established; no production account journey or mailbox receipt is claimed. See the P03 task evidence and current PROGRESS rather than this originally planning-only note for executed scope.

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

**Known / unverified:** Web plus signed Android is included; Android 12+ is the initial project target, pending owner-phone support-floor validation. Local tooling is inventoried in P00-S01-T003; compatible pins, physical phone/signing/update resources and accepted browser/assistive matrix remain unverified. iOS remains conditional later scope.

**Affected tasks/phases:** P00-S01-T003; P00-S03-T006; P10; P11; P12-S01; P13-S03-T007/P13-S03-T009.  
**Settled baseline references:** DEC-003/005/007/016; original owning specifications in §4 remain authoritative.

**Resolution evidence:** Inventory viable existing local tools/hardware, actual phone/OS and key custody. Resolve compatible pinned build dependencies; verify signed product-app physical install/update, lifecycle, included-flow parity, browser/native conflicts, accessibility and measured performance on recorded supported rows.

**Next safe action:** Establish actual resources and supported-device candidates, then follow P01 compatibility locking and P11 physical distribution procedures. Record a changed floor only through synchronized D24/D31 decisions and evidence.

**Independent work and limits:** Native components, typed transports and deterministic lifecycle work may progress when local prerequisites are met. A build/emulator/screenshot cannot close physical acceptance. No paid cloud builder, public-store fee or web-only relabeling is an automatic substitute.


### Q-005 — Actual host, reserves and independent storage resources

**Known / unverified:** The user has an existing server and domain. The inventory is accepted with concrete host/origin identity, administrator/DNS/TLS access, OS/architecture, shared workloads, measured reserve, delivery limits and suitable independent backup destination explicitly unknown; positive resource checks remain open.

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

Use [D28](../28_Testing_Strategy_and_Test_Data.md), [D29](../29_Deployment_and_Environment_Standards.md), [D30](../30_Monitoring_Backup_and_Recovery.md) and the existing [evidence policy](Evidence/README.md). Retain attributable safe evidence links and scope, not credentials, tokens, key material, raw cookies/headers, OTPs, signing secrets, private destinations or backup contents. P00 evidence paths now contain dated records; positive-check procedure records explicitly remain NOT RUN.

All G31 gates remain NOT RUN. In particular, store support needs independent current permitted same-variant live evidence; mail needs real lifecycle receipt; Telegram needs actual qualifying product-alert receipt; Android needs signed physical install/update/parity; OPS needs independent usable backup and security-reconciled isolated restore. Configuration flags, mocks, connection tests, build output, checksums and monitor heartbeats cannot replace those outcomes.

M0–M5 are capability labels, not deadline or percentage commitments. An evidence-based no-go report can complete its report task without completing positive P00 checks or the full phase. Independent fixture tasks may be accepted while separate live tasks remain BLOCKED; phase exits still need all required acceptance. If a mandatory no-spending prerequisite cannot be met, retain a truthful preview/pilot/full-release limitation instead of silently weakening web-plus-Android/two-store/mail/Telegram/recovery scope.

## 9. Snapshot history and next use

| Date | Update | Implementation effect |
|---|---|---|
| 2026-10-06 | Initial BLK-001/Q register authored | Historical: 0/423 accepted |
| 2026-10-08 | BLK-001 resolved; BLK-002–006 recorded after assigned P00 execution | 15/22 P00 tasks accepted; six positive checks and closeout blocked; 15/423 overall |
| 2026-10-10 | P01 local foundation accepted; live prerequisites unchanged | 21/21 P01; 36/423 overall; BLK-002–006 remain OPEN |

The original absence/no-execution notes describe the authoring snapshot only. Current controls, phase template and evidence policy are present. Main contains the preserved legacy foundation snapshot `441e29b` and recovery reconciliation merge `a78c609`. P02 work is on `phase/02-design-system-and-shared-components`; accepted task commits are required. This session performed no remote action.

Next action: continue ready website scopes using the registry and current HANDOFF. Resume native runtime preparation only when the user requests it; no emulator now. P00 needs the nonsecret prerequisites in BLK-002–006 and exact-target confirmation before live procedures. No mandatory release gate is passed.

## Website-first blocker interpretation — 2026-10-10

BLK-007 still blocks native runtime acceptance; approved web scopes can proceed using documented web/backend prerequisites. BLK-002–006 remain open. Full D23 real browser/version/phone/Safari and manual accessibility coverage is still mandatory for website qualification; no resource is inferred available. See [execution overlay](WEB_FIRST_EXECUTION_PLAN.md).

2026-10-21 web update: available Chromium, WebKit and installed Chrome/Edge primitive automation has passed with enforcing CSP, with exact dates and scope in the coverage record. Firefox engine launch failed locally with `spawn UNKNOWN`; its scenarios remain unrun. This does not close current/previous stable release rows, Firefox/ESR, Safari/macOS, real phones or manual accessibility. The user explicitly left Windows Narrator review pending. [Coverage](Evidence/P02/P02-S02-T008_Browser_Coverage.md) and the [review procedure](Evidence/P02/P02-S02-T008_Manual_Web_Review_Procedure.md) retain exact remaining obligations; continue independent website implementation.


2026-10-24 implementation update: reusable P02 web foundations are locally integrated through 8b328da77105acfe2c3c26994c64eb01017912d0. [Updated browser coverage](Evidence/P02/P02-S03-T006_Browser_Coverage.md) records Chromium156.0.8078.4, Chrome155.0.8059.86, Edge155.0.4283.62 and WebKit27.2 within their actual synthetic scope. Full version/device/browser/manual qualification remains open; Firefox launch was not retried without a changed condition. Narrator and Android runtime remain deferred. BLK-002–007 and all live/operational prerequisites remain open. Continue the assigned P03 baseline; no unrelated native gate blocks isolated backend implementation.

2026-10-25 implementation update: P03 primitive abuse-admission checks pass; they do not close any resource/live/browser/native blocker. Narrator/manual review remains deferred by the user, as does Android runtime. Continue ready website/backend work; [task evidence](Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md) and PROGRESS distinguish accepted primitives from complete authentication or delivery.

## Q-008 refinement — expired browser-context representation (DECIDED, 2026-11-01)

P03-S03-T006 found a concrete frozen-model/retention conflict: D25 requires nonnull browser-context digest/key and a session FK to that context; a family issued near the end of the context's30-day life can remain within its own absolute lifetime for weeks afterward. D30 requires expired proof material erasure within five minutes while preserving meaningful family/token evidence through the original absolute deadline. The current model has no erased-context representation. A zero/random replacement would falsify provenance and is not an acceptable workaround.

A focused user choice is pending: explicit erased-context tombstones (recommended: nullable erased digest pair plus an explicit erasure witness, retained only while required references live), or an approved early-purge exception for the permanently inactive associated families. Synchronize D25/D30 and add actual negative/expiry/refusal tests before accepting that portion. Do not change either policy silently. This blocks context-specific expiry/final T006 acceptance, not independently ready current-account cleanup/metadata/process checks. No new atomic task or resource capability is counted.

Resolution2026-11-01: the user explicitly selected erased-context tombstones. DEC-049 synchronizes D25§6.4 and D30's retention exception. The previous paragraph records the historical checkpoint question. T006 resumes IN PROGRESS with forward0009; this representation decision is resolved, but implementation/verification remains required before acceptance. Broader Q-008 independent-recovery and future-module obligations remain unverified. No early family purge is authorized or substituted.
