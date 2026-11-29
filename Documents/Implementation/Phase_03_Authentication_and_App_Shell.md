# Phase 03 — Authentication and App Shell

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05
> Intended location: `Documents/Implementation/Phase_03_Authentication_and_App_Shell.md`  
> Phase: P03  
> Status: IN PROGRESS
> Plan: four sprints, 30 atomic tasks; accepted tasks 22/30.
> Auth persistence/crypto primitives: locally verified; authentication flows, live-mail and device acceptance remain open.

## 1. Goal and authority

Build restricted email/password accounts, purpose-bound email proof, secure browser/native session contracts, recovery, sensitive actions, account shutdown and the verified-owner web shell. Establish executable native credential/controller foundations for later native screens and physical-device qualification. Every private request derives authority from current server state.

Authoring this plan executes none of its tasks. No account, code, credential, email, migration or application is created by this request. The attached Saar auth-shell document is a structural reference, not this project's stack or completed work.

| Read first | Authority |
|---|---|
| [AGENTS.md](../../AGENTS.md), [documentation index](../README.md) | Instructions, agreed filenames and startup order |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master plan](00_Master_Implementation_Plan.md) §6.4 | Task selection, evidence and four sprint boundaries |
| [Phase 00](Phase_00_Feasibility_and_Store_Access_Validation.md), [Phase 01](Phase_01_Foundation_and_Tooling.md), [Phase 02](Phase_02_Design_System_and_Shared_Components.md) | Mail/resource, server/client and component prerequisites |
| [01_Project_Overview.md](../01_Project_Overview.md), [02_Features_and_Requirements.md](../02_Features_and_Requirements.md) | Product boundaries and FR-AUTH-001–007 |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md) | Verified pins and source/import layout |
| [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [08_UI_UX_Guidelines.md](../08_UI_UX_Guidelines.md) | Owner scope, cache/draft lifecycle and UX |
| [19_Authentication_and_Account_Management.md](../19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Account, crypto, session, transport and isolation policy |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) | Reused forms, feedback and deliberate confirmation |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Platform auth, routes, storage and lifecycle |
| [25_Data_Model_Spec.md](../25_Data_Model_Spec.md), [26_API_Contract_Spec.md](../26_API_Contract_Spec.md) | Exact tables, locks, DTOs, endpoints and recovery classes |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §§9–10/14 | Appropriate verification, isolation and evidence |
| [29_Deployment_and_Environment_Standards.md](../29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](../30_Monitoring_Backup_and_Recovery.md) | Keys, retention, purge and restored-access gates |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Release gates and requirement-to-evidence binding |

Dxx denotes the numbered specification. Task-specific readings supplement this table. Domain specifications retain policy authority; D25/D26 freeze exact contracts. Resolve actual contradictions before implementing the affected behavior rather than silently choosing one document.

## 2. Entry, conflicts and scope

Implementation requires an assigned phase/task and available execution records: PROGRESS, HANDOFF, DECISIONS_LOG and BLOCKERS_AND_OPEN_QUESTIONS. Inspect actual source, applicable instructions and unrelated changes. Search for moved prerequisites before recording missing ones. Expected paths do not restrict necessary investigation.

Review actual P01 configuration, isolated PostgreSQL, migration, transaction, queue/outbox, API, contracts, transport and test evidence. These bind individual tasks below. Reuse P02 inputs, dialogs, navigation and private-subtree cleanup interfaces. P03 does not require all of P00/P02 to be closed before independent backend work starts.

The authoring baseline recorded two conflicts for P03-S01-T001 reconciliation:

| Conflict | D19 policy | D25 exact model | Required outcome before affected code |
|---|---|---|---|
| Eleventh live session family | §9 says revoke the oldest live family before issuing another | §6.1 says issuance must not silently revoke an arbitrary unrelated family | Freeze one explicit cap/admission policy and matching UI/errors, synchronized in D19/D25/D26; do not invent an eviction or rejection policy here |
| Browser/account lock ordering | §19 describes account-first locking and context-only admission followed by stable account locks | §§6.4/20 require browser-context locking before account locks when needed | Freeze one global order covering cross-account login replacement, logout, deletion and renewal; test controlled interleavings after synchronization |

Execution resolution (2026-10-24): DEC-032 synchronizes D19/D25/D26 version1.1.0 around deterministic oldest-family admission after mandatory browser replacement and context-before-account locking. The table preserves the historical conflict, rather than asserting it remains current. The baseline verifies the synchronized contract; actual cap/race/transport behavior remains in the owning implementation tests. Any newly discovered material contradiction follows the same protocol before dependent code.

Ordinary tests use synthetic addresses/codes and fake SMTP with isolated PostgreSQL. Production mail stays disabled until an existing authorized no-new-charge route passes Q-002 and the integrated live task. No activation bypass, printed production code, paid service, default account, social/phone sign-in or Telegram recovery is introduced. Live mail requires explicit recipient/action authorization under the implementation task; documentation authoring supplies none.

P03 creates no retailer integration, real product alert or native release. Native controllers are exercised now; full native account screens, signed storage/lifecycle and device tests remain P11. Deletion hooks are implemented for existing modules and extended when P04/P06/P09 add private resources/effects. End-to-end purge/restore and dispatch races remain explicit later obligations, not closed by an empty callback.

## 3. Sprint register and evidence rules

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P03-S01 | Registration, proofs, abuse admission and mail intents | 8 | NOT STARTED |
| P03-S02 | Web/native sign-in, session policy, CSRF, rotation and switching | 8 | NOT STARTED |
| P03-S03 | Recovery, grants, session controls and deletion | 8 | NOT STARTED |
| P03-S04 | Web shell, native contracts, live mail and isolation acceptance | 6 | NOT STARTED |
| Total | Authentication and app shell | 30 | 0 accepted |

Each checkbox starts NOT STARTED; owner unassigned. One task is active per agent. Select dependency-ready work within scope. A failed or unavailable mandatory check leaves its task open, including live qualification; do not defer task verification until closeout.

For every task, record concrete files, relevant test paths, actual commands/versions, outcomes and limitations at `Evidence/P03/<task-id>_<subject>.md`. During implementation update phase state, PROGRESS, HANDOFF and relevant D32 bindings; record decisions/blockers and synchronize owning contracts when needed. No execution record changes merely because this plan was authored. Evidence excludes real secrets, addresses, code/flow material, credential payloads and private account content; reference protected live results through safe identifiers.

## 4. Sprint P03-S01 — Registration and email-proof foundations

### P03-S01-T001 — Reconcile account invariants and establish execution baseline

- [x] **P03-S01-T001** — Reconcile account invariants and establish execution baseline.

**State:** DONE; owner Codex.
**Depends on:** phase entry; P01-S01-T004, P01-S03-T001.  
**Read:** D19 §§9/19; D25 §§6/20; D26 §§3–5; protocol.  
**Expected files:** Evidence/P03 baseline; reviewed decision and synchronized owning specifications.

**Steps:** Inspect contracts, resources and source. Resolve session-cap and lock-order conflicts in section 2 through the decision process. Inventory auth operations, transport/recovery classes and downstream obligations; preserve provider disablement.

**Acceptance:** Affected session/browser work has one documented policy and global lock order; no hidden framework substitution or unresolved conflicting invariant is coded.

**Verification/evidence:** Audit synchronized contract text, dependency inventory, real prerequisite evidence and next ready task; unresolved conflicts leave this task open. Record evidence and execution updates under section 3.

**Execution state (2026-10-24):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T001_Account_Invariants_And_Execution_Baseline.md)

### P03-S01-T002 — Implement account and auth persistence migrations

- [x] **P03-S01-T002** — Implement account and auth persistence migrations.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T001; P01-S02-T003, P01-S02-T004.  
**Read:** D25 §§5–8/17–23; D30 retention.  
**Expected files:** packages/server/src/database/ auth schemas; reviewed migrations and repositories.

**Steps:** Add account, credential, session/context, proof/grant, abuse, mail, audit, idempotency/deletion and required crypto metadata incrementally. Enforce uniqueness, ownership, deadlines and indexes. Implement repository locks/conditional transitions using the reconciled order.

**Acceptance:** Concurrent canonical identities cannot create duplicates; constraints reject cross-owner references and invalid states; migrations preserve P01 infrastructure and need no production reset.

**Verification/evidence:** Apply migrations to fresh and existing isolated test schemas; constraint/index/transaction checks and bounded rollback compatibility review; no live target. Record evidence and execution updates under section 3.

**Execution state (2026-10-24):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T002_Account_And_Auth_Persistence.md)

### P03-S01-T003 — Implement crypto and password-policy services

- [x] **P03-S01-T003** — Implement crypto and password-policy services.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T002; P01-S02-T001.  
**Read:** D19 §§3/5/7/19; D20 key policy; D25 §18; D26 scalars.  
**Expected files:** server identity/password/crypto modules; versioned licensed local blocklist; key configuration.

**Steps:** Implement canonical email and NFC password bounds, Argon2id, keyed secret/proof digests and authenticated transient encryption with nonce allocation. Keep keys purpose-separated/versioned outside SQL; bound hash concurrency and queue.

**Acceptance:** Passwords are never trimmed/truncated/logged; leading-zero codes remain valid; missing blocklist/keys fail readiness; expensive work stays outside SQL locks; login does not impose new-password policy on old valid hashes.

**Verification/evidence:** Independent normalization/blocklist/crypto vectors, random-source boundary and wrong-purpose/key failures; verify PHC parameters and nonce uniqueness; benchmark local hash limits, retaining actual-host capacity as later evidence. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md)

### P03-S01-T004 — Implement durable abuse admission and enumeration safeguards

- [x] **P03-S01-T004** — Implement durable abuse admission and enumeration safeguards.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T003.  
**Read:** D19 §8; D20 proxy/address/rotation policy; D25 §7; D28 AUTH-07.  
**Expected files:** server abuse-admission service, network normalization and redacted auth telemetry.

**Steps:** Reserve all applicable rolling budgets atomically with ordered locks. Use trusted proxy/address rules and keyed identity aliases; preserve counters during key rotation and restart. Wire equivalent real/decoy expensive paths without existence hints.

**Acceptance:** Replica concurrency cannot exceed budget; guessed recovery cannot revoke a victim; no permanent lockout, plaintext IP/email counters or process-local-only limit.

**Verification/evidence:** Real-PG concurrency/restart and dual-key lookup tests; trusted/untrusted proxy cases; compare public response classes and bounded timing distributions without claiming constant network timing. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md)

### P03-S01-T005 — Implement restricted signup and bound provisional credentials

- [x] **P03-S01-T005** — Implement restricted signup and bound provisional credentials.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T004; P01-S02-T006.  
**Read:** D19 §§2/4/6–7; D25 §§5/6/8; D26 §4.  
**Expected files:** server registration/challenge services; safe delivery/outbox intent.

**Steps:** Create pending accounts only for admitted allowlisted identities. Bind provisional PHC to current challenge; create opaque decoys for ineligible identities through equivalent hashing. Commit challenge, encrypted message and outbox together; never overwrite active credentials.

**Acceptance:** Signup/resend cannot verify an account; current mailbox proof installs only its candidate; supersession preserves original pending lifetime; decoys cannot authenticate or emit mail.

**Verification/evidence:** PG duplicate/signup races, older candidate supersession, active-account protection and rollback before outbox commit; inspect generic public outcomes and secret-free queue payloads. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md)

### P03-S01-T006 — Implement resend, atomic proof consumption and narrow receipts

- [x] **P03-S01-T006** — Implement resend, atomic proof consumption and narrow receipts.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T005.  
**Read:** D19 §7; D25 §§6.6–6.7/17; D26 §§4/5.2.  
**Expected files:** proof/resend services and proof-outcome receipts.

**Steps:** Implement spacing/issue ceilings, purpose/revision/expiry checks, reserved attempts and single current challenge. Install bound credential and activate only once; cancel stale proofs. Publish safe proof result atomically under exact S-class recovery.

**Acceptance:** Correct fifth reserved attempt can succeed; wrong fifth exhausts; expiry equality fails; resend preserves candidate and supersedes prior code; verification requires subsequent normal login.

**Verification/evidence:** PG concurrent proof and expiry/resend tests, lost-success receipt before original expiry, wrong key/flow/decoy unavailable responses; no secret-bearing automatic retry. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md)

### P03-S01-T007 — Implement durable bounded account-mail delivery

- [x] **P03-S01-T007** — Implement durable bounded account-mail delivery.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T006; P01-S02-T005, P01-S02-T008.  
**Read:** D19 §17; D25 §8; D29 SMTP configuration; D30 payload maintenance.  
**Expected files:** server account-mail transport/service; worker handler; fake SMTP and cleanup tests.

**Steps:** Consume stable IDs and authorize current challenge/account before SMTP outside SQL. Implement leases, generations, deadlines, quotas, at-most-three attempts and terminal payload erasure. Retry uncertain account email only with identical code/expiry/destination/message identity.

**Acceptance:** SMTP acceptance is distinct from inbox receipt; transport retry never creates a new challenge; expired/superseded/deleted work cannot be newly authorized; production sender remains disabled.

**Verification/evidence:** Fake transport ledger plus real-PG crash/lease and terminal cleanup tests; test possible acceptance timeout, saved deadline plus grace, route quota and minimum usable lifetime. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md)

Execution notes (2026-10-25): implement D25 section12 resource guards as the SMTP prerequisite; no source/Telegram capability or downstream task acceptance. Forward0005/0006 preserve prior applied history. Keyless priority maintenance is the only default registered worker capability; real sending remains disabled. [Partial evidence](Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) owns actual PG/transport/process checks and pending final gates. [Setup](ACCOUNT_MAIL_SETUP.md) documents explicit queue/route commands; no provider details are invented.

### P03-S01-T008 — Verify registration/proof/mail-intent gate

- [x] **P03-S01-T008** — Verify registration/proof/mail-intent gate.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T007; P01-S03-T003, P01-S03-T004.  
**Read:** D28 §§9–10; D19 §21.  
**Expected files:** Evidence/P03 registration gate and affected fixes.

**Steps:** Run identity/password, durable admission, provisional binding, proof races and mail-intent tests. Review secrets/logs, expiry boundaries and fake transport isolation.

**Acceptance:** Required deterministic account transitions pass; no mock receipt is represented as real mail delivery; live Q-002 remains visible.

**Verification/evidence:** Execute targeted unit/API-foundation/PG/worker checks and secret audit; record actual test IDs and unresolved external-resource gates. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S01-T008_Registration_Gate.md)

## 5. Sprint P03-S02 — Sessions, transports and owner coordination

### P03-S02-T001 — Implement validated session issuance and private authorization

- [x] **P03-S02-T001** — Implement validated session issuance and private authorization.

**State:** DONE; owner Codex.
**Depends on:** P03-S01-T008.  
**Read:** D19 §§9–10; D25 §§6/20; D26 §3.  
**Expected files:** server session issuance/auth middleware and owned account repositories.

**Steps:** Verify hash outside SQL then recheck epoch/credential revisions at issuance. Enforce reconciled family cap; store purpose-bound token digests. Validate account/family/token transport and deadlines on each private request; derive owner and check X-PT-Account-ID exceptions exactly.

**Acceptance:** Pending/suspended/deleted accounts never get private access; workers cannot extend idle lifetime; access cannot renew; DB outage fails closed as unavailable; no trusted userId body/header.

**Verification/evidence:** Real-PG issuance vs reset/lifecycle races, cap admission, all expiry equalities, foreground idle coalescing and forged/missing/mismatched account context. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md)

### P03-S02-T002 — Implement browser bootstrap, cookies and operation fencing

- [x] **P03-S02-T002** — Implement browser bootstrap, cookies and operation fencing.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T001.  
**Read:** D19 §11; D25 §§6.4–6.5/20; D26 §3.2.  
**Expected files:** API web bootstrap/transport adapters; preauth/coordination service.

**Steps:** Implement all four exact host cookies, no-store bootstrap, CSRF and origin/metadata policy. Separate preauth from durable coordination; admit monotonic login/logout operations and replace prior bound family safely across accounts.

**Acceptance:** Browser JSON contains no raw credentials; stale hash completion cannot issue; old Set-Cookie cannot revive revoked authority; native route choice cannot bypass browser CSRF.

**Verification/evidence:** Raw HTTP/browser tests for cookie flags, Origin/Referer/Fetch Metadata fallback, absent/foreign headers, context conflicts and interleaved two-account login/logout. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md)

### P03-S02-T003 — Implement native issuance and strict transport separation

- [x] **P03-S02-T003** — Implement native issuance and strict transport separation.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T001.  
**Read:** D19 §12; D24 §§7–10; D26 §§3–4.  
**Expected files:** API native adapters; typed api-client native auth operations.

**Steps:** Use exact native marker and bearer/renewal placement. Reject browser headers/app cookies and mixed credentials; expose only documented session discovery. Bind credentials to actual native family and no-store responses.

**Acceptance:** Marker alone grants no identity; renewal secret cannot access private routes; browser secrets never cross into native response/storage; ambiguous presentation is rejected before resource effects.

**Verification/evidence:** Raw-wire API/schema tests with cookie+bearer, browser metadata, swapped token purposes/transports and scope-discovery exception; device transport behavior remains P11 acceptance. Record evidence and execution updates under section 3.

**Execution state (2026-10-25):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T003_Native_Transport_Separation.md)

### P03-S02-T004 — Implement atomic rotation, settling and encrypted replay

- [x] **P03-S02-T004** — Implement atomic rotation, settling and encrypted replay.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T002, P03-S02-T003.  
**Read:** D19 §13; D25 §§6.2–6.3/18/20; D26 §4.3.  
**Expected files:** server renewal service/replay repository and maintenance handler.

**Steps:** Bind 256-bit operationId from D26, consume renewal and rotate both tokens once. Encrypt exact replacement credentials/deadlines for 60-second replay; implement same-op recovery, benign different-op conflict, settling and reuse revocation; purge envelopes on time.

**Acceptance:** No rotation extends absolute lifetime; current lifecycle/epoch always wins; replay cannot reinstall older rotation or resurrect revoked family; ordinary idempotency cache holds no credential response.

**Verification/evidence:** PG controlled two-worker races and T28-RENEW-01–04; test exact deadline, cleanup within documented bound, wrong transport and lifecycle change during replay. Record evidence and execution updates under section 3.

**Execution state (2026-10-27):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md)

### P03-S02-T005 — Implement browser auth coordinator and multi-tab renewal

- [x] **P03-S02-T005** — Implement browser auth coordinator and multi-tab renewal.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T004; P01-S03-T002.  
**Read:** D07 §§4–6/11–12; D23 §§5–6/20/25; D26 §4.3.  
**Expected files:** apps/web/src/features/auth/ coordinator; browser transport and query-scope factory.

**Steps:** Bootstrap verified scope; coordinate demand-driven renewal across tabs with supported Web Locks/BroadcastChannel and server conflict fallback. Scope each continuation; gate at access expiry; replay only safe reads once under the contract.

**Acceptance:** No hidden keep-alive or automatic password/POST replay; old-owner drafts/cache never enter new scope; benign rotation conflict preserves possible valid cookies and revalidates.

**Verification/evidence:** Multi-tab delayed-response tests, absent-lock fallback, account mismatch, BFCache/Back restoration, access expiry during outage and transport call counts; messages carry no secrets. Record evidence and execution updates under section 3.

**Execution state (2026-10-28):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md)

Execution note: started2026-10-27, resumed2026-10-28. Preserve the task-owned runtime/evidence boundary and all deferred qualification.

### P03-S02-T006 — Implement serialized native credential and renewal controller

- [x] **P03-S02-T006** — Implement serialized native credential and renewal controller.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T004; P01-S03-T002.  
**Read:** D24 §§7–12; D19 §§12–13; D07 §12.  
**Expected files:** apps/mobile/src/features/auth/ controller; injected SecureStore/lifecycle adapter.

**Steps:** Use one versioned protected renewal envelope; persist pending old-secret/operation/start before send and replacement before access installation. Serialize storage under auth generation; handle fresh-install marker, unavailable storage and conservative replay cutoff.

**Acceptance:** Access remains memory-only; delayed write/delete cannot erase newer owner credentials; unavailable network does not destroy possibly valid renewal; cold private scope requires online validation.

**Verification/evidence:** T28-RENEW-05–06 mocked/injected storage crash points and delayed writes; actual native bundle; declare device keychain/backup/process-kill evidence pending P11. Record evidence and execution updates under section 3.

**Execution state (2026-10-29):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T006_Native_Credential_Controller.md)

### P03-S02-T007 — Expose typed auth routes and validate the operation inventory

- [x] **P03-S02-T007** — Expose typed auth routes and validate the operation inventory.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T005, P03-S02-T006.  
**Read:** D26 §§2–5/10/12; D28 API-01–02.  
**Expected files:** packages/contracts/ auth schemas; packages/api-client/ operations; API route composition/OpenAPI.

**Steps:** Wire implemented signup/resend/proof/login/bootstrap/renew/discovery with explicit DTO allowlists. Expand web/native only; preserve N/S/T recovery classes and errors; validate raw request parsing and no-store headers.

**Acceptance:** No ORM/secret leaks or undocumented transport fallback; public route cannot reveal real/decoy identity; login loss requires deliberate fresh action rather than automatic replay.

**Verification/evidence:** Schema/OpenAPI and raw-wire coverage inventory, invalid/unknown/duplicate keys and content types; explicit cross-consumer typecheck/build and API contract tests. Record evidence and execution updates under section 3.

**Execution state (2026-10-29):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md)

### P03-S02-T008 — Verify session, renewal and owner-isolation gate

- [x] **P03-S02-T008** — Verify session, renewal and owner-isolation gate.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T007.  
**Read:** D28 §§9–10/14; D19 §21.  
**Expected files:** Evidence/P03 session gate and fixes.

**Steps:** Exercise real API/PG plus browser/native-controller interleavings. Audit response/log/storage surfaces and failure semantics; test late cookie installation followed by actual server validation.

**Acceptance:** Revocation is durable across replicas/restart; invalid authority cannot be restored by local state; generation guards and server fences both have evidence.

**Verification/evidence:** Run T28-AUTH-04/06/07, RENEW-01–06 and OWN-03 applicable cases; record storage mocks separately from physical-device results. Record evidence and execution updates under section 3.

**Execution state (2026-10-29):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S02-T008_Session_And_Isolation_Gate.md)

## 6. Sprint P03-S03 — Recovery, sensitive actions and account shutdown

### P03-S03-T001 — Implement action-bound reauthentication grants

- [x] **P03-S03-T001** — Implement action-bound reauthentication grants.

**State:** DONE; owner Codex.
**Depends on:** P03-S02-T008.  
**Read:** D19 §15; D25 §6.8; D26 §§3.3/4–5.  
**Expected files:** server grant service, typed reauth operations and sensitive-action guards.

**Steps:** Verify current password outside locks then bind one five-minute grant to family/epoch/action/target revision. Persist protected verifier; consume in the same transaction as the authorized effect.

**Acceptance:** Wrong action/family/record/revision/epoch, expiry or reuse cannot authorize; no generic reauthenticated flag or reusable grant cache.

**Verification/evidence:** Concurrent consumption/expiry/revision tests, no-store secret response and N-class no-auto-replay; one successful effect at most. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T001_Action_Bound_Grants.md)

### P03-S03-T002 — Implement recovery issuance and atomic password reset

- [x] **P03-S03-T002** — Implement recovery issuance and atomic password reset.

**State:** DONE; owner Codex.
**Depends on:** P03-S03-T001.  
**Read:** D19 §§7/14/17; D25 §§6–8/17; D26 §§4/5.2.  
**Expected files:** server recovery/reset services; mail intent and proof-receipt adapters.

**Steps:** Use generic real/decoy recovery; reserve valid proof attempt, hash outside SQL, recheck current revisions and install new credential once. Revoke every family/grant/replay at commit; return safe S-class outcome then require login.

**Acceptance:** Recovery request alone revokes nothing; valid fifth attempt works; stale reset cannot overwrite winner; no signup hash or recovery code creates a session.

**Verification/evidence:** PG simultaneous reset/signup-supersession/lifecycle races, all-session revocation, loss receipt and intended-new-password login; fake mail only at boundary. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md)

### P03-S03-T003 — Implement authenticated password change and safe profile editing

- [x] **P03-S03-T003** — Implement authenticated password change and safe profile editing.

**State:** DONE; owner Codex.
**Depends on:** P03-S03-T001.  
**Read:** D19 §§3/14; D25 §5; D26 §§4–5.  
**Expected files:** server password-change/profile services and /me routes.

**Steps:** Require expected revisions, fresh correct-action grant and a different policy-valid password. Compute outside SQL; conditionally commit credential/epoch/revocations and safe receipt. Profile patch changes only documented fields.

**Acceptance:** All sessions including caller are revoked on password replacement; profile cannot change email, role, verification or another owner; routine change does not silently pause price alerts.

**Verification/evidence:** PG stale-hash/revision and simultaneous-change tests, R-class profile replay versus S-class proof receipt, secret audit and re-login validation. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T003_Password_Change_And_Profile.md)

### P03-S03-T004 — Implement owned session controls and online/offline logout

- [x] **P03-S03-T004** — Implement owned session controls and online/offline logout.

**State:** DONE; owner Codex.
**Depends on:** P03-S03-T001.  
**Read:** D19 §16; D23 §20; D24 §12; D26 §§4.2–4.3/5.  
**Expected files:** session inventory/revoke/logout-all routes; platform logout controllers.

**Steps:** Provide bounded safe session summaries and granted noncurrent-family revoke/logout-all. Implement web context fencing and native own-family acknowledgement. Clear local private state immediately, distinguishing unconfirmed offline server revocation and pending browser logout.

**Acceptance:** Other-account session IDs return safe not-found; native unknown/revoked logout grants no access; browser reload cannot silently resume pending logout; logout-all revokes current too.

**Verification/evidence:** PG/API ownership and grant/revision cases; offline reload and delayed login/renewal/storage tests; retained receipt/status behavior after re-login. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md)

### P03-S03-T005 — Implement deletion admission, effect gate and narrow status receipt

- [x] **P03-S03-T005** — Implement deletion admission, effect gate and narrow status receipt.

**State:** DONE; owner Codex.
**Depends on:** P03-S03-T002, P03-S03-T003, P03-S03-T004.  
**Read:** D19 §18; D20 deletion; D25 §§17.5/20/22; D26 §5.2; D30.  
**Expected files:** server deletion admission and receipt services; typed deletion endpoints.

**Steps:** Require current owner/revision/delete grant. Atomically close account/effect gate, increment epochs/revisions, revoke all proof/session material, cancel unauthorized mail and publish cleanup outbox. Bind pre-generated client locator/key to safe receipt.

**Acceptance:** Lost 202 can be reconciled without revoked session; wrong/expired receipt exposes nothing; accepted/processing is not physical purge; prior authorized external message cannot be recalled.

**Verification/evidence:** PG deletion vs login/renewal/mail authorization races; outbox atomicity; 24-hour narrow receipt boundary and wrong pair; ordinary access fails immediately at commit. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md)

### P03-S03-T006 — Implement resumable auth cleanup and future-module contracts

- [x] **P03-S03-T006** — Implement resumable auth cleanup and future-module contracts.

**State:** DONE; owner Codex.
**Depends on:** P03-S03-T005; P01-S02-T008.  
**Read:** D19 §§4/18–19; D25 §§22–23; D30 purge/reconciliation.  
**Expected files:** worker auth/pending-account cleanup; deletion orchestration; lifecycle hooks and maintenance.

**Steps:** Purge current auth/account-private records under frozen retention, revoke pending registrations and erase expired encrypted payloads. Implement durable cleanup progress and explicit module obligations for future catalog/destination/shared-demand effects. Preserve permitted deletion tombstones/receipts.

**Acceptance:** Crash retry cannot resurrect access or release email identity prematurely; cleanup completion covers real current rows, never absent future capabilities; restore-access guard invalidates restored proofs/sessions before reopening.

**Verification/evidence:** Real-PG interrupted cleanup/resume and pending-lifetime tests; verify terminal row/receipt/key cleanup; isolated restore-guard fixture check, with full backup restore evidence deferred P12/P13. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** DONE; owner Codex.

[Evidence](Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md)

The user resolved Q-008's context representation with explicit erased-context tombstones (DEC-049). Committed partial checkpoint0008 remains preserved; forward0009 adds proof erasure, original family-reference retention and unreferenced-row cleanup. D19/D25/D30 are synchronized. Final owning checks pass; acceptance is provisional until the task commit succeeds.

User choice received2026-11-01: use erased-context tombstones. Resume forward-only implementation and D25/D30 synchronization under DEC-049; owning actual checks now pass, with wider release gates unchanged.

### P03-S03-T007 — Wire sensitive-action contracts and uncertain-result recovery

- [ ] **P03-S03-T007** — Wire sensitive-action contracts and uncertain-result recovery.

**State:** IN PROGRESS; owner Codex.
**Depends on:** P03-S03-T002, P03-S03-T003, P03-S03-T004, P03-S03-T006.  
**Read:** D26 §§4–5/10/12; D23 §23; D24 mutation policy.  
**Expected files:** contracts/api-client grant/profile/session/deletion/proof-status operations; API routes.

**Steps:** Complete /me and sensitive auth inventory. Publish safe outcome reads and exact idempotency classes. Implement controller reconciliation without resending consumed codes/grants/passwords; keep narrow receipts out of query persistence and URLs.

**Acceptance:** Receipt unavailable means unknown outcome; foreign receipt is generic; post-revocation status requires correct new authority or exact narrow exception; sensitive response holds no stale private DTO.

**Verification/evidence:** Contract/raw-wire and real-PG lost-response tests, owner-key isolation and expiry; validate account-free receipt limits and no secret telemetry. Record evidence and execution updates under section 3.

**Execution state (2026-11-01):** IN PROGRESS; owner Codex.

### P03-S03-T008 — Verify recovery, revocation and auth-deletion gate

- [ ] **P03-S03-T008** — Verify recovery, revocation and auth-deletion gate.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S03-T007.  
**Read:** D28 §§9–10; D19 §21; D30.  
**Expected files:** Evidence/P03 sensitive-action gate; downstream obligation register.

**Steps:** Review recovery/reset/change/session/deletion checks, cleanup evidence and later module obligations. Fix introduced failures and confirm only the scoped current implementation is verified.

**Acceptance:** No required P03 deterministic lifecycle check remains failed; product-demand/Telegram/restore races remain assigned obligations rather than falsely complete.

**Verification/evidence:** Run action-race, revocation, proof/receipt, PG purge and secret/log tests; record boundaries for P04/P06/P09/P11/P12/P13. Record evidence and execution updates under section 3.

## 7. Sprint P03-S04 — Account shell and integrated acceptance

### P03-S04-T001 — Integrate web signup, verification and recovery screens

- [ ] **P03-S04-T001** — Integrate web signup, verification and recovery screens.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S03-T008; P02-S02-T003, P02-S02-T005, P02-S02-T007.  
**Read:** D23 §§5–7; D22 §10; D08 §§13–14; D26 §4.  
**Expected files:** apps/web/src/features/auth/ forms and exact public routes.

**Steps:** Compose reusable fields/controllers for signup/resend/proof/login/recovery/reset. Keep secrets in active-flow memory, label mail acceptance accurately, preserve safe inputs through validation and reconcile uncertain writes.

**Acceptance:** Direct proof route without flow requests deliberate restart; no URL secret/persisted form; paste/autofill works; verification/reset requires normal login; unavailable mail never enables bypass.

**Verification/evidence:** Built web journeys against real isolated API with fake SMTP only at provider boundary; error focus, supersession/expiry and lost proof-response checks. Record evidence and execution updates under section 3.

### P03-S04-T002 — Integrate verified-owner web shell and account/security screens

- [ ] **P03-S04-T002** — Integrate verified-owner web shell and account/security screens.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S04-T001; P02-S02-T006.  
**Read:** D23 §§8/18/20–25; D07 §§11–13; D26 §4.  
**Expected files:** apps/web/src/layouts/ private shell; account/security/session/deletion screens.

**Steps:** Create shell only after validated owner bootstrap. Wire profile, reauth/password change, session/logout and deletion views. Use bounded in-memory return routes and current-resource authorization; expose only implemented routes without fake catalog results.

**Acceptance:** No private content before verification or after expiry/logout; drafts/modals/toasts clear on generation switch; route/Back restore cannot reopen stale scope; deletion labels distinguish acceptance from purge.

**Verification/evidence:** Built-browser two-tab/two-account journeys, safe-return/open-redirect negatives, blocked bootstrap/outage, conflict and deletion receipt recovery; keyboard/both-theme review. Record evidence and execution updates under section 3.

### P03-S04-T003 — Validate native account interfaces and integration handoff

- [ ] **P03-S04-T003** — Validate native account interfaces and integration handoff.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S04-T002; P03-S02-T006.  
**Read:** D24 §§7–12/20; D19 native policy; D28 §14.3.  
**Expected files:** native auth controller contract suite; P11 handoff and actual native consumer build.

**Steps:** Exercise native signup/proof/login/reset/grants/logout/deletion DTOs through existing controller/transport foundations. Validate storage and generation failures using injected adapters; document exact later screen/device work.

**Acceptance:** Native imports resolve and server semantics match web; no cookie/storage fallback; synthetic tests do not claim signed-device auth, backup/reinstall or completed native screens.

**Verification/evidence:** Run native contract/controller tests and bundle/typecheck; record pending physical-device transport/SecureStore and full native workflow acceptance for P11. Record evidence and execution updates under section 3.

### P03-S04-T004 — Validate real verification and recovery email plus hash capacity

- [ ] **P03-S04-T004** — Validate real verification and recovery email plus hash capacity.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S04-T001; P03-S01-T007; P00-S03-T004 evidence or equivalent current verified route; Q-002 route/resource gate; authorized controlled recipients and host.  
**Read:** D19 §§5/17/21; D29 SMTP/key configuration; D31 G31-02.  
**Expected files:** Evidence/P03 live account-mail qualification and hash-capacity measurements; protected records.

**Steps:** Confirm no-new-charge automated mail rights, sender/TLS/DNS, quota and existing target resources. Run bounded application signup/receipt/proof/resend and recovery/receipt/reset with controlled accounts. Benchmark selected Argon2 settings/concurrency on actual intended host.

**Acceptance:** Actual inbox receipt and usable code prove both flows; provider acceptance alone fails; costs/quotas and measured hash capacity are evidenced; missing mail/host remains BLOCKED without reducing policy.

**Verification/evidence:** Record redacted receipt/timestamps, exact deployed application/runtime/policy and code consumption, delayed old-code rejection and successful new-password login. No codes/addresses/passwords in tracked evidence; this is not general production deployment authority. Record evidence and execution updates under section 3.

### P03-S04-T005 — Verify integrated account security and isolation acceptance

- [ ] **P03-S04-T005** — Verify integrated account security and isolation acceptance.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S04-T002, P03-S04-T003, P03-S04-T004.  
**Read:** D28 §§9–10/14; D19 §21; D32.  
**Expected files:** Evidence/P03 integrated gate; endpoint/test coverage and defect fixes.

**Steps:** Run included backend/web account journeys and native-controller checks. Exercise two real isolated principals, auth-row/session/receipt tampering, multi-tab cookies, stale callbacks, outages and lifecycle transitions. Audit client builds/storage/logs.

**Acceptance:** All mandatory P03 deterministic/live checks pass; account access cannot be inherited from known IDs/header; broader future catalog/history/delivery ownership is still unverified.

**Verification/evidence:** Run relevant AUTH-01–07, RENEW-01–06, OWN-01/03 and API-01–02 with scoped assertions; browser manual accessibility review; distinguish real mail/host from mocks and device-pending evidence. Record evidence and execution updates under section 3.

### P03-S04-T006 — Reconcile phase progress and downstream obligations

- [ ] **P03-S04-T006** — Reconcile phase progress and downstream obligations.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P03-S04-T005 and all other 28 P03 tasks accepted.  
**Read:** protocol; master §6.4; D32; D31.  
**Expected files:** phase checkboxes; PROGRESS/HANDOFF; D32; Evidence/P03 closeout.

**Steps:** Audit task results and requirement contributions. Supply exact auth/schema/transport/controller contracts, retention/keys, test inventory, actual mail capability and all later module/device/restore obligations.

**Acceptance:** 30/30 only with evidence; no required check remains failed/NOT RUN; backend/web auth scope is explicit and native/full-product isolation or restore is not falsely closed.

**Verification/evidence:** Review all task/evidence pairs, sprint counts and gate mappings; if live mail or another required task remains blocked keep closeout/phase open and list independent next ready work. Record evidence and execution updates under section 3.

## 8. Exact-contract reminders and verification gates

Use the synchronized D19/D25/D26 after P03-S01-T001. The following preserve critical boundaries; they are not replacement schemas or a new source of constants.

| Area | Required assertion |
|---|---|
| Identity/password | Application case-insensitive ASCII email without dot/plus folding; NFC password with documented scalar/byte/control bounds, no trimming; licensed local blocklist; Argon2id parameters and bounded capacity |
| Proof | Eight digits including leading zeros; ten-minute original expiry; at most five admitted attempts; fifth reserved valid completion; resend/issue ceilings and purpose/revision/supersession |
| Sessions | 15-minute access, seven-day idle, 30-day absolute; expiry equality fails; reconciled ten-family policy; no worker idle extension |
| Web transport | Four exact host cookies; memory-only CSRF; exact bootstrap and unsafe Origin/Referer/Fetch Metadata rules; monotonic coordination and expected account scope |
| Native transport | Exact native marker; no app auth cookies/browser headers; memory-only access and one serialized protected renewal envelope; cold start never trusts storage alone |
| Rotation | D26 256-bit operation identifier; exact replacement replay for 60 seconds, benign competing-op conflict, settling, later reuse revocation; no expiry extension |
| Sensitive action | Five-minute action/family/epoch/target/revision binding; consumption and mutation commit together; N/S/T/L recovery classes remain separate |
| Mail | Account-email uncertain retry may reuse identical message within its three-attempt budget; price-alert uncertain delivery policy is different; actual receipt is separate from SMTP acceptance |
| Deletion | Immediate access/effect shutdown, durable resumable cleanup, narrow 24-hour receipt; email release and purge completion are real terminal transitions |

Build an operation inventory from D26 §4.2. All `{t}` routes expand to web/native only. Bind implemented routes to schema, credential transport, account-context exception, CSRF, revision, recovery class, errors and tests. Add account-free proof/deletion receipt reads and protected operation-status separately. Never treat all POST requests as automatically replayable.

Use actual P01 command interfaces and package selectors after source inspection: lint, typecheck, package-boundary checks, unit, real-PG integration, API/raw-wire, built-web journey tests and native controller/bundle checks. Missing meaningful test wiring must be added in its owning task; an empty-success alias cannot establish coverage. Existing passing evidence is reused unless edits, failures or unresolved risks justify repetition.

| Gate | Owner | Required environment | Initial status |
|---|---|---|---|
| Reconciled session cap and lock order | P03-S01-T001 | Specification/decision review | PASS |
| Auth constraints/migrations and crypto policy | P03-S01-T002–T003 | Run-owned PostgreSQL and synthetic keys | PASS |
| Registration/proof/mail intent | P03-S01-T008 | Real PostgreSQL, fake SMTP | PASS — S01 deterministic scope; actual mail remains Q-002 |
| Session/transport/rotation/isolation | P03-S02-T008 | Real API/PG, built browser, native controller harness | NOT RUN |
| Recovery/grants/revocation/deletion | P03-S03-T008 | Real PG/worker and controlled fault points | NOT RUN |
| Accessible private web shell | P03-S04-T001–T002 | Built SPA, isolated API and available browser matrix | NOT RUN |
| Native controller/contracts | P03-S04-T003 | Native bundle and injected storage/transport | NOT RUN |
| Actual application mail and hash capacity | P03-S04-T004 | Evidenced existing route, controlled recipient and intended host | NOT RUN |
| Integrated P03 acceptance | P03-S04-T005 | Combined attributable evidence | NOT RUN |

Time races use injected clocks and controlled transaction barriers, not sleeps at a boundary. Static cookie configuration alone cannot prove supported browser request behavior. Storage mocks cannot prove platform keychain/backup behavior. Maintain exact browser/device/runtime coverage and named missing rows under D23/D24/D28.

## 9. Traceability and later obligations

| Requirement | P03 task contribution | Remaining evidence boundary |
|---|---|---|
| FR-AUTH-001 | S01-T003–T006; S04-T001/T004 | Real registration receipt/consumption required, not allowlist-only activation |
| FR-AUTH-002 | S01-T006–T008; S04-T001/T004 | Supersession/attempt/expiry and actual mail evidence |
| FR-AUTH-003 | S02-T001–T008; S03-T004; S04-T001–T003 | Native complete screens, signed-device storage and lifecycle in P11 |
| FR-AUTH-004 | S03-T001–T003/T007–T008; S04-T004 | Real recovery receipt/reset and all-session revocation |
| FR-AUTH-005 | S02-T001–T008; S03-T004 | Physical native crash/reinstall/storage and cross-client validation in P11/P12 |
| FR-AUTH-006 | S02 owner boundary; S03-T004/T007; S04-T005 | Future catalog/listing/history/rules/destination/job ownership in each owning phase and P12 |
| FR-AUTH-007 | S03-T005–T008; S04-T002/T005 | Future-module private purge/demand/delivery races and full recovery/backup reconciliation in P04/P06/P09/P12/P13 |

Read actual D02/D10/D32 rows before binding task IDs to precise journeys, NFRs and tests. These are contribution mappings, not wholesale acceptance marks. Link appropriate AUTH/RENEW/OWN/API test families to actual implemented assertions; do not claim future schemas/routes are tested.

P04 must use the current principal plus owner-bound resource lookup and lifecycle commit fences. P06 must drop deleted-owner demand without stopping another active owner. P09 must bind auth grants, destination revisions and deletion dispatch boundaries; an already-authorized provider action may complete. P11 must implement complete native account screens and prove actual device credential/backup/lifecycle behavior. P12/P13 must verify cross-module deletion, retention, independent backup and restored revocation/deletion reconciliation before access/effects resume.

No general administration API or operator impersonation is created. Account email change, phone/social login, MFA, email price alerts, offline writes and password-recovery fallback remain outside this phase. Keys/provider credentials stay server-side and outside evidence. No subscription, paid CAPTCHA, paid sender or build service resolves a blocker.

## 10. Initial progress, exit and handoff

| Record | Initial value |
|---|---|
| Phase state | NOT STARTED |
| P03-S01 | 0/8 accepted |
| P03-S02 | 0/8 accepted |
| P03-S03 | 0/8 accepted |
| P03-S04 | 0/6 accepted |
| Total | 0/30 accepted |
| Active task | None |
| All implementation/live/security checks | NOT RUN |
| Known contract reconciliation | Session-cap admission and browser/account lock order unresolved in this plan |
| Next execution task | P03-S01-T001 after entry prerequisites |

Close only when all 30 task acceptances and mandatory verification pass and phase/control/D32 records agree. Q-002 or actual-host evidence missing keeps its dependent live task and phase open; independent fixture-based work may continue within authorization. A complete implementation inventory does not imply a live mail gate passed.

Handoff must identify the synchronized invariant decisions, implemented route/schema inventory, current authority/owner generation flow, web/native credential boundaries, retry/receipt policies, safe cleanup contracts, key/blocklist/retention configuration, actual capacity/mail evidence and named future obligations. Supply the next ready task with real prerequisites; no agent should infer readiness from the existence of this document.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.


## Execution entry — 2026-10-24

Assigned website-first execution resumes from verified main 1f7690c75e3f0cc1d66ac447a366872758a40d08 after P02 web implementation merge8b328da77105acfe2c3c26994c64eb01017912d0. Branch phase/03-authentication-and-app-shell; fixed phase-entry/ownership revision 1f7690c75e3f0cc1d66ac447a366872758a40d08. P03-S01-T001 is active. Resolve the two known invariant conflicts using the approved deterministic oldest-family cap and context-before-account policy before dependent implementation. Full P02/native/browser/manual and P00 live obligations remain open; they do not block independent auth foundations. Real mail/provider effects, deployment, push and emulator remain disabled. No P03 acceptance is claimed by branch creation.


Execution baseline acceptance (2026-10-24): P03-S01-T001 DONE1/30 after DEC-032 and D19/D25/D26 synchronization,32-operation inventory, source/prerequisite review and focused contracts/records checks. No authentication capability or live delivery is established. Next ready task P03-S01-T002 after this task commit; use actual guarded PG18 resources and retain all original acceptance.


Current persistence acceptance (2026-10-24): P03-S01-T002 DONE; 22 auth/core tables, ordered scope/CAS primitives and explicit runtime grants verified by real PG18 fresh/upgrade/rollback and constraint tests. Final check:static,139 unit tests and17 integration tests pass; pinned generation reports no drift. P03 2/30; project42/423. Commit this task before P03-S01-T003. Authentication routes/crypto/proof/session/mail flows and all live/native/full-browser/manual obligations remain open. [Persistence evidence](Evidence/P03/P03-S01-T002_Account_And_Auth_Persistence.md).


Current crypto acceptance (2026-10-25): P03-S01-T003 DONE after the October24 actual checks and October25 records review. Strict static,150 unit/25 real integration tests, nonce/selection/privilege cases, packaged corpus and local hash measurement pass. DEC-033 records the profile. P03 3/30, project43/423. Commit this task before T004 durable abuse admission. Auth routes/live mail/actual-host capacity and all deferred native/browser/manual/operations qualifications remain open.

Current abuse-admission acceptance (2026-10-25): P03-S01-T004 DONE; durable ordered rolling budgets, trusted-socket identities, current/previous key preservation and equivalent rejected credential paths pass isolated verification. No production auth route, actual target ingress or mail readiness is claimed. [Primary evidence](Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md). Commit before S01-T005.

Current acceptance (2026-10-25): P03-S01-T005 DONE — Implement restricted signup and bound provisional credentials. [Primary evidence](Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md) owns exact checks and limits. Commit before P03-S01-T006; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-25): P03-S01-T006 DONE — Implement resend, atomic proof consumption and narrow receipts. [Primary evidence](Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md) owns exact checks and limits. Commit before P03-S01-T007; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-25): P03-S01-T007 DONE — Implement durable bounded account-mail delivery. [Primary evidence](Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) owns exact checks and limits. Commit before P03-S01-T008; no additional native/live/manual/operational qualification is implied.


Current acceptance (2026-10-25): P03-S01-T008 DONE — Verify registration/proof/mail-intent gate. [Primary evidence](Evidence/P03/P03-S01-T008_Registration_Gate.md) owns exact checks and limits. Commit before P03-S02-T001; no additional native/live/manual/operational qualification is implied.


Current acceptance (2026-10-25): P03-S02-T001 DONE — Implement validated session issuance and private authorization. [Primary evidence](Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md) owns exact checks and limits. Commit before P03-S02-T002; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-25): P03-S02-T002 DONE — Implement browser bootstrap, cookies and operation fencing. [Primary evidence](Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md) owns exact checks and limits. Commit before P03-S02-T003; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-25): P03-S02-T003 DONE — Implement native issuance and strict transport separation. [Primary evidence](Evidence/P03/P03-S02-T003_Native_Transport_Separation.md) owns exact checks and limits. Commit before P03-S02-T004; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-27): P03-S02-T004 DONE — Implement atomic rotation, settling and encrypted replay. [Primary evidence](Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md) owns exact checks and limits. Commit before P03-S02-T005; no additional native/live/manual/operational qualification is implied.


Current acceptance (2026-10-28): P03-S02-T005 DONE — Implement browser auth coordinator and multi-tab renewal. [Primary evidence](Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md) owns exact checks and limits. Commit before P03-S02-T006; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-29): P03-S02-T006 DONE — Implement serialized native credential and renewal controller. [Primary evidence](Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) owns exact checks and limits. Commit before P03-S02-T007; no additional native/live/manual/operational qualification is implied.


Current acceptance (2026-10-29): P03-S02-T007 DONE — Expose typed auth routes and validate the operation inventory. [Primary evidence](Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) owns exact checks and limits. Commit before P03-S02-T008; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-10-29): P03-S02-T008 DONE — Verify session, renewal and owner-isolation gate. [Primary evidence](Evidence/P03/P03-S02-T008_Session_And_Isolation_Gate.md) owns exact checks and limits. Commit before P03-S03-T001; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T001 DONE — Implement action-bound reauthentication grants. [Primary evidence](Evidence/P03/P03-S03-T001_Action_Bound_Grants.md) owns exact checks and limits. Commit before P03-S03-T002; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T002 DONE — Implement recovery issuance and atomic password reset. [Primary evidence](Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md) owns exact checks and limits. Commit before P03-S03-T003; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T003 DONE — Implement authenticated password change and safe profile editing. [Primary evidence](Evidence/P03/P03-S03-T003_Password_Change_And_Profile.md) owns exact checks and limits. Commit before P03-S03-T004; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T004 DONE — Implement owned session controls and online/offline logout. [Primary evidence](Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) owns exact checks and limits. Commit before P03-S03-T005; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T005 DONE — Implement deletion admission, effect gate and narrow status receipt. [Primary evidence](Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md) owns exact checks and limits. Commit before P03-S03-T006; no additional native/live/manual/operational qualification is implied.

Current acceptance (2026-11-01): P03-S03-T006 DONE — Implement resumable auth cleanup and future-module contracts. [Primary evidence](Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md) owns exact checks and limits. Commit before P03-S03-T007; no additional native/live/manual/operational qualification is implied.
