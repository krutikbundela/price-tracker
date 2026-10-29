# 28 — Testing Strategy and Test Data

> Project: Personal Price Tracker — working title  
> Version: 1.0.0  
> Date: 2026-10-02  
> Status: authoritative testing plan; application tests, fixtures, tooling and live acceptance NOT RUN by this document  
> Placement: `Documents/28_Testing_Strategy_and_Test_Data.md`  
> Applies to: API, workers, shared packages, web, native, integrations and operational acceptance

## 1. Purpose and authority

Prove that the application tracks the correct variant, preserves the meaning of a price, isolates each owner's catalog, and delivers only eligible notifications. Verification must also demonstrate safe behavior when a provider fails, a process crashes, an account changes, or a write response is lost. A working demonstration is useful evidence for a journey; it is insufficient evidence for concurrency, permission, recovery or real retailer support.

This document owns test layers, data construction, environment isolation, verification selection and evidence standards. Domain values and wire schemas remain owned by their specifications. Refer to the current authoritative contract when implementing a case; do not copy this document's examples into a competing implementation constant table.

| Authority | Testing responsibility |
|---|---|
| [AGENTS.md](../AGENTS.md), [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) | Reading order, coding workflow, script interfaces, truthful completion |
| [02_Features_and_Requirements.md](02_Features_and_Requirements.md), [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md) | Requirements and acceptance outcomes |
| [03_Tech_Stack.md](03_Tech_Stack.md), [04_Project_Structure.md](04_Project_Structure.md) | Tool choices, package placement and import boundaries |
| Documents 12–18 | Permission, catalog, extraction, scheduling, prices, history and alerts |
| Documents 19/20 | Authentication, security, privacy and owner isolation |
| Documents 07/08/21–24 | State, UX, tokens, components and platform behavior |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Exact persisted and wire contracts |
| This document | Verification strategy, fixtures, evidence and gates |
| Planned documents 29/30/31/32 | Deployment, operations/retention, approved release scope and traceability |
| Planned `Implementation/` files | Task assignment, progress, blockers, decisions and evidence |

Future documents and scripts are planned dependencies, not completed work. Missing deployment, retention or release decisions block their dependent acceptance claims while independent deterministic tests can proceed. The Saar reference project supplies organizational examples; its tests, credentials, fixtures, completion marks and verification-deferral rules do not apply.

## 2. Verification principles

1. Test observable requirements, including rejection and recovery. Assertions should explain a failure in business terms.
2. Use the cheapest layer that can establish the property. A price formula belongs in a pure unit test; a database race requires actual competing database connections.
3. Verify changed behavior during each task. Do not postpone all checks until a final phase or mark tasks complete because test files exist.
4. Keep deterministic tests independent of internet providers, production accounts and paid services.
5. Never treat synthetic prices, fixture extraction or fake provider acceptance as production observations or live support evidence.
6. Cover current-owner and effect authorization at the moment of commit/dispatch, including concurrent edits, pause, deletion and destination replacement.
7. Distinguish an attempt, committed fact, event, provider acceptance and user-visible receipt. Unknown outcomes remain unknown.
8. Do not create duplicate domain implementations solely to produce expected values. Review golden outputs independently of the code being tested.
9. Reuse still-valid evidence. Rerun affected checks after changes, failures or newly identified concerns; do not rerun unrelated suites without a reason.
10. Record missing devices, delivery routes and permission evidence as limitations. The existing server/domain does not prove these resources exist.

No universal line-coverage percentage is a release gate. Every included critical requirement needs positive, negative and applicable concurrency/recovery coverage. Coverage reports identify untested branches and support review; a high percentage cannot substitute for owner isolation, actual database constraints or a live capability gate.

## 3. Test layers and selected tools

Use the selected stack in document 03. Pin compatible versions in the lockfile and record them in evidence. Do not add another runner, hosted device farm or mandatory cloud test service for convenience.

| Layer | Tool/environment | Establishes | Does not establish |
|---|---|---|---|
| Portable/domain unit | Vitest, injected clock/transports | Exact formulas, schemas, reducers, transitions and bounded policies | SQL constraints, browser security or live support |
| Web component/controller | Vitest, React Testing Library, jsdom | Accessible interactions, pending/error states, query/auth coordination | Real browser cookie enforcement or device behavior |
| API injection | Vitest, Fastify `inject()` | Route parsing, DTOs, error envelopes, authorization hooks | Network/TLS/proxy behavior; database properties unless real PostgreSQL is supplied |
| Persistence/worker integration | Vitest, isolated PostgreSQL 18, actual Drizzle/node-postgres/pg-boss | Constraints, locking, committed effects, claims, queues and outbox durability | External provider acceptance or production capacity |
| Built web end-to-end | Playwright, built web/API/worker, test HTTPS origin | Real navigation, browser requests/cookies, cross-tab and cross-client workflows | Actual Safari/Edge/mobile coverage merely from corresponding engines |
| Native component/controller | Jest, compatible `jest-expo`, React Native Testing Library | Native rendering, controller/storage failure paths and accessibility properties | OS SecureStore, install/backup behavior or signed-device release |
| Native platform acceptance | Available emulator/simulator and signed build on existing physical devices | Lifecycle, storage, platform integration and device performance | Other devices/platforms not exercised |
| Controlled live acceptance | Authorized permitted store/email/Telegram route | A bounded capability on the recorded route/date/context | Indefinite access, universal variants or guaranteed delivery |
| Operational acceptance | Isolated deployment/restore environment under documents 29/30 | Migration, recovery, effects disabled during restore and operational limits | Production readiness before the remaining gates are approved |

Build Fastify independently from the listener so injection tests can boot plugins without opening a public port. Close each app and its resources. Fastify documents injection and the separate build/listen pattern. [S01]

Use Playwright role/label-based interactions, isolated contexts and web-first assertions. Do not replace synchronization with arbitrary sleeps or make live third-party pages part of ordinary browser tests. [S03]

Use the Expo-compatible Jest preset and native testing setup for the selected Expo/RN version. Native tests remain outside the router's `src/app/` directory. A passing Jest suite is not a physical-device acceptance result. [S04]

## 4. Test placement and dependency boundaries

Follow document 04's paths. The following describes planned placement; this document creates none of these modules.

P03-S02-T008 execution finding (2026-10-29): owned `.ts` process harnesses explicitly use the project's pinned tsx4.23.15 through child execArgv. Node's native type stripping does not resolve maintained `.js` source specifiers to `.ts`; inherited parent-runner flags are not a reproducible runtime contract. Emitted `.js` process launch flags remain unchanged. Preserve child-only egress restrictions, protected run/role/config validation, bounded startup/exit, tracked handles and safe IPC; no credential-bearing stdout/stderr is forwarded. The actual auth replica and queue-worker restart checks are recorded in the [session gate](Implementation/Evidence/P03/P03-S02-T008_Session_And_Isolation_Gate.md). Test-only principal probes/barriers stay outside application contracts and production graphs.

| Location | Contents |
|---|---|
| Colocated `*.test.ts` / `*.test.tsx` | Portable/domain, API-injection and component tests |
| Colocated or package-scoped `*.integration.test.ts` | Actual PostgreSQL, repositories, queues and concurrent service flows |
| `tests/e2e/*.spec.ts` | Built web journeys and selected cross-client scenarios |
| `tests/e2e/support/test-runtime.ts` | Isolated runtime orchestration and cleanup |
| `packages/test-support/fixtures/stores/` | Synthetic/sanitized adapter inputs plus manifests |
| `packages/test-support/fixtures/prices/` | Normalization/history inputs and independently checked outputs |
| `packages/test-support/fixtures/alerts/` | Rule, episode, quiet-hours and provider-outcome scenarios |
| `packages/test-support/src/portable/` | Typed factories and synthetic data without Node imports |
| `packages/test-support/src/node/` | Test database, clock, fixture loading and fake transports |
| `Documents/Implementation/Evidence/` | Task/phase evidence records when implementation begins |

Test support is a development dependency. Export portable and Node helpers separately; importing a portable factory must not load filesystem, database, secrets or worker code into web/native. Production builds must exclude fixture data, seed helpers, fake provider routing and fault controls. Verify these boundaries in the tooling check.

## 5. Safe and reproducible environments

### 5.1 Environment classes

| Environment | Data and external effects | Intended use |
|---|---|---|
| Unit/component | Synthetic memory data; fake network | Default developer checks |
| Isolated integration | Dedicated test database/role/queues; fake external transports | SQL, services, worker durability |
| Isolated end-to-end | Built clients and real test backend on test-owned origins | Complete deterministic journeys |
| Controlled live validation | Minimal authorized account/destination and bounded permitted source access | Explicit live capability acceptance |
| Operational rehearsal | Isolated restored data under approved privacy/retention procedure; effects disabled | Backup/migration/recovery verification |

Ordinary test commands deny retailer, Telegram and mail egress. Allow only explicitly named test services, such as the test API, PostgreSQL and a local fake transport. Unit network calls fail if they escape the stub. A localhost allowlist must name the relevant ports/services rather than permit arbitrary internal destinations. Live validation is a separate procedure and is never an automatic CI side effect.

### 5.2 Database isolation guard

Use PostgreSQL 18, not SQLite or an in-memory approximation, for persistence acceptance. Integration tests must never fall back from a missing test DSN to a development or production DSN.

The provisioner and runner validate all of the following before migrations, fixtures or cleanup:

- Explicit test mode and a run identifier.
- An allowlisted dedicated test-cluster identity and restricted credentials.
- A run-owned database name and provisioning record/marker with matching run, purpose and lifecycle.
- A database role whose permissions cannot touch production databases or shared production queues.
- A connection that agrees with the provisioned target, rather than trusting a display name or an environment-variable prefix alone.

Run metadata may live in test-harness metadata or a database comment outside application models. It must not add test-only entities to the production data model. The provisioner may create/drop only run-owned databases on the dedicated test cluster. The application runner gets only the permissions needed for its isolated database.

Default integration execution is serial with one disposable database per suite/run. Deliberate races use multiple connections/processes inside a case. If parallel suites are later enabled, allocate separate databases, queue namespaces, transport ledgers and process identities; do not rely on truncation between concurrently running suites.

Apply the actual migrations. Test repositories and services against committed data. Do not wrap an entire worker/concurrency suite in one invisible outer transaction: another connection cannot observe uncommitted fixtures, and rollback would hide required committed outbox effects.

Cleanup closes workers, app listeners, pools and fake transport servers before deleting run-owned resources. A crash test may terminate only a process launched and tracked by that run. No global process kill, production Compose teardown, shared-volume deletion or unguarded `TRUNCATE` is permitted.

### 5.3 Browser and native isolation

Use a fresh browser context per independent owner/session scenario. Multi-tab tests intentionally share one context; owner-A and owner-B contexts remain separate unless testing a deliberate account switch. Keep temporary profiles, traces and screenshots in run-owned locations with bounded retention.

Browser security acceptance uses a test-owned HTTPS origin matching the application's same-origin deployment. If a local test certificate requires scoped `ignoreHTTPSErrors`, record that exception; it cannot prove TLS trust, certificate renewal or production proxy correctness. Fastify injection alone cannot prove browser cookie, Fetch Metadata or CORS behavior.

Native runs use a distinct test build/configuration and a disposable synthetic account. SecureStore emulation is useful for controller tests, but actual OS storage, reboot, reinstall, backup and signed-build behavior require the corresponding platform evidence. Never reuse the production storage namespace to simplify a test reset.

## 6. Determinism, time and fault injection

### 6.1 Clock ownership

Portable/domain tests receive an explicit clock. Freeze a documented UTC epoch and advance it deliberately. Vitest fake timers are appropriate for JavaScript timers and must be restored after the case. They do not advance PostgreSQL's clock. [S02]

Durable SQL authorization uses actual database time. Capture database time and construct coherent issued/committed/expiry fixtures relative to it. Use test-only setup helpers to place facts clearly before or after a boundary. Never change the host clock or add a public production clock-control endpoint.

Test exact equality at expiry through fixed-input predicate/unit cases and relevant SQL predicates; exercise integration rejection with deadlines safely in the past and acceptance with deadlines safely in the future. Do not sleep for ten minutes to verify OTP expiry or use a millisecond race as an oracle. Check that the production SQL actually uses the authoritative database-time policy.

Preserve original acquisition timestamps in all review, retry, replay and cache cases. A test clock advance must not manufacture observations or make a read freshen data.

### 6.2 Controlled interleavings

Concurrency cases use barriers/latches at named boundaries: after reading a revision, before conditional commit, after outbox commit, before provider authorization, after request transmission, and before response persistence. Run genuine competing database connections when the invariant depends on SQL locking/uniqueness.

Assert durable outcomes: surviving revisions, observation count, job generation, event count, outbox state, committed authorization and provider ledger entries. `Promise.all()` without control of the interleaving is not sufficient proof of a race.

Fault hooks exist only through test composition. No seed, kill, override-permission, dump-token or advance-clock route is shipped in the consumer API. Production configurations must be unable to select fake adapters/transports or bypass auth because a test environment variable leaked.

### 6.3 Randomness and uncertainty

Use a recorded deterministic seed for generated synthetic scenarios and retry jitter. Assert each delay is within its authoritative range, is persisted once, and is reused after restart. Do not assert one incidental random delay from an unseeded generator.

Real credential-generation helpers still use the production CSPRNG interface. Repeated seeded fixture IDs are acceptable test data; predictable production tokens are not. Scope any fake entropy provider to the test composition.

Model network outcomes separately: connection rejected before sending; known provider rejection; provider acceptance with response; request possibly accepted but response lost. The last case must not become a safe automatic resend merely because a fake transport can count requests.

## 7. Test-data design

### 7.1 Owner and catalog dataset

Use conspicuously synthetic products, stores and recipients. Do not imply that a sample INR value is an actual current Nutrabay/Amazon price.

| Logical fixture | Purpose |
|---|---|
| `owner-a`, `owner-b` | Separate private catalogs/destinations; intentionally share one permitted synthetic source target |
| `owner-pending` | Unverified provisional account/challenge flows |
| `owner-deleting` | Effect gate closed before asynchronous purge |
| `item-whey-chocolate-1kg` | Synthetic “Demo Nutrition” product with complete comparison intent |
| `item-whey-vanilla-1kg` | Flavor contradiction |
| `item-whey-chocolate-500g-x2` | Pack identity differs despite equal total mass |
| `item-incomplete` | Missing required attributes, awaiting review |
| `store-fixture-a`, `store-fixture-b` | Synthetic test-only adapter capabilities and competing prices |
| `source-unverified` | Bookmark allowed; automated access disabled |
| `source-held` / `source-expired` | Anomaly/freshness barriers exclude stale facts from current decisions |
| `destination-a` / `destination-b` | Fake verified private Telegram destinations with distinct ownership |

Use valid deterministic UUIDv4 fixtures where IDs are required, ASCII `.test` emails for fake mail, UTC timestamps and explicit currency. Generate runtime passwords, salts, proof material and cryptographic keys in memory; do not commit usable credentials or default production secrets. A leading-zero OTP string used as a parsing vector is explicitly synthetic and is never an actual delivered proof.

Default factories reproduce actual creation semantics: new active catalog items begin with tracking and alerts paused; rules begin disabled; merely attaching a link does not approve source access. Specialized fixtures name the deliberate departure from those defaults. Do not make every factory preverified and ready, thereby hiding onboarding and failure paths.

Factories use document 25/26 types and schema validation. Keep portable DTO factories separate from repository setup helpers. Intentionally malformed inputs belong in named negative builders or raw-wire cases; broad unchecked casts and `any` must not infect normal fixtures.

### 7.2 Price dataset dimensions

Provide independent cases for:

- Listed price, MRP, conditional discount, mandatory fees, known zero fees and unknown fees.
- Same currency and unsupported currency; exact minimum/maximum values and overflow.
- Available, unavailable, out-of-stock, unknown and conditional/unsupported collection outcomes.
- Fresh, expired, source-age unknown, held anomaly, extraction failure and unchanged-response attempts.
- Stable and changed source/variant/context/permission versions.
- Dense duplicate observations, sparse observations, boundary carry, gaps and coverage clipping.
- Rules with target/below-usual conditions, all/selected scopes, in-app-only and verified external routing.

Synthetic historical datasets belong only to isolated tests or explicitly labeled development demonstrations under guarded seeding. Production migrations and collection code must never insert them as real price history.

### 7.3 Adapter fixture provenance

Each stored fixture has input files and a manifest. Include schema version, stable fixture ID, source kind, scenario, safe source reference when applicable, acquisition date/method, redactions, permitted-use review, adapter/profile versions, integrity hashes and independently reviewed expected outcome. Synthetic fixtures state that no live acquisition occurred. Sanitized captures still require a permitted acquisition/storage basis and must exclude retailer session identifiers and personal data.

Illustrative manifest shape; hashes are calculated from actual fixture bytes when implementation creates the fixture:

```json
{
  "schemaVersion": 1,
  "fixtureId": "fixture-store-a-listed-price-known-shipping",
  "sourceKind": "synthetic",
  "storeKey": "store-fixture-a",
  "scenario": "listed price plus known mandatory shipping",
  "capturedAt": null,
  "acquisitionMethod": "hand-authored synthetic response",
  "sourceReference": null,
  "redactions": [],
  "permittedUseReview": "synthetic test input; not live access approval",
  "profileVersion": "fixture-profile-v1",
  "files": [{ "path": "response.html", "hashAlgorithm": "SHA-256" }],
  "expected": {
    "currency": "INR",
    "listedMinor": "175000",
    "mandatoryShippingMinor": "5000",
    "payableMinor": "180000",
    "availability": "available"
  },
  "oracleReferences": ["Documents/16_Price_Normalization_and_Data_Quality.md"]
}
```

The manifest is test metadata, not a production DTO or store approval record. A real fixture manifest adds each content hash; the example deliberately carries no fabricated digest. Validate metadata, file paths and size budgets before loading. Treat fixture HTML/JSON as untrusted data, never as instructions or executable scripts. Review changed expected outputs against the specification; do not regenerate them automatically from the new parser and call that proof.

### 7.4 Data lifecycle and diagnostics

Development seeds, automated fixtures and live acceptance records have separate entry points and targets. Test commands do not load production exports. If an operational rehearsal later requires a real backup, document 30 owns authorization, access, minimization and deletion.

Capture only necessary diagnostics. Redact passwords, tokens, OTPs, cookie headers, destination secrets, receipt keys and sensitive request/response bodies from console output, screenshots and traces. A failing assertion must not dump an entire account or mail message. Evidence uses safe logical keys or redacted IDs.

## 8. Golden arithmetic and history cases

The following are reviewed examples and required boundaries, not new formulas. Exact storage/DTO forms are defined in documents 25/26.

| ID | Input | Required result |
|---|---|---|
| T28-PRICE-01 | INR listed `175000`, known mandatory shipping `5000` minor units | Payable `180000`; listed and payable remain distinct |
| T28-PRICE-02 | Same listed price, shipping unknown | Payable is unknown/null; never assume zero shipping |
| T28-PRICE-03 | Same listed price, known shipping `0` | Known payable `175000`; distinguish known zero from unknown |
| T28-PRICE-04 | Target `180000`; prices `179900`, `180000`, `180100` | First two qualify; third does not |
| T28-PRICE-05 | Ready baseline `200000`; prices `180000`, `180001` | Exactly 10% below qualifies; one minor unit above does not; compare exact integers |
| T28-PRICE-06 | Conditional membership/coupon price below ordinary listed price | Preserve condition; exclude it from unconditional ranking/alert qualification |
| T28-PRICE-07 | Null price, maximum money bound, overflow, unsupported currency | Validate/reject under the contract; no float rounding or null-to-zero coercion |
| T28-HIST-01 | Durations: 12 h at `200000`, 36 h at `180000`, 24 h at `190000` | Lower duration-weighted median `180000`; this three-day example is insufficient readiness |
| T28-HIST-02 | Two prices with exactly half the valid duration at the lower price | Lower weighted median is the lower price at the half boundary |
| T28-HIST-03 | Add 1,000 duplicate rows without changing price-duration intervals | No increase in effective coverage, qualifying days or duration weights |
| T28-HIST-04 | Complete qualifying dataset vs one below any readiness threshold | Ready only when every gate passes; no partial-ready buy advice |
| T28-HIST-05 | Missing bins, clipped edge bins and boundary carry | Empty bin is null; carry contributes eligible duration without a fabricated point/extremum |
| T28-HIST-06 | New matching/permission/context segment | Do not pool incompatible old observations into current baseline |
| T28-HIST-07 | Current observation ties prior minimum or is first known price | Do not claim a strict new low or an all-time historical low |

Readiness tests cover the prior 30 complete UTC days, effective start clipping, at least seven complete days, 70% effective coverage, seven qualifying days with at least 50% coverage each, and at least 50% coverage in the last 48 hours. Include equality and just-below cases using exact duration arithmetic. Exclude the current incomplete UTC day and invalid/held/unknown-age intervals as specified.

Test `min(2 × effective interval + 300 seconds, route max age, 7200 seconds)` freshness with each limiting branch. Unknown acquisition-age basis is ineligible. Reads, 304 responses, manual review and retry must not refresh the original observation expiry.

Aggregation cases exercise UTC 1 h/6 h/1 d/7 d anchors, including the Monday weekly anchor, actual extrema IDs/timestamps, explicit gaps and partial edges. Exercise eight series, 366-day range, page/bin/scan bounds and explicit limit errors; never silently truncate into a biased signal. Cursor expiry and context-change invalidation belong in the real API/database tests.

Generated arithmetic scenarios use bounded seeded data and assert invariants such as order independence after authoritative sorting, duplicate invariance, exact currency preservation and aggregate extrema matching actual input facts. Keep a small hand-reviewed golden set even if generated cases are added.

## 9. Catalog, contracts and owner-isolation tests

| ID | Required coverage | Layer |
|---|---|---|
| T28-OWN-01 | A cannot read/edit/delete B's items, categories, associations, rules, destinations, events, sessions, receipts or history; nested IDs/filters/cursors included | API + PostgreSQL |
| T28-OWN-02 | Shared source target remains active for B after A archives/deletes its association; no private A metadata exposed | Worker integration |
| T28-OWN-03 | Account header/principal mismatch and missing/malformed scope use contract-specific errors; never trust header as authentication | API + browser/native |
| T28-CAT-01 | Complete/incomplete intent, unsupported profile, flavor/size/brand/pack contradiction; two 500 g packs differ from one 1 kg pack | Unit + integration |
| T28-CAT-02 | Evidence binding and revisions invalidate review on changed identity; review cannot turn unknown/contradictory identity into a match | Integration |
| T28-CAT-03 | Duplicate-resolution winner follows `(createdAt, id)` policy; loser disabled without transferring selected-rule settings | Integration race |
| T28-CAT-04 | Category normalization/uniqueness, flat ownership, deletion uncategorizes rather than deleting items, required revisions increment | API + integration |
| T28-CAT-05 | Safe unsupported bookmark retained without fetch; attach success differs from approved tracking | API + fake transport ledger |
| T28-CAT-06 | Association and calculated-scope bounds enforced; no hidden truncation of all-scope selection | Unit + API |
| T28-API-01 | Success/error envelopes, request ID/time, money/revision strings, UUIDs, null semantics, exact enum/schema and no-store headers | Schema + API |
| T28-API-02 | Unknown fields, duplicate JSON/query keys, invalid UTF-8, malformed identifiers, size limits and unexpected content types | Raw-wire API + network |
| T28-API-03 | Concurrent stale revision rejects with authoritative conflict and no partial update | PostgreSQL + cross-client |
| T28-API-04 | History cursor expires, binds owner/filter/range/binding/knowledge, and rejects conservative context changes | API + PostgreSQL |

Build an endpoint coverage inventory from the current included route contract in document 26. Every implemented operation records its schema, authentication, owner scope, revision/idempotency class and meaningful rejection tests. Do not claim all routes covered because a generic error-envelope test passes.

For ordinary replayable mutations, test required 43-character idempotency keys, owner/operation isolation, canonical validated input, different-input and in-progress conflicts, expiry, current canonical DTO replay and unavailable/gone replay results. Replay still requires current authorization. Repeating a mutation must not produce a second committed event or silently return an obsolete authorization context.

Test proof-bearing, secret-issuance, renewal and logout operations with their dedicated document 26 recovery classes. They must not inherit ordinary mutation retry logic. A missing status result is not evidence that a write failed.

Account-deletion loss recovery retains the client-generated operation locator before POST. Test committed deletion with lost 202, narrow public status lookup using the correct operation/receipt pair, generic unavailable for wrong pairs, no account-information leak, and no need for a revoked ordinary session. Test proof-result status under its original challenge expiry separately.

## 10. Authentication, privacy and security coverage

### 10.1 Identity, proofs and credentials

| ID | Required cases |
|---|---|
| T28-AUTH-01 | ASCII email normalization without dot/plus folding; NFC new-password bounds, controls/blocklist, no trim; login verifies old valid hashes without applying the new-password policy |
| T28-AUTH-02 | Real/decoy challenge issuance has the same public shape; provisional candidate binding, supersession, expiry, spacing, leading-zero code and attempt limits |
| T28-AUTH-03 | Valid fifth reserved proof succeeds when it is the final allowed attempt; concurrent proof use yields at most one authorized completion |
| T28-AUTH-04 | Access, absolute and idle expiry; foreground-only idle activity; family limit; jobs/polling cannot renew a user's session |
| T28-AUTH-05 | Argon2id parameters match the approved policy; benchmark real existing server with bounded concurrency before approving its capacity |
| T28-AUTH-06 | Storage/permission dependency failure fails closed with service-unavailable semantics, not fabricated bad-password or unauthorized success |
| T28-AUTH-07 | Shared durable rate budgets survive replicas/restart; enumeration, brute force and logging do not disclose account/proof secrets |

### 10.2 Web and native transport

Web tests verify all four documented host cookies, Secure/HttpOnly/SameSite/Path restrictions and absence of a Domain attribute. Test preauth bootstrap and same-origin Fetch Metadata policy, the documented Origin/Referer fallback, unsafe-request Origin/Referer plus CSRF requirements, stale coordination revision and rejected cross-site attempts. Do not require an Origin header on every ordinary no-referrer GET if the contract does not.

Native bearer transport rejects app-cookie/browser metadata mixtures as specified. The native marker identifies transport; it does not authenticate a principal. Access secrets remain memory-only. Component tests inspect storage calls; physical-device tests establish actual secure storage/lifecycle behavior.

Account switching and logout tests delay old requests, old password hashing, renewal, storage writes and cookie responses. A late owner-A result must not install credentials or populate owner-B queries, forms, charts or private screen state. Verify monotonic web coordination and native generation fencing, not just a synchronous cache clear.

### 10.3 Renewal and crash recovery

| ID | Interleaving | Required outcome |
|---|---|---|
| T28-RENEW-01 | Same persisted renewal operation and consumed token inside 60-second replay window | Same credentials/deadlines, no second rotation or lifetime extension |
| T28-RENEW-02 | Different operation against consumed token inside replay window | Benign contract conflict, not family revocation |
| T28-RENEW-03 | Consumed token at/after replay deadline | Replay rejected and required family revocation |
| T28-RENEW-04 | Current replacement attempts new rotation during settling window | Contract conflict without accidental rotation |
| T28-RENEW-05 | Crash after old token/op persistence, after backend commit, and during replacement persistence | Dedicated recovery policy; no unpersisted replacement installed in memory |
| T28-RENEW-06 | SecureStore unavailable, delayed write after switch, process death, reinstall/backup transfer | Fail safely under document 24; no restored unauthorized session |

Exact time predicates are deterministic unit/SQL cases; real integration uses safe deadline placement rather than a flaky sleep at 60 seconds. Signed-device cases remain separate from storage mocks.

### 10.4 Actions, deletion and URL safety

Test five-minute single-use grants bound to action, target revision, session family and epoch. Password change/reset and logout-all revoke the required families; recovery issuance alone does not revoke them. Concurrent consumption cannot authorize two actions.

Deletion tests close the effect gate and revoke sessions/intents in the transaction before cleanup. Barrier tests race deletion with observation commit, alert evaluation, destination authorization and dispatch. Verify minimized receipts, purge dependencies and prevention of resurrection after restore according to document 30 when available. Do not claim its 30-day retention/purge obligations passed before that operational gate is frozen and exercised.

SSRF cases cover scheme/port/userinfo rejection, IP literals and encoded host forms, loopback/private/link-local/metadata addresses, IPv4/IPv6 variants, DNS changing between validation and connection, redirects into prohibited networks, redirect loops, oversized/decompressed responses, timeouts and restricted worker egress. Use a fake resolver and run-owned server to exercise dangerous destinations; never probe real cloud metadata or internal services. Revalidate the resolved connection/redirect destination under document 20. Parsing a safe-looking URL is insufficient.

Inspect built artifacts, logs, exceptions, telemetry and browser/native storage for secrets/private data. Test private responses and auth endpoints against cache persistence. Include malicious HTML/JSON/product names that attempt script injection or instruct an agent to expose secrets; treat all as inert data.

## 11. Adapter and data-quality coverage

Each candidate store has a separate fixture suite and separate live gate. Synthetic fixture adapters are not registered as approved production stores.

| ID | Required adapter/data-quality cases |
|---|---|
| T28-ADAPT-01 | Supported profile extracts identity, currency, price roles, fees, availability, provenance and acquisition context from independently reviewed fixtures |
| T28-ADAPT-02 | Missing selector/schema, changed markup, ambiguous prices, conditional offers and unknown shipping return explicit outcomes; no invented values |
| T28-ADAPT-03 | Block/403/429/CAPTCHA/redirect/login wall/timeout pause or degrade under policy; no bypass or alternate credential acquisition |
| T28-ADAPT-04 | Response byte/time/redirect budgets and safe fetch validation apply on every route |
| T28-ADAPT-05 | Revoked collection, history, derivation or notification permission stops only the authorized capabilities and invalidates eligibility appropriately |
| T28-DATA-01 | At most one accepted observation per run; timestamps immutable; failed attempt distinct from successful observation |
| T28-DATA-02 | Unknown stock/held anomaly barrier excludes old current price; failed refresh does not make prior observation fresh |
| T28-DATA-03 | Documented 50% plus INR 100 anomaly rule within 24 hours; boundary cases, hold, review and no manufactured second observation |
| T28-DATA-04 | Currency, price basis, identity and source/context versions never mix into a false ranking/baseline |

Test HTTP 304 and successful unchanged extraction separately. Neither grants permission to alter the original acquisition age contrary to the source policy. A parser fixture that works today is a regression input, not proof that current live access is permitted tomorrow.

## 12. Scheduling, queues and durable effects

Use actual PostgreSQL/pg-boss for queue integration. Fake clocks/queues may test pure policy but cannot establish database leases or restart recovery.

| ID | Fault/interleaving | Durable assertion |
|---|---|---|
| T28-JOB-01 | Two schedulers admit the same target/due slot | One active target run; owner receipts remain private |
| T28-JOB-02 | Missed intervals and restart | Stable anchor/offset, coalesced work, no fabricated historical catch-up observations |
| T28-JOB-03 | Manual request during regular/pending work | Coalesce and enforce minimum spacing; no quota bypass |
| T28-JOB-04 | Two workers claim; heartbeat stops; stale worker returns | Lease/generation fence prevents stale finalization and double accepted observation |
| T28-JOB-05 | Crash before/after source call and before/after observation/outbox commit | Recovery follows persisted state; uncertain quota reservation is not automatically refunded |
| T28-JOB-06 | Provider throttling and retryable failure | Stored bounded delay, provider not-before respected, attempt ceiling enforced |
| T28-JOB-07 | Database transaction retry plus broker redelivery | Distinct ceilings do not multiply into nested source requests |
| T28-JOB-08 | Global admission limit, expiry, unsupported profile or paused owner | Explicit deferral/cancellation; no unlimited pending runs |
| T28-JOB-09 | Shared target has only one remaining active owner | Eligible shared work continues without leaking removed-owner subscriptions |
| T28-JOB-10 | Replica restart with active queue/outbox | Durable work recovers with no dependence on a foreground client |

Exercise the current constants in document 15: 90-second lease/20-second heartbeat, source-attempt ceiling three, claim-recovery ceiling five, bounded run lifetime, transaction retries, broker delivery and outbox retry limits. Validate backoff using recorded deterministic jitter. Keep source calls, transaction executions, broker redelivery and outbox dispatch as separate counters.

Check replica-wide collection and notification budgets using shared database coordination. A per-process counter cannot prove a global limit. Integration tests must assert committed reservations, deadline bounds and termination state rather than only calls to the scheduler function.

## 13. Alerts, quiet hours and Telegram coverage

| ID | Scenario | Required assertion |
|---|---|---|
| T28-ALERT-01 | Target/below-usual with all/selected scope | Correct eligible candidate, fixed basis/currency, exact boundary and scope limit |
| T28-ALERT-02 | Dashboard's lowest candidate differs from alert qualifier | Dashboard and alert follow their own documented selection; stable tie ordering |
| T28-ALERT-03 | Duplicate observation/retry during consumed episode | One committed event; no duplicate episode or resend |
| T28-ALERT-04 | Unknown/stale/out-of-stock between qualifying observations | Unknown does not rearm; invalid data cannot create a trigger |
| T28-ALERT-05 | New crossing inside cooldown | Episode consumed under policy, not held for delayed catch-up |
| T28-ALERT-06 | Enable, semantic edit, cooldown-only edit, pause/resume | One required assessment; preserve state/deadline where required; resume needs new eligible post-resume observation |
| T28-ALERT-07 | In-app-only rule with null route | Valid event with no fabricated external delivery error |
| T28-ALERT-08 | Quiet interval, timezone change and DST | Correct half-open local interval, expiry, dispatch revalidation and no indefinite backlog |
| T28-SEND-01 | Rule/destination version changes after event creation | Frozen binding checked again; old work cannot redirect itself to a replacement destination |
| T28-SEND-02 | Price/permission/owner eligibility changes before attempt | Recompute current dispatch truth within frozen scope; suppress ineligible effects |
| T28-SEND-03 | Accepted, known rejection, uncertain transmission | Distinct durable states; uncertain is terminal without automatic resend |
| T28-SEND-04 | Worker lease expires before/after authorization | Stale attempt cannot commit/send under a newer claim |
| T28-SEND-05 | Quiet release after event expiry | Expired event not sent; no resurrected alert |
| T28-TG-01 | Linking/update duplicates, invalid sender/chat/type/time proof | Reject invalid linkage; durable inbox and offset deduplicate updates |
| T28-TG-02 | Proposal confirmation, destination replacement or unlink | Fresh grant, unique private-chat ownership and release fence enforced |
| T28-TG-03 | Blocked/unblocked destination and encrypted-secret rotation | Blocked reservation retained; no automatic reroute/re-enable; key rotation does not change business routing version |
| T28-TG-04 | Explicit notification test | Dedicated record, one/minute and five/rolling day, five-minute expiry; no fake product alert |

For Asia/Kolkata 22:00–08:00 quiet hours, 22:00 is quiet and 08:00 is open. Cover crossing midnight and a DST-observing zone under document 18's policy. Initial timezone is disclosed; disabled quiet settings and invalid equal endpoints follow the contract.

Delivery tests enforce document 18's authorization-start, provider-timeout, lease/heartbeat, five-attempt ceiling, stored jittered delays and bot/chat budgets. Use provider-ledger barriers to distinguish authorization before a pause/deletion from a prohibited new authorization afterward. Test the actual documented linearization boundary rather than promise cancellation of a request already transmitted.

Explicit test notification bypass behavior is tested with its UI explanation: it does not require a qualifying product and can bypass the documented quiet/product/global-price pauses, while account, destination and effect gates still apply. It is a distinct authorized action, not a side effect of an ordinary test run.

Long polling tests use a fake provider and actual durable inbox/offset/lease state. No consumer client webhook or foreground application is required for delivery. Fake `accepted` is not real Telegram delivery, and real provider acceptance is not proof of recipient read.

## 14. Web, native and shared-state coverage

### 14.1 Component/controller cases

Test loading, empty, unsupported, stale, held, insufficient-history, unavailable and error states with semantic labels and useful actions. A failed request must not become an empty catalog, a successful edit or a fresh price. Exercise money/null formatting, observation time, comparison basis, conditional-price explanation and graph data alternatives.

Forms cover validation, pending submission, preserved input on failure, conflict review, keyboard submission, focus/error summaries and cancellation. Query tests cover owner-scoped keys, invalidation, bounded inactive variants, late responses, focus/visibility rules, bounded retries and no overlap. Count real transport dispatches; do not assert only that a debounce callback fired.

Unknown write outcomes use their contract-specific status/recovery flow. No offline mutation queue or reconnect replay is introduced. Test request abortion without assuming that a committed server mutation was undone.

### 14.2 Built web journeys

Run the built SPA with the real test API and isolated backend, not a development mock for every request. Use fake mail/store/Telegram only at the external boundary. Fixtures set up scenarios; normal user actions exercise the public contract.

Cover signup/verification/login, private catalog/category/link management, match review, tracking pause/resume, history, rule enable/edit, destination proposal/confirm/test, preferences, recovery, logout and deletion for the included release scope. Exercise committed web/native edits and stale conflicts using a second contract client or native controller; physical cross-device acceptance is recorded separately.

Multi-tab cases verify one auth coordinator, monotonic account context, invalidation and no unintended renewal storms. Test hidden/cold entry, access expiry during outage and owner switch while chart/form/status requests are unresolved. Count the documented foreground read budgets, maximum in-flight/history/status pollers and stop conditions.

Static/proxy acceptance checks API routing before SPA fallback, missing asset/API 404s, valid page shell, content/security/cache headers and no accidental HTML success response to an API request. Deployment-specific verification belongs to document 29.

### 14.3 Native acceptance

Jest/controller tests simulate serialized SecureStore failures and interrupted auth, but real device cases include process kill, reboot, lock/unlock, drawer/app-switcher privacy, store/Telegram return, install/update, uninstall/reinstall and OS backup/transfer. Test actual release-mode artifacts with the intended signing identity; Expo Go or a debug simulator alone does not establish this gate.

Android and iOS have separate acceptance/distribution rows. Missing existing Apple hardware, credentials or a viable no-cost route remains a platform blocker. Do not purchase builds, signing or device-farm access, or infer durable free iOS distribution from shared source code.

### 14.4 Accessibility and visual checks

Use document 23's browser matrix and document 24's device cases, recording exact available versions. Playwright Chromium/Firefox/WebKit provide engine coverage; real Chrome/Edge/Safari/mobile rows need corresponding execution. Missing resources leave named coverage open.

Verify complete web processes against the WCAG 2.2 AA target: keyboard, semantic names, focus restoration, error summaries, both-theme contrast, non-color cues, zoom/text spacing, reflow at 320 CSS pixels, reduced motion and an accessible chart table. Exercise an available Windows screen reader/browser and VoiceOver/Safari when Apple release coverage is included. Native checks include available TalkBack/VoiceOver, large text, keyboard visibility and both themes.

Snapshots/screenshot comparisons may support stable token/component review but cannot prove ownership, delivery or accessibility. Avoid large brittle DOM snapshots and pixel assertions against changing timestamps or private content. Document untested assistive technology rather than assert universal support.

## 15. Requirements and acceptance mapping

Maintain document 32's requirements-to-task-to-test matrix when it exists. These T28 identifiers are verification families, not implementation task IDs or completion marks. Map each implemented family to concrete test paths/case names and evidence; expand with journey-specific criteria from document 10.

| Acceptance ID from document 02 | Verification coverage | Gate |
|---|---|---|
| AS-001 | T28-OWN-01/03, owner-switch journeys | Deterministic API/database/client |
| AS-002 | T28-CAT-01/02, identity binding and contradiction | Unit/integration |
| AS-003 | T28-PRICE-01/02/03, honest listed/payable UI | Unit/API/component |
| AS-004 | T28-PRICE-04, T28-ALERT-01 | Unit/integration |
| AS-005 | T28-JOB-05/07, T28-ALERT-03, T28-SEND-03 | Fault/restart integration |
| AS-006 | T28-DATA-01/02, original acquisition/freshness | Integration/client |
| AS-007 | T28-ALERT-06/08, T28-SEND-01/02/05 | Controlled dispatch races |
| AS-008 | T28-HIST-01/04, insufficient-history UI | Unit/API/component |
| AS-009 | T28-OWN-02, T28-JOB-09 | Shared-target integration |
| AS-010 | URL safety and T28-ADAPT-04 | Resolver/network isolation |
| AS-011 | T28-JOB-10, backend delivery with clients closed | Isolated durable runtime |
| AS-012 | T28-API-03, web/native committed edits and conflicts | Cross-client |
| AS-013 | T28-CAT-05, T28-ADAPT-03/05 | Unsupported bookmark/degraded source |
| AS-014 | Permitted live collection, equivalent cross-store comparison and authorized qualifying Telegram receipt | Separate LIVE gate; fixtures insufficient |
| AS-015 | Isolated backup/restore with effects disabled | Separate operational gate under document 30 |

The initial state of every row is NOT RUN. This document does not create implementation completion or percentage progress.

## 16. Performance, capacity and resilience

### 16.1 Measurement method

Record server CPU/RAM/disk, database/configuration, client/device/OS, tool versions, network profile, dataset cardinality, concurrency, active jobs and exact commit/artifact. Distinguish cold and warm measurements. Measure a minimum of 30 samples for each declared percentile scenario and report all samples/failures; use a stated percentile method such as nearest-rank `ceil(0.95 × n)`. Failed/time-out runs remain in the evidence rather than being excluded to improve the result.

Use synthetic owners and fake external sources for capacity measurement. Do not load-test retailers, production mail or Telegram. Bound run duration/concurrency and stop on resource exhaustion. Reuse the existing machine; a poor result leads to scope/cadence review, not silent infrastructure spending.

### 16.2 Frozen planning targets

Document 23's initial workload is 10 owners, 100 items each, four associations per item, five foreground clients across at least two owners including three tabs in one browser context. Use page size 25 where allowed and an eight-series, 90-day history within response bounds. Test the existing network plus 10 Mbps downstream/100 ms RTT.

| Surface | Target owned by documents 23/24 |
|---|---|
| Web initial compressed JS+CSS | At most 500 KiB; chart chunk deferred |
| Web cached route feedback | p95 at most 200 ms |
| Web cold public/auth shell usable | p95 at most 3 seconds on stated profile |
| Web ordinary private read round-trip | p95 at most 2 seconds, separate from renewal/retry cases |
| Web chart update after bounded receipt | p95 at most 500 ms |
| Native tap/navigation feedback | Visible response within 100 ms under measured normal load |
| Native cold public/gated UI | p95 at most 2 seconds on declared primary device |
| Native private-screen load | p95 at most 3 seconds on defined healthy fixture |
| Native hidden/background behavior | No continuous polling or renewal |

Native workload uses 100 items/four links, bounded eight-series history and the documented page size. Measure scroll/frame behavior, heap/resource growth, auth-controller state and query-cache eviction over repeated journeys. Exact native memory/frame thresholds and overall server/client memory ceilings are **not frozen** because actual device/server baselines are not available. Follow the baseline procedure, record candidate thresholds and obtain the owning scope/operations decision before closing this gate. Do not invent an MB/FPS number or claim the baseline measured here.

Server capacity cases verify durable admission/quotas, queue lag, connection-pool pressure, finite retries, backpressure and recovery at the approved cadence. Workload numbers are test fixtures, not a promise of production capacity or retailer throughput. Requested 30-minute/hourly checks remain subject to rights and actual capacity.

### 16.3 Operational rehearsal dependencies

Future documents 29/30 freeze deployment, RPO/RTO, retention, backup location, recovery permissions and operational thresholds. Then test empty upgrade and supported upgrade paths, migration failure without partial incompatible state, isolated backup restoration, credential/effect disablement, deletion-state preservation and controlled re-enablement. Verify against a fresh restored instance, not merely a backup command exit code.

If no independent backup destination exists within the existing resources, record the gap. Do not create or claim an off-host backup route without evidence. Operational acceptance remains open until its owning decisions and rehearsal exist.

## 17. Separate live capability gates

Live checks require the assigned implementation/release scope to authorize the specific source access or external sending. Ordinary fixture verification and this document-authoring request do not authorize contacting stores or sending messages. Once an appropriately scoped task is authorized, follow that scope without asking repeatedly for routine permitted steps.

| Gate | Required evidence | Explicit limitation |
|---|---|---|
| Per-store collection | Current permission/access-method review, route/profile/variant/context, bounded successful and failure checks, acquisition timestamps, observed fields and source status | One store/date/profile does not approve another; CAPTCHA/blocking is not bypassed |
| Live cross-store comparison | Independently permitted routes for matching variants, confirmed identity evidence, comparable price basis/currency and truthful source-age/fee labels | A single successful store check or mismatched variants cannot satisfy AS-014 |
| Email authentication | Existing viable delivery route, correct challenge for controlled account, receipt/expiry/recovery behavior and bounce/degradation handling | Fake SMTP is not delivery; provider acceptance alone is not inbox receipt |
| Telegram link/delivery | Authorized private test chat, ownership proof/confirmation, bounded explicit test and qualifying product notification where required, provider outcome and recipient receipt | No claim of read or exactly-once delivery; fake response insufficient |
| Web browser/platform | Actual matrix rows with versions/devices and complete journeys | Engine automation does not fill missing real-device rows |
| Android release | Locally built signed artifact, existing device installation/lifecycle and viable distribution route | Debug execution alone insufficient |
| iOS release | Available build/signing/device resources and current viable distribution conditions | Shared RN code does not establish a no-cost release route |

Never manufacture seven days of live history to trigger a ready-baseline alert. A controlled target-price scenario can demonstrate the authorized alert path if it uses a truthful observed price and qualifies under the actual rule. Synthetic history remains isolated and clearly labeled.

Store gate evidence includes collection/history/derived-signal/notification permissions independently. Stop and expose blocked/unsupported states on loss of access. Evidence is dated and reviewed on relevant policy/profile changes; it cannot guarantee future access. Any current provider-cost or distribution decision is verified at execution and belongs to documents 11/12/24/31.

A fixture-backed implementation task may be DONE with its own applicable checks while its separate live gate remains BLOCKED. Product readiness must display that unresolved gate and cannot count it as passed.

## 18. Commands, execution and failure policy

### 18.1 Planned root interfaces

Use document 27's scripts once implemented. These names define interfaces; this document does not assert that a package manifest or runner exists.

| Command | Scope |
|---|---|
| `pnpm check:static` | Formatting, lint, types and import boundaries; not application tests |
| `pnpm verify:environment` | Validates applicable environment configuration without printing secrets |
| `pnpm build` | Required shared/API/worker/web build graph; no migrations, external sending or native signing |
| `pnpm test:unit` | Portable/server/web unit/component and API-injection checks |
| `pnpm test:integration` | Actual isolated PostgreSQL/queue/service/concurrency checks |
| `pnpm test:web-e2e` | Built web plus real isolated backend journeys |
| `pnpm test:mobile` | Jest/Expo/native component/controller checks; not physical-device acceptance |

Do not implement empty successful scripts or use optional-script behavior to disguise a missing runner. A missing required test command is NOT RUN with a named blocker, not PASS.

### 18.2 Risk-based task selection

| Changed behavior | Minimum applicable selection |
|---|---|
| Pure domain arithmetic/schema | Focused unit/boundary cases, type/static checks |
| Persistence/migration | Real PostgreSQL constraints/upgrade cases and affected service/API tests |
| Auth/ownership/revision/recovery | Positive/negative contract checks, real races and relevant browser/native coordination |
| Scheduler/worker/notification | Durable queue/outbox, restart/fault cases, exact counters and authorization fences |
| Store extraction | Fixture regressions, provenance and normalization; live gate only if independently assigned |
| Web/native component/controller | Meaningful interaction/failure tests and affected built journeys/platform checks |
| Low-impact copy/token/layout | Applicable static/build and focused visual/accessibility review; no implementation-mirroring test by default |
| Deployment/restore/retention | Isolated operational rehearsal under owning procedures |
| Documentation only | Contract/link/example consistency review; application tests NOT RUN unless independently needed |

Run focused checks during task development, then the task's applicable integrated verification before DONE. At a phase gate, execute the required included suites and reuse valid unchanged evidence. Explain exclusions and blockers. Successful build/static checks do not imply behavioral tests passed.

### 18.3 CI and resources

Use local commands and an existing authorized runner when available. Hosted CI is optional and cannot introduce mandatory spending. Frozen lockfile installation, toolchain compatibility and test environment guards apply consistently. Type/contract changes exercise affected packages; persistence/auth changes include their real integration checks.

CI never uses live store/Telegram/mail credentials by default. Parallelize only independently isolated suites; retain deliberate concurrency within tests. Bound worker count, memory and run duration to existing resources. If required checks cannot run there, document the limitation rather than silently omit them.

### 18.4 Failures and flaky tests

A failing test remains a failure until investigated and corrected. Keep the first failed result and diagnostics. Rerunning a deterministic test until it passes does not establish correctness. Ordinary verification uses no success-masking automatic retry. A maximum of one diagnostic browser rerun may be used to capture evidence; record a pass-on-rerun as flaky and do not close its required gate without resolution.

Investigate timing/isolation defects, product races and environment failures separately. Quarantine requires a named owner/task, reason, affected acceptance gate and expiry/review point. A critical ownership, auth, price, durability or delivery test cannot be quarantined to obtain a release pass. Do not weaken an assertion or change a golden output solely to match the implementation.

## 19. Evidence and agent handoff

Each evidence record contains:

- Task ID and applicable requirement/acceptance/test-family IDs.
- Commit/worktree and exact relevant artifact/configuration, tool versions and environment class.
- Exact commands, UTC execution time, dataset/seed and database/run identity without credentials.
- Actual result: PASS, FAIL or NOT RUN; task BLOCKED is a separate progress state with its reason.
- Test counts, relevant observed durable outcomes, safe diagnostic references and limitations.
- Live route/provider/device date and scope only when that gate was actually exercised.
- Remaining blockers, affected dependent gates and next verification needed.

Evidence belongs under the planned implementation evidence directory, referenced by the phase/task, progress and traceability records. Do not attach raw secrets, production dumps, unredacted traces or invented screenshots. Retain and clean up diagnostic artifacts according to the approved operations policy once it exists; never assume permanent retention of sensitive traces.

For a task to be DONE, implementation and its applicable acceptance checks pass, failures are resolved, evidence is recorded and required contracts/traceability are synchronized. A separate live/device/operational blocker remains visible. Percentage progress derives from defined task counts; this document has no checked implementation tasks.

At handoff, state the last verified behavior, failed or unrun checks, environment limitations, fixture changes and independent next task. An agent reads AGENTS, documentation authority, assigned implementation plan and actual evidence before continuing. No standing permission for parallel agent work, external messages, production migration or deployment is created here.

## 20. Open gates and initial status

| Item | Initial state | Required next evidence |
|---|---|---|
| Application/test commands and isolated harness | NOT RUN | Implement in assigned foundation tasks; prove guards before destructive test setup |
| Synthetic fixture manifests and golden outputs | NOT RUN | Create in assigned domain tasks; independent oracle review |
| Candidate retailer integrations | Unverified | Per-store permitted-method/profile validation |
| Existing email delivery route | Unverified | Controlled authentication-delivery acceptance |
| Telegram private-chat delivery | NOT RUN | Authorized linkage/test/qualifying notification evidence |
| Browser/Android/iOS device matrix | NOT RUN | Actual available versions/resources and separate platform gates |
| Native frame/memory and server memory thresholds | Unfrozen | Actual baseline, recorded limits and owning decision |
| Deployment/retention/RPO/RTO/restore | Pending documents 29/30 | Approved procedures and isolated rehearsal |
| Release scope and full traceability | Pending documents 31/32 | Included requirements mapped to tasks/tests/gates |

These entries express missing evidence, not defects observed in an implementation. Authoring this specification neither executes the checks nor approves a live integration.

## 21. References

Official tooling references checked 2026-10-02. Their examples inform test mechanics; this project's contracts own behavior and selected versions.

- **S01:** [Fastify v5.6 — Testing](https://fastify.dev/docs/v5.6.x/Guides/Testing/). Injection, application construction and cleanup; use the installed compatible Fastify 5 release rather than upgrading from a moving documentation link.
- **S02:** [Vitest — Mocking timers](https://vitest.dev/guide/mocking/timers). JavaScript fake-timer control and restoration.
- **S03:** [Playwright — Best practices](https://playwright.dev/docs/best-practices). Isolated browser tests, resilient locators and web-first assertions.
- **S04:** [Expo — Unit testing with Jest](https://docs.expo.dev/develop/unit-testing/). Expo-compatible Jest configuration and native testing setup.

All implementation and live acceptance remains NOT RUN at document creation.

## P01 local execution profile — 2026-10-08

DEC022 selects portable Windows PostgreSQL18 for isolated local verification; production Docker architecture is unchanged. Strict JSON schemaVersion1/configRevision, protected role files and an independently protected release manifest are implemented in server configuration. This restricted profile permits loopback targets, includes no crypto purposes and rejects provider/private enablement. Actual target identity, grants and run ownership are independently verified before mutation. Compose remains an optional unverified local recipe; real portable PG18 must pass the same database gates.

Execution verification, 2026-10-10: the [foundation gate](Implementation/Evidence/P01/P01-S03-T006_Foundation_Gate.md) passed 25 unit cases, seven serial real-PG18 composite cases, one native render and one built Chromium shell case, independently repeated from a fresh source snapshot. Every test interface propagates deliberate failures; server/mobile maintained-source type errors reject despite narrow vendor-declaration exceptions. Native tests live outside Router screens and use a test-directory root plus relative matching for nested Windows paths. Socket guards, child preload and browser routing deny unexpected egress. These are foundation contributions; feature, live, physical-device and recovery acceptance remain later obligations.

## P03-S01-T004 implementation note — 2026-10-25

AUTH-07 now has isolated primitive tests for canonical network/proxy boundaries, real PostgreSQL replica admission, per-scope/combined rolling caps, separate-process restart persistence, current/previous-key backfill and legacy merging, stale selection refusal, unavailable stores, redacted telemetry, unforgeable/expired tickets and equivalent real/decoy verification paths. Injection-only routes inspect common rejection envelopes and socket-derived identity; they are excluded from production composition. Local Argon2 samples are measurements rather than constant-network-time or server-capacity claims. These do not replace later actual auth route/account/session concurrency, real ingress or delivery checks. [Primary evidence](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md).
