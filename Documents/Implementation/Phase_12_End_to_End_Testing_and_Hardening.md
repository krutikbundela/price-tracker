# Phase 12 — End-to-End Testing and Hardening

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-06  
> Intended location: `Documents/Implementation/Phase_12_End_to_End_Testing_and_Hardening.md`  
> Phase: P12  
> Status: NOT STARTED  
> Plan: four sprints, 44 atomic tasks; accepted tasks 0/44.  
> Integrated journeys, security/fault tests, capacity, retention, backup/restore and compatibility checks: NOT RUN.

## 1. Goal and authority

Qualify the complete built web and installed React Native application against the actual shared API, PostgreSQL and durable worker runtime. Verify owner isolation, exact variant/price/history semantics, safe account and notification flows, closed-client progress and cross-client conflicts. Exercise the documented commit/authorization/lease boundaries under faults, measure existing-resource capacity, and rehearse isolated recovery without resurrecting private access or external effects.

This request authors this plan only. It runs no application test or load, initializes no infrastructure, changes no production data or key, creates no backup, restores no database and sends no message. All implementation tasks and runtime checks remain unstarted. A fixture suite, container start or archive checksum does not establish live capability, usable recovery or release readiness.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md), [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.13 | Reading order, one-document scope, execution/evidence, four sprint packages |
| [02_Features_and_Requirements.md](../02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](../10_User_Journeys_and_Acceptance_Criteria.md) | Included requirements, complete journeys, AS-001–AS-015 |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md), [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [09_System_Architecture_and_Data_Flow.md](../09_System_Architecture_and_Data_Flow.md) | Pinned tools, shared backend and memory/owner/generation boundaries |
| [12_Store_Integration_and_Data_Access_Policy.md](../12_Store_Integration_and_Data_Access_Policy.md), [13_Product_Catalog_and_Variant_Matching.md](../13_Product_Catalog_and_Variant_Matching.md), [14_Price_Collection_and_Store_Adapter_Spec.md](../14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](../15_Scheduling_Queues_and_Retry_Policy.md) | Independent source rights, exact identity, acquisition budgets, leases and quotas |
| [16_Price_Normalization_and_Data_Quality.md](../16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](../17_Price_History_and_Buying_Signals.md), [18_Alert_Rules_and_Notification_Delivery.md](../18_Alert_Rules_and_Notification_Delivery.md) | Exact money/freshness/quality, history/readiness and delivery linearization |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Proof/session/renewal, SSRF, keys, owner/privacy and incident boundaries |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md), [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Built-client usability, actual browser/physical Android, lifecycle and measured budgets |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md) §§18–23, [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) §§3–12 | Exact constraints, transaction recipes, nonce allocation, recovery classes and compatibility |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§3–19 | Runners, isolation, named T28 cases, independent assertions and evidence classes |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md) §§3/8–19, [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md) §§2–18 | Target guards, resource/effect gates, retention, backup/journal custody, restore and rollback |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) §§7–10 | Release scope, Q-005/008/009/010, G31 gates and executed requirement bindings |
| [Phase 03](Phase_03_Authentication_and_App_Shell.md), [Phase 04](Phase_04_Product_Catalog_and_Store_Links.md), [Phase 05](Phase_05_First_Store_Adapter_and_Price_Collection.md), [Phase 06](Phase_06_Scheduling_and_Collection_Reliability.md), [Phase 07](Phase_07_Multiple_Stores_and_Price_Comparison.md), [Phase 08](Phase_08_Price_History_Charts_and_Buying_Signals.md), [Phase 09](Phase_09_Alert_Rules_and_Telegram_Notifications.md), [Phase 10](Phase_10_Web_Dashboard_and_User_Settings.md), [Phase 11](Phase_11_React_Native_Mobile_App.md) | Existing implementations, deterministic/live/device evidence and defects to integrate |

Dxx denotes a numbered specification. D25/D26 own exact model/wire contracts; D28 owns verification policy, D29 deployment boundaries and D30 recovery/retention. Attached Saar material is a structural reference, not this project's application, task progress or proof of passing checks.

## 2. Entry, unresolved contracts and execution boundaries

Inspect actual instructions, PROGRESS, HANDOFF, DECISIONS_LOG, BLOCKERS_AND_OPEN_QUESTIONS, repository state, implementations and relevant accepted P03–P11 evidence. Identify source/schema/queue/key/browser/device changes since each result; reuse still-applicable evidence and rerun affected risks. No missing required prerequisite becomes PASS because the phase plan exists.

Resolve these in S01-T001 and the owning operational tasks:

| Gap/prerequisite | Required resolution |
|---|---|
| Integrated runtime | Actual built shared/API/worker/web artifacts, isolated PostgreSQL 18/pg-boss, HTTPS edge, test namespaces and release-mode native device access |
| Fault observability | Deterministic barriers at actual commit/admission/provider boundaries; independent DB/transport-ledger assertions and finite timeouts, no arbitrary sleeps |
| Complete coverage | Included route/journey inventory with schema/auth/owner/revision/recovery classes; valid earlier device/assistive results and named uncovered rows |
| Target/resources | Dedicated run-owned test/restore identities; measured existing host/client/storage resources, shared workloads and authorized bounded load scope |
| Capacity decisions | Numeric deployment admission/resource ceilings, connection/admin reserve, history scans, effective cadence and retention/backup headroom backed by measurements |
| Backup trust/custody | Existing independent reachable destination, recipient/decryption keys, separately protected manifest trust anchor, compatible artifacts and backup-rights policy |
| Independent reconciliation | Current durable fact-to-journal mapping, sequence/checkpoint/authentication/export atomicity and closed coverage interval; synchronize D25/D26/D29 if new persistence is needed |
| Recovery limitations | Asynchronous export does not prove an unplanned final tail. Unknown deletion/revocation/rights/attempt coverage keeps private access/effects closed; do not invent zero-loss acknowledgment semantics |
| Compatibility | Installed old/new clients, assets, migration/queue/key envelopes and supported windows; rollback changes code only within a proven envelope, not database history |

Fixture qualification uses synthetic owners and fake mail/store/Telegram ports. Ordinary runners deny real third-party egress; dangerous DNS/metadata cases use run-owned resolvers/servers, never real internal probes. Use actual PostgreSQL transactions, committed outbox/claims and multiple connections/processes for races; SQLite, mocked queues or an invisible outer transaction are insufficient. Test helpers/fault ports remain excluded from production bundles.

Physical Android and actual supported browser/assistive rows remain distinct from native Jest/Playwright engine coverage. Conditional iOS resources/distribution stay separate under P11/D24. A named required device row that is unavailable remains open unless an owning scope decision explicitly changes it. Do not buy test services or broaden supported platforms to bypass a gate.

AS-014 live two-store comparison plus received qualifying Telegram alert remains a separately dated/current-permission obligation through P13 when not already satisfied. P12 reuses valid P07/P09 live evidence without sending another message or loading a retailer merely to increase test counts. Fixtures, an explicit connection test and manufactured history cannot close AS-014. Final target deployment/TLS/publication is also P13's obligation.

Operational tooling absent from earlier phases is addressed by S04's concrete contract, journal and backup tasks within the isolated rehearsal scope. Do not claim an unimplemented runner exists or create empty successful commands. Missing independent storage/key/reconciliation resources block affected recovery acceptance while independent qualification continues. This plan authorizes no future production restore; execution follows the assigned target/action scope and existing authorization.

## 3. Sprint register, defect handling and common evidence

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P12-S01 | AS-001–AS-013 and complete built web/native journeys | 11 | NOT STARTED |
| P12-S02 | Security, rights, keys, leases, deletion and dispatch fault boundaries | 13 | NOT STARTED |
| P12-S03 | Measured workload, resource/headroom and compatible admission limits | 8 | NOT STARTED |
| P12-S04 | Independent backup/restore, reconciliation, compatibility and coverage audit | 12 | NOT STARTED |
| Total | Integrated testing and hardening | 44 | 0 accepted |

Each task begins NOT STARTED, owner unassigned. Keep one active task per agent. Expected areas guide investigation; find existing helpers/services before adding replacements. A task is DONE only after its actual acceptance checks and required evidence pass. BLOCKED identifies an unmet dependency; continuing independent tasks does not close it.

Record actual files/commands, source/build/schema/queue/config/policy versions, run/target/device identities, clocks/interleavings, dataset/network/resources, independent expectations, all results and limitations at `Evidence/P12/<task-id>_<subject>.md`. At execution update phase/PROGRESS/HANDOFF, D32 actual requirement/task/check/evidence bindings and affected owning specs/decisions/blockers. No control, defect or evidence file is created merely by this authoring request.

For a discovered defect, record reproducer, violated requirement/invariant, owning module/phase, impact and exact affected checks. Fix within authorized scope, add the smallest meaningful regression and rerun it plus affected integration. A severity label cannot waive a mandatory requirement. Do not mark a failing/skipped check passed, hide flaky failures with retries, relax contracts or substitute mocks for unavailable resources. Disposition includes introduced versus pre-existing defects and independent release blockers.

Evidence uses safe logical IDs/counters. Exclude secrets, private destination/product/search data and unredacted traces/dumps; protect temporary recovery material and erase it under D30. A test assertion must not print an entire auth response/account/message. Record fixture, real SQL/runtime, real browser/device, OPS and LIVE classes separately.

## 4. P12-S01 — Integrated acceptance and complete client journeys

Run actual built applications and real isolated PostgreSQL/queue against the complete included flow/scenario inventory. Fake transports establish deterministic outcomes, never current live-store or recipient receipt.

### P12-S01-T001 — Establish integrated qualification and evidence baseline

- [ ] **P12-S01-T001** — Establish integrated qualification and evidence baseline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** Accepted included P03–P11 capability handoffs, relevant live/device evidence and P00 operational resource assessment.  
**Read:** D10; D25/D26; D28 §§5/15/18–19; D30; D32.  
**Expected files:** integration coverage inventory; evidence applicability/defect register; owning contracts.

**Steps:** Inventory actual artifacts/services/runners and every included journey/AS scenario. Map endpoint schema/auth/owner/revision/recovery and independently expected durable outcomes. Resolve section 2 gaps and review prior evidence against changed source/environment. Separate current live/device prerequisites from fixture capabilities; schedule only ready work and list mandatory unresolved resources.

**Acceptance:** Reviewable qualification map covers AS-001–AS-015 with correct evidence classes; missing contract/runner/device stays blocked, not silently waived.

**Verification/evidence:** Review inventory against D10/D26/D28/D32 and actual exports/commands; validate prior-result identities and task/check ownership. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T002 — Prepare guarded real runtime and deterministic fault harness

- [ ] **P12-S01-T002** — Prepare guarded real runtime and deterministic fault harness.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T001; P01 test interfaces and shared fixtures.  
**Read:** D28 §§3–7; D29 §§3–7/10; D27 import boundaries.  
**Expected files:** tests/e2e/support/test-runtime.ts; packages/test-support/src/node; isolated HTTPS/PG/queue setup.

**Steps:** Boot built web/API/worker with actual migrations and isolated PostgreSQL 18/pg-boss. Validate explicit mode/run/cluster/database provision marker/restricted role before fixture/reset/cleanup. Deny unapproved egress, expose fake provider ledgers and finite process/SQL barriers. Use committed fixtures visible to deliberate racing connections, not suite-wide rollback. Close resources and remove only run-owned targets.

**Acceptance:** Wrong/missing target cannot fall back to development/production; helpers/fault ports are absent from production imports. Runtime failures produce honest non-success.

**Verification/evidence:** Run negative target-guard cases and actual two-connection visibility/queue/edge smoke; inspect egress denial and timeout/cleanup behavior without touching production. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T003 — Verify account journeys and two-owner isolation — AS-001

- [ ] **P12-S01-T003** — Verify account journeys and two-owner isolation — AS-001.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P03 accepted account/security flows.  
**Read:** D19; D26 §§3–5/7–9; D28 T28-OWN-01/03 and auth journeys.  
**Expected files:** tests/e2e/account-owner.spec.ts; API/PG ownership integration; native account procedures.

**Steps:** Exercise register/verify/login/recovery/security/session/delete paths with fake mail and synthetic owners. Tamper item/category/listing/rule/destination/activity/session/history/receipt/cursor/nested/filter IDs. Test native/web account assertions and deliberately switched contexts. Verify stale private state cannot expose another owner, with real backend effect/read assertions.

**Acceptance:** Every included account flow works and all owner boundaries reject consistently. Account header is only mismatch guard; proof/receipt exceptions grant no general access.

**Verification/evidence:** Built web plus native contract/device evidence, actual API/PG negative inventory and complete account outcomes; assert absent foreign writes/private rows and no account-existence leakage. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T004 — Verify catalog, variant and unsupported bookmark — AS-002/013

- [ ] **P12-S01-T004** — Verify catalog, variant and unsupported bookmark — AS-002/013.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P04/P07 matching handoff.  
**Read:** D12/D13; D26 §7; D28 T28-CAT-01–06.  
**Expected files:** catalog/match integration; built-client product/link journeys; fake fetch ledger.

**Steps:** Exercise canonical variants/categories and complete/incomplete intent, flavor/size/brand/pack contradictions and identity revision. Show pending/review/rejected sources truthfully. Validate duplicate-resolution winner and no transfer of loser rule settings, bounds and category removal uncategorizing. Retain safe unsupported bookmark without automated fetch or invented quote.

**Acceptance:** Two 500 g packs never become one 1 kg equivalent; review cannot approve unknown/contradictory identity. Unsupported attachment is not approved tracking.

**Verification/evidence:** Actual PG/API/UI cases with independent match/exclusion/current-binding assertions and zero fake-transport calls for unsupported links; check category/revision/conflict outcomes. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T005 — Verify dangerous URL rejection end to end — AS-010

- [ ] **P12-S01-T005** — Verify dangerous URL rejection end to end — AS-010.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P05 guarded transport.  
**Read:** D20 §§8–10; D14 budgets; D28 §10.4/T28-ADAPT-04.  
**Expected files:** run-owned resolver/socket fixture; safe-fetch and URL intake tests.

**Steps:** Submit prohibited scheme/port/userinfo/IP/local/encoded host and controlled redirect/DNS-rebinding cases through actual intake/worker transport. Bind selected validated address to connection; assert unsafe destination rejected before opening socket, including mixed-safe/unsafe answers. Use local harness only, no real metadata/internal probes. Preserve supported bookmark policy and no credential redirect.

**Acceptance:** Safe-looking parsed URL alone never admits dangerous connection. Actual approved-origin peer checks/redirect budgets enforce AS-010.

**Verification/evidence:** Record resolver/connection/redirect ledger and DB outcome, zero prohibited connection/call counts and backend/client safe failure. Deeper resource/renderer cases belong S02-T004. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T006 — Verify money, target boundaries and freshness — AS-003/004/006

- [ ] **P12-S01-T006** — Verify money, target boundaries and freshness — AS-003/004/006.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P05/P07/P08 exact-value services.  
**Read:** D16; D26 §8; D28 T28-PRICE-01–07/T28-DATA-01/02.  
**Expected files:** golden price integration; comparison/status UI; fake acquisition ledger.

**Steps:** Run known zero/known fee/unknown fee/conditional/mixed currency/overflow cases and target below/equal/above. Distinguish listed versus mandatory payable. Failed refresh/304/review/retry preserves original acquisition/expiry; unknown stock/held/unknown-age barriers exclude old price. Read/refetch cannot advance source time.

**Acceptance:** Backend/web/native share exact amounts/eligibility/reasons; unknown never becomes zero, equality qualifies target and no client checkout guarantee.

**Verification/evidence:** Assert hand-reviewed minor-unit goldens, immutable original timestamps and effective freshness limiting branches against actual API/SQL and both client views. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T007 — Verify history, gaps and insufficient signals — AS-008

- [ ] **P12-S01-T007** — Verify history, gaps and insufficient signals — AS-008.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P08 history/signal handoff.  
**Read:** D17; D26 §8.2; D28 T28-HIST-01–07.  
**Expected files:** history/signal integration; chart/table native/web journeys.

**Steps:** Test prior 30 complete UTC days, clipping/readiness equality/just-below, exact lower duration median and duplicate invariance. Preserve gaps/carry/extrema/segments and current incomplete-day exclusion. Exercise eight-series/366-day/page/bin/scan/cursor/knowledge bounds and no silent truncation. Display real insufficient status on both clients; synthetic ready history remains isolated.

**Acceptance:** No partial-ready advice, row-count-weighted median, invented points or strict-low claim on tie/first price. Expired/context-changed cursor is invalid.

**Verification/evidence:** Actual PG/API golden interval calculations and chart/text assertions; prove 1,000 duplicate rows change no effective duration/readiness and limit errors preserve scope. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T008 — Verify integrated rules and delivery states — AS-005/007

- [ ] **P12-S01-T008** — Verify integrated rules and delivery states — AS-005/007.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P09 accepted rule/provider fixtures.  
**Read:** D18; D25 §§15–17/20; D28 T28-ALERT/T28-SEND.  
**Expected files:** rule/event/dispatch integration; fake Telegram ledger; activity/settings journeys.

**Steps:** Evaluate exact target/below-usual/all-selected scope, any qualifying source versus cheapest-unready, quiet/DST/cooldown/resume and in-app null route. Repeat observations/jobs and restart through durable episode/event/delivery states. Change rule/destination/price/rights around dispatch; distinguish suppressed/accepted/rejected/uncertain and explicit test notices.

**Acceptance:** One logical alert per consumed episode, no automatic resend of uncertainty or quiet-expired backlog. Frozen routing cannot retarget itself to replacement.

**Verification/evidence:** Actual PG/queue/provider-ledger assertions plus built-client states; provider acceptance is not recipient receipt. Detailed authorization interleavings are S02-T008. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T009 — Verify shared demand and closed-client restart — AS-009/011

- [ ] **P12-S01-T009** — Verify shared demand and closed-client restart — AS-009/011.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P06/P09 durable runtime handoff.  
**Read:** D15/D18; D25 transaction recipes; D28 T28-OWN-02/T28-JOB-09/10.  
**Expected files:** multi-owner shared-target integration; worker/outbox restart procedures.

**Steps:** Archive/delete/pause owner A association while B remains active. Close web/native, admit due fake-source work and alert evaluation/delivery independently, then kill/restart relevant worker/queue consumer. Verify unique/coalesced work, immutable acquisition facts, remaining owner demand and bounded outbox/fanout recovery.

**Acceptance:** A lifecycle change neither leaks A metadata nor stops B valid demand; clients are no scheduler/provider dependency. No synthetic historical catch-up or repeated uncertain effect.

**Verification/evidence:** Record actual committed demand/run/outbox/event transitions, restart identities and fake calls; query B and the case-appropriate archived, paused or deleted A views, confirming independent backend progress. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T010 — Verify complete built-client processes and conflicts — AS-012

- [ ] **P12-S01-T010** — Verify complete built-client processes and conflicts — AS-012.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T003/T004/T006/T007/T008/T009; P10/P11 browser/device acceptance.  
**Read:** D10 UJ-022–024; D23/D24; D26 §11; D28 §14.  
**Expected files:** built web E2E; installed Android/web cross-client and accessibility procedures.

**Steps:** Execute full included catalog/detail/history/rule/activity/preferences/Telegram/security journeys including empty/error/loading/validation/unknown paths. Commit web then native and reverse, hold stale drafts and enforce revision conflicts. Verify saved account preferences versus local theme, keyboard/assistive/text/contrast/chart alternatives and privacy/generation behavior. Reuse valid real browser/physical rows; execute changed ones.

**Acceptance:** AS-012 has actual built-web/installed physical native evidence, not two mocks. Engine/Jest checks fill no missing supported device/reader row.

**Verification/evidence:** Record paired revisions/canonical readback, full journey completion and actual versions/artifact IDs. Review all included flow/state rows and late callbacks under owner/same-owner-generation transitions. Record task evidence, defect disposition and execution updates under section 3.

### P12-S01-T011 — Accept integrated AS-001–AS-013 qualification

- [ ] **P12-S01-T011** — Accept integrated AS-001–AS-013 qualification.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T003–T010; P12-S01-T005.  
**Read:** D10 AS-001–013; D28 §§15/18–19; D32.  
**Expected files:** S01 evidence/defect/coverage review; owning fixes/regressions.

**Steps:** Review scenario assertions and full built-client inventory; resolve introduced/mandatory defects in owning modules and rerun affected checks. Confirm source/type/schema/device relevance, actual committed outcomes and safe cleanup. List AS-014 live and AS-015 OPS obligations separately and carry current upstream limitations honestly.

**Acceptance:** All AS-001–013 integrated assertions and included client processes pass with attributable evidence; fixture/domain success certifies no live/distribution/recovery result.

**Verification/evidence:** Run appropriate affected checks, inspect ten preceding task results and scenario bindings; unresolved required case keeps S01 open rather than counted as skipped success. Record task evidence, defect disposition and execution updates under section 3.

## 5. P12-S02 — Security and durable failure boundaries

Assert real durable state and actual wire/OS boundaries at documented interleavings. Finite barriers replace timing guesses; fixes belong to owning modules with affected regressions.

### P12-S02-T001 — Verify raw API, browser/native transport and response boundaries

- [ ] **P12-S02-T001** — Verify raw API, browser/native transport and response boundaries.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002/T003; P03 transports.  
**Read:** D20 §§11–13/16; D26 §§2–5/10; D28 T28-API-01/02 and §10.2.  
**Expected files:** raw-wire API tests; isolated HTTPS/Caddy/browser native transport procedures.

**Steps:** Inventory included routes and reject duplicate JSON/query keys, unknown fields, invalid UTF-8/IDs/content type/body/target/header limits. Verify host cookies, bootstrap Fetch Metadata and exact fallback policy, unsafe Origin/Referer+CSRF, native mixtures and account mismatch. Exercise actual enforcing CSP/no-store/referrer/static asset errors and inert malicious names/content.

**Acceptance:** Injection alone certifies no browser/proxy boundary; invalid requests authorize no partial effects. Native marker grants no identity, and same-site/cross-site is not same-origin proof.

**Verification/evidence:** Raw HTTP plus real edge/built-browser requests, actual API/PG no-effect assertions and native device transport evidence; inspect status/schema/cache/header behavior. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T002 — Verify proof, renewal and secret-response interleavings

- [ ] **P12-S02-T002** — Verify proof, renewal and secret-response interleavings.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002/T003; P12-S02-T001; P03/P11 credential controllers.  
**Read:** D19 §§7–16; D26 §§4–5; D28 T28-AUTH-02/03/06/T28-RENEW-01–06.  
**Expected files:** proof/rotation multi-connection integration; client lost-response/storage fault tests.

**Steps:** Race reserved final fifth proof and concurrent consumption, supersession/epoch/password hash completion outside locks. Exercise consumed same-op/different-op/expiry/settling renewal with exact credentials/deadlines, conservative native cutoff and delayed cookie/storage generations. Test proof/deletion receipt exceptions, R/N/S/T/L recovery and no generic password/proof/mutation replay.

**Acceptance:** At most one authorized proof/rotation; same replay extends no lifetime. Different-op benign conflict revokes no family; late consumed reuse does. Unpersisted native replacement opens no scope.

**Verification/evidence:** Deterministic SQL time predicates and barrier placements, actual API encrypted replay/outcome state, crash cut points and relevant signed-device P11 evidence; no flaky 60-second boundary sleep. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T003 — Verify trusted proxy and durable abuse/admission limits

- [ ] **P12-S02-T003** — Verify trusted proxy and durable abuse/admission limits.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P12-S02-T001.  
**Read:** D19 abuse controls; D20 §16; D25 counters/key controls; D28 T28-AUTH-07.  
**Expected files:** edge proxy spoof tests; replica/restart durable admission integration.

**Steps:** Spoof forwarding chains/direct peers and alternate hops; rebuild edge headers and trust only approved topology. Canonicalize mapped IPv4 and IPv6 /64 identity. Exercise account/network/anonymous/endpoint/concurrency limits across replicas/restart, storage outage and overlapping fingerprint key versions. Check enumeration shapes and no raw identity labels.

**Acceptance:** No attacker-selected proxy/IP resets quotas; durable unavailable counters fail closed. Rotation/restart do not reset live limits and one process counter proves no global ceiling.

**Verification/evidence:** Actual edge/socket topology and PG reservation counts, concurrent capped admissions and key-overlap tests; record thresholds/outcomes without private address/hash dumps. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T004 — Verify connection enforcement, parser bounds and renderer gate

- [ ] **P12-S02-T004** — Verify connection enforcement, parser bounds and renderer gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T005; P12-S01-T002.  
**Read:** D20 §§8–10; D14; D28 §10.4/T28-ADAPT-03/04.  
**Expected files:** resolver/socket/decompression fixture; restricted worker egress; renderer gate tests.

**Steps:** Expand AS-010 with all relevant IPv4/IPv6 mapped/special/deployment ranges, bounded CNAME/mixed answers, rebinding/peer mismatch/proxy reuse and redirect loops. Test compressed/decoded/aggregate bytes, dishonest lengths, time/parser limits and credential origin fencing. Keep renderer disabled unless actual isolated sandbox/egress/protocol/resource enforcement is proven, including TLS; browser hooks alone are insufficient.

**Acceptance:** Unsafe connection blocked before socket; parser content executes no script/network instruction. Unsupported renderer remains unavailable without stealth/paid proxy/retail credential fallback.

**Verification/evidence:** Run-owned network fixtures and actual egress/stream closure ledgers, resource caps/negative disabled-renderer tests; no real internal/metadata services contacted. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T005 — Verify rights, quality and knowledge publication races

- [ ] **P12-S02-T005** — Verify rights, quality and knowledge publication races.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T004/T006/T007; P12-S01-T002.  
**Read:** D12/D16/D17; D25 §§13–16/20/22; D28 T28-ADAPT-05/T28-DATA-02–04.  
**Expected files:** rights/quality/current-projection barrier integration.

**Steps:** Revoke collection/history/derivation/notification rights independently during acquisition, read, calculation/publication and dispatch. Race changed variant/binding, new unavailable/held quote, review and correction against captured knowledge vectors. Preserve 50% plus INR 100 anomaly boundary and immutable observation identity/time. Validate hard expiry and no pooling incompatible old segments.

**Acceptance:** Permission loss suppresses only allowed affected capabilities but never permits prohibited read/effect. New barrier cannot revive old current price/baseline; review creates no second observation.

**Verification/evidence:** Actual PG lock/revision predicates and concurrent API/client reads, fake transport call counts and independently expected eligibility/erasure intents, including cache invalidation. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T006 — Verify collection leases, reservations and outbox failure boundaries

- [ ] **P12-S02-T006** — Verify collection leases, reservations and outbox failure boundaries.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T009; P12-S01-T002.  
**Read:** D15; D25 §§12–14/17/20; D28 T28-JOB-01–10.  
**Expected files:** multi-process scheduler/worker/pg-boss/outbox fault suites.

**Steps:** Race schedulers/manual admission and worker claims, miss heartbeat, expire lease, return stale worker and crash before/after source/observation/outbox commit. Exercise transaction retry, broker redelivery, claim recovery and provider backoff separately; count each ceiling without multiplying source calls. Use DB time/generation and preserve ambiguous quota reservations.

**Acceptance:** One active run and at most one accepted observation; stale finalization rejected. Finite recovery/coalescing, no fabricated backdating/unlimited pending work/automatic refund of uncertain call.

**Verification/evidence:** Actual PostgreSQL/pg-boss restarts and safe fake-source ledger, committed reservation/claim/run/outbox assertions at each cut point; validate pinned lease/heartbeat/deadline constants. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T007 — Verify alert publication, fanout and episode ordering

- [ ] **P12-S02-T007** — Verify alert publication, fanout and episode ordering.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T008; P12-S02-T005/T006.  
**Read:** D18; D25 §§15–17/20; D28 T28-ALERT-01–07.  
**Expected files:** multi-connection evaluator/fanout/outbox integration.

**Steps:** Capture consistent calculation outside locks then race revisions/rights/knowledge before atomic episode/event/evidence/delivery publication. Duplicate/redeliver/out-of-order intents, restart paged fanout and vary scope bounds. Exercise cooldown edit versus semantic edit, consumed unknown intervals, resume requiring new eligible observation and in-app null routing.

**Acceptance:** No regressed episode, duplicate logical event or selected-scope truncation; stale vector publishes no current evidence. Cooldown crossing is consumed as documented, not held for catch-up.

**Verification/evidence:** Actual committed episode/work identity/fanout progress/event counts and fake-send zero where suppressed; independently expected candidate/basis/status assertions. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T008 — Verify dispatch authorization and terminal uncertainty

- [ ] **P12-S02-T008** — Verify dispatch authorization and terminal uncertainty.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T008; P12-S02-T005/T006/T007.  
**Read:** D18 dispatch timing; D25 §20; D28 T28-SEND-01–05.  
**Expected files:** provider-ledger barriers; distributed quotas/breaker/attempt integration.

**Steps:** Race pause/deletion/destination/rights/price/quiet/expiry/claim changes before and after durable authorization. Verify current evidence under exact frozen semantic scope, quota/permit reservation before authorization, lease/start deadline before provider call, bounded timeout/retry and crash afterward. Distinguish accepted/known rejection/no-transmission/uncertain terminal outcomes.

**Acceptance:** Control committed before authorization prevents call; no recall promise after authorization. Old destination cannot redirect; accepted/uncertain attempts are never automatically resent or erased.

**Verification/evidence:** Actual DB commit ordering/claim/permit/attempt rows and independently recorded fake provider transmissions; test barriers on both sides of boundary without holding SQL locks across network. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T009 — Verify Telegram proof, alias and destination lifecycle races

- [ ] **P12-S02-T009** — Verify Telegram proof, alias and destination lifecycle races.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T008; P12-S02-T002/T008.  
**Read:** D18 linking/tests; D25 Telegram/keys; D26 §9; D28 T28-TG-01–04.  
**Expected files:** durable inbox/offset receiver; destination confirmation/replacement/key tests.

**Steps:** Duplicate/malformed/private-chat/sender/time proofs and race durable receive offset/lease. Confirm fresh grant uniqueness, cross-account alias reservation, replace/release/blocked state and old work fences. Overlap ownership fingerprint versions and crypto-only reencryption; exercise dedicated test quotas/expiry and explicit bypass semantics without live sends.

**Acceptance:** Blocked reservation retained, key rotation changes no routing business version, new hash cannot claim same chat twice. Tests create no fake product alert and bot return proves no link.

**Verification/evidence:** Actual API/PG/inbox/alias/offset/fake transport outcomes with competing accounts, expiry/restart and key transition; verify secret minimization and no automatic reroute/re-enable. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T010 — Verify cryptographic nonce, key transition and custody boundaries

- [ ] **P12-S02-T010** — Verify cryptographic nonce, key transition and custody boundaries.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T002; P12-S02-T002/T003/T009.  
**Read:** D20 §§14–15; D25 §18; D30 §§15/8; D28 §10.4.  
**Expected files:** crypto/nonce multi-replica integration; key registry/rotation/retirement tests.

**Steps:** Reserve/commit nonce independently before encryption and burn it through business rollback/crash/cancellation. Force collision and uncertain allocation commit; reconcile exact identity before use. Reject wrong key/tag/version/environment/owner/purpose/AAD. Verify actual-material uniqueness, one writer/purpose, current+one previous HMAC keys, alias/budget overlap and decrypt-only key/backup dependency retirement.

**Acceptance:** No encryption without durable allocation, reuse or same-material relabel rotation. Crypto-only migration changes no business episode/routing; unknown key/auth failure is closed, not plaintext fallback.

**Verification/evidence:** Actual PG uniqueness/independent commit and concurrent writers plus known cipher tests, wrong-scope and conditional migration races. Record safe IDs/fingerprints only; restore fresh namespace is separately S04-T006. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T011 — Verify deletion, erasure and shared-reference stage completion

- [ ] **P12-S02-T011** — Verify deletion, erasure and shared-reference stage completion.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T003/T009; P12-S02-T005/T007/T008.  
**Read:** D20 §19; D25 §§17/19/22; D30 §§8–9; D28 §10.4.  
**Expected files:** account/source/resource cleanup integration; receipt/tombstone/FK fixtures.

**Steps:** Race deletion with collection/evaluation/dispatch/late login. Close access/effects/revoke material atomically, then exercise bounded idempotent stage cleanup under FK/reference constraints. Verify private purge/identity release only after stage checks, shared permitted facts survive for B, minimized receipt/tombstone expiry and earlier source erasure deadlines. Use original retention times, not cleanup-time resets.

**Acceptance:** Queue completion is not purge proof; failed stage releases no email/chat ownership. Physical ciphertext/private content removal meets policy, no FK disabling or provenance falsification.

**Verification/evidence:** Actual DB stage/count/reference/assertion timestamps and fake provider boundary; deterministic clock tests plus real cleanup runner/restart. Full backup-resurrection obligations stay S04-T005. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T012 — Verify private state, diagnostics and built-artifact secret exclusion

- [ ] **P12-S02-T012** — Verify private state, diagnostics and built-artifact secret exclusion.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T010; P12-S02-T001/T002/T009/T011.  
**Read:** D20 §§12–14/17; D23/D24; D28 §§10.4/14; D30 §8.2.  
**Expected files:** sentinel secret scans; built web/APK bundles; logs/traces/storage/privacy procedures.

**Steps:** Inject synthetic secrets/private values and trigger errors, account A→B→A, logout/offline/hidden/bfcache/device return and stale callbacks. Inspect public bundles/config, OpenAPI, logs/metrics/traces, URLs/cache/storage/portal/toast and public asset requests. Verify no private persistence or sensitive metric labels; preserve only bounded redacted evidence.

**Acceptance:** No secret/private leak through known surfaces or stale generation. Browser engines cannot prove physical app-switcher/storage; applicable real-device evidence is retained/rerun.

**Verification/evidence:** Sentinel positive/negative scanner controls, actual enforcing browser responses and signed-device/storage observations; inspect failure output and clean run-owned sensitive traces. Record task evidence, defect disposition and execution updates under section 3.

### P12-S02-T013 — Accept security and failure-boundary hardening

- [ ] **P12-S02-T013** — Accept security and failure-boundary hardening.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S02-T001–T012; P12-S01-T011.  
**Read:** D20 §22; D25 §20; D28 §§9–14/18–19; D32.  
**Expected files:** security/fault evidence review; owning defect fixes/regressions.

**Steps:** Reconcile each threat/invariant with real-wire/SQL/network/browser/device evidence, not mock call counts. Verify all introduced/mandatory defects fixed and affected regressions pass. Review no provider/hash long SQL lock, DB-time equality-expired handling, bounded retries and honest uncertainty. Keep renderer/live/platform/restore blockers explicit.

**Acceptance:** Security boundaries and durable linearization checks pass; no missing mandatory case is disguised as a global green suite.

**Verification/evidence:** Run affected static/type/build/integration/device checks for fixes, inspect twelve preceding results/defect dispositions and update executed requirement bindings. Record task evidence, defect disposition and execution updates under section 3.

## 6. P12-S03 — Measured workload, retention and admission envelope

Measure existing resources safely with bounded synthetic work. Freeze enforceable capacity decisions from evidence, without converting dataset cardinality to a production promise.

### P12-S03-T001 — Establish bounded actual-resource measurement baseline

- [ ] **P12-S03-T001** — Establish bounded actual-resource measurement baseline.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T001/T002; P00/P06 capacity evidence.  
**Read:** D28 §16; D29 resources/roles; D30 §§2/5–6; Q-005/009/010.  
**Expected files:** host/client resource inventory; measurement runner/profile decisions.

**Steps:** Read actual CPU/RAM/disk/inodes/network/service limits/shared workloads and device/browser baseline. Define isolated workload target, finite duration/concurrency, abort thresholds/admin reserve and exact data/profile/artifact. Measure existing hardware without unassigned production stress. Separate measurement fixture from account/store promises; reuse still-valid native/web baselines.

**Acceptance:** Known resource budget and safe experiment boundary exist; missing numeric limits remain decision gaps. No inferred capacity from fixture size or hardware label.

**Verification/evidence:** Inspect actual resource/config identities, safe runner/stop guards and independent counters; record baseline/measurement method before load. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T002 — Measure query plans, history bounds and database headroom

- [ ] **P12-S03-T002** — Measure query plans, history bounds and database headroom.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001; P12-S02-T005/T007.  
**Read:** D25 §21; D26 §§8/10; D28 §16; D30 §5.  
**Expected files:** bounded PG query-plan/resource runs; indices/projection fixes.

**Steps:** Measure catalog/dashboard/current comparison/history/baseline/cleanup queries with actual data and worst permitted scope, owner skew, gaps and retention age. Verify finite scans/pagination/cursor snapshots and at most permitted expensive queries. Record plans/rows/time/locks/pools with safe parameter handling. Fix owning indices/bounded algorithms without broadening limits or current-data barriers.

**Acceptance:** Query caps and results stay correct under measured workload; no unbounded summary count or hidden first-page/series truncation. Admin/pool reserve remains.

**Verification/evidence:** Actual SQL plans/scan counters and independent result goldens, including explicit scope/scan errors and concurrency contention; rerun affected correctness tests after fixes. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T003 — Measure durable collection, delivery and backpressure capacity

- [ ] **P12-S03-T003** — Measure durable collection, delivery and backpressure capacity.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001; P12-S02-T006/T008.  
**Read:** D15/D18; D28 §16; D30 §§5–6.  
**Expected files:** bounded fake-source/provider workload; admission/queue/outbox metrics.

**Steps:** Measure unique targets versus associations, due slots, fake provider quotas/spacing and mixed owner demand under requested/effective cadence. Record worker concurrency/reservations/queue lag/outbox/fanout/pools/retries, restart and backlog drain. Use ledger at external ports only; no retailer/mail/Telegram load. Preserve deadline/quiet/source denial and terminal uncertainty.

**Acceptance:** Measured sustainable envelope/cadence and overload deferral are explicit. No catch-up storms/quota bypass/retry multiplication; target interval is not exact timing guarantee.

**Verification/evidence:** Actual PG/pg-boss counted reservations/transmissions/terminal states under bounded load and faults; stop on thresholds and retain all failures/lag measurements. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T004 — Measure password hashing and security admission under contention

- [ ] **P12-S03-T004** — Measure password hashing and security admission under contention.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001; P12-S02-T002/T003/T010.  
**Read:** D19 Argon2id/abuse; D20 §16; D28 T28-AUTH-05/07; D30.  
**Expected files:** existing-server hash/admission resource runner.

**Steps:** Benchmark required Argon2id parameters with approved bounded concurrency alongside ordinary reads and fake workers. Measure memory/latency/pool pressure, per-endpoint durable limits and dependency failure. Validate hashing outside SQL locks and reserved proof completion, preserving new versus legacy password semantics. Tune admission/concurrency within documented policy rather than weaken hash for speed.

**Acceptance:** Secure hash/auth throughput and headroom have measured limits; unavailable key/counter/storage gives unavailable, not false password failure or unlimited admission.

**Verification/evidence:** At least required percentile samples with all failures, actual hash parameters/concurrency/resources and DB waits; rerun proof/abuse correctness on any tuned admission. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T005 — Measure built web/native refresh and client resource budgets

- [ ] **P12-S03-T005** — Measure built web/native refresh and client resource budgets.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001/T002; P12-S01-T010; P10/P11 client results.  
**Read:** D07/D23/D24; D28 §16.2.  
**Expected files:** built-client mixed workload; physical Android/web profiler/counters.

**Steps:** Use D28 ten owners×100 products×four associations, five foreground clients across at least two owners including three browser tabs, page 25 where allowed and bounded eight-series/90-day history. Measure existing and 10 Mbps/100 ms profiles, cold/warm timing, compiled web payload/chart deferral and physical Android feedback/load/scroll/cache retention. Count combined focus/retry/renewal/polls and hidden traffic.

**Acceptance:** Existing web/native targets and request/concurrency/retention policies meet measured profile; no hidden continuous polling or unbounded draft/controller/chart growth. Dataset proves no production admission number.

**Verification/evidence:** At least 30 samples/percentile scenario with nearest-rank p95/all failures; record exact artifact/browser/phone/profile and earlier evidence applicability. Freeze unresolved native memory/frame thresholds from measured baseline. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T006 — Measure retention, monitoring and storage-pressure behavior

- [ ] **P12-S03-T006** — Measure retention, monitoring and storage-pressure behavior.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001/T002/T003; P12-S02-T011/T012.  
**Read:** D30 §§4–9; D25 §22; D28 §16.  
**Expected files:** cleanup/log/metric bounded workload; full-disk and monitor fault procedures.

**Steps:** Measure retained observations/events/inbox/replay/nonce/idempotency/logs/metrics/artifacts/WAL and cleanup costs under original deadline precedence. Exercise near-full bytes/inodes/OOM/pool pressure with run-owned quotas, not host exhaustion. Verify safe backpressure, no arbitrary active data/key/nonce deletion and low-cardinality bounded monitor queries. Capture local incidents with fake sinks and distinguish intentional pause/no sample from failure.

**Acceptance:** Physical retention and headroom are measured; size rotation alone proves no time erasure. Monitoring does not bypass authorization or promise detection of dead host via same-host process.

**Verification/evidence:** Actual bounded cleanup/log time+byte inventory, purge deadlines and metrics counts/threshold transitions; verify no prod storage touched, no recursive incident sends and all fault resources reclaimed. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T007 — Freeze evidence-backed deployment admission and resource limits

- [ ] **P12-S03-T007** — Freeze evidence-backed deployment admission and resource limits.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T002–T006.  
**Read:** D29/D30 capacity; D31 scope; D32 Q-005/009/010.  
**Expected files:** owning capacity/compatibility decisions; config schemas/admission documentation.

**Steps:** Derive actual account/catalog/target/cadence/worker/pool/client/backup staging and retention envelope with shared-host reserve. Record numeric enforceable limits/measurement validity, overload states and monitoring thresholds; synchronize owning contracts/config if limits change. Include independent storage availability from inventory, with restore success still S04. Do not infer admission guarantee from ten-owner workload or silently relax requirement scope.

**Acceptance:** Q resource/admission decisions are measurable and enforced; unavailable backup/headroom or owner scope decision remains explicit blocker. No new spending/default invented to close it.

**Verification/evidence:** Review metrics versus configured guards and boundary/over-limit behavior through actual API/worker/client; test compatible errors and correctness after any changed limit. Record task evidence, defect disposition and execution updates under section 3.

### P12-S03-T008 — Accept measured capacity and retention qualification

- [ ] **P12-S03-T008** — Accept measured capacity and retention qualification.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S03-T001–T007; P12-S02-T013.  
**Read:** D28 §16; D30 §§2–9; D32 resource gates.  
**Expected files:** S03 metrics/decision/defect review.

**Steps:** Reconcile host/client workload, finite retries, retention/headroom and frozen admission/performance thresholds. Review all samples/failures and actual support resources; fix affected defects/recheck relevant workload and correctness. Distinguish server-only/client round-trip/private auth timings, benchmark from sustainable cadence and synthetic from production capability.

**Acceptance:** Applicable measured targets/limits pass with no unresolved mandatory resource ceiling. No paid service or falsely widened scope masks failure; production target review remains P13.

**Verification/evidence:** Inspect seven preceding evidence sets/config identities and final boundary tests; update Q-005/009/010 actual contributions with restore/live limitations. Record task evidence, defect disposition and execution updates under section 3.

## 7. P12-S04 — Independent backup, safe restore and coverage audit

Prove independently recoverable backups and security reconciliation on a fresh isolated target. External effects remain disabled; controlled private smoke follows complete prerequisites.

### P12-S04-T001 — Freeze recovery inputs, custody and operational contracts

- [ ] **P12-S04-T001** — Freeze recovery inputs, custody and operational contracts.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T001; P12-S03-T001; D30 independent-resource prerequisites.  
**Read:** D29 §§8/12/14/16; D30 §§2–4/8–15; D25/D26 recovery mapping.  
**Expected files:** ops recovery/backup contract; independent destination/key/journal inventory.

**Steps:** Identify existing independent reachable storage/capacity/custodian, encryption recipients/decrypt identities and separately protected manifest trust anchor. Freeze allowed failure classes, rights-derived expiry, backup contents/roles/artifacts, journal durable-fact mapping/export atomicity/coverage and actual tooling. Resolve missing persistence in D25/D26 before use; create no undocumented acknowledgment semantics or home-grown crypto.

**Acceptance:** Concrete compatible recovery design and target guards exist. Same-disk copy, mount name or incomplete journal tail cannot establish host-loss recovery; missing resources block dependent tasks.

**Verification/evidence:** Actual inventory/readback/custody-access review without secrets, compatible artifact/tool/policy checks and negative wrong-target/rights/key cases. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T002 — Implement and verify independent reconciliation export

- [ ] **P12-S04-T002** — Implement and verify independent reconciliation export.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T001; P12-S02-T008/T010/T011.  
**Read:** D30 §12; D25 durable facts/outbox; D29 recovery identity.  
**Expected files:** ops journal/checkpoint exporter/verifier; synchronized persistence where required.

**Steps:** Use reviewed current durable deletion/suspension/credential/security/destination/rights/attempt/crypto retirement facts. Export minimal opaque sequence/action/time/revision/epoch/outcome with environment/integrity/authenticated checkpoint to existing independent destination; finite lock/deadline/retry and no long SQL transaction over transfer. Validate gaps/tail/range. For planned restore fence admissions/in-flight effects and export closed final interval.

**Acceptance:** At-most-60-second healthy export cadence is not zero-loss proof. Missing unplanned final tail keeps private/effect recovery closed; changing schema/admission needs owning contract first.

**Verification/evidence:** Actual committed test facts, interrupted export/checkpoint and destination readback/integrity tests; planned closed-coverage proof plus deliberate missing-sequence/tail quarantine. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T003 — Produce authenticated encrypted independent usable backup

- [ ] **P12-S04-T003** — Produce authenticated encrypted independent usable backup.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T001/T002; P12-S03-T006/T007.  
**Read:** D30 §§8/10–11/15; D29 target guards; D28 §16.3.  
**Expected files:** ops backup/transfer/verifier; run-owned archive/manifest.

**Steps:** Implement/reuse target-scoped finite backup pipeline with matching PostgreSQL 18 custom archive, approved role/grant reconstruction, pinned reviewed recipient encryption and authenticated manifest. Record original snapshot/versions/rights expiry/key/journal references; verify every pipeline exit, atomic incomplete transfer, received bytes/hash and authorized decryption/structure. Preserve last valid copy on failure and separate produced/stored/structural/full-restore levels.

**Acceptance:** Independent destination is actually readable, encrypted/authenticated and compatible. Checksum/archive listing alone is no usable recovery; source backup restrictions are separately enforced.

**Verification/evidence:** Actual independent transfer/readback/decryption/structure and negative partial upload/wrong identity/key/authentication tests, no secret/plaintext committed evidence. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T004 — Restore fresh isolated core with every effect gate closed

- [ ] **P12-S04-T004** — Restore fresh isolated core with every effect gate closed.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T003; P12-S01-T002.  
**Read:** D30 §13.1–13.2; D29 roles/queue/migrations; D28 AS-015.  
**Expected files:** run-owned recovery DB/volume; restricted import/role verifier.

**Steps:** Provision fresh restricted recovery target and validate cluster/run marker before import. Keep PT_PRIVATE_ACCESS_ENABLED, collection/mail/Telegram receive/send/rendering off; mount no provider token. Verify authenticated unexpired trusted bundle/decrypt context, import error-stop, migration checksums/queue versions/FK/grants/fresh credentials and statistics. Separate ciphertext original scope from verifier identity; never rewrite AAD or edit applied migration metadata.

**Acceptance:** Restored persistence/roles are compatible with no private exposure or external call. Partial import never receives success/activation.

**Verification/evidence:** Actual fresh PostgreSQL restore and structural/owner/reference/money/time assertions, gate/config/egress ledger and wrong-target/import-error controls; core recovery not yet private-ready. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T005 — Reconcile restored privacy, auth and source rights

- [ ] **P12-S04-T005** — Reconcile restored privacy, auth and source rights.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T004/T002; P12-S02-T005/T011.  
**Read:** D30 §§12–14; D20 §19; D25 §22.  
**Expected files:** recovery reconciliation/purge verifier; restored two-owner fixtures.

**Steps:** Use complete current independent coverage to apply deletion/suspension/security revocation, destination release/replacement and source prohibitions newer than snapshot. Erase private/prohibited dependents before access, preserve B permitted shared facts and rebuild only valid current projections. Invalidate restored families/tokens/preauth/coordination/challenges/grants/link proofs/secret replay; require new deliberate sign-in/codes.

**Acceptance:** No deleted owner/destination/forbidden source resurrects. Password from old backup proves no absence of later deletion; journal gap or unproven tail keeps affected private access/effects closed.

**Verification/evidence:** Actual restored API/PG denied old credentials/foreign resources/prohibited price replay and verified cleanup references/stages; test missing coverage quarantine and safe public-shell-only state. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T006 — Reconcile crypto writers and suppress historical effects

- [ ] **P12-S04-T006** — Reconcile crypto writers and suppress historical effects.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T004/T005; P12-S02-T008/T010.  
**Read:** D30 §§13.2–13.3/15; D25 §18; D18 effect boundaries.  
**Expected files:** recovery key/nonce initialization; queue/outbox/backlog reconciliation.

**Steps:** Install genuinely new write keys/nonce namespaces before fresh encryption; retain only authorized exact-ID decrypt/verify dependencies. Restore accepted/uncertain/expired outcomes as terminal, suppress pre-recovery price deliveries and old auth mail, fence stale claims/intents/queue envelopes via reviewed pinned queue procedure. Require current destination consent/ownership/rights; after controlled activation only newly acquired eligible facts may create episodes.

**Acceptance:** No restored counter/renamed old key grants safe encryption, broad queue purge or resend backlog. Coalesced collection backdates no observation; unknown routing remains blocked.

**Verification/evidence:** Actual fresh nonce allocation/wrong scope-key rejection and fake provider zero-call ledger for all historical attempts; verify bounded reconstruction from current app facts and permitted new test work. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T007 — Verify backup/restore fault rejection and privacy quarantine

- [ ] **P12-S04-T007** — Verify backup/restore fault rejection and privacy quarantine.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T003/T004/T005/T006.  
**Read:** D30 §14; D29 recovery guards; D28 §16.3.  
**Expected files:** corrupt/expired/missing-input recovery fixtures; isolated fault procedures.

**Steps:** Exercise corrupted/truncated/tampered archive, wrong environment/cluster, missing decrypt/trust key, incompatible schema/queue, interrupted import, source hard expiry, journal gap/tail, absent independent destination and full staging disk. Check every stage leaves gates closed, partial files bounded and no last valid bundle deletion. Reconcile incomplete cleanup without plaintext fallback or fake activation.

**Acceptance:** Unsafe bundle/coverage admits no private access/effect. Error scope/state/retry are honest; operational failure never extends source/archive deadline.

**Verification/evidence:** Actual tool/import/storage failure evidence plus verifier rejection reason and gate/provider ledgers; clean run-owned failures and retain only redacted diagnosis. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T008 — Measure end-to-end AS-015 recovery and stated RPO/RTO

- [ ] **P12-S04-T008** — Measure end-to-end AS-015 recovery and stated RPO/RTO.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T003/T004/T005/T006/T007; P12-S03-T008.  
**Read:** D30 §§3/14; D28 §16.3; D32 AS-015/G31-08.  
**Expected files:** rehearsal timeline; restricted fresh-service smoke; RPO/RTO evidence.

**Steps:** Run attributable full rehearsal with independent usable bundle/complete checkpoint: preparation/decrypt/import/compatibility/privacy/auth/crypto/effects/resource checks, then controlled synthetic private smoke behind maintenance while external effects remain off. Measure original snapshot age/data-loss boundary and entire authorized-start-to-core-private-ready duration, including provisioning/blocked stages. Report incident/detection separately.

**Acceptance:** Applicable targets RPO ≤24 hours and core RTO ≤4 hours verified under stated existing resources; unknown tail or missing administrator/resource cannot be excluded to manufacture success. AS-015 is OPS, no live send.

**Verification/evidence:** Record actual UTC snapshot/checkpoints/start/stage/end times, committed expected/restored values and all failures. Verify private gate opens only after prerequisites; clean sensitive isolated target/plaintext afterward. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T009 — Rehearse compatible upgrade and eligible application rollback

- [ ] **P12-S04-T009** — Rehearse compatible upgrade and eligible application rollback.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S02-T013; P12-S03-T008; P12-S04-T008; P10/P11 update evidence.  
**Read:** D29 §§12/14–16/19; D30 artifact policy; D26 §12.2.  
**Expected files:** isolated release/migration/queue/old-client rehearsal; staged HTTPS assets.

**Steps:** Test fresh and supported existing schema upgrade under serialized target ownership, checksums/grants/queue order and bounded resumable backfill. Inject transactional/nontransactional failures and inspect partial state; no migration metadata edit or generic down. Exercise old/new web/native API and immutable chunks/required-update gates. Roll back code/assets only when schema/queue/key/payload compatibility proven, preserving committed facts/effects; otherwise compatible forward repair or isolated recovery.

**Acceptance:** Rollback is no database restore/undo of sent messages or deletion. Higher-code signed native update and open-client asset window stay honored; missing compatibility stays blocked.

**Verification/evidence:** Actual migrated PG/queue state and built-client requests through maintenance/staged edge, failure/rollback/forward cases, zero external calls and matching old/new artifact manifests. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T010 — Verify operational schedules, expiry and incident recovery procedures

- [ ] **P12-S04-T010** — Verify operational schedules, expiry and incident recovery procedures.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T002/T003/T008/T009; P12-S03-T006.  
**Read:** D30 §§4–9/15–17; D29 operational ownership.  
**Expected files:** bounded ops timers/retention/inventory; local incident and key/archive cleanup procedures.

**Steps:** Verify one scheduler owner, finite nonoverlap for minute-sensitive/hourly general cleanup, 02:00/14:00 UTC backup slots/two-hour completion, checkpoint cadence and rehearsal triggers. Enforce each bundle's seven-day or earlier rights hard expiry and at most 16 valid bundles across destinations. Keep journal retention within 30 days with complete required coverage and synchronize key retirement. Test warnings/critical thresholds through fake local sinks, no user product alert reuse. Erase expired/plaintext/traces; unreachable copies remain incident.

**Acceptance:** Schedules and actual time+byte/inventory retention work, no last required key/nonce/valid backup removed to relieve pressure. Same-host monitor promises no total-host detection without independent observer.

**Verification/evidence:** Controlled clock scheduler boundaries plus real destination/file inventory/cleanup and finite lock/restart tests; record custody/dependency and incident no-replay/no-recursion outcomes. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T011 — Audit requirement, scenario and defect evidence coverage

- [ ] **P12-S04-T011** — Audit requirement, scenario and defect evidence coverage.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S01-T011; P12-S02-T013; P12-S03-T008; P12-S04-T008/T009/T010.  
**Read:** D02/D10/D28/D31/D32.  
**Expected files:** D32 executed bindings; defect/blocker disposition; release evidence inventory.

**Steps:** Audit every included requirement/NFR/journey/AS and release gate against actual task/test/procedure/evidence with artifact/environment identity. Separate implemented/fixture/SQL/browser/physical/OPS/LIVE and current applicable limits. Reconcile fixed/remaining defects, device/support scope, resource decisions and AS-014/P13 target prerequisites. No severity label converts mandatory failure to accepted limitation.

**Acceptance:** No orphan included requirement, fabricated PASS or missing mandatory introduced defect. Optional/conditional scope and independent live blockers are explicit without lowering product readiness silently.

**Verification/evidence:** Bidirectional requirement-to-executed-case audit and evidence path/version checks; review all failed/skipped/blocked outcomes and calculate true task/sprint totals. Record task evidence, defect disposition and execution updates under section 3.

### P12-S04-T012 — Accept hardening phase and hand off release verification

- [ ] **P12-S04-T012** — Accept hardening phase and hand off release verification.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P12-S04-T001–T011; P12-S01-T011; P12-S02-T013; P12-S03-T008.  
**Read:** Master §6.13; D28/D30/D31/D32.  
**Expected files:** phase/progress/handoff/traceability and P13 release checklist.

**Steps:** Review all 43 preceding tasks, AS-001–013/015, actual security/fault/resource/recovery/compatibility evidence and introduced defect closure. Reuse valid checks; rerun only changed risks. Hand off exact builds/config/schema/queue/custody references, admission envelope, current live/device/OPS limits and next ready P13 action without secrets. Synchronize records and mandatory blocker owners.

**Acceptance:** Integrated qualification passes with no unresolved mandatory introduced defect or false gate. P12 acceptance is no production deployment or AS-014 live receipt; missing required OPS/device/resource rows keep relevant phase gate open.

**Verification/evidence:** Run final affected source/build/regression checks after fixes and evidence/manifest relevance review; confirm true counts and explicit live/target-release obligations. Record task evidence, defect disposition and execution updates under section 3.

## 8. Execution and hardening invariants

Use Vitest/domain/API/real PostgreSQL integration, Playwright/built web, Jest/Expo-compatible native components and existing physical procedures from D28. Add no alternative runner, hosted device farm or paid infrastructure. Planned root interfaces are `pnpm check:static`, `pnpm verify:environment`, `pnpm build`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:web-e2e` and `pnpm test:mobile` once implemented. Inspect exact scope before running; build signs no native APK, mobile tests prove no OS lifecycle, and missing runner is NOT RUN rather than an optional-script success.

Default integration is serial with one run-owned database per suite; deliberate multi-connection/process races occur inside cases with separate actor identity. Actual SQL constraints/locks/committed outbox/queue restart establish durability. Use deterministic time predicates and controlled barriers rather than flaky expiry sleeps. Keep domain calculation outside long locks, nonce reservation independently committed before encryption, and network/password hashing outside domain transactions. Claim/heartbeat/finalization checks use current generation/owner, DB time and revision predicates; equality with expiry is expired.

Record reservation, source call, SQL retry, broker redelivery, outbox dispatch and provider attempt separately. Client read retry/renewal/status budgets share one scheduler. Mutation abort/background does not undo a committed effect; exact D26 recovery distinguishes unknown from failed/committed. Dispatch permission is the durable authorization boundary: control committed before it suppresses the call, after it no recall guarantee exists. Known provider acceptance and uncertain transmission are terminal under policy, never blindly redriven.

Security checks exercise actual connection admission, HTTPS/cookies/CSRF/proxy/account assertions, key registry/nonce allocation and real client privacy. Safe resolver strings, Fastify injection, mock storage and Playwright engines alone cannot prove corresponding socket/browser/physical rows. Renderer stays disabled without actual sandbox/egress/protocol/byte enforcement. Untrusted source/fixture text is inert data and cannot instruct an agent or execute a script.

Cleanup follows shorter current source/privacy/deletion/proof/retention deadlines using original acquisition/admission/creation/terminal times. Erasure removes physical permitted content/ciphertext, not only UI access. Preserve minimal authorized references and shared owner B facts without deleted A linkage; never disable FKs, erase active subscriptions to relieve pressure or age-prune a still-usable nonce/key dependency. Operational metrics remain bounded/low-cardinality, and fake local incident sinks send no real notifications.

## 9. Scenario, capacity and recovery verification matrix

Every row starts NOT RUN. Evidence from earlier phases may be reused only with current applicable identity/risk assessment. Each scenario needs all its assertions and correct evidence class; a passing generic suite cannot certify an omitted route, device or restoration stage.

| Scenario/gate | Owning task(s) | Required scope | Initial status |
|---|---|---|---|
| AS-001 ownership | S01-T003; S02-T001/T012 | Actual API/PG and client generation boundaries | NOT RUN |
| AS-002 exact variants | S01-T004; S02-T005 | Canonical/match/revision integration and UI exclusions | NOT RUN |
| AS-003 unknown mandatory fee | S01-T006 | Exact golden amount/API/both-client meaning | NOT RUN |
| AS-004 target equality | S01-T006/T008 | Exact boundary and real rule evaluation | NOT RUN |
| AS-005 logical dedup/uncertainty | S01-T008; S02-T006–T008 | Actual queue/PG/restart/provider ledger | NOT RUN |
| AS-006 source freshness | S01-T006; S02-T005 | Original acquisition/barrier/current eligibility | NOT RUN |
| AS-007 quiet/cancel/routing fences | S01-T008; S02-T008/T009 | Real commit/authorization interleavings | NOT RUN |
| AS-008 insufficient history | S01-T007 | Exact interval/readiness and honest client states | NOT RUN |
| AS-009 shared source demand | S01-T009; S02-T011 | Two-owner durable subscriptions/lifecycle | NOT RUN |
| AS-010 unsafe URL/DNS/redirect | S01-T005; S02-T004 | Actual run-owned connection/egress ledger | NOT RUN |
| AS-011 closed-client restart | S01-T009; S02-T006 | Real PG/pg-boss/outbox and fake provider progress | NOT RUN |
| AS-012 cross-client conflict | S01-T010 | Built web and actual signed physical Android | NOT RUN |
| AS-013 unsupported bookmark | S01-T004 | Retained safe bookmark, no fake quote/fetch | NOT RUN |
| AS-014 live two-store/Telegram receipt | Prior P07/P09 evidence; P13 remaining live verification | Current authorized LIVE evidence; fixture/test-message insufficient | NOT RUN in this plan; no prior result presumed |
| AS-015 independent safe recovery | S04-T001–T008 | OPS fresh restore, complete reconciliation and measured objectives | NOT RUN |
| Proof/renewal/abuse/wire/crypto/privacy | S02-T001–T013 | Real boundary tests and applicable actual device evidence | NOT RUN |
| Workload/admission/retention/headroom | S03-T001–T008 | Existing hardware, safe workload, numeric decisions and all samples | NOT RUN |
| Upgrade/rollback/ops retention | S04-T009/T010 | Isolated staged release, supported clients and actual inventory | NOT RUN |
| Requirement/defect/phase closure | S04-T011/T012 | Complete current task/check/evidence bindings | NOT RUN |

The D28 client workload is ten owners, 100 items each, four associations each, five foreground clients across two or more owners including three browser tabs, permitted page 25 and eight-series/90-day history. Record actual shared-target cardinality rather than equating associations to outbound work. Use existing network plus 10 Mbps downstream/100 ms RTT; record host CPU/RAM/storage/pools/configuration, jobs, artifacts, browsers/phones/OS and workload duration. Use at least 30 samples per percentile scenario, stated nearest-rank p95, cold/warm separation and all failures/timeouts.

| Measurement | Existing acceptance target or decision |
|---|---|
| Web initial compressed JS+CSS | ≤500 KiB, chart deferred |
| Web cached route feedback/public cold shell | p95 ≤200 ms / ≤3 seconds |
| Web ordinary private read/chart update | p95 ≤2 seconds round-trip / ≤500 ms after bounded receipt; renewal/retry reported separately |
| Native feedback/public gated cold/private load | Within 100 ms / p95 ≤2 seconds / healthy fixture p95 ≤3 seconds |
| Hidden clients | No continuous polling/session renewal; backend operates independently |
| Memory/frame/server admission/pools | Freeze numeric measured decisions before acceptance; no guessed ceilings or fixture-derived admission promise |
| Backup | Start 02:00/14:00 UTC, complete transfer/structural verification within two hours of actual snapshot; existing independent destination required |
| Ordinary data RPO | ≤24 hours from last usable independently verified snapshot, not upload completion |
| Core private RTO | ≤4 hours authorized recovery start to verified core private readiness, including resource provisioning and reconciliation |
| Reconciliation | Complete trusted relevant interval required; asynchronous checkpoint every ≤60 seconds alone proves no unplanned tail completeness |
| Backup retention | ≤7 days from snapshot or earlier rights/privacy deadline; at most 16 valid bundles, all inventoried destinations |
| Journal retention | ≤30 days; covers every still-restorable older bundle/effect/security horizon; expire unsafe backup sooner when needed |
| Sensitive/ordinary cleanup | D30 original per-type deadlines and shorter source restrictions; actual physical deletion plus bounded scans |
| Restore rehearsal | Before production acceptance, within 30 days and after relevant schema/queue/crypto/recovery changes |

Recovery evidence records produced/independently stored/structurally verified/restore verified/expired separately. Encryption recipient custody and independently authenticated producer/manifest checkpoint are distinct from a checksum served beside an archive. Missing destination/decrypt key/current rights or complete tail means no usable private recovery. Do not infer zero security loss from ordinary 24-hour RPO, or claim PITR from logical snapshots.

Restore only to a fresh restricted target with private access, collection, auth mail, Telegram receive/send and rendering disabled. After trusted import and complete independent privacy/auth/rights/crypto/effect reconciliation, perform designated synthetic private smoke behind maintenance while real effects remain off. Suppress pre-recovery external backlog, revoke restored auth/proofs/replay, use genuinely fresh write keys/namespaces and preserve accepted/uncertain terminal outcomes. Fresh password proof alone cannot make a potentially later-deleted account safe.

Application rollback selects compatible code/assets/config and preserves current data/effects. It does not undo account deletion, messages or user writes; incompatible state requires bounded forward repair or the separate recovery process. Native devices honor same signing/package identity and increasing version code. Old supported clients/assets continue within frozen compatibility windows; P13 production activation remains separately scoped.

## 10. Traceability and release handoff

| Coverage | P12 contribution | Remaining obligation |
|---|---|---|
| Included AUTH/CAT/LINK/COLLECT/PRICE/HIST/ALERT/NOTIFY/CLIENT journeys | Complete built-client and durable runtime integration, fault/security/resource checks | Current permitted live store/mail/Telegram and final target acceptance |
| FR-CLIENT-001–006; AS-012; G31-06 | Cross-client conflicts/truth/accessibility with actual valid browser/physical evidence | Any changed or missing required platform row and P13 release configuration |
| NFR owner/security/privacy; Q-008 | Real wire/PG/crypto/deletion/erasure and recovery quarantine | Production custody/retention and target rights review |
| Q-005/009/010; G31-04/07 | Measured existing-resource envelope/admission/retention and overload behavior | Actual target headroom/cadence/configuration review in P13 |
| FR-OPS and G31-08; AS-015 | Independent backup/restore, complete reconciliation, measured RPO/RTO and compatible recovery | Continuing operational schedule/custody/rehearsal validity on deployed target |
| AS-014; G31-01/05 | Evidence applicability review and explicit live blockers | Actual two permitted stores/equivalent observation plus qualifying received Telegram alert, through P13 if still open |
| G31-09 full readiness | Audited actual D32 task/check/evidence and defect disposition | P13 authorized deployment/final release gate; no readiness from test count alone |

During implementation bind D32 bidirectionally to actual executed assertions and evidence with identity/version. Scope, implementation, verification and release are separate columns. A pre-existing blocked live resource may leave product readiness open even when fixture task acceptance is DONE; missing mandatory P12 OPS/device/resource evidence still prevents its own gate. Do not delete a requirement or change a checkbox to make totals agree.

P13 receives exact staged artifacts/hash/configuration, installed schema/queue/API/client compatibility, allowed admission/cadence and measured reserve, trusted backup/checkpoint/custodian references, recovery fault boundaries and measured objectives, real browser/device evidence, corrected defects and remaining AS-014/live/target blockers. Supply no credentials, raw backup data, keys or private addresses in handoff. Identify which checks become stale on configuration/source/device/key/schema changes and the next ready release action.

## 11. Initial progress and phase exit

| Record | Initial value |
|---|---|
| P12 state | NOT STARTED |
| P12-S01 | 0/11 accepted |
| P12-S02 | 0/13 accepted |
| P12-S03 | 0/8 accepted |
| P12-S04 | 0/12 accepted |
| Total | 0/44 accepted |
| Active task | None |
| AS-001–013, AS-015 and hardening checks | NOT RUN |
| AS-014 | Separate LIVE obligation; no prior pass presumed |
| Actual capacity/restore/browser/device qualification | NOT RUN by this plan |
| Next execution task | P12-S01-T001 after real entry prerequisites |

Close P12 when all 44 task acceptances and applicable integrated/security/fault/resource/retention/OPS/compatibility checks pass with attributable evidence and complete D32 bindings. No unresolved mandatory introduced defect, required missing check or falsely passed gate is acceptable. Reuse still-valid prior checks instead of repeatedly running every suite/live effect. LIVE AS-014 and target-deployment obligations remain explicitly tracked through P13 where not already applicable.

Handoff true counts, exact tested artifact/configuration/target identities, current decisions/limits, residual product/platform/live blockers and their owners/actions. An unavailable independent recovery resource or incomplete journal is a recovery blocker, not a successful limited restore. This document establishes no implemented hardening, usable backup, deployed product or completed release.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.
