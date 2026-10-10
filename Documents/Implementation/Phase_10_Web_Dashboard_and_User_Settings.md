# Phase 10 — Web Dashboard and User Settings

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_10_Web_Dashboard_and_User_Settings.md`  
> Phase: P10  
> Status: NOT STARTED  
> Plan: three sprints, 30 atomic tasks; accepted tasks 0/30.  
> Dashboard, settings, browser lifecycle, accessibility, privacy and performance checks: NOT RUN.

## 1. Goal and authority

Complete one coherent browser application using the verified account, catalog, collection, comparison, history and alert workflows from P03–P09. Present real owner dashboard counts and useful paths to resolve issues. Persist account preferences through canonical backend writes, keep display theme local to the browser, and verify complete responsive processes, private state boundaries and bounded refresh under the declared browser workload.

This request authors this plan only. It implements or deploys no site, modifies no account/preference/progress record, collects no price and sends no message. A route/component inventory does not establish a functional or live-qualified web application.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Project constraints, reading order and exact filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.11 | Three sprint packages, execution/evidence and phase exit |
| [Phase 02](Phase_02_Design_System_and_Shared_Components.md), [Phase 03](Phase_03_Authentication_and_App_Shell.md), [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md) | Tokens/components, auth coordinator and owned catalog/form foundations |
| [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md), [Phase 08](Phase_08_Price_History_Charts_and_Buying_Signals.md), [Phase 09](Phase_09_Alert_Rules_and_Telegram_Notifications.md) | Current status, comparison/history, immutable signals, rules/activity and Telegram controls |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | FR-CLIENT-001–006, complete journeys and AS-012 |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Pinned declarative router, shared API-client, owner-scoped query state and static SPA |
| [08_UI_UX_Guidelines.md](../08_UI_UX_Guidelines.md), [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) | Visual/interaction/accessibility authority and reusable feature components |
| [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Exact identity, source age, truthful comparisons, own-listing signals and authorization boundary |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Browser cookies/CSRF, grants, lifecycle, private state and diagnostics |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md) §§4–30, [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Web route/storage/lifecycle/query/build policy and separate native obligations |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§5–12 | Owned current projections, exact preference/account/catalog/rule/dashboard schemas and operation recovery |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§10/14/16–19 | Actual built-web/API/PG, browser/assistive coverage, faults and measured budgets |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Enforcing headers/static delivery, retained asset window, release/platform scope and traceability |

Dxx denotes a numbered specification. D23 owns browser behavior and budgets; D25/D26 own exact server/model/API contracts. Supplied Saar files are structural references, not this project's dashboard data, task results or technology authority.

## 2. Entry, integration gaps and execution scope

Inspect actual PROGRESS, HANDOFF, DECISIONS_LOG, BLOCKERS_AND_OPEN_QUESTIONS, applicable instructions, source/tests and Git state. Preserve unrelated changes and search for relocated prerequisites. Verify existing P02 components and P03–P09 typed services, routes/controllers, owner assertions, revisions/idempotency, source-use capability, current price/time and live limitations. Integrate them; do not rebuild auth, matching, calculations, episode or transport rules inside pages.

Resolve these contracts in P10-S01-T001 before dependent work:

| Gap/invariant | Required resolution |
|---|---|
| Dashboard populations | D26 defines counts/asOf, not an arbitrary attention feed. Freeze exact owner/lifecycle populations, problem-count deduplication/current-state semantics, consistent snapshot/version invalidation and budget. Counts cannot come from the first catalog page or global shared-target totals |
| Dashboard attention destinations | Catalog/rule/activity APIs permit specific filters; belowUsual or waiting_history is not automatically an available server filter. Map actions to supported views with truthful labels, or synchronize an explicit bounded contract extension first. No invented query parameter or fetch-all local filtering |
| Useful item rows | Use a bounded existing catalog projection separately from dashboard counters. Do not assume Dashboard returns item arrays, per-card baselines or savings totals. Price/signal summaries follow P07/P08 and declared rights/expiry |
| Browser navigation and drafts | Freeze allowlisted route/query/fragment mappings against actual API enums. Use the pinned declarative router's supported blocker or D23's in-memory Back/Forward draft fallback; no architecture switch/history monkey-patch |
| Query policy and recovery | Centralize D23 numeric budgets and existing key/invalidation factories. Define actual R/N/S operation recovery, auth-generation guards and security-priority request admission so generic retries cannot multiply or replay writes |
| Static/browser matrix | Identify existing isolated HTTPS/Caddy/CSP harness, supported exact browser/device versions and release-required rows. Missing real device/assistive access stays open; an engine test does not silently replace a Safari/Edge/mobile row |

Generic integration/browser work uses actual test API/PostgreSQL and fake external mail/store/Telegram ports. Live limitations remain truthful capability states, not demo results or hidden unavailable features. This phase does not repeat real messages or source acquisitions just to exercise UI. Existing live evidence remains attributed to its owning phase; missing store/mail/Telegram readiness does not become closed by a browser build.

The baseline includes public/auth entry, dashboard, catalog/categories, detail/links/matching/tracking/comparison/history, rules/activity and account/security/notification/display settings. Do not add public deal feeds, checkout, discovery, browser extension, push prompts, social/phone login, persistent private offline data, automatic offline writes or production demo records. Full native parity belongs to P11; production deployment/restore and final release gates remain P12/P13.

## 3. Sprint register and common task records

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P10-S01 | Real dashboard and complete feature navigation/integration | 10 | NOT STARTED |
| P10-S02 | Canonical settings, private drafts and safe mutation/lifecycle recovery | 10 | NOT STARTED |
| P10-S03 | Complete responsive/browser/accessibility/privacy/performance acceptance | 10 | NOT STARTED |
| Total | Web dashboard and user settings | 30 | 0 accepted |

Every task starts NOT STARTED, owner unassigned, with one unchecked checkbox. One active task per agent; dependencies determine readiness. Verification belongs to each task before DONE. Fixture/backend integration may progress while separate live/device gates are blocked, without certifying missing coverage.

Record actual files/tests, commands/runtime/browser versions, dataset/clock/network/fault procedures, independently expected assertions, results and limitations at `Evidence/P10/<task-id>_<subject>.md`. During implementation synchronize phase, PROGRESS, HANDOFF and D32 actual task/check/evidence bindings, plus owning specifications/decisions/blockers as affected. This plan creates none of those execution records.

Use synthetic owners and fake external transports for test setup. Do not retain real credentials, OTPs, grants/link secrets, private searches/retailer URLs/messages, cookie headers or another owner's state in screenshots/logs/cache dumps. Planned evidence paths/test names do not become actual bindings until checks run and records exist.

## 4. Sprint P10-S01 — Real dashboard and integrated routes

### P10-S01-T001 — Establish web baseline and resolve dashboard/navigation contracts

- [ ] **P10-S01-T001** — Establish web baseline and resolve dashboard/navigation contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** phase entry; P02-S03-T006; P03-S04-T005; P07-S02-T008; P08-S02-T010; P09-S02-T010.  
**Read:** D07/D23; D25 projections; D26 §§6–11; D31/D32.  
**Expected files:** Evidence/P10 route/feature/capability inventory and reviewed contract decisions.

**Steps:** Inspect actual router/providers, shared API-client/query factories and predecessor feature evidence. Resolve section 2 count/action/view/draft/budget/matrix gaps; inventory missing real browser/device resources and source/provider readiness. Freeze exact included route/task scope before integration.

**Acceptance:** One authoritative set of executable schemas and browser policies exists; incomplete predecessor interface is recorded/reopened in its owning phase, not mocked into success.

**Verification/evidence:** Contract/source/lockfile review and real prerequisite evidence; no feature/backend/provider effect from planning. Record task evidence and execution updates under section 3.

### P10-S01-T002 — Centralize bounded visible query and request admission

- [ ] **P10-S01-T002** — Centralize bounded visible query and request admission.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T001; P07-S03-T001; P08-S03-T001.  
**Read:** D23 §24–26; D07 §§6/12–17; D26 §§10–11.  
**Expected files:** apps/web query policy/admission and packages/api-client transport integration.

**Steps:** Apply frozen stale/gc/refresh policy centrally, owner-generation keys and abort propagation. Bound 30 automatic reads/minute with 2 auth slots, 4 in-flight/1 expensive history and 2 deduplicated 5s status pollers. Coalesce focus/reconnect 1s; prioritize auth before active stale-family refetch.

**Acceptance:** No overlapping self-request or hidden-route prefetch; transient read retry≤1 plus separate safe renewal replay stays within total 3 GET dispatches/logical read. Mutation automatic retry/reconnect queue disabled.

**Verification/evidence:** Count actual transport dispatches under fake clock, 429, retry/renewal combinations, multiple observers, ten-minute poll cap, hidden/owner invalidation and admission saturation. Record task evidence and execution updates under section 3.

### P10-S01-T003 — Complete protected route tree, shell and safe action navigation

- [ ] **P10-S01-T003** — Complete protected route tree, shell and safe action navigation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T002; P03-S04-T002; P02-S02-T006.  
**Read:** D23 §§4–8/21–22; D26 owner/resource semantics.  
**Expected files:** apps/web app/router, layouts and safe navigation helpers.

**Steps:** Compose exact public/protected routes with /app→dashboard, static new before dynamic IDs, generic titles, skip/main/nav landmarks and narrow menu. Validate IDs/query enums and allowlisted detail fragments; keep intended return destination bounded in tab memory and reauthorize after sign-in.

**Acceptance:** No route/fragment auto-enables/links/tests/fetches retailer; no arbitrary returnTo, search/proof/name in URL/history/title; missing/foreign resources uniform unavailable with useful Catalog path.

**Verification/evidence:** Cold/deep direct routes, unknown route/query, safe return, auth-flow reload without active secret, focus/announcement and narrow navigation checks. Record task evidence and execution updates under section 3.

### P10-S01-T004 — Implement bounded owner dashboard counter projection and API

- [ ] **P10-S01-T004** — Implement bounded owner dashboard counter projection and API.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T001; P07-S02-T006; P08-S02-T009; P09-S02-T006.  
**Read:** D26 §8.3 Dashboard; D25 query/knowledge/ownership; D23 §9.  
**Expected files:** Server dashboard service/repository and GET /dashboard contract.

**Steps:** Implement exact approved populations for active/archived items, effective listing demand, review/eligible/below-usual/waiting-history and current destination/delivery problems. Reuse bounded version/expiry-bound projections rather than full histories per render; consistent owner snapshot and current-use gates.

**Acceptance:** Counters never inferred from page 1/shared global totals or stale invalid summaries; successful v1 summariesAvailable=true; over-budget/unsafe derived summary503 SUMMARY_UNAVAILABLE, not fabricated 0/demo rows.

**Verification/evidence:** Actual isolated PG independent expected counts across owners/lifecycle/duplicates/expiry/rights; query-plan/count bounds, projection invalidation and raw-wire authorization/error tests. Record task evidence and execution updates under section 3.

### P10-S01-T005 — Render real dashboard cards and supported attention paths

- [ ] **P10-S01-T005** — Render real dashboard cards and supported attention paths.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T003, P10-S01-T004.  
**Read:** D23 §9; D22 summary/status components; D26 Dashboard/CatalogSummary.  
**Expected files:** apps/web dashboard feature and bounded useful-item query.

**Steps:** Render server asOf/counts/capability reasons and separately paginated useful catalog rows. Map review/tracking/rule/delivery cards to frozen supported routes/filters or general views with honest action labels. Distinguish empty/quiet account, refresh failure and source outage.

**Acceptance:** No sample production product, first-page total, unsupported below-usual filter, global provider count or money-saved claim. Card amount/time/basis matches server; unavailable summary is an error state.

**Verification/evidence:** Component and built API-backed dashboard assertions for0/partial/current unavailable counts, ties/no-price/scope overflow, rights changes and attention action destinations. Record task evidence and execution updates under section 3.

### P10-S01-T006 — Integrate complete catalog, category and product form routes

- [ ] **P10-S01-T006** — Integrate complete catalog, category and product form routes.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T003; P04-S03-T007.  
**Read:** D23 §§10–11; D13 catalog; D26 §7; D07 drafts.  
**Expected files:** Existing web catalog/category/new/edit pages and route/controllers.

**Steps:** Reuse owned pagination/search/category/form flows in one shell. Deliberate search submits private body, filters reset cursor, archived view explicit. Preserve create-item versus each attachment outcome and metadata suggestions; category deletion uncategorizes under actual acknowledgement/revision contract.

**Acceptance:** No autosent search keystrokes/fetch-all/detail fan-out; incomplete intent remains unqualified; partial attachment does not repeat successful create; cosmetic edit does not rewrite source identity.

**Verification/evidence:** Built test API/PG catalog/category/create/edit and partial-success flow, long content, safe filter/scroll return, foreign IDs and narrow card/table states. Record task evidence and execution updates under section 3.

### P10-S01-T007 — Integrate product detail, source review, tracking and history

- [ ] **P10-S01-T007** — Integrate product detail, source review, tracking and history.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T006; P06-S04-T002; P07-S03-T004; P08-S03-T007.  
**Read:** D23 §§12–15; D16/D17; D26 §§7–8.  
**Expected files:** Existing detail sections, safe external links and feature query composition.

**Steps:** Wire current item/listings/match review, requested/effective tracking/status, common-basis comparison and bounded history/data/own-listing signal. Allowlisted sections focus correctly on direct entry. Load only active needed queries; show source/time/fees/ties/exclusions and original retained segments.

**Acceptance:** No current price from last chart point/refetch age; attachment≠tracking support; unknown total/conditional deal not winner; period change not rule baseline change; old variant segment not relabeled.

**Verification/evidence:** Built detail flow including scope 8/overflow, mismatch/drift/held/stale/gaps/cold start, safe intended store action, manual request status and pause/resume explanations. Record task evidence and execution updates under section 3.

### P10-S01-T008 — Integrate alert/rule/activity navigation with owning-item context

- [ ] **P10-S01-T008** — Integrate alert/rule/activity navigation with owning-item context.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T003; P09-S02-T010.  
**Read:** D23 §16; D18 episodes/activity; D26 §9.  
**Expected files:** Existing alerts/list/edit/new/activity/detail routes and links.

**Steps:** Make rules/activity reachable from shell/product/dashboard with owned context. Preserve disabled draft and explicit enable, initial/edit/resume distinctions, independent rule conditions, quiet/cooldown/evidence states and original-versus-dispatch projections.

**Acceptance:** No client crossing/episode, automatic test, uncertain resend or falsely missing-route failure; delivery accepted is not read receipt; unsupported filter parameters never imply server results.

**Verification/evidence:** API-backed routes and stale/foreign item/rule/event cases, no-delivery/unavailable evidence/uncertainty, supported cursor filters and return focus. Record task evidence and execution updates under section 3.

### P10-S01-T009 — Verify dependent query scopes and consistent integrated refresh

- [ ] **P10-S01-T009** — Verify dependent query scopes and consistent integrated refresh.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T005, P10-S01-T007, P10-S01-T008.  
**Read:** D07 key/invalidation ownership; D26 §11; D23 §24.  
**Expected files:** Shared invalidation helpers, revision guards and integration tests.

**Steps:** Parent identity/current owner must verify before detail/rule/history queries. Preserve actual source freshness while canonical mutation/terminal job invalidates affected families. Evict removed resources; prevent older revisions or prior item/scope responses replacing current data.

**Acceptance:** No unrelated previous-product placeholder or unbounded invalidate-all/refetch; cached list uses same server meaning as detail/dashboard; failed read never empty/saved/fresh.

**Verification/evidence:** Controlled deferred responses and actual test API counts for item/category/match/rule/preference edits, correction/rights invalidation, rapid navigation and deletion. Record task evidence and execution updates under section 3.

### P10-S01-T010 — Pass dashboard and complete feature navigation gate

- [ ] **P10-S01-T010** — Pass dashboard and complete feature navigation gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T009.  
**Read:** D23 §30 entry/catalog/price/rule checks; D28 §14.2; D32.  
**Expected files:** Evidence/P10 dashboard/navigation gate and actual bindings.

**Steps:** Run scoped API/PG projection/query and built-route/catalog/detail/history/rule/activity assertions; inspect all included paths and actionable state mappings. Reuse passing predecessor feature evidence and rerun affected integrations.

**Acceptance:** Every S01 task acceptance passes; real counts and all feature navigation functional; missing settings/privacy/platform work stays in owning later tasks, not called release-ready.

**Verification/evidence:** Record actual commands, route/API outcomes and browser/fixture scope; no live-store/channel readiness inferred from navigation. Record task evidence and execution updates under section 3.

## 5. Sprint P10-S02 — Canonical settings, drafts and browser lifecycle

### P10-S02-T001 — Implement one ordinary safe draft and supported navigation fallback

- [ ] **P10-S02-T001** — Implement one ordinary safe draft and supported navigation fallback.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T003; P02-S02-T007.  
**Read:** D23 §22; pinned declarative router; D07 local state.  
**Expected files:** Memory-only ordinary draft coordinator and navigation integration.

**Steps:** Keep one safe form draft/tab/owner generation keyed feature/resource/captured revision. App navigation offers Stay/Discard; use supported tested blocker or preserve same draft on Back/Forward with deliberate reconcile on return. Clear on save/discard/resource replacement/security shutdown.

**Acceptance:** No history monkey-patch/architecture switch, persistent draft or auth/password/OTP/link secret in holder; security logout/revocation bypasses draft prompts. Hard reload may lose safe draft honestly.

**Verification/evidence:** Actual pinned-router Back/Forward/direct/app/external navigation, second draft admission, dirty refetch and security clear; beforeunload registered only meaningful safe draft and no reliability guarantee. Record task evidence and execution updates under section 3.

### P10-S02-T002 — Complete operation-specific save, conflict and lost-response recovery

- [ ] **P10-S02-T002** — Complete operation-specific save, conflict and lost-response recovery.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T001; P10-S01-T009; P03-S03-T007.  
**Read:** D26 §§5/11; D23 §23; D07 §§8–9/15.  
**Expected files:** Mutation coordinator and feature-specific R/N/S recovery adapters.

**Steps:** Capture owner/generation/resource/revision and intent; admit once across keyboard/pointer. Use canonical server success, preserve safe draft on validation/conflict and review latest separately. Lost response uses original permitted idempotency/status receipt; N issuance or S grant flows keep dedicated sensitive rules.

**Acceptance:** No generic auto retry, new key for possibly committed intent, grant/secret replay cache or invisible reconnect mutation. Configure admitted writes `networkMode: always` with automatic retry disabled/bounded deadline; abort is not rollback.

**Verification/evidence:** Actual test API commit-with-lost-response and fake network, concurrent edits, response-order guards, repeated submit, consumed grant/secret issuance uncertainty and safe unknown-result views. Record task evidence and execution updates under section 3.

### P10-S02-T003 — Complete timezone, quiet-hour and alert preference settings

- [ ] **P10-S02-T003** — Complete timezone, quiet-hour and alert preference settings.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T002; P09-S02-T008.  
**Read:** D26 §6 Preferences/Patch; D18 quiet/lifecycle; D23 §17.  
**Expected files:** Existing notifications preference form and canonical query wiring.

**Steps:** Read/save revisioned timezone/globalAlertsPaused/telegramAlertsEnabled/quiet settings. Disclose Asia/Kolkata initial default, explicit saved IANA when enabling quiet, disabled null endpoints and unequal endpoints in 0–1439 minutes. Backend owns DST/actual dispatch; submitted form is canonical only after success.

**Acceptance:** Telegram preference alone does not create destination/enable rule; temporary capability outage preserves saved truth and displays separate effective gates; product/global/quiet scopes distinct.

**Verification/evidence:** API-backed default/overnight/invalid endpoint/partial merged patch, revision conflict/lost save, source/channel outage and second-client committed timezone update. Record task evidence and execution updates under section 3.

### P10-S02-T004 — Complete Telegram settings flow and deliberate bounded tests

- [ ] **P10-S02-T004** — Complete Telegram settings flow and deliberate bounded tests.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T003; P09-S03-T010; P09-S04-T007.  
**Read:** D23 §17; D26 §9; D18 proof/test authorization.  
**Expected files:** Existing link/proposal/grant/replace/release/test controllers and setting page.

**Steps:** Integrate verified/unlinked/blocked/capability states, explicit secret issuance and masked provider proposal confirmation with fresh bound grant. Keep deep link only active flow memory; test click deliberately queues dedicated work and explains immediate quiet/product/global price-pause bypass.

**Acceptance:** Mount/reopen/preferences/routing change never issues secret/test; unblock no implicit routing; replacement no old-work reroute; tests have no fake price event and accepted≠receipt.

**Verification/evidence:** Built fake-provider linking/expired/collision/grant-loss/release/test-limit/uncertain cases and auth-generation/portal cleanup; no real sends required by browser test. Record task evidence and execution updates under section 3.

### P10-S02-T005 — Complete account, sessions, password and deletion settings

- [ ] **P10-S02-T005** — Complete account, sessions, password and deletion settings.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T002; P03-S04-T002; P03-S03-T008.  
**Read:** D23 §18; D19/D20; D26 account/session/proof routes.  
**Expected files:** Existing account/security/session screens and dedicated sensitive controllers.

**Steps:** Integrate bounded profile edit/read-only login identity, password-manager-compatible change, session list/current/revoke, grant-bound deletion acknowledgement and narrow outcome receipt. Clear secrets at leave/completion and keep owner/security epochs authoritative.

**Acceptance:** No fabricated email/phone/Google change flow, raw credentials in general cache or security success before canonical response. Deletion/logout immediately gates private views even if backend cleanup pending.

**Verification/evidence:** API-backed validation/grant expiry/stale session/revocation/delete-response-loss and safe receipt cases; wrong-owner resource, password reset invalidation and keyboard/paste checks. Record task evidence and execution updates under section 3.

### P10-S02-T006 — Complete device-local theme and enforcing-CSP first paint

- [ ] **P10-S02-T006** — Complete device-local theme and enforcing-CSP first paint.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T001; P02-S01-T004.  
**Read:** D23 §19; D21/D22; D29 headers.  
**Expected files:** apps/web theme initialization/display settings and compiled static artifact.

**Steps:** Persist only system/light/dark at pt.web.theme.v1 independent account; System subscribes browser preference with Light fallback. Catch storage denial/invalid enum; external self-hosted initial script/CSS applies validated theme without inline-script exception. Synchronize nonsecret theme across tabs.

**Acceptance:** No account mutation/native synchronization or private preference storage; controls/charts/portals both themes and no-flash behavior pass under isolated enforcing CSP harness; storage failure never blocks auth.

**Verification/evidence:** Built first-paint/cold load/System change/multi-tab storage cases, blocked/invalid storage, chart/portal semantic tokens and strict header enforcement. Record task evidence and execution updates under section 3.

### P10-S02-T007 — Enforce hidden return, pagehide and back-forward-cache privacy

- [ ] **P10-S02-T007** — Enforce hidden return, pagehide and back-forward-cache privacy.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T002; P10-S02-T001; P03-S02-T005.  
**Read:** D23 §20/25; D07 owner generation; D19 timing.  
**Expected files:** Browser visibility/pagehide/pageshow privacy mask and coordinator listeners.

**Steps:** Hidden masks content/stops nonessential polling; visible return gates until same-origin owner check. pagehide applies synchronous privacy mask then discards private scope/active secrets; pageshow including bfcache exposes only public gate until verification. Auth access deadline conservatively gates visible cached data.

**Acceptance:** Unavailable verification is Retry, not old private screen/signed-in assertion. Dirty form cannot veto shutdown; no unload/sendBeacon mutation assumption or promise to control browser/OS snapshots.

**Verification/evidence:** Real browser lifecycle/background/history restoration with deferred requests, expiry/outage and owner change; record actual observed frame/mask limitations, not no-store-only proof. Record task evidence and execution updates under section 3.

### P10-S02-T008 — Complete logout-pending persistence and multi-tab account fences

- [ ] **P10-S02-T008** — Complete logout-pending persistence and multi-tab account fences.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T007; P03-S03-T004; P03-S02-T005.  
**Read:** D23 §§6/20; D26 logout/context; D20 privacy.  
**Expected files:** Existing auth coordinator logout marker and cross-tab fallback integration.

**Steps:** Immediately close owner generation/cache/drafts/portals/toasts and attempt protected server revocation. On unknown/offline outcome retain minimal pt.web.logout-pending.v1 marker with random intent, no owner/secret. Check both local/session fallback stores before restoration; only matching confirmed intent clears.

**Acceptance:** New login resolves pending logout first; storage failure keeps tab gated/discloses narrower durability. Broadcast/storage events only invalidate/reverify, never credential/catalog; expected-owner backend guard covers lost signals.

**Verification/evidence:** Actual multiple tabs/A→B/same-owner new-session races, late reads/mutation/renewal/Set-Cookie, offline reload pending logout, denied one/both stores and newer marker versus stale completion. Record task evidence and execution updates under section 3.

### P10-S02-T009 — Complete offline, capability and freshness recovery presentation

- [ ] **P10-S02-T009** — Complete offline, capability and freshness recovery presentation.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T003, P10-S02-T004, P10-S02-T005, P10-S02-T006, P10-S02-T008.  
**Read:** D23 §§23–25; D07 states/retries; D26 capability/errors.  
**Expected files:** Integrated error/refresh/clock presentation and invalidation mapping.

**Steps:** Keep allowed continuously visible memory reads dated during outage only within access deadline; no hidden/cold positive gate reuse. Show unavailable capability,503 summary,429 retry guidance, preserved drafts and safe status outcome; use conservative monotonic server timing.

**Acceptance:** API refresh never renews retailer freshness; unknown write not saved/failed claim; no storage-backed cache/offline edit queue or automatic mutation after reconnect. Relative labels can update locally without changing evidence.

**Verification/evidence:** Controlled clock drift/server metadata, failed refetch with/without cache, auth deadline, exhausted read budget, pending work status cap and backend-authoritative preference/current-price timestamps. Record task evidence and execution updates under section 3.

### P10-S02-T010 — Pass settings, uncertainty and browser-private-state gate

- [ ] **P10-S02-T010** — Pass settings, uncertainty and browser-private-state gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S02-T009.  
**Read:** D28 §§10/14.1/14.2; D23 §30 settings/lifecycle/refresh; D32.  
**Expected files:** Evidence/P10 settings/lifecycle gate.

**Steps:** Run each settings/save/conflict/grant/secret/visibility/logout/multi-tab/storage-denied acceptance with actual test API and built web. Inspect memory/log/history/storage boundaries and counted request policy under failure.

**Acceptance:** Every S02 task passes; no secret/private cache/unsent mutation crosses owner, persistence or hidden-to-visible gate. Missing physical/browser row remains separately open.

**Verification/evidence:** Record actual commands/browser/API state outcomes and denied-storage fallbacks; no real Telegram receipt/native lifecycle inferred. Record task evidence and execution updates under section 3.

## 6. Sprint P10-S03 — Complete browser, accessibility, security and performance qualification

### P10-S03-T001 — Verify complete built-web release journeys on isolated backend

- [ ] **P10-S03-T001** — Verify complete built-web release journeys on isolated backend.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S01-T010; P10-S02-T010.  
**Read:** D23 §30; D28 §14.2; D10 included journeys.  
**Expected files:** tests/e2e complete web journeys and safe scenario fixtures.

**Steps:** Use optimized built SPA, actual test API/PG/queue and fake external boundaries. Exercise signup/verification/login/recovery, catalog/categories/links/review/tracking, comparison/history, draft/enable/edit rules, Telegram proposal/confirm/test, preferences/security/logout/deletion.

**Acceptance:** Normal user actions exercise public contracts, not mock every API or seed production demo. Incomplete source/real history/channel scope displays actual capability and cold-start states.

**Verification/evidence:** Record exact run/build/fixture/browser versions and assertions for complete included workflows; fake mail/price/provider does not close live gates. Record task evidence and execution updates under section 3.

### P10-S03-T002 — Verify web-side cross-client changes and stale-edit conflicts

- [ ] **P10-S03-T002** — Verify web-side cross-client changes and stale-edit conflicts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T001; P10-S02-T002.  
**Read:** D10 AC-023/AS-012; D26 revisions; D07; D28 §14.2.  
**Expected files:** Cross-client test API harness, second shared client/native-controller fixture and web journeys.

**Steps:** Commit catalog/rule/preference mutations through an independent contract client/native controller, revalidate web and compare canonical data; reverse web commit/read by second client. Exercise stale safe draft and current ownership/revision.

**Acceptance:** AS-012 web/shared-contract contribution passes without claiming installed native UI/device parity. No silent overwrite, borrowed owner state or hidden draft replay.

**Verification/evidence:** Actual isolated API/PG commits, refresh/conflict/read equality and response ordering; identify physical web/native portion remaining P11. Record task evidence and execution updates under section 3.

### P10-S03-T003 — Qualify responsive complete processes and accessibility

- [ ] **P10-S03-T003** — Qualify responsive complete processes and accessibility.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T001; P02-S02-T008.  
**Read:** D08/D21/D22; D23 §27; D28 §14.4.  
**Expected files:** Evidence/P10 responsive/assistive matrix and fixes to affected components.

**Steps:** Test 320/640/1024/1440 CSS pixels plus breakpoints/zoom/long content, keyboard-only complete processes, labels/error summary/focus restoration, both-theme contrast/noncolor cues, forced colors/text spacing/enlargement/reduced motion and chart table. Use actual available screen-reader/browser.

**Acceptance:** Ordinary content reflows at 320px; 2D data contained with accessible alternative; sticky actions/menu/dialog/tooltip never obscure focus. Screenshots or automated scan alone do not establish WCAG process acceptance.

**Verification/evidence:** Record manual/automated procedures and actual reader/version, complete route/form/link/chart flows, contrast/token findings and any missing Apple coverage. Record task evidence and execution updates under section 3.

### P10-S03-T004 — Execute declared real browser and device coverage matrix

- [ ] **P10-S03-T004** — Execute declared real browser and device coverage matrix.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T003; P10-S01-T001.  
**Read:** D23 §27; D28 §14.4; D31 platform scope.  
**Expected files:** Evidence/P10 exact browser/device rows and feature-detected fallback checks.

**Steps:** Validate required current/previous Chrome/Edge, current Firefox/ESR, available approved Safari versions and real Android Chrome/iOS Safari per frozen release matrix. Recheck current official version/support facts at execution; distinguish engine automation from actual target.

**Acceptance:** Missing required browser/device/reader remains BLOCKED unless owning D31 scope explicitly reconciled; no bought device farm or universal support from Chromium/WebKit. Fallbacks verified under actual capability absence.

**Verification/evidence:** Record browser/OS/device/assistive version and completed journeys per row, storage/Web Locks/BroadcastChannel fallback, Strict-cookie/external return and lifecycle behavior. Record task evidence and execution updates under section 3.

### P10-S03-T005 — Qualify isolated static routing, enforcing headers and build updates

- [ ] **P10-S03-T005** — Qualify isolated static routing, enforcing headers and build updates.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T001; P10-S02-T006.  
**Read:** D23 §§28–29; D29 static/CSP/header/asset policy.  
**Expected files:** Existing Caddy/static harness, production-mode artifact and chunk recovery UI.

**Steps:** Test same-origin HTTPS/API before SPA fallback, missing API/asset 404 versus eligible page shell, no-store private/auth/status and immutable content-hashed asset policy. Verify actual enforcing CSP/no-referrer/nosniff/frame policy with themes/charts/dialogs. Exercise coherent current/previous retained assets and lazy chunk failure.

**Acceptance:** No dev/preview server production claim, inline/eval script relaxation, secret VITE config or HTML masquerading JSON/chunk. Deliberate retry/reload respects drafts/secrets; no reload loop or mutation/test replay.

**Verification/evidence:** Actual isolated Caddy/browser response headers/content types/network, compiled bundle scan, old-tab/new-build/no-longer-retained chunk and outage cases; no production deploy implied. Record task evidence and execution updates under section 3.

### P10-S03-T006 — Verify production privacy, cache/storage and safe diagnostics

- [ ] **P10-S03-T006** — Verify production privacy, cache/storage and safe diagnostics.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T005; P10-S02-T008.  
**Read:** D20 §§12–13/17; D23 §§19–21/28; D30 retention.  
**Expected files:** Production artifact/privacy audit and bounded query eviction tests.

**Steps:** Inspect URLs/history/title/error/report/request logs, browser storage, production devtools/source maps, public bundles and private HTTP cache policy. Allow only theme/minimal nonsecret logout coordination storage. Bound inactive history 10 variants/item and catalog 10 variants/owner/tab with least-recent inactive eviction.

**Acceptance:** No private cache/service worker/IndexedDB/autowrite registration, secret/debug cache dump/third-party analytics/font/store image. Eviction preserves active observers/dirty draft and never truncates chart/response.

**Verification/evidence:** Real built-browser storage/network and sampled safe logs, literal injected secret sentinels, owner/logout erasure and variant 11 eviction; no claim to erase browser-managed history/screenshots. Record task evidence and execution updates under section 3.

### P10-S03-T007 — Verify failure, read-budget and recovery matrix end to end

- [ ] **P10-S03-T007** — Verify failure, read-budget and recovery matrix end to end.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T001; P10-S03-T006; P10-S03-T002.  
**Read:** D23 §§23–25/30; D28 §14; D26 operation/errors.  
**Expected files:** Fault injection network/API/provider harness and counted runtime evidence.

**Steps:** Inject lost committed-write response,503/429/contract decode error, renewal conflict/deadline, invalidated capability, stale revision, pending work beyond client ten-minute cap and outage. Count real request/poll/retry dispatches with multiple tabs/observers and hidden/return signals.

**Acceptance:** No auth starvation, overlapping poll, nested retry multiplication, offline queued write or wrong-owner late navigation/toast/cache. Unknown server effect remains reviewable; no false success/empty/fresh state.

**Verification/evidence:** Actual built-web/test API/PG fault cases and transport counters; repeat only failed/changed scope, record unrelated limitations honestly. Record task evidence and execution updates under section 3.

### P10-S03-T008 — Measure workload, transfer, interaction and cache resources

- [ ] **P10-S03-T008** — Measure workload, transfer, interaction and cache resources.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T007; P08-S03-T008.  
**Read:** D23 §26; D28 §16; D29/D30 capacity.  
**Expected files:** Evidence/P10 cold/warm browser/server measurements and approved resource decisions.

**Steps:** Use 10 synthetic owners×100 items×4 links, 5 foreground clients across≥2 owners including 3 tabs, page 25, 8-series 90-day bounded history, existing network plus 10 Mbps downstream/100 ms RTT. Record ≥30 samples/percentile including failures. Measure transfer/lazy chart, feedback/read/chart latency, heap/query variant/resource growth.

**Acceptance:** Initial compressed JS+CSS ≤500 KiB/chart deferred; cached feedback p95 ≤200 ms, cold shell≤3s, ordinary private read≤2s, bounded-receipt chart update≤500ms under declared profile. Freeze unfixed memory/server limits from measured evidence before acceptance.

**Verification/evidence:** Nearest-rank p95, actual machine/OS/browser/commit/config/network and all samples/failures; no retailer/provider load test or paid scaling; failed budget needs owning scope/performance fix. Record task evidence and execution updates under section 3.

### P10-S03-T009 — Pass integrated web journey, privacy and performance acceptance

- [ ] **P10-S03-T009** — Pass integrated web journey, privacy and performance acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T004, P10-S03-T005, P10-S03-T008.  
**Read:** Master §6.11; D23 §30; D28 §§14.2/14.4/16; D32.  
**Expected files:** Evidence/P10 integrated web gate and actual task/test/evidence bindings.

**Steps:** Review all scoped task results, current browser/release matrix, exact dashboard/settings/API semantics and changes since prior checks. Run affected remaining integrated regressions; bind FR-CLIENT web portions, AS-012 web contribution and declared accessibility/resource/static coverage.

**Acceptance:** All required web checks actually pass; missing browser/assistive/static/privacy/performance check stays open. Store/mail/Telegram/native/restore readiness remains attributed separately, not inferred.

**Verification/evidence:** Record deterministic/API/PG/browser/assistive/static/resource evidence distinctly; substantive failure reopens owning task, no scope change after results without documented decision. Record task evidence and execution updates under section 3.

### P10-S03-T010 — Close phase records and hand off complete web integration

- [ ] **P10-S03-T010** — Close phase records and hand off complete web integration.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P10-S03-T009.  
**Read:** AGENT_PROTOCOL; D23/D26/D31/D32; master P11–P13.  
**Expected files:** Phase execution notes, PROGRESS/HANDOFF, decisions/blockers and browser matrix.

**Steps:** Reconcile 30 task/sprint outcomes, implemented route/API/action mapping, exact request/lifecycle/storage/mutation policy, measured resources and genuine live/platform limits. Supply shared canonical contract/query interfaces and open installed-native parity to P11; static/recovery/release obligations to P12/P13.

**Acceptance:** Close only when all scoped required checks and records agree; document authoring/build/engine-only test is not full browser product readiness. Preserve explicit missing real-device/live resource actions.

**Verification/evidence:** Verify real paths/counts/versions/results and next dependency-ready task; identify remaining gate owner/action and no unapproved production publish. Record task evidence and execution updates under section 3.

## 7. Dashboard, settings and navigation invariants

Use D23/D26 and the owning domain services. The following are planned acceptance boundaries, not actual implementation or performance outcomes.

| Boundary | Required behavior |
|---|---|
| Dashboard | GET /dashboard exact counts/asOf/capabilityReasonCodes/summariesAvailable; whole owned defined population, never first-page/global totals |
| Summary unavailable | 503 SUMMARY_UNAVAILABLE where safe bounded derivation unavailable; legitimate empty owner 0 counts distinct from failure |
| Useful rows | Separate bounded catalog projection; no invented Dashboard item feed, per-card raw/history fan-out or money-saved statistic |
| Card actions | Only supported safe route/filter mappings; missing below-usual/effective-state filter does not authorize new API parameter or fetch-all |
| Current observations | Server-selected eligible amount/source/basis/actual time; refetch/page age cannot extend stored source freshness |
| Signals/activity | P08 per-listing ready median; P09 any qualifying alert candidate/original trigger/current dispatch; no client statistical/episode authority |
| Route privacy | Validated IDs/approved enums only; search/retailer URL/email/name/secret/destination ID absent from query/fragments/history/title |
| Secret flows | In-memory dedicated controllers; no general draft/query/mutation cache persistence or reissue from mount/GET |
| Ordinary draft | One safe draft/tab/owner generation with captured revision; Back/Forward uses supported blocker or memory fallback; security shutdown clears without prompt |
| Mutations | Canonical server-confirmed save, revision conflict review, exact operation recovery; `networkMode: always` with automatic retry disabled; no offline queue/reconnect replay |
| Preferences | Revisioned timezone/global pause/Telegram/quiet backend truth; enabling quiet requires explicit IANA and unequal minutes, disabled endpoints null |
| Telegram | Preference/link does not enable rules; explicit proposed identity/grant confirm, deliberate bounded test, no uncertain old-message resend |
| Theme | system/light/dark at pt.web.theme.v1; device/browser-origin local, account independent; external self-hosted CSP-compatible first paint |
| Logout | Immediate generation/private UI clear; uncertain revocation uses minimal nonsecret pending marker checked before restoration; only matching confirmed intent clears |
| Hidden/bfcache | Mask hidden/pagehide; discard at pagehide; visible/pageshow private gate waits current owner verification, not reusable positive cache |

Preferences disclose the initial Asia/Kolkata timezone; user changes are saved backend settings, not automatic device-zone synchronization. System theme resolves browser preference and defaults Light if unavailable. Blocked storage falls back safely; it cannot become a private local database.

Production capabilities reflect actual source/mail/channel readiness. Candidate stores can be saved as allowed unsupported bookmarks without price or fetch claims. A genuine account with insufficient history or no messages is useful empty state, not an invitation to populate demonstration discounts. Alert pause guarantees end at backend authorization commit; an already authorized request may still arrive.

## 8. Frozen web query and resource policy

D23 owns these web policies; P10 validates them against actual pinned packages and workload. They do not change source age, server abuse limits, rule cooldown or retailer cadence.

| Query family | staleTime | Inactive gcTime | Visible automatic refresh |
|---|---:|---:|---|
| Dashboard/catalog summaries | 30s | 5min | 60s current route |
| Identity/listings/comparison | 30s | 5min | 60s visible detail |
| Selected history | 60s | 2min | No interval; relevant invalidation/return |
| Rules/destinations/preferences/activity | 15s | 5min | 30s current activity/notifications; otherwise return/invalidation |
| Capabilities | 30s | 5min | Visible entry/relevant rejection |
| Auth identity/deadline | No reusable positive return gate | Auth coordinator | 60 visible seconds plus entry/return/reconnect/identity change |
| Active owned work/link flow | 0 | Remove at flow/owner end | 5s, stop conditions below |

| Budget/control | Required policy |
|---|---|
| Read dispatch | ≤30 automatic backend reads/rolling minute/tab including polls/retries/auth; reserve 2 security slots |
| In flight | ≤4 backend requests/tab,≤1 expensive history; priority auth/lifecycle→deliberate action→current route→optional refresh |
| Status polling | ≤2 deduplicated pollers/tab, every 5s; stop hidden/detached/expired/terminal/owner invalidation or 10 elapsed minutes since user flow began |
| Signal coalescing | Focus/reconnect/return coalesced 1s; one auth gate before active stale-family reads; no self-overlap |
| Safe-read retry | At most 1 transient/network additional attempt, 2s base+≤20% positive jitter; status no independent retry |
| Renewal replay | At most 1 safe replay, total≤3 GET dispatches/logical read across initial/transient/renewal; dedicated auth/proof policy separate |
| Rate feedback | 429 pauses affected automatic schedule with valid bounded guidance; no unverified automatic retry deadline |
| Transport | 20-second admitted client deadline; server/dependency can be shorter; abort read is not rollback of mutation |
| Inactive variants | Max 10 history variants/item and 10 catalog filter/page variants/owner/tab; evict inactive least-recent beyond cap, preserve active observer/draft |
| Privacy persistence | No private TanStack cache/IndexedDB/service worker/offline mutation queue; only theme and documented nonsecret logout/coordination metadata |

Status polling limit is a client observation limit; backend admitted work continues under its own deadlines. At the client cap offer deliberate Refresh status. Hidden application never owns collection or Telegram sending. Connectivity hints are not proof of server reachability, identity or write outcome.

D23 performance gates for the declared workload are initial compressed JS+CSS ≤500 KiB with chart deferred, cached route feedback p95 ≤200 ms, cold public/auth shell p95 ≤3s, ordinary private read p95 ≤2s excluding explicit retry/renewal, and chart update p95 ≤500 ms after bounded receipt. Unfrozen overall memory/server ceilings require actual measurement and owning decisions, not guessed MB limits.

## 9. Verification matrix and completion evidence

Use the built SPA with actual isolated test API/PostgreSQL/queue; fake mail/store/Telegram only at external boundaries. Fixture setup creates scenarios; user actions then exercise real public routes/contracts. Record actual supported browser/OS/device/reader versions. No real message or retailer load is required by this web integration plan.

| Gate | Owning task | Environment | Initial status |
|---|---|---|---|
| Executable dashboard/action/query contracts | S01-T001–T004 | Source/schema review and real isolated PG/API | NOT RUN |
| Complete shell/catalog/detail/rule navigation | S01-T010 | Built web/test API and safe external ports | NOT RUN |
| Settings/save/conflict/lifecycle/logout/storage | S02-T010 | Actual built web/API, deferred responses and multiple tabs | NOT RUN |
| Full release workflows and web cross-client contribution | S03-T001–T002 | Built SPA/real API/PG plus independent contract client | NOT RUN |
| Responsive/assistive processes | S03-T003 | Declared viewport/theme/keyboard/reader cases | NOT RUN |
| Real browser/device matrix | S03-T004 | Actual approved targets, engine coverage separately labeled | NOT RUN |
| Static/headers/build/privacy | S03-T005–T006 | Isolated Caddy/HTTPS with enforcing headers/compiled artifacts | NOT RUN |
| Failure/read-budget workload | S03-T007–T008 | Counted real requests, bounded synthetic workload | NOT RUN |
| Integrated acceptance | S03-T009 | Combined attributable evidence | NOT RUN |

The D23/D28 baseline is 10 owners×100 items×4 associations, five foreground clients across at least two owners including three tabs in one browser context; visible page 25 where permitted; eight series/90-day bounded history with gaps. Measure existing network and 10 Mbps downstream/100 ms RTT with 320/640/1024/1440 CSS pixels plus boundaries/zoom. Use ≥30 samples per declared percentile scenario, nearest-rank p95 and all failures, cold/warm conditions, hardware/configuration/build identity. Synthetic results do not establish production capacity or actual store entitlement.

Required browser intent includes Chrome current/previous stable, Edge current/previous stable, Firefox current/ESR, approved available Safari current/previous and real Android Chrome/iOS Safari rows. Missing required resources keep task open or require a documented owning D31 release-scope decision before closure. Engine automation is useful additional coverage; it does not certify actual Edge/Safari/mobile. Windows reader/browser and VoiceOver/Safari are tested when included by the release matrix.

Complete WCAG 2.2 AA-target processes include keyboard navigation/form/dialog/focus recovery, accessible name/error summary,320px ordinary reflow, text spacing/zoom, forced colors, reduced motion, both-theme contrast/noncolor statuses and chart/table alternatives. A screenshot or accessibility scanner alone is insufficient. Record untested assistive/platform scope explicitly.

Owner A→B and same-owner-new-generation cases include late reads/mutations/renewal/toasts/navigation, secret portals/drafts, ambient cookie changes, offline pending logout and hidden/bfcache return. Privacy testing covers injected sentinel secrets and real storage/request/history/log inspection. Server owner assertions and revocation remain authoritative even when cross-tab signals are lost; JavaScript cannot promise to erase HttpOnly cookies or browser-managed screenshots/history.

Static delivery tests check API before SPA fallback, missing chunk 404 not HTML 200, safe direct-page shell, content types/cache/no-store/referrer/CSP and old/new coherent asset retention. Use actual enforcing CSP; style-attribute allowance follows reviewed D29 policy, not blanket style/script inline exceptions. Production publication and rollback remain separate authorized tasks.

## 10. Traceability and downstream obligations

| Requirement/scenario | P10 contribution | Remaining obligation |
|---|---|---|
| FR-CLIENT-001; UJ-022 | All included browser routes/workflows composed and functional | Installed native complete journeys P11 and release readiness P13 |
| FR-CLIENT-002; AC-022-02/03 | Real owner dashboard counts/actions/empty/error/capability states | Native dashboard presentation and final capacity/current-use review |
| FR-CLIENT-003; AS-012 | Web revalidation and independent contract-client changes/stale conflict | Actual installed web/native cross-device parity P11 |
| FR-CLIENT-004; UJ-023 | Preserved draft/cached-read truth and lost-write operation recovery, no offline replay | Native storage/network/lifecycle and system recovery P11/P12 |
| FR-CLIENT-005 | Canonical timezone/Telegram/global/quiet preferences with saved/effective distinctions | Native settings/DST presentation and backend behavior evidence from P09 |
| FR-CLIENT-006; UJ-024 | Complete responsive accessible browser processes and actual approved browser rows | Native TalkBack/VoiceOver/device processes P11 |
| Applicable AUTH/CAT/LINK/PRICE/HIST/ALERT/NOTIFY | Integrated real API feature journeys with exact source/time/basis/reason/ownership meanings | Existing independent live source/mail/Telegram gates and later native/restore/release obligations |
| NFR accessibility/privacy/resource/browser obligations | Actual enforcing static/browser/state/diagnostic and measured workload evidence | Production host/deployment/recovery/resource acceptance P12/P13 |
| G31-06 web contribution | Declared real browser/accessibility rows and complete workflows | Android release/device and any included iOS scope still require their own evidence |

Read exact current D02/D10/D28/D32 rows before binding. During execution D32 points to actual P10 tasks, executed procedures/tests and existing evidence paths; planned route names or passing build are insufficient. AS-012 web/shared-client evidence is not a native device test. P09 live qualifying receipt and P07 two-store evidence are retained as separate dated/scoped dependencies.

P11 receives the same safe API-client/contracts, owner-generation/revision/operation interfaces, actual integrated state/error semantics and shared design tokens; it proves native navigation/lifecycle/credential storage/installed device behavior independently. P12 validates production-like deployment, controlled outages, isolated restore/deletion/revocation and resource limits. P13 finalizes release-supported source/browser/native/provider/configuration/evidence bindings. No library/runtime/architecture switch or new spending is introduced to make a missing platform green.

## 11. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| P10 state | NOT STARTED |
| P10-S01 | 0/10 accepted |
| P10-S02 | 0/10 accepted |
| P10-S03 | 0/10 accepted |
| Total | 0/30 accepted |
| Active task | None |
| All API/browser/privacy/accessibility/resource checks | NOT RUN |
| Actual browser/device release matrix | Must be grounded before execution; none certified by this plan |
| Next execution task | P10-S01-T001 after entry prerequisites |

Close P10 only when all 30 task acceptances, applicable FR-CLIENT/web journeys, AS-012 web contribution and D28 §14.2/14.4/16 privacy/response/accessibility/browser/resource checks pass and records agree. Missing real required row, runtime contract, enforcing-header check or resource result keeps the affected task/phase open. Independent feature/live limitations stay visible; authoring, fixture route or build pass is never full product readiness.

Handoff supplies exact route/action/filter mappings, dashboard population/query/version semantics, account-versus-local preferences, query/read/poll/retry/eviction policy, draft/mutation/conflict/unknown outcome behavior, owner/logout/hidden/bfcache privacy, compiled static/CSP/build update behavior, actual browser/assistive/resource evidence and native/live/recovery/release gaps. Identify next ready task and blocker owner/action. This document establishes no deployed website or completed web workflow.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
