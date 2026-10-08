# Phase 11 — React Native Mobile App

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_11_React_Native_Mobile_App.md`  
> Phase: P11  
> Status: NOT STARTED  
> Plan: three sprints, 40 atomic tasks; accepted tasks 0/40.  
> Native account, parity, storage, lifecycle, signed-device, accessibility, update and performance checks: NOT RUN.

## 1. Goal and authority

Complete the React Native application against the shared backend with the same included workflows and committed values as web. Keep credentials and private state within the native security boundary, recover uncertain operations safely, and qualify a locally built signed Android release on the owner's existing physical phone. Prove installation and compatible manual updates independently of Expo Go, development builds and emulator demonstrations.

This request authors this plan only. It implements, builds, installs and distributes no app, changes no signing key or execution record, collects no price and sends no message. All task acceptance and runtime checks remain unperformed. iOS has a separate conditional disposition; Android completion does not establish iOS distribution.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project guardrails, reading order and filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.12 | Three sprint packages, execution/evidence and phase exit |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 01](Phase_01_Foundation_and_Tooling.md) | Existing hardware, signing/install feasibility, pinned workspace and native entry |
| [Phase 02](Phase_02_Design_System_and_Shared_Components.md), [Phase 03](Phase_03_Authentication_and_App_Shell.md) | Native tokens/components, serialized credential coordinator and account interfaces |
| [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md), [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md), [Phase 08](Phase_08_Price_History_Charts_and_Buying_Signals.md), [Phase 09](Phase_09_Alert_Rules_and_Telegram_Notifications.md), [Phase 10](Phase_10_Web_Dashboard_and_User_Settings.md) | Included services, status/recovery interfaces and complete web behavior |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-CLIENT-001–006, included native journeys and AS-012 |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Pinned Expo/React Native family, shared client, routing and state ownership |
| [08_UI_UX_Guidelines.md](../08_UI_UX_Guidelines.md), [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) | Native interaction, theme, exact formatting, chart alternative and accessible components |
| [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Identity, eligibility, source age, signals, rules/delivery and Telegram ownership |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Native transport/storage, proofs, renewal, logout, deletion and privacy |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) §§2–29 | Cross-client behavior; native navigation/lifecycle/device/build/distribution and MOB-01–16 |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§3–12 | Exact schemas, headers, revisions, proof/receipts, bounds and compatibility |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§5/10/14/16–19 | Isolated test builds, fault controls, physical native coverage and measurements |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md) §§8/12/14/19, [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Artifact/key recovery, installed-client compatibility, scope and actual evidence bindings |

Dxx denotes a numbered specification. D24 owns native behavior; D25/D26 own exact model/wire contracts. Supplied Saar files are structural references, not project requirements or execution evidence. Reuse existing packages and controllers; mobile does not implement a second backend, matching engine, baseline calculation or Telegram dispatcher.

## 2. Entry, contract gaps and boundaries

At execution read actual PROGRESS, HANDOFF, BLOCKERS_AND_OPEN_QUESTIONS and DECISIONS_LOG, inspect source/tests and applicable instructions, and preserve unrelated changes. Confirm P00/P01 resources/toolchain/signing, P02/P03 native interfaces and included P03–P10 API workflows. A framework floor or document checkbox does not prove required physical resources exist.

Resolve these in P11-S01-T001 before dependent implementation:

| Gap or invariant | Required resolution |
|---|---|
| Build identities/origins | Actual package/environment namespaces and fixed HTTPS API/download origins; no invented production ID/domain or arbitrary server selector |
| Protected renewal envelope | One versioned key, exact issued-secret/rotation/pending schema, migration/reconciliation policy and proposed 1,024 UTF-8-byte budget checked against actual issuance |
| Installation/logout fences | Concrete durable app-private nonsecret markers excluded from backup/transfer; fail-closed recovery on uncertain writes/removal, ordinary-update continuity and fresh-install clearing |
| Native transport | Actual requests satisfy native marker/bearer/account assertion without app auth cookies/browser metadata; redirects/images/OS links/downloads cannot propagate bearer credentials |
| Feature parity | Complete included D10/D31 journey-to-screen/API/recovery/device map; resolve dashboard action destinations, original/current activity DTOs or any missing operation recovery in owning contracts |
| Navigation | Strict read-only route/identifier allowlist, one bounded pending intent and ordinary HTTPS fallback; verified App/Universal Links need independent association/signing/device evidence |
| Query/write admission | One scheduler and existing key/invalidation factories, generation/deadline guards and D26 recovery class per mutation; no offline queue or generic secret retries |
| Device/compatibility/performance | Existing primary phone and toolchain, exact OS matrix, oldest supported client/API window and update-required contract; baseline-derived memory/frame limits, no guessed thresholds |

D26 specifies at least **256 random bits** for renewal operation IDs under its Secret encoding, satisfying D19's lower minimum. Persist pending state before transmission and the replacement envelope before installing access in memory. Recovery is conservative request-start plus 60 seconds; uncertain timing/clock rollback fails safely, and server deadlines remain authoritative. A new operation cannot repair an unknown rotation outcome.

Baseline includes email/password accounts, catalog/categories/links, tracking, comparison/history/signals, rules/activity, Telegram/preferences and security. Native push, phone/social login, biometric account authentication, share-sheet/barcode intake, clipboard monitoring, offline private storage/writes, phone collection and automatic OTA JavaScript updates remain deferred. No Metro, Expo Go or required cloud-build payment is needed to run the installed APK.

Use distinct test namespaces and synthetic accounts against actual isolated HTTPS API/PostgreSQL, with fake external mail/store/Telegram ports. Never reset production storage to simplify tests. Record release-mode test and distributable artifact hashes/configurations separately and explain reviewed differences. P11 prepares and tests the existing HTTPS download route; production publication/final release admission remains P13. Existing live provider/store evidence stays attributed to its owning phase; fixture UI does not qualify it.

Missing iOS resources do not halt independent Android work. Missing required Android hardware/signing/storage/install evidence keeps native acceptance open. Responsive web is a useful fallback but cannot satisfy the React Native requirement.

## 3. Sprint register and common records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P11-S01 | Account/navigation, secure credentials, recovery/logout/deletion and network states | 12 | NOT STARTED |
| P11-S02 | Catalog/category/link/comparison/history/rule/activity/preferences/Telegram parity | 14 | NOT STARTED |
| P11-S03 | Local signed Android release, physical/emulator matrix and compatible upgrade | 14 | NOT STARTED |
| Total | React Native mobile app | 40 | 0 accepted |

Each task begins NOT STARTED, owner unassigned, with one unchecked checkbox. Keep one active task per agent, satisfy dependencies, inspect existing code and run meaningful task checks before DONE. Expected paths are areas to inspect, not instructions to duplicate working modules. Bare `src/` paths below are relative to `apps/mobile/`; shared and hosting areas retain their repository locations. Continue independent work around a named blocker without waiving the affected release gate.

Record actual files/commands, source/artifact hashes, tool/package/environment/device/OS versions, dataset/clock/network/interleavings, independently expected assertions, results and limits at `Evidence/P11/<task-id>_<subject>.md`. During implementation update this phase, PROGRESS, HANDOFF and D32 actual task/test/evidence bindings plus affected specifications/decisions/blockers. This plan creates none of those records.

Label controller/component, actual API/PG, emulator, physical signed release, conditional iOS and live-provider scopes separately. Retain valid evidence and rerun affected checks after changes. Logs/screenshots must exclude credentials, proofs/receipt/link secrets, real destination/private product/search data and signing material. Use synthetic sentinels/safe counters rather than dumping a protected envelope.

## 4. P11-S01 — Native account, navigation and secure lifecycle

Complete native account admission, safe navigation and bounded lifecycle/network behavior. Deterministic and API checks do not establish actual OS storage, signing or distribution.

### P11-S01-T001 — Establish native execution, parity and contract baseline

- [ ] **P11-S01-T001** — Establish native execution, parity and contract baseline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P00-S01-T003, P00-S03-T006; P01-S01-T002/T005, P01-S03-T002; P02-S01-T005; P03-S02-T006, P03-S04-T003; included accepted P04–P10 service handoffs.  
**Read:** D03/D04/D07; D19 §§12–16; D24 §§2–10/21–29; D26 §§3–5/12; D28 §5.3.  
**Expected files:** apps/mobile configuration/bootstrap; packages/api-client/contracts; native parity and device decisions.

**Steps:** Inventory actual resources, controllers and native primitives. Map every included journey to screens, operations, recovery classes and physical test rows. Resolve section 2 gaps in owning documents. Review pinned Expo/native compatibility without silent framework upgrades; isolate test/production identities and fake ports. Identify hardware, country/install-route, contract and iOS blockers.

**Acceptance:** Executable integration map and existing-resource Android route are grounded; unresolved gaps have affected-task blockers. Shared compilation or mocks establish no platform acceptance.

**Verification/evidence:** Review against D24/D31/D32 and actual exports; validate config/environment guards and every included success/failure procedure. Record task evidence and execution updates under section 3.

### P11-S01-T002 — Implement non-restored installation and storage configuration

- [ ] **P11-S01-T002** — Implement non-restored installation and storage configuration.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T001; P01-S01-T005.  
**Read:** D19 §12; D20 private storage; D24 §§7–9/20–21; D28 §§5.3/10.3.  
**Expected files:** apps/mobile/app.config.ts; config plugins; src/lib/native/install-storage; generated backup rules.

**Steps:** Implement installation marker/logout-intent storage durable across ordinary updates and absent after uninstall/restore. Configure one namespaced SecureStore key, iOS WHEN_UNLOCKED_THIS_DEVICE_ONLY without shared access group, Android credential/marker exclusions in both applicable backup rule formats. Keep theme separate. Audit generated permissions and envelope serialization/size failures without secret logs.

**Acceptance:** Prebuild reproducibly generates reviewed settings; unavailable storage gates access with no plaintext/access-token/private-cache fallback. Actual uninstall/backup/transfer behavior remains S03-T005.

**Verification/evidence:** Run config-generation/adapter fault checks; inspect generated rules/manifest/property list. Validate real issued envelope sizes against proposed 1,024-byte budget, recording only sizes/schema versions. Record task evidence and execution updates under section 3.

### P11-S01-T003 — Integrate serialized bootstrap and renewal recovery

- [ ] **P11-S01-T003** — Integrate serialized bootstrap and renewal recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T002; P03-S02-T006.  
**Read:** D19 §§12–13; D24 §§7–9; D26 §§4.1–4.3; D28 §10.3.  
**Expected files:** src/bootstrap/credential-coordinator; SecureStore adapter; shared auth client.

**Steps:** Connect P03 coordinator to native adapters. Clear surviving credentials on verified fresh install before marker creation/admission. Validate one envelope, persist pending operation before renewal, replacement before access; serialize login/renewal/logout/migration. Preserve valid credentials during temporary network/storage outages. Reconcile uncertain/delayed native writes before accepting a newer scope; generation checks do not undo completed writes.

**Acceptance:** Private scope opens only after server owner/family validation. Late recovery requires sign-in; benign conflicts cannot erase newer state. No second rotation, old replay installation or cross-key transaction assumption.

**Verification/evidence:** Deferred storage/transport tests cover crash cut points, lost response, cutoff/rollback, settling/conflict, malformed records, login persistence failure, delayed old writes and A→B→A. Assert actual API rotation; physical durability belongs to S03-T005. Record task evidence and execution updates under section 3.

### P11-S01-T004 — Complete fixed-origin native authentication transport

- [ ] **P11-S01-T004** — Complete fixed-origin native authentication transport.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T003; P01-S03-T002.  
**Read:** D19 §§9–13; D24 §10; D26 §§2–4/10; D28 §10.2.  
**Expected files:** src/lib/api/native-transport; public asset/link adapters; shared injection interfaces.

**Steps:** Attach X-PT-Client: native, intended memory bearer and scoped X-PT-Account-ID with documented discovery/auth/renewal/logout exceptions. Keep renewal only in dedicated body; reject ambient app auth cookies/browser metadata and cross-origin credential redirects. Separate public image/store/Telegram/download handling. Map typed auth/context/ambiguous errors through coordinator; do not add browser CSRF/cookie bridges.

**Acceptance:** Actual test API accepts intended native mode and rejects conflicts/substitutions. Product/deep-link origins cannot select API servers; foreign and missing IDs remain indistinguishable.

**Verification/evidence:** Run actual API/HTTP header, redirect, ambiguous-auth and access/renewal substitution fixtures; inspect sentinel outbound credentials. Device network boundary repeats in S03-T004. Record task evidence and execution updates under section 3.

### P11-S01-T005 — Complete native email/password account entry

- [ ] **P11-S01-T005** — Complete native email/password account entry.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T003/T004; P03-S04-T003; P02 native fields/actions.  
**Read:** D19 §§2/5–9/14; D24 §§6/10/20; D26 §4; D28 §§10.1/14.1.  
**Expected files:** src/app/(auth); src/features/auth; dedicated bounded flow controller.

**Steps:** Implement sign-in/register/verify/resend/forgot/reset and verification-required states from P03. Keep secrets outside routes/query/mutation cache/persistence; support explicit submit, leading-zero eight-digit OTP, password NFC/scalar/byte rules and password-manager paste/autofill. Respect server attempt/resend/expiry and limited-registration gates. Clear proof inputs on interruption without logs.

**Acceptance:** All success/failure/expiry/unavailable/loading paths work. Verification is not automatic login; reset revokes sessions and returns to ordinary sign-in. Fixture mail cannot close Q-002 live delivery.

**Verification/evidence:** Exercise actual API/fake mail accepted/rejected/restricted/resend/reset and stale callback/storage failure paths. Check labels/keyboard/reveal/focus/error recovery and secret-cache exclusions. Record task evidence and execution updates under section 3.

### P11-S01-T006 — Complete account, sessions and sensitive actions

- [ ] **P11-S01-T006** — Complete account, sessions and sensitive actions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T004/T005/T011; P03-S03-T001/T003/T004/T005/T007.  
**Read:** D19 §§15–16; D24 §§6/10/12; D26 §§4–5; D28 §§10.1/10.4.  
**Expected files:** src/features/account; action-grant/receipt controllers; security routes.

**Steps:** Provide supported profile/password change, paged sessions, other-session revoke, logout-all and deletion. Obtain five-minute single-use action/target/revision-bound proof; local recently-authenticated state grants nothing. Recover uncertain security effects through exact narrow proof/deletion receipts; distinguish access closure from later cleanup. Password reset/change/logout-all require normal sign-in; current logout differs from other-session revoke.

**Acceptance:** Committed outcomes drive UI; proof never enters ordinary cache. Deletion/revocation races cannot reopen account or claim completed physical cleanup.

**Verification/evidence:** Actual API/PG checks for grant expiry/consumption, foreign session, lost response/receipt binding, late callbacks and deletion during read. Verify confirmation and post-effect navigation. Record task evidence and execution updates under section 3.

### P11-S01-T007 — Complete protected navigation, Back and safe intents

- [ ] **P11-S01-T007** — Complete protected navigation, Back and safe intents.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T004/T005; P02-S02-T006.  
**Read:** D04 route boundaries; D24 §§6/13–14; D20 URL safety; D26 IDs/ownership.  
**Expected files:** src/app/(signed-in); Expo Router layouts; native links/pending-intent controller.

**Steps:** Compose Dashboard/Catalog/Alerts/Settings tabs and product/account stacks; helpers stay outside route directory. Allowlist read-only routes/opaque IDs. Deduplicate cold/warm intents bound to current bootstrap, discard on logout/account switch. Open validated HTTPS store/explicit bot links via public OS handler, paste only on tap. Unknown/foreign routes show safe parent fallback.

**Acceptance:** No secret/title persistence or mutation by link. Backend ownership remains authoritative. HTTPS fallback works; verified associations are not advertised without evidence.

**Verification/evidence:** Test cold/signed-out/same-owner/foreign/duplicate/unsafe intents, logout during intent and nested Back. Exercise handler failure and verify no bearer is handed to external apps. Record task evidence and execution updates under section 3.

### P11-S01-T008 — Integrate privacy cover and foreground authorization

- [ ] **P11-S01-T008** — Integrate privacy cover and foreground authorization.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T003/T007; P02 native shell.  
**Read:** D07 lifecycle; D24 §11; D19 §12; D28 §§10/14.3.  
**Expected files:** src/bootstrap/lifecycle; privacy cover; screen-protection adapter; auth gate.

**Steps:** Subscribe once with cleanup to AppState and native focus/blur. Unknown/inactive/background/Android blur cover private/secret views, clear proof inputs, stop polls/renewal and cancel obsolete reads. Coalesce return signals, authorize before unmasking, then admit stale queries. Integrate reviewed pinned-build Android capture protection and iOS switcher protection plus opaque cover. Submitted mutation outcome remains subject to reconciliation.

**Acceptance:** Hidden offline return cannot expose retained private UI; visible verified outage permits only dated reads until access expiry. External return proves no completion; platform limitations are disclosed.

**Verification/evidence:** Native-event/controller tests cover duplicate focus, inactive interruption, blur without AppState change, access expiry and delayed authorization. Check cover/poll/input transitions; actual OS snapshots are S03-T006. Record task evidence and execution updates under section 3.

### P11-S01-T009 — Centralize owner queries and bounded read scheduling

- [ ] **P11-S01-T009** — Centralize owner queries and bounded read scheduling.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T004/T008; existing P07/P08/P09 key/invalidation contracts.  
**Read:** D07; D24 §19; D26 §§5/10–11; D28 §§14.1/16.  
**Expected files:** src/lib/query; lifecycle/connectivity bindings; shared key factories.

**Steps:** Create memory-only scopes keyed by environment/verified owner/generation. Centralize visible-screen staleness, focus/reconnect, retry/renewal replay, concurrency and status polling under section 8. Reserve auth/status slots; screen focus is not app focus. Destroy scope on loss and reject late responses despite failed abort. Bound inactive variants and remove overlapping library polling defaults.

**Acceptance:** One finite scheduler covers all tabs without history/poll starvation of auth. No private persistence/background collector/reconnect write queue; refetch cannot change observation time.

**Verification/evidence:** Count actual requests under controlled clocks for concurrency/retry/rate feedback/retention/eviction, event coalescing, one history request and scope destruction. Test auth admission under saturated ordinary workload. Record task evidence and execution updates under section 3.

### P11-S01-T010 — Implement drafts, conflicts and unknown-write recovery

- [ ] **P11-S01-T010** — Implement drafts, conflicts and unknown-write recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T007/T009; executable D26 recovery from P03–P10.  
**Read:** D07; D24 §§11/13/19; D26 §§5/11; D28 §§9/14.1.  
**Expected files:** src/lib/mutations; single-draft controller; discard/outcome UI.

**Steps:** Retain one ordinary owner-memory draft with original resource/local revisions; refetch never resets entered values. Guard Back/modal/tab exits with keep/discard. Disable retries/offline pausing/replay; classify operations by exact R/N/S/T/L guarantee. Reconcile response loss via specified reads/status/receipts; preserve safe values on conflict and clear only submitted draft revision on success.

**Acceptance:** Process death honestly loses drafts. Unknown differs from failed/committed; reconnect/foreground never automatically resubmits. Auth/proof forms stay dedicated secret controllers.

**Verification/evidence:** Actual API commit/lost-response and revision conflict tests, later edits before old success, submit/background/timeout/reconnect, offline prevention and Back dismissals. Assert transmission counts and canonical outcome. Record task evidence and execution updates under section 3.

### P11-S01-T011 — Complete durable logout and generation-safe teardown

- [ ] **P11-S01-T011** — Complete durable logout and generation-safe teardown.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T002/T003/T008/T009/T010; P03 revocation interfaces.  
**Read:** D19 §§12–13/16; D24 §12; D26 §§4.3/5; D28 §§10/14.3.  
**Expected files:** src/bootstrap/logout; coordinator; query/draft/portal/toast cleanup.

**Steps:** Persist nonsecret logout intent before serialized credential deletion; clear only after confirmed removal. Immediately advance generation/hide private UI, stop polls/reads and discard drafts/toasts/intents. Online revoke intended family; offline disclose device sign-out with server revocation unconfirmed and no secret retry queue. Resolve uncertain late writes before new login; A cleanup cannot delete B credentials.

**Acceptance:** Bootstrap refuses logout-fenced envelope. Failed intent persistence keeps current process gated and discloses incomplete durable logout. No old/same-owner prior-generation callback reinstalls state.

**Verification/evidence:** Fault tests for intent/deletion failure, restart, pending issuance/renewal and A→B→A. Actual API verifies targeted family revocation and every feature controller cleanup; device durability remains S03-T005. Record task evidence and execution updates under section 3.

### P11-S01-T012 — Accept native account and lifecycle integration sprint

- [ ] **P11-S01-T012** — Accept native account and lifecycle integration sprint.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T001–T011.  
**Read:** D19/D20; D24 MOB-07–10/12; D26 §§3–5; D28 §§10/14.1.  
**Expected files:** native integration suites; isolated API/PG; S01 evidence.

**Steps:** Run complete public entry/private admission/navigation/security against actual API and fake mail, including storage errors, interrupted proof, owner change/deletion, safe intents and network gates. Reconcile task evidence/contracts and verify framework/import boundaries; no adapter/queue/provider credentials enter mobile. List remaining physical assertions with S03 owners.

**Acceptance:** All S01 deterministic/API acceptances pass; unresolved runtime contracts remain blockers. Controller tests certify no OS-storage/signing/distribution gate.

**Verification/evidence:** Run affected type/lint/controller/native-render/API/import/secret checks. Review eleven preceding task records, D32 bindings and next ready parity tasks. Record task evidence and execution updates under section 3.

## 5. P11-S02 — Complete native feature parity

Integrate committed backend values and safe actions into all included screens. Native clients never compute matching, baselines, quiet-hour decisions or provider outcomes. Real-contract tests use fake external ports.

### P11-S02-T001 — Build owner dashboard and truthful action paths

- [ ] **P11-S02-T001** — Build owner dashboard and truthful action paths.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T012; P10-S01-T004/T005.  
**Read:** D24 §§6/15; D26 §§6–9/11; D23 dashboard parity; D28 §14.  
**Expected files:** src/features/dashboard; Dashboard tab; summary/action mapping.

**Steps:** Render D26 owner-wide counts/asOf with empty/loading/degraded/unavailable states. Reuse P10 frozen population/action mapping; useful item rows use separate bounded catalog reads. Show tracking/store/delivery capability truth and effective actions. Never derive totals from first page, invent attention filters/dashboard arrays or saved-money claims.

**Acceptance:** Native counts/meaning match backend/web for same committed state. Zero differs from SUMMARY_UNAVAILABLE; disabled actions explain limitations, and no private preview precedes owner admission.

**Verification/evidence:** Actual API fixtures for multi-page/empty/archived/match-review/no-price/history-wait/delivery populations; check allowed action routes, unavailable summary and late previous-generation response. Record task evidence and execution updates under section 3.

### P11-S02-T002 — Build virtualized catalog search, filters and pagination

- [ ] **P11-S02-T002** — Build virtualized catalog search, filters and pagination.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S01-T012; P04 catalog contracts.  
**Read:** D24 §15; D26 §§7.1/7.3/10.1; D07 keys; D22 collections.  
**Expected files:** src/features/catalog/list; Catalog tab; list/refresh controls.

**Steps:** Use virtualized bounded pages/stable IDs, explicit search and approved category/status/tracking/sort filters. Keep search/filter only in owner memory, not analytics/restored navigation. Distinguish initial load, empty catalog/search, stale read, failed next page and end-of-list; deliberate refresh preserves safe active view. Changing filters invalidates old continuation scope.

**Acceptance:** Canonical deduplicated pagination without fetch-all filtering. Page 25 only where allowed, not an account quota; old-page responses cannot merge into new filter/owner.

**Verification/evidence:** Actual API multi-page/search/filter/sort, cursor invalidation, continuation failure and owner-switch fixtures. Check accessible virtualized row actions and no duplicate tab-return reads. Record task evidence and execution updates under section 3.

### P11-S02-T003 — Complete category creation, rename and removal

- [ ] **P11-S02-T003** — Complete category creation, rename and removal.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T002; P11-S01-T010; P04 category contracts.  
**Read:** D13 categories; D24 §§13/15; D26 §7; D28 §§9/14.1.  
**Expected files:** src/features/categories; category sheets/routes; revision forms.

**Steps:** Manage categories from Catalog with exact create/rename/removal/reassignment behavior. Reuse shared validation/native labels and safe draft/discard/conflict handling. Preserve input on failure and describe nonempty removal effects before confirmation. Invalidate committed catalog/dashboard projections; do not move products locally or assume cascades.

**Acceptance:** Category changes converge across clients; foreign IDs stay safe not-found. Removal cannot silently discard products or overwrite newer revision.

**Verification/evidence:** Actual API/PG owner, duplicate/invalid name, reassignment/nonempty effect and stale revision cases; native keyboard/error focus/cancel/retry and invalidation checks. Record task evidence and execution updates under section 3.

### P11-S02-T004 — Complete product forms and lifecycle actions

- [ ] **P11-S02-T004** — Complete product forms and lifecycle actions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T002/T003; P11-S01-T010; P04 product contracts.  
**Read:** D13; D24 §15; D25/D26 §7; D28 §§9/14.  
**Expected files:** src/features/products/forms; detail/edit routes; archive/delete dialogs.

**Steps:** Provide canonical name/brand/variant/quantity/category/notes and supported lifecycle actions with exact schemas. Distinguish canonical identity from attached evidence; state archive/delete tracking/rule/history effects from contract. Capture revisions and invalidate detail/count/history after committed effects. Reject unsafe defaults and duplicate uncertain creates; no fabricated price/history.

**Acceptance:** Private revision-safe products, preserved failed/unknown input and clear deletion access-versus-cleanup distinction. Identity changes do not retain obsolete current comparison context.

**Verification/evidence:** Actual API create/read/edit/archive/restore where included/delete, identity invalidation and lost-response recovery; large-text/keyboard and stale callback against newer draft/generation. Record task evidence and execution updates under section 3.

### P11-S02-T005 — Complete listing entry, variant review and removal

- [ ] **P11-S02-T005** — Complete listing entry, variant review and removal.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T004; P11-S01-T007/T010; P04/P07 match contracts.  
**Read:** D12/D13; D24 §§13/15–16; D26 §§7.2–7.4; D20 URLs.  
**Expected files:** src/features/listings; match review; explicit paste/open controls.

**Steps:** Enter links via canonical validation and explicit paste. Show requested/resolved identity, pending/review/rejected/unsupported states and allowed review/removal effects. Preserve revision/conflict behavior; open only safe validated HTTPS on tap. Never capture store sessions, execute content instructions or claim entry proved price/equivalence.

**Acceptance:** Unknown/rejected/review listings are visible but ineligible without server approval. Binding change invalidates old price/history/signal context. No clipboard monitoring/API bearer on OS links.

**Verification/evidence:** Actual API approved/unsupported/malformed URLs, changed/redirected variant, foreign parent/listing, stale review and removal cases; assert clipboard reads only from explicit action. Record task evidence and execution updates under section 3.

### P11-S02-T006 — Complete tracking capability, controls and request status

- [ ] **P11-S02-T006** — Complete tracking capability, controls and request status.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T005; P11-S01-T009/T010; P06 status/admission interfaces.  
**Read:** D15; D24 §§16–17/19; D26 §§6/7.4/11.2.  
**Expected files:** src/features/tracking; capability panels; bounded status observers.

**Steps:** Separate requested cadence/effective state/last attempt/success/source age/store capability. Offer advertised options only; requested 30-minute/hourly schedule is conditional. Use exact pause/resume/manual request revision/idempotency; accepted/queued/rate-limited/completed/failed/unknown differ. Bound observers by terminal/contract deadline/client cap; stopping observation cancels no backend work.

**Acceptance:** Phone refresh cannot certify collection. Blocked stores stay gated, hidden/uninstalled client never owns schedule, and pending controls show committed outcomes.

**Verification/evidence:** Actual API/queue/fake adapter admission, pending pause, blocked/skipped/rate-limit/lost acknowledgment and polling expiry; count requests and verify no native collector/cadence bypass. Record task evidence and execution updates under section 3.

### P11-S02-T007 — Complete exact-money comparison and exclusions

- [ ] **P11-S02-T007** — Complete exact-money comparison and exclusions.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T005; P07 comparison handoff; P02-S03-T002.  
**Read:** D16; D24 §16; D26 §§8.1/8.3; D28 §8; FR-PRICE-006.  
**Expected files:** src/features/comparison; exact-money/context/status components.

**Steps:** Render server-ranked eligible offers with current identity/binding/basis/currency, units, availability, fee known/unknown, conditional offers and observed time. Show excluded reasons without local ranking. Limit selected scope to eight unique current owned listings, handling larger catalog attachments and scope_overflow/422 explicitly. Unknown mandatory fee never becomes zero or guaranteed checkout total.

**Acceptance:** Same committed server amounts/ties/eligibility match web. No first-eight shortcut, stale candidate revival, client business arithmetic or observation-age reset.

**Verification/evidence:** Golden API DTO checks for exact large/decimal money, unknown fee, mixed currency/basis, binding/rights/freshness changes and eight/nine boundaries; check readable native money and safe store action. Record task evidence and execution updates under section 3.

### P11-S02-T008 — Complete bounded native history chart and text alternative

- [ ] **P11-S02-T008** — Complete bounded native history chart and text alternative.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T007; P08 history handoff; P02-S03-T003/T005.  
**Read:** D17; D24 §§16/20; D26 §8.2; D28 §§8/14.4.  
**Expected files:** src/features/history; native SVG chart; range/series controls; text observations.

**Steps:** Use 7/30/90-day presets, approved custom range up to 366 days/eight series, fixed-snapshot raw cursors and bounded aggregate modes. Preserve gaps/segment changes/provenance/exclusions/aggregation meaning. Respect raw 100 default/500 maximum, 1,000 total bins, 100,000 scan ceiling and 15-minute cursor validity. Text alternative uses same validated observations; pan/scroll cannot trap navigation.

**Acceptance:** No fake/carry-forward history/unbounded fetch/chart-derived business math. Invalid snapshot offers refresh; history stays under scheduler. DOM Recharts or browser adapters are not imported.

**Verification/evidence:** Actual API golden raw/aggregate/gap/correction/binding/expiry/boundary cases. Test selection/tooltips/independent text alternative and assistive interactions with bounded eight-series range. Record task evidence and execution updates under section 3.

### P11-S02-T009 — Complete buying-signal and readiness presentation

- [ ] **P11-S02-T009** — Complete buying-signal and readiness presentation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T007/T008; P08 signal API.  
**Read:** D17; D24 §16; D26 §§8.1/8.3; D28 §8.  
**Expected files:** src/features/signals; detail source panels; dashboard links.

**Steps:** Show server status, per-listing baseline/period, sample/coverage/readiness reasons and attributable extrema/low. Insufficient history stays honest; mobile substitutes no formula/data. Distinguish cheapest current candidate from any qualifying listing rule evaluation. Discard stale knowledge/binding/rights snapshots after invalidation.

**Acceptance:** No prediction or guaranteed best-time claim; identical DTO means identical web/native result. Current eligible price may coexist with unready history.

**Verification/evidence:** Actual API ready/unready/below-usual/not-below-usual/correction goldens; cheapest-unready/other-ready, no eligibility, source expiry and stale response checks. Record task evidence and execution updates under section 3.

### P11-S02-T010 — Complete rule drafts, lifecycle and effective state

- [ ] **P11-S02-T010** — Complete rule drafts, lifecycle and effective state.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T006/T009; P11-S01-T010; P09 rule interfaces.  
**Read:** D18; D24 §17; D26 §§9.1/9.4; D28 §13.  
**Expected files:** src/features/rules; item rule routes; target-money forms.

**Steps:** Create/edit disabled target-price/below-usual drafts with exact scope/routing validation; separately acknowledge enable/pause/resume/removal. Show committed effective behavior, cooldown/quiet/global-pause/destination and history-wait reasons. Preserve one-enabled-condition/item and any-qualifying-listing semantics. In-app-only has no Telegram route; connection alone enables no rule.

**Acceptance:** No local toggle pretends lifecycle commit or ignores scope/revision. Failed/unknown save preserves safe draft and exact recovery avoids duplicate effects.

**Verification/evidence:** Actual API lifecycle/revision/scope/competing enable/target validation, history wait, routing invalidation and lost acknowledgment; compare P09 backend/web labels/actions. Record task evidence and execution updates under section 3.

### P11-S02-T011 — Complete owner activity and safe delivery details

- [ ] **P11-S02-T011** — Complete owner activity and safe delivery details.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T010; P09 activity/outcome contract.  
**Read:** D18; D24 §17; D26 §§9.3–9.4/10.1; D28 §§13/14.  
**Expected files:** src/features/activity; Alerts tab; owner event/detail routes.

**Steps:** Render paged permitted filters and trigger/logical alert/queued/attempt/accepted/failed/uncertain states. Preserve P09 frozen original trigger versus newer dispatch evidence distinction. Keep detail/product actions owner-authorized/current-use safe. Tests are visibly tests; terminal uncertainty has no duplicate-prone resend action.

**Acceptance:** Provider acceptance means no phone display/read guarantee. Foreign/missing activity is neutral; no raw provider/destination secrets. Original event facts are not silently replaced by current facts.

**Verification/evidence:** Actual API original/current evidence, quiet/deferred/expired/blocked/accepted/unknown/failed fixtures; verify pagination/status transitions and late private detail responses. Record task evidence and execution updates under section 3.

### P11-S02-T012 — Complete canonical preferences and native-local theme

- [ ] **P11-S02-T012** — Complete canonical preferences and native-local theme.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T001/T010; P11-S01-T010; P09/P10 preference API.  
**Read:** D18; D24 §18; D26 §6; D21; D28 §§13/14.  
**Expected files:** src/features/settings/preferences; timezone/quiet forms; local theme adapter.

**Steps:** Save revisioned timezone/globalAlertsPaused/telegramAlertsEnabled/quiet-hour settings canonically. Disclose initialized timezone; require deliberate IANA choice, never silently adopt device timezone. Enabled quiet endpoints must be unequal/in-range, disabled endpoints null. Distinguish requested/saved/effective gates. Persist only system/light/dark native theme enum separate from web/account/private state.

**Acceptance:** Cross-client saved preference convergence/conflict-safe drafts. Channel alone creates no destination/enabled rule; no push permission/APNs/FCM requirement.

**Verification/evidence:** Actual API/web readback revision, DST/overnight quiet/global/channel cases and failed/unknown save; both themes/system change and nonsecret theme storage audit. Record task evidence and execution updates under section 3.

### P11-S02-T013 — Complete Telegram proof, confirmation and explicit test

- [ ] **P11-S02-T013** — Complete Telegram proof, confirmation and explicit test.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T011/T012; P11-S01-T006/T007/T008; P09 Telegram APIs.  
**Read:** D18; D24 §§11/18; D26 §§9.2/9.4; D28 §13.  
**Expected files:** src/features/telegram; dedicated link/grant controller; Settings screens.

**Steps:** Issue bounded link flow/open bot on tap; after gated foreground re-read authoritative status. Show safe proposal and fresh target/revision grant for confirm/replace/release. No typed chat ID/return-as-success or secret route/cache/log. Clear flow on loss/expiry. Explicit dedicated test shows limits/expiry/quiet-global bypass while account/destination/transport gates remain; fake Telegram is used automatically.

**Acceptance:** Pending/expired/connected/blocked/replacement/reservation truth and old-work fences. Queued/accepted/unknown test is not real receipt; UI checks send no live messages.

**Verification/evidence:** Actual API/fake receiver/sender proof, alias uniqueness, stale grant, expiry/cancel, external return, replace/release races and test quotas; verify secret clearing/no duplicate submission. Record task evidence and execution updates under section 3.

### P11-S02-T014 — Accept complete native parity against real contracts

- [ ] **P11-S02-T014** — Accept complete native parity against real contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T001–T013; P11-S01-T012.  
**Read:** D10 included journeys; D24 MOB-01–06/11; D26 §11; D28 §§9/13/14; D32.  
**Expected files:** native integration suites; isolated backend fixtures; parity inventory.

**Steps:** Run every included native success/failure journey across catalog/comparison/history/rules/activity/preferences/Telegram/security with actual API/PG and fake ports. Compare committed DTO meanings/actions with P10 and independent contract client. Verify catalog/match/tracking/preference/deletion invalidation, framework boundaries and secret-free imports/config. Describe conditional capabilities without production demo records.

**Acceptance:** Every included workflow has native screen/controller plus real-contract evidence; physical full processes remain S03. API-only checks cover no absent screen or failed path.

**Verification/evidence:** Run affected native/type/lint/import suites and complete contract journey register; review thirteen preceding task records/D32 and exact device actions/live gaps. Record task evidence and execution updates under section 3.

## 6. P11-S03 — Signed Android device, distribution route and compatible updates

Qualify signed release-mode APKs on the existing primary physical Android phone and declared emulator matrix. Prepare/test the trusted download route and report iOS separately; production publishing remains P13.

### P11-S03-T001 — Freeze Android release, device and compatibility matrix

- [ ] **P11-S03-T001** — Freeze Android release, device and compatibility matrix.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S02-T014; P00 resource evidence; P01 toolchain.  
**Read:** D24 §§4/21–29; D26 §12.2; D28 §§5.3/14.3/16; D29 §§12/14/19; D31.  
**Expected files:** build/install/device procedures; compatibility decisions; artifact config.

**Steps:** Revalidate existing computer/SDK/Java/Gradle/primary phone OS/model/country and permitted no-spending install route before release using current official mutable-policy sources. Freeze actual support floor, exact floor/current emulator images, signing/package/version codes and test namespace. Define oldest supported API/client/deprecation/update-required/logout behavior. Separate conditional iOS rows.

**Acceptance:** Required resources and compatibility are grounded. Unavailable/unsupported rows remain blockers; proposed framework floor/server existence/old policy notes prove no distribution.

**Verification/evidence:** Inspect actual tools/hardware/resource records; validate descriptor compatibility cases/source dates and coverage of MOB-01–16 before building. Record task evidence and execution updates under section 3.

### P11-S03-T002 — Build signed release APKs and verify key custody

- [ ] **P11-S03-T002** — Build signed release APKs and verify key custody.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T001; P11-S01-T002; P11-S02-T014.  
**Read:** D24 §§21–22/26; D29 §§8/12/19; D28 §14.3; D30.  
**Expected files:** native build config/plugins; ignored external signing inputs; artifact records.

**Steps:** Generate native config from versioned plugins; build local release APKs using pinned existing tools. Record source/lockfile/toolchain, environment/package/version/OS floor, size/hash/fingerprint. Keep key/password outside Git/bundles/logs/evidence; verify approved encrypted independent backup and non-destructive custody recovery. Review test/distributable configuration differences and generated permission scope.

**Acceptance:** Runs without Metro/Expo Go/cloud payment. AAB/debug pass is insufficient. No signing rotation or distributed version/hash replacement; missing independent recovery remains blocked.

**Verification/evidence:** Affected source checks, repeatable config/build review, APK signature/digest/permission/bundle-secret inspection and controlled key recovery; record only public metadata. Record task evidence and execution updates under section 3.

### P11-S03-T003 — Prepare trusted downloads and explicit update handling

- [ ] **P11-S03-T003** — Prepare trusted downloads and explicit update handling.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T001/T002; P11-S01-T007.  
**Read:** D24 §§22–25; D26 §12.2; D29 §§10/12/19.  
**Expected files:** download page/manifest source; native public update adapter; release notes.

**Steps:** Prepare bounded version/OS/API/artifact URL/size/hash/signing/limitations metadata on configured existing HTTPS origin. Explain explicit OS download/install choice and current authorization conditions. Safely show update available/required; gate incompatible writes/private cache while logout/cleanup remains. Verify isolated staged route/capacity; hand production publication to P13.

**Acceptance:** No arbitrary URL/silent installer/OTA code/paid CDN. Adjacent hash is integrity metadata, not independent authenticity if host is compromised; OS signature is installation boundary.

**Verification/evidence:** Staged HTTPS download/content/digest and manifest validation; malicious URLs, missing descriptor, old/unsupported versions and update gate read/write/retry/logout tests. Record task evidence and execution updates under section 3.

### P11-S03-T004 — Install signed Android and run full physical journeys

- [ ] **P11-S03-T004** — Install signed Android and run full physical journeys.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T002/T003; P11-S02-T014.  
**Read:** D10; D24 §§22/27–28; D28 §§5.3/14.3; D32 FR-CLIENT-001.  
**Expected files:** primary device procedures; signed release-mode test APK; actual HTTPS test API.

**Steps:** Deliberately install through approved OS flow on primary physical phone, recording hash/signature/package/model/OS/country/config. Retain OS protections/authorization. Execute all included account/catalog/category/link/tracking/comparison/history/signal/rule/activity/settings/security flows and fake Telegram handoff. Verify actual native network headers and public links. Attribute differences from distributable artifact.

**Acceptance:** Complete workflows run on signed physical installation without dev server; Expo Go/emulator/fake screens cannot replace physical rows. No production storage reset or live provider effect is needed.

**Verification/evidence:** Journey checklist with independent actual backend readback/counts and redacted synthetic results per screen/process; confirm transport and configuration identity. Record task evidence and execution updates under section 3.

### P11-S03-T005 — Verify physical secure storage, interruption and restore

- [ ] **P11-S03-T005** — Verify physical secure storage, interruption and restore.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004; P11-S01-T002/T003/T011.  
**Read:** D19 §§12–13/16; D24 §§7–9/12/27; D28 §§10.3/14.3.  
**Expected files:** signed-device storage fault procedures; test adapters; backup/transfer records.

**Steps:** Exercise killed pending renewal, server commit/lost response, cutoff, failed/uncertain secure writes, delayed writes after logout and A→B→A on real OS. Verify reboot/locked storage, envelope/marker upgrade, deletion failure/durable intent. In disposable test namespace verify uninstall/reinstall and actual backup/device transfer plus generated exclusions. Never erase existing user app for evidence.

**Acceptance:** Pinned-build envelope/non-restored marker behavior is proved, no unpersisted access or restored owner/private data. Missing required backup/transfer procedure stays open; XML inspection or mocks cannot substitute for real OS behavior.

**Verification/evidence:** Record cut points/hash/OS and post-restart canonical assertions without secret dumps; compare S01 fault expectations, inspect storage boundary and prove no access/private-cache plaintext persistence. Record task evidence and execution updates under section 3.

### P11-S03-T006 — Verify physical lifecycle privacy and backend independence

- [ ] **P11-S03-T006** — Verify physical lifecycle privacy and backend independence.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004; P11-S01-T008/T009/T011; P06/P09 closed-client fixtures.  
**Read:** D24 §§11–12/27; D07; D28 §§10/14.3.  
**Expected files:** Android lifecycle/privacy procedures; protection adapter; counted API/backend evidence.

**Steps:** Test drawer blur/task-switcher/home/background/lock/unlock/auth interruption/reboot/kill/store-bot return. Verify neutral protected previews and authorization before unmask, including offline. Count no continuous hidden polls/renewal, cleared proof fields and coalesced focus. Demonstrate fake backend collection/evaluation/delivery progresses while client killed/closed independently of phone.

**Acceptance:** Android cover/protection matches disclosed limitations; no universal capture prevention or external completion claim. Closed-client fixture is not new live store/Telegram qualification.

**Verification/evidence:** Actual OS observations/counters through late responses/access expiry, public versus private protection and foreground return; check no stale-generation toast/navigation. Record task evidence and execution updates under section 3.

### P11-S03-T007 — Verify installed web/native synchronization and conflicts

- [ ] **P11-S03-T007** — Verify installed web/native synchronization and conflicts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004; P10-S03-T002; P11-S01-T010.  
**Read:** D26 §§5/11; D24 MOB-03/05/08/11; AS-012; D28 §14; D32.  
**Expected files:** built web and physical APK cross-client procedures; test API/PG.

**Steps:** Commit category/product/link/match/tracking/rule/preferences in each direction for same synthetic owner and revalidate counterpart. Hold stale edit, commit other client then require typed conflict/review without overwrite. Include account timezone versus local themes, delivery controls, owner switches/same-owner new generations and exact price/history/signal/exclusion agreement.

**Acceptance:** AS-012 has actual built-web/physical-native evidence. Both converge on committed state; stale drafts/late callbacks cannot replace newer revisions/scopes.

**Verification/evidence:** Record paired revisions/readback/invalidation and controlled stale interleavings, lost-response recovery and foreign/missing equivalence, excluding private content. Record task evidence and execution updates under section 3.

### P11-S03-T008 — Verify physical network faults and read/write budgets

- [ ] **P11-S03-T008** — Verify physical network faults and read/write budgets.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004; P11-S01-T009/T010/T011; P11-S03-T003.  
**Read:** D24 §19; D26 §§4.3/5/10–12; D28 §§6/14/16.  
**Expected files:** device network/fault procedures; request counters; backend fault points.

**Steps:** Exercise cold offline, visible loss, backend-only outage, hidden offline return/access expiry, reconnect storms/429/delayed/out-of-order reads and commit/lost mutation response. Verify exact recovery without resend/offline queue/new rotation. Count combined transient/renewal transmissions, concurrency/auth priority and bounded pollers; compare section 8.

**Acceptance:** Honest retry/stale/unknown and preserved drafts, no cold offline private UI. Update/logout gates work on outages; backgrounding claims no rollback.

**Verification/evidence:** Actual device networking/controlled API gates/logical request IDs/safe counts; all deadline failures count, canonical state reconciles without duplicate effects. Record task evidence and execution updates under section 3.

### P11-S03-T009 — Verify native accessibility and complete input processes

- [ ] **P11-S03-T009** — Verify native accessibility and complete input processes.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004; P11-S02-T014; P02 native components.  
**Read:** D08/D21/D22; D24 §20/MOB-06; D28 §14.4; UJ-024.  
**Expected files:** TalkBack/device procedures; forms/dialogs/charts/tabs; theme/text cases.

**Steps:** Complete account/edit/conflict/discard/category/link/tracking/rule/settings/Telegram/destructive processes with TalkBack. Check native names/roles/states/announcements/focus, 48-logical-unit targets, keyboard/password manager/paste/reveal/errors. Use small portrait/supported landscape/large text/both themes/reduced motion/long names/money/chart text alternatives; avoid countdown focus noise.

**Acceptance:** Essential actions/data remain accessible/unclipped. DOM ARIA/scanner/screenshot proves no native process. iOS VoiceOver remains separate conditional evidence.

**Verification/evidence:** Record exact phone/OS/reader/text/theme and successful failure-recovery processes; fix/recheck affected components, list unavailable required input/assistive coverage. Record task evidence and execution updates under section 3.

### P11-S03-T010 — Measure device workload, frames, memory and request performance

- [ ] **P11-S03-T010** — Measure device workload, frames, memory and request performance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T004/T008/T009; P11-S03-T001.  
**Read:** D24 §§19/27; D28 §16; D07 retention; D30.  
**Expected files:** bounded performance procedures; synthetic data; profiler/safe resource counters.

**Steps:** Use 100 products/four links, allowed page 25, bounded eight-series history. Record actual server/device resources/concurrency/jobs and existing plus 10 Mbps/100 ms profiles. Baseline then freeze memory/frame thresholds via owning decisions, no guessed MB/FPS. Separate cold neutral UI from private authorization; measure feedback/private load/scroll/repeated-route retention.

**Acceptance:** Frozen targets met: visible feedback within 100 ms, public/gated p95 ≤2 s, healthy private-screen p95 ≤3 s; no sustained stalls/unbounded state. Fixtures promise no retailer throughput.

**Verification/evidence:** At least 30 samples/percentile scenario, stated nearest-rank p95 and all failures/timeouts; report cold/warm/hash/config/network, resource/frame/cache and request totals. Record task evidence and execution updates under section 3.

### P11-S03-T011 — Execute declared Android emulator and support-floor matrix

- [ ] **P11-S03-T011** — Execute declared Android emulator and support-floor matrix.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T001/T002/T004.  
**Read:** D24 §§4/20/27; D28 §§14.3–14.4; D31.  
**Expected files:** exact emulator image config; release install/core/input coverage.

**Steps:** Install release-mode signed test APK on declared floor/current stable images. Run account/bootstrap and complete representative catalog/history/rule/preferences, safe-area/keyboard/text/theme/links/permission/privacy checks. Verify manifest/dependency floor; reconcile primary-phone differences. If actual phone predates proposal, require owning support decision and tests, not arbitrary exclusion.

**Acceptance:** Required Android rows executed or blocked, accurately labeled as emulator. Neither emulator nor one phone certifies all framework-supported OS versions.

**Verification/evidence:** Record image/API/ABI/host/tools/hash/cases; rerun affected OS regressions and review supported floor without unrelated repetition. Record task evidence and execution updates under section 3.

### P11-S03-T012 — Verify in-place signed upgrade and older-client compatibility

- [ ] **P11-S03-T012** — Verify in-place signed upgrade and older-client compatibility.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T002/T003/T004/T005/T007.  
**Read:** D24 §§7–9/22/25–26; D26 §12.2; D29 §§14/16/19; D28 §14.3.  
**Expected files:** two signed test APK versions; compatibility/forward-recovery procedures.

**Steps:** Upgrade same package/signing identity with increasing code on real device. Verify intended theme/marker/envelope continuity and supported migration, no restored private caches/drafts/access token. Test old/new supported clients/backend and required-update outside window. Rehearse corrected higher-code recovery; document lower-code reinstall/data-loss constraints without uninstalling user app.

**Acceptance:** Manual upgrade preserves intended state and revalidates owner; supported old client remains compatible. No silent OTA/signature change/downgrade promise/reused distributed version/hash.

**Verification/evidence:** Record both hashes/signatures/codes, storage before/after, selected full journeys/read-write compatibility, malformed migration/update-required cleanup and higher-code recovery. Record task evidence and execution updates under section 3.

### P11-S03-T013 — Record separate conditional iOS verification and disposition

- [ ] **P11-S03-T013** — Record separate conditional iOS verification and disposition.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T001; P11-S01-T002/T003/T008; P11-S02-T014 for included build.  
**Read:** D24 §§2/4/24/26–29; D28 §§14.3–14.4; D29 §19; D31.  
**Expected files:** iOS resource/signing/device/distribution disposition; conditional test records.

**Steps:** Assess existing Mac/Xcode/device/signing/membership or accepted temporary test route with current official eligibility and no purchases. Separate simulator/temporary testing/durable release. If included/feasible, build/sign/install and verify Keychain reinstall/device-only storage, switcher cover/VoiceOver/lifecycle/upgrade/backup/parity on hardware. Otherwise assign platform blocker/action and continue Android.

**Acceptance:** Disposition task may close with honest conditional/BLOCKED iOS rows under required Android baseline, never certifying missing tests. Explicitly added iOS release scope makes its required acceptance mandatory.

**Verification/evidence:** Review real resources/entitlements/source dates and run feasible included hardware rows. Shared source/simulator/expiring provisioning proves no durable free iOS distribution. Record task evidence and execution updates under section 3.

### P11-S03-T014 — Accept signed Android phase and prepare hardening handoff

- [ ] **P11-S03-T014** — Accept signed Android phase and prepare hardening handoff.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P11-S03-T001–T013; P11-S01-T012; P11-S02-T014.  
**Read:** D24 MOB-01–16; D28 §§10/14/16/19; D31 G31-06; D32.  
**Expected files:** phase/progress/handoff/traceability; artifact/device evidence; P12/P13 obligations.

**Steps:** Review all 39 preceding tasks against section 9; resolve defects/rerun affected checks. Confirm physical install/storage/privacy/parity/accessibility/update/performance and required emulator rows. Preserve live-provider/iOS limitations. Reconcile counts/decisions/blockers/D32 executed evidence; hand off safe build/custody/compatibility references without secrets.

**Acceptance:** Required Android native acceptance is attributable to declared release-mode config. Missing resources/contracts/thresholds/fixture-only OS claims are not waived; P12 hardening/P13 publishing remain separate.

**Verification/evidence:** Run appropriate checks for changes since tested artifacts and review identity/completeness, without unrelated live effects. Confirm next ready work/blocker owners and exact platform status. Record task evidence and execution updates under section 3.

## 7. Native integration invariants

The credential coordinator exclusively owns SecureStore changes and auth installation. Stored renewal or install marker is never identity proof. Access secrets, passwords/OTPs, grants/receipt/link secrets and flow responses stay in bounded dedicated memory outside routes, query/mutation cache, telemetry and persisted forms. Only renewal/minimal version/rotation/pending metadata enters the protected single record. Package/environment namespaces separate tests from production; install/logout markers are nonsecret lifecycle fences. Malformed/unsupported storage cannot bypass bootstrap; no plaintext fallback exists.

Generation checks surround every asynchronous continuation, including native writes. Cancelling a promise cannot undo completed storage work or server effect. Uncertain writes reconcile before a new scope is admitted; failed account A cleanup cannot remove account B credentials. Login persists before private admission, renewal persists pending before transmission and replacement before memory access. Recovery uses the original operation within its conservative deadline; ordinary POST/PATCH/proof forms have no blanket replay. Logout intent prevents reuse after failed removal, with incomplete durability disclosed if intent itself cannot persist.

Protected Expo route groups are a usability boundary. Backend principal/owner/lifecycle/epoch/revision assertions remain authoritative. Destroy queries/drafts/selections/polls/toasts/portals/flow/intents on scope loss; same owner after sign-in is a new generation. Cold/offline startup and hidden/offline return remain neutral until authorization. Only an already verified continuously visible session may retain dated memory reads before access expiry. No private query persistence, SQLite mirror, filesystem export, restored product-title navigation or offline mutation queue is included.

Store URLs/content are untrusted. Explicit paste/open cannot authorize capture of store sessions or hidden WebView collection. Comparison/history respect current identity/binding/knowledge/rights barriers; unknown fees stay unknown and source age changes only with a real observation. Signals use backend per-listing/current-segment prior complete UTC-window readiness/coverage/exact lower median; chart geometry never determines business arithmetic. A non-cheapest ready listing can qualify a rule while the cheapest listing has insufficient history.

Telegram connection is proof/proposal/fresh confirmation, not a bot-return inference or typed chat ID. Provider acceptance is not phone notification/read. Native push permissions are unnecessary for this baseline. Automated native validation uses fake mail/store/Telegram transports; backend collection/evaluation/sending remains independent of closed/killed/uninstalled clients. UI polling does not own server work or certify a fresh store observation.

Versioned Expo configuration/plugins own generated native settings. Pin the selected toolchain and compatible dependencies; verify platform protection/storage APIs in the pinned build. Screen capture/app-switcher/backup behavior needs actual OS evidence and accurate limits. Recheck mutable distribution/registration/provisioning rules with current official sources at execution. Missing resources become blockers; no device purchase, paid builder, rented Mac, new paid enrollment or expiring-quota dependency is introduced.

## 8. Request, storage and update policy to freeze and verify

D24's numeric defaults below are proposed execution policy; S01-T001/T009 freeze or lower them and synchronize owning documents. Increases need measured capacity evidence. Auth/recovery/server deadlines take precedence over intervals/retention; client configuration grants no identity or extended credential lifetime.

| Area | Native baseline |
|---|---|
| Dashboard/catalog/product | 30-second stale time; automatic read no more often than 60 seconds while actively visible |
| History | 60-second stale time; no fixed polling; range, explicit refresh and invalidation only |
| Activity/settings status | 15-second stale time; automatic read no more often than 30 seconds where state changes |
| Capabilities/session | Capability 30-second stale time on entry/invalidation; session follows token deadline, at most every 60 seconds and foreground return |
| User-started status | No faster than 5 seconds; at most two deduplicated active observers; stop at terminal/contract expiry or ten minutes and offer manual refresh |
| Combined read admission | At most 30 automatic API reads/minute, reserving two auth/status slots; four concurrent reads including no more than one history request |
| Foreground events | Coalesce AppState/focus/reconnect within one second; screen focus cannot bypass application authorization/visibility |
| Memory retention | Ordinary owner queries five minutes, history two minutes; bounded inactive variants; access expiry/scope teardown overrides retention |
| Read retry/deadline | Proposed 20-second client deadline; at most one transient GET retry, two-second base and up to 20% positive jitter; one safe renewal replay, total at most three transmissions per logical read |
| Rate feedback | Valid typed bounded Retry-After/backoff; no continuous 429 polling or independent nested poll retries |
| Mutations | Deliberate immediate execution; automatic retries disabled; no offline pausing/reconnect replay; exact D26 revision/idempotency/proof/status recovery |
| Renewal | One per active generation; D26 minimum 256 random bits; pending before request/replacement before access; conservative start+60-second cutoff and no extended deadlines |
| Envelope/markers | One versioned protected key, proposed 1,024-byte budget; durable non-restored install/logout markers, fail-closed reconciliation and fresh-install clearing |
| Compatibility | Freeze oldest supported client/API, deprecation notice interval and safe update-required/logout; no invented fixed support window |
| Manual update | Same package/signing identity, higher code, explicit trusted-origin download/OS installation; no OTA loader/silent installer; corrected higher-code forward recovery |

All refocus/refresh/status/retry/renewal mechanisms share request admission and bounded logical-read deadlines. Reserve security capacity and coalesce requests. Auth/proof operations use dedicated errors/admission without generic secret retry. Connectivity is only a hint. Abort or stopped observation cancels no admitted backend effect; foreground reconciles pending mutations instead of resubmitting them. Freeze explicit inactive query-variant bounds and prove eviction without disturbing active observer/draft.

Native performance targets are feedback within 100 ms, cold public/gated p95 ≤2 seconds and healthy private-screen p95 ≤3 seconds on the declared primary device. Measure network private bootstrap separately from first neutral paint. Memory/frame/resource-growth thresholds require actual baseline and an owning decision; guessed MB/FPS values or emulator screenshots do not close acceptance.

## 9. Verification matrix and completion evidence

All rows start NOT RUN. Controller/native component and real API tests narrow uncertainty; only corresponding signed-release physical checks establish OS storage/lifecycle/assistive/install/update behavior. Record actual artifact/config/signature/environment each check covered and reviewed differences from distributable builds; never relabel debug/simulator results as release acceptance.

| Gate | Owning task(s) | Required evidence scope | Initial status |
|---|---|---|---|
| Contract/resource/parity inventory | S01-T001; S03-T001 | Actual repo/hardware/current policy and synchronized contracts | NOT RUN |
| Storage configuration/bootstrap/rotation | S01-T002–T003 | Generated config, controlled interrupted writes and actual API rotation | NOT RUN |
| Transport/accounts/security | S01-T004–T006/T012 | Actual API/PG/fake mail; device headers in S03-T004 | NOT RUN |
| Navigation/privacy/query/draft/logout | S01-T007–T012 | Controller/native-event/API evidence; actual OS separately | NOT RUN |
| Complete feature parity | S02-T001–T014 | Native screens and actual API/PG with fake external ports | NOT RUN |
| Signed APK/custody/download preparation | S03-T002–T003 | Signature/hash/config/permission/key recovery and staged HTTPS | NOT RUN |
| Complete installed native journeys | S03-T004 | Primary physical signed installation and independent backend readback | NOT RUN |
| Storage/crash/logout/reinstall/backup/transfer | S03-T005 | Actual OS in disposable test namespace and platform procedures | NOT RUN |
| Privacy/lifecycle/closed-client behavior | S03-T006 | Actual OS observations/counters and independent fake backend work | NOT RUN |
| AS-012 parity and stale conflict | S03-T007 | Built web and physical APK sharing isolated real backend | NOT RUN |
| Network uncertainty/rate/read budgets | S03-T008 | Actual device networking, controlled API faults and canonical outcomes | NOT RUN |
| Accessibility/complete processes | S03-T009 | TalkBack, text/keyboard/themes/input/chart alternative | NOT RUN |
| Performance/resources | S03-T010 | Frozen thresholds, defined device/data/profile and all samples | NOT RUN |
| Additional Android OS rows | S03-T011 | Named floor/current emulator images, separately labeled | NOT RUN |
| Upgrade/older client/forward fix | S03-T012 | Two signed higher-code same-identity builds and actual in-place upgrade | NOT RUN |
| Conditional iOS disposition | S03-T013 | Actual resources/entitlement or explicit blocker; no Android substitution | NOT RUN |
| Integrated native phase | S03-T014 | Complete attributable acceptance/traceability review | NOT RUN |

Bind MOB-01–16 to executed assertions: all workflows (01), dashboard ownership (02), cross-client conflict (03), network/outcome truth (04), preferences/local theme (05), accessibility (06), transport/storage (07), generations (08), interruption/restore (09), privacy (10), prices/signals/freshness (11), link safety (12), signed no-cost install (13), compatibility/update (14), measured budgets (15), separate platform/cost disposition (16). A suite label, screenshot or build without actual assertions/device/version is insufficient.

Use 100 owner products/four associations, allowed page size 25 and bounded eight-series histories. Record backend CPU/RAM/configuration/concurrent clients/jobs, primary phone/OS, artifact, existing network and 10 Mbps downstream/100 ms RTT profile. Use at least 30 samples for each percentile scenario, nearest-rank p95 or stated method, cold/warm distinction and all failed/timed-out samples. Freeze memory/frame/retention limits after baseline and decision, then verify them; poor results trigger investigation/scope review rather than infrastructure spending.

Physical cases include small portrait/supported landscape, large text/both themes, keyboard/password manager, interrupted auth, drawer blur/switcher preview, lock/unlock, store/bot return, process kill/reboot, install/update, uninstall/reinstall and actual backup/transfer. Keep destructive experiments within disposable app identity. Missing required resources keep relevant rows open until tested or an explicit owning scope decision changes the obligation.

Freeze Android support against actual hardware, not framework minimum alone. iOS is conditional under D24/D31: build/signing/Keychain/VoiceOver/lifecycle/install/expiry/upgrade/distribution need separate records. Temporary personal-device provisioning proves no durable route; unavailable iOS resources remain platform blockers without preventing baseline Android acceptance.

## 10. Traceability and downstream obligations

| Requirement/scenario | P11 contribution | Remaining obligation |
|---|---|---|
| FR-CLIENT-001; UJ-022; MOB-01 | All included screens/actions and installed Android journeys | P12 hardening/P13 final supported-release admission |
| FR-CLIENT-002; MOB-02 | Owner dashboard/counts/actions and honest empty/degraded states | Production capacity/current capability review |
| FR-CLIENT-003; UJ-008/023; AS-012; MOB-03 | Built-web/physical-native refresh and stale-edit conflict | P12 integrated outage/security/recovery |
| FR-CLIENT-004; MOB-04 | Safe drafts/unknown effects/no offline replay | System recovery and operational compatibility |
| FR-CLIENT-005; UJ-018/023; MOB-05 | Saved timezone/quiet/global/channel agreement; local theme | P09 backend delivery/quiet gates and production configuration |
| FR-CLIENT-006; UJ-024; NFR-009; MOB-06 | Actual native assistive/input/text/theme/chart processes | Conditional iOS VoiceOver and later affected regressions |
| FR-AUTH-003/005; MOB-07–10 | Native headers/secure rotation/logout/generations and OS restore/privacy | Q-002 live mail, P12 security/deletion/restore |
| FR-PRICE-006 and applicable CAT/LINK/HIST/ALERT/NOTIFY; MOB-11 | Same authoritative identities/values/reasons/history/signals/delivery meanings | Independent authorized store/Telegram/history-readiness gates |
| NFR-012; MOB-12 | Strict read-only intent/URL/ownership/no secret deep links | Later verified App/Universal Links require domain/signing/device checks |
| NFR-001/014; MOB-13/14 | Existing-resource APK, actual install route, manual upgrade/old client | P13 publication/install support and key/artifact retention |
| NFR-008; Q-009; MOB-15 | Measured device workload and bounded requests/cache/controllers | Production host/queue/database capacity P12/P13 |
| Q-004; G31-06 native; MOB-16 | Primary Android/emulator evidence and separate iOS disposition | P10 real web matrix; independently included iOS release gates |

Read exact D02/D10/D28/D32 rows before binding. Implementation D32 references executed tests/procedures and existing evidence, never planned names. Native fixtures close no live mail/source/Telegram entitlement, and signing a binary alone completes no journey. G31-06 requires these physical native rows plus P10's actual web obligation.

P12 receives envelope/marker/migration/reconciliation decisions, mutation recovery, real device/parity/fault/privacy/assistive/performance findings and API compatibility window. P13 receives public artifact/hash/signature metadata, reproducible local build, staged update/download source, dated permitted install route, safe custodian/backup references and platform/live blockers for final authorized publication. No secret material belongs in handoff.

## 11. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P11 state | NOT STARTED |
| P11-S01 | 0/12 accepted |
| P11-S02 | 0/14 accepted |
| P11-S03 | 0/14 accepted |
| Total | 0/40 accepted |
| Active task | None |
| Controller/API/device/accessibility/update/resource checks | NOT RUN |
| Physical signed Android | NOT RUN; no artifact/device certified by this plan |
| iOS build/device/distribution | Conditional; no completion/durable route claim |
| Next execution task | P11-S01-T001 after verified entry prerequisites |

Close P11 only when all 40 acceptances, required Android included journeys, FR-CLIENT-001–006 native acceptance, AS-012 physical cross-client evidence and signed-device/storage/privacy/install/update/accessibility/performance checks pass with synchronized records. Required missing hardware/backup/transport/threshold/runtime/OS rows keep phase open. Conditional iOS disposition may remain blocked under Android baseline; an explicit iOS inclusion decision makes its acceptance mandatory for that platform release claim.

Handoff exact artifacts/environment/package/signing fingerprint and supported devices/OS, route/intent/API/recovery mapping, envelope/markers/migration/delayed-write reconciliation, foreground/privacy/read budgets, feature/conflict results, assistive/performance/update evidence, dated distribution conditions and iOS/live/provider/production gaps. Name next ready task and blocker owner/action. This document establishes no installed application or completed release.
