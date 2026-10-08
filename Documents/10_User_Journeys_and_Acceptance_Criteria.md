# 10 — User Journeys and Acceptance Criteria

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed acceptance baseline; no scenarios executed |
| Audience | Product owner, implementation agents, reviewers, testers |
| Scope | Shared backend, web, supported native client, and operator workflows |
| Intended location | `Documents/10_User_Journeys_and_Acceptance_Criteria.md` |

## 1. Purpose and authority

This document turns the requirements into complete journeys with observable outcomes. It describes what users and operators must be able to accomplish, including failures, uncertain results, privacy boundaries, and recovery.

[02_Features_and_Requirements.md](02_Features_and_Requirements.md) owns requirement IDs and product obligations. This document owns journey IDs and expanded acceptance criteria. [08_UI_UX_Guidelines.md](08_UI_UX_Guidelines.md) and documents 23–24 own presentation/platform details. Documents 13–20 and 25–26 own domain, security, and executable contracts. Document 28 owns test execution; document 32 owns full traceability. Document 31 owns exact release inclusion and approved deferrals.

The architecture in [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md) and state boundaries in [07_State_Management_Architecture.md](07_State_Management_Architecture.md) apply throughout. The supplied Saar files provide structural examples only.

Criteria are required for an included capability. They do not claim working features, current provider availability, or completed implementation. Unsettled policies remain named blockers rather than guessed constants.

## 2. Actors, identifiers, and evidence rules

| Actor | Responsibility |
|---|---|
| Visitor | Use approved public authentication/recovery entry points |
| Account owner | Manage their private catalog, links, rules, destinations, and preferences |
| Second account | Establish privacy isolation in negative acceptance cases |
| Backend worker | Perform durable collection, evaluation, and delivery without an open client |
| Operator | Maintain integrations, workload, deployment, retention, and recovery |

`UJ-001` identifies a journey. `AC-001-01` identifies one acceptance criterion within that journey. IDs remain stable when wording is refined; do not reuse removed IDs for different behavior. Existing `AS-001`–`AS-015` from document 02 are preserved and mapped in Section 6.

Each criterion states **Given / When / Then**. The Given includes the relevant resolved contract. A criterion depending on an unresolved formula, expiry, retry count, or lifecycle policy cannot pass until that contract is frozen.

Separate evidence types:

- **Automated:** deterministic unit/integration/API/UI checks using synthetic data and fake external transports.
- **Manual/platform:** keyboard, assistive-technology, responsive, native-device, installation, and interaction checks on identified environments.
- **Live:** permitted real-store access and explicitly authorized real channel/account-message verification.
- **Operational:** controlled restart, load, migration, backup, and isolated restore checks.

Ordinary tests do not contact production stores/destinations, send real messages, or reset production data. A fixture pass does not satisfy a live gate. A browser pass does not demonstrate native-device behavior.

## 3. Common fixtures and policy prerequisites

All names, amounts, stores, and times below are synthetic fixtures. They are not live Nutrabay/Amazon prices or default production configuration.

| Fixture | Purpose |
|---|---|
| Owner A and Owner B | Independent accounts with distinct private data |
| Product P | Whey protein, chocolate, 1 kg, one unit, with specified brand |
| Matched sources A/B | Equivalent variants, currency/context, and availability under the matching contract |
| Mismatched source C | Same-looking product but 2 kg, another flavor, or another pack |
| Target T | INR 1,800 = 180000 minor units under the money contract |
| Boundary observations | INR 1,799 / 1,800 / 1,801, all otherwise eligible |
| Fee example | A lists INR 1,750 with unknown shipping; B lists INR 1,700 plus INR 100 known shipping |
| History H | Attributable observations with explicit timestamps, gaps, exclusions, and independently calculated expected summaries |
| Verified destination D | Fake verified destination for automated tests; authorized real destination only for live procedures |
| Controlled clock | Exercises expiry, freshness, quiet hours, cooldown, and lease boundaries without arbitrary sleeps |

Document 28 defines exact fixture records and expected outputs. Different collection contexts must not be falsely treated as equivalent. Historical examples require document 17's formula, not a test expectation copied from the implementation.

Resolve relevant gates from document 02: Q-001 stores; Q-002 auth; Q-003 scheduling/freshness; Q-004 clients/distribution; Q-005 costs/capacity; Q-006 matching/prices/history; Q-007 alerts/delivery; Q-008 retention; Q-009 performance/conflict/recovery; Q-010 release scope. The journeys below do not override those decisions.

## 4. Account and private-workspace journeys

### UJ-001 — Register and verify an account

**Goal:** Establish one account and prove control of the email under the approved registration policy. **Requirements:** FR-AUTH-001, FR-AUTH-002. **Contracts:** 19, 20, 25, 26; Q-002.

| ID | Given / When / Then |
|---|---|
| AC-001-01 | Given allowed registration and valid input, when signup completes, then one account is created and private access follows the specified verification gate. |
| AC-001-02 | Given invalid input or concurrent duplicate identity requests, when submitted, then validation/uniqueness is enforced without duplicate accounts or sensitive disclosure. |
| AC-001-03 | Given an issued challenge, when valid proof is submitted, then only the intended account/purpose is verified; expired, wrong, reused, and superseded proofs follow the frozen failure/attempt policy. |
| AC-001-04 | Given resend or delivery failure, when the user retries, then limits and safe feedback apply; live acceptance requires actual receipt through the validated no-additional-cost mail path. |

### UJ-002 — Sign in, renew, and sign out

**Goal:** Use a verified identity safely on either supported client. **Requirements:** FR-AUTH-003, FR-AUTH-005, NFR-004. **Contracts:** 07, 19, 20, 23, 24, 26.

| ID | Given / When / Then |
|---|---|
| AC-002-01 | Given correct verified credentials, when login succeeds, then the proper web/native transport establishes the intended account; invalid credentials fail without leaking secrets. |
| AC-002-02 | Given expiring credentials and concurrent reads, when renewal occurs, then the frozen rotation/replay/race policy applies without independent hook retry loops or unauthorized access. |
| AC-002-03 | Given an active session, when logout succeeds, then that session cannot access private APIs and private caches/drafts are cleared; a late response cannot restore them. |
| AC-002-04 | Given native bootstrap or logout cannot reach the API, when the flow runs, then unavailable verification and local logout are reported accurately without falsely claiming remote revocation. |

### UJ-003 — Recover access or change a password

**Goal:** Restore authorized access without exposing account existence or reusing proof. **Requirements:** FR-AUTH-004. **Contracts:** 19, 20, 26; Q-002.

| ID | Given / When / Then |
|---|---|
| AC-003-01 | Given existing and absent email addresses, when public recovery is requested, then responses follow the enumeration-safe policy and durable abuse limits. |
| AC-003-02 | Given valid purpose-bound recovery proof, when a permitted password is submitted, then it changes once and affected sessions follow the frozen invalidation policy. |
| AC-003-03 | Given wrong, expired, reused, or wrong-purpose proof, when reset is attempted, then no password changes and attempt/resend ceilings apply. |
| AC-003-04 | Given an authenticated password change, when required reauthentication is absent, then the action is gated; supported password-manager/paste workflows remain usable. |

### UJ-004 — Maintain a private workspace

**Goal:** Prevent another account from seeing or acting on private data. **Requirements:** FR-AUTH-006, BR-006, NFR-002, NFR-004. **Contracts:** 05–07, 20, 25, 26.

| ID | Given / When / Then |
|---|---|
| AC-004-01 | Given A/B data, when B changes IDs in reads, lists, nested links, history, aggregates, rules, destinations, or async status requests, then A's private resources remain concealed and inaccessible. |
| AC-004-02 | Given a tampered mutation or worker payload, when ownership is evaluated, then trusted current state controls authorization and no cross-owner effect occurs. |
| AC-004-03 | Given A's reads/mutations/renewal are in flight, when A logs out and B signs in, then no A result, callback, toast, draft, credential, or navigation enters B's scope. Repeat for logout/relogin as A. |
| AC-004-04 | Given shared source observations, when either owner reads their own catalog, then observations are reachable only through authorized associations and no other owner's subscriptions/destinations are exposed. |

### UJ-005 — Request account deletion

**Goal:** End private access and effects while respecting shared-data and backup policy. **Requirements:** FR-AUTH-007, BR-009, NFR-004. **Contracts:** 18–20, 25, 26, 30; Q-008.

| ID | Given / When / Then |
|---|---|
| AC-005-01 | Given an authenticated owner, when the defined confirmation/reauthentication flow approves deletion, then access is revoked and new alert dispatch is suppressed under the current-state boundary. |
| AC-005-02 | Given queued jobs and private records, when cleanup runs/retries, then the approved lifecycle and retention policy removes or suppresses intended private state without duplicate unsafe effects. |
| AC-005-03 | Given B still needs a shared source, when A is deleted, then B's valid history/collection remains usable and A's private data remains inaccessible. |
| AC-005-04 | Given an older backup is restored, when recovery reconciliation occurs, then applicable deletion/revocation instructions are honored before external delivery resumes; backup-retention limits are stated honestly. |

## 5. Catalog, price, notification, and operation journeys

### UJ-006 — Save a product and identify possible duplicates

**Requirements:** FR-CAT-001, FR-CAT-007. **Contracts:** 13, 23–26.

| ID | Given / When / Then |
|---|---|
| AC-006-01 | Given valid name/variant details, when the item is saved, then it persists for its owner and appears after either client reopens/revalidates. |
| AC-006-02 | Given no links, when the item is saved, then it remains a valid catalog item shown as not tracking, with no invented price. |
| AC-006-03 | Given missing required identity fields or an uncertain write result, when submitted, then safe drafts and typed feedback remain; idempotent retry/reconciliation does not silently duplicate creation. |
| AC-006-04 | Given a possible duplicate item or repeated same-link attachment, when saving, then the documented duplicate policy is visible and enforced without automatic merging of distinct variants. |

### UJ-007 — Organize and find products

**Requirements:** FR-CAT-003, FR-CAT-004. **Contracts:** 08, 23–26.

| ID | Given / When / Then |
|---|---|
| AC-007-01 | Given owned categories/items, when creating, renaming, assigning, or removing a category, then the defined constraints apply and removal leaves items uncategorized. |
| AC-007-02 | Given a populated catalog, when supported search/category/status/sort filters combine, then results and stable pagination match the documented fields/order and contain only owned records. |
| AC-007-03 | Given no catalog or no filter matches, when the view loads, then those states are distinguishable and filters are clearable. |

### UJ-008 — Edit product identity safely

**Requirements:** FR-CAT-002, FR-LINK-004, FR-CLIENT-003. **Contracts:** 07, 13, 16–18, 25, 26.

| ID | Given / When / Then |
|---|---|
| AC-008-01 | Given a collected product, when its display name changes, then source observations retain their original facts/provenance. |
| AC-008-02 | Given confirmed matching links, when size/flavor/pack or another material attribute changes, then obsolete matching decisions are invalidated and cannot rank or trigger alerts. |
| AC-008-03 | Given a dirty form and a newer backend revision, when background data arrives or the draft is submitted, then dirty values remain intact and conflict is resolved deliberately. |

### UJ-009 — Attach store links and inspect support

**Requirements:** FR-LINK-001, FR-LINK-002, FR-LINK-003, FR-LINK-005, NFR-003. **Contracts:** 12–14, 20, 23–26; Q-001.

| ID | Given / When / Then |
|---|---|
| AC-009-01 | Given multiple supplied links including one invalid link, when attaching them, then the approved partial-success contract preserves successful attachments/product state and identifies the failed attachment. |
| AC-009-02 | Given permitted normalization, when a link is processed, then variant-selecting parameters remain intact, source metadata is attributable, and unknown metadata stays unknown. |
| AC-009-03 | Given an unsupported/unvalidated store, when its link is saved where allowed, then the UI shows unsupported status and no automated work or invented observation is created. |
| AC-009-04 | Given unsafe schemes, private destinations, short-link redirects, DNS changes, or equivalent image paths, when server fetching is considered, then prohibited access is prevented under the safe-transport contract. |

### UJ-010 — Review equivalent and mismatched variants

**Requirements:** FR-LINK-004, BR-001, FR-ALERT-003. **Contracts:** 13, 16–18.

| ID | Given / When / Then |
|---|---|
| AC-010-01 | Given Product P and source C, when matching runs, then differing brand/size/flavor/pack details are shown and C is excluded from qualified comparison/alerts. |
| AC-010-02 | Given uncertain evidence, when the listing is reviewed, then only the documented review authority and required evidence can establish eligibility; a blind confirmation cannot bypass identity policy. |
| AC-010-03 | Given source identity drift while collection/resolution runs, when results complete, then revision checks prevent attaching/relabeling facts to the changed product identity. |

### UJ-011 — Replace or detach a listing

**Requirements:** FR-LINK-006, BR-009. **Contracts:** 13, 18, 20, 25.

| ID | Given / When / Then |
|---|---|
| AC-011-01 | Given an owned association, when detached, then future owner-specific effects for it are suppressed and its private/history visibility follows the documented retention policy. |
| AC-011-02 | Given a replacement with a different variant, when saved, then it has distinct identity/history meaning and earlier facts are not relabeled as the replacement. |
| AC-011-03 | Given another owner's shared demand, when A detaches, then B's valid collection/history is preserved. |

### UJ-012 — Schedule collection with clients closed

**Requirements:** FR-COLLECT-001, FR-COLLECT-002, FR-COLLECT-003, FR-COLLECT-004, FR-COLLECT-008, BR-007. **Contracts:** 11, 12, 14, 15, 30; Q-001/Q-003/Q-005.

| ID | Given / When / Then |
|---|---|
| AC-012-01 | Given a validated enabled adapter, when selecting an interval, then only supported choices are accepted; requested 30-minute/hour options are not offered without validation. |
| AC-012-02 | Given due work with both clients closed, when the coordinator runs and restarts, then durable admission resumes under missed-slot/concurrency policy without uncontrolled duplicate runs. |
| AC-012-03 | Given equivalent A/B demand, when the same occurrence is admitted concurrently, then shared work is deduplicated; materially different contexts remain separate. |
| AC-012-04 | Given queue saturation, expired claims, or a superseded worker, when processing recovers, then bounds and fencing hold, exhausted/backlogged work is visible, and active subscriptions are not silently dropped. |

### UJ-013 — Understand failed checks and observation freshness

**Requirements:** FR-COLLECT-005, FR-COLLECT-006, FR-COLLECT-007, BR-005, BR-010, NFR-007. **Contracts:** 14–16, 23–24, 30.

| ID | Given / When / Then |
|---|---|
| AC-013-01 | Given a prior valid observation, when timeout/parsing failure occurs, then no zero-price fact appears, its timestamp stays unchanged, and the attempt failure is visible. |
| AC-013-02 | Given explicit stock unavailability, when validated, then it is distinguishable from a network failure and earlier amount is not shown as a fresh purchasable price. |
| AC-013-03 | Given run retries or late completion, when results finalize, then one accepted observation per run and correct current ordering hold; a later distinct run may record the same amount. |
| AC-013-04 | Given repeated blocking or malformed content, when recovery policy applies, then bounded backoff/suspension occurs without access bypass or paid fallback; next-check timing is labeled estimated. |

### UJ-014 — Compare prices and open a store

**Requirements:** FR-PRICE-001, FR-PRICE-002, FR-PRICE-003, FR-PRICE-004, FR-PRICE-005, FR-PRICE-006; BR-001–BR-004. **Contracts:** 13, 16, 17, 23–26; Q-006.

| ID | Given / When / Then |
|---|---|
| AC-014-01 | Given matched eligible A/B observations, when comparing, then the lowest amount/ties follow the documented price basis and source/time/currency/context remain visible. |
| AC-014-02 | Given stale, mismatched, unavailable, unsupported, incompatible-currency/context entries, when ranking, then they are excluded with reasons; zero eligible entries produces an explicit no-comparable-price state. |
| AC-014-03 | Given the fee example or membership/bank/coupon conditions, when displaying results, then unknown charges/eligibility remain unknown and A is not declared the cheapest final checkout total. |
| AC-014-04 | Given different packs or large exact minor-unit values, when comparing/formatting, then units remain distinct and money stays precise; no unsupported unit-price/currency conversion occurs. |
| AC-014-05 | Given the same backend representation, when viewed on web/native or opened externally, then conclusions match and the original intended store URL contains no tracker credential; checkout remains external. |

### UJ-015 — Inspect history and buying signals

**Requirements:** FR-HIST-001, FR-HIST-002, FR-HIST-003, FR-HIST-004, FR-HIST-005, FR-HIST-006. **Contracts:** 16, 17, 23–26; Q-006/Q-008.

| ID | Given / When / Then |
|---|---|
| AC-015-01 | Given History H, when selecting a supported period/listing scope, then only attributable data is represented, with actual range/currency/series and aggregation meaning. |
| AC-015-02 | Given outages or limited coverage, when charting, then gaps and insufficient evidence remain visible and no pre-tracking history is invented. |
| AC-015-03 | Given sufficient valid evidence, when summaries/signals run, then independent expected outputs match the frozen formula/weighting and identify inputs/period/version. |
| AC-015-04 | Given insufficient historical eligibility, when calculating, then available observations remain viewable but the below-usual signal is explicitly unavailable. |
| AC-015-05 | Given correction or retention aggregation, when recomputing, then invalid facts are excluded traceably and limited-period/replay claims do not silently become all-time/exact claims. |

### UJ-016 — Create and evaluate a target-price rule

**Requirements:** FR-ALERT-001, FR-ALERT-003, FR-ALERT-004. **Contracts:** 16–18, 25, 26; Q-007.

| ID | Given / When / Then |
|---|---|
| AC-016-01 | Given an owned item/scope and target T, when creating/editing/removing a rule, then amount, currency, price basis, destinations, lifecycle, and revision follow the contract; invalid ownership/currency fails. |
| AC-016-02 | Given eligible boundary observations, when evaluating, then 1,799 and 1,800 satisfy the condition and 1,801 does not; episode policy separately determines event creation. |
| AC-016-03 | Given stale/mismatched/failed/unavailable or ineligible conditional data, when evaluating, then no qualifying event is produced and the reason is explainable. |
| AC-016-04 | Given duplicate/out-of-order jobs and competing qualifying listings, when processing, then the defined logical episode is not duplicated and event evidence identifies the current rule/version. |
| AC-016-05 | Given initial enablement, crossing, above-threshold recovery, cooldown, edit, or resume, when the transition occurs, then document 18's independent boundary examples determine the exact outcome. |

### UJ-017 — Configure a below-usual alert

**Requirements:** FR-ALERT-002, FR-HIST-004, FR-HIST-005. **Contracts:** 17, 18; Q-006/Q-007.

| ID | Given / When / Then |
|---|---|
| AC-017-01 | Given adequate historical evidence and an eligible current observation, when evaluating the configured rule, then the frozen comparison statistic produces the expected qualifying/nonqualifying result. |
| AC-017-02 | Given insufficient coverage, when the rule exists, then it waits with an actionable reason and sends no guessed bargain notification. |
| AC-017-03 | Given source frequency changes or historical corrections, when evaluating again, then the documented weighting/version policy preserves meaning rather than treating MRP or sample count as “usual.” |

### UJ-018 — Pause tracking/alerts and set quiet hours

**Requirements:** FR-CAT-005, FR-ALERT-005, FR-ALERT-006, FR-CLIENT-005. **Contracts:** 15, 18, 23–26.

| ID | Given / When / Then |
|---|---|
| AC-018-01 | Given current item/rule/global pause controls, when paused, then details/history remain and new unsent owner-specific dispatch follows the current-state boundary; shared demand for others can continue. |
| AC-018-02 | Given queued delivery, when pause commits before dispatch authorization, then it is suppressed; after authorization, the UI does not guarantee prevention of an already authorized call. |
| AC-018-03 | Given timezone/quiet hours crossing midnight and applicable daylight-saving changes, when boundaries are evaluated, then the frozen holding/dropping/expiry policy applies correctly. |
| AC-018-04 | Given quiet hours end or tracking resumes, when deferred work is reconsidered, then current eligibility/expiry is rechecked and the explicit resume policy controls new episodes. |

### UJ-019 — Link, test, and disconnect Telegram

**Requirements:** FR-NOTIFY-001, FR-NOTIFY-002. **Contracts:** 18, 20, 26; Q-007.

| ID | Given / When / Then |
|---|---|
| AC-019-01 | Given a purpose-bound linking challenge, when the required provider interaction proves control, then the correct owner's destination is verified once under the chat-ownership policy. |
| AC-019-02 | Given arbitrary chat input, duplicate updates, expired/reused challenge, or receiver restart, when linking runs, then unauthorized linkage fails and durable ingestion/consumption prevents duplicate transitions. |
| AC-019-03 | Given an eligible verified destination, when the user deliberately requests a test, then it is admitted within limits and its real outcome is visible; opening settings sends nothing. |
| AC-019-04 | Given disconnect/relink or an unreachable destination, when delivery is considered, then old revisions cannot silently route to a new chat and actionable status is shown. |

### UJ-020 — Receive and inspect personal alerts

**Requirements:** FR-NOTIFY-003, FR-NOTIFY-004, FR-NOTIFY-005, FR-NOTIFY-006, FR-ALERT-007. **Contracts:** 18, 20, 26, 30.

| ID | Given / When / Then |
|---|---|
| AC-020-01 | Given a qualifying personal event, when a message is composed, then product/variant, store, observed amount/currency/time, reason, conditions, and safe destination are included with escaping/length policy. |
| AC-020-02 | Given transient/permanent failures or provider timeout after submission, when attempts run, then bounded policy reuses the delivery identity and distinguishes failure, acceptance, and uncertainty without exactly-once/read claims. |
| AC-020-03 | Given rule disable, archive/delete, disconnect, account deletion, or expiry before authorization, when dispatch runs, then current state prevents inappropriate unsent messages and stale bargains are not presented as new. |
| AC-020-04 | Given an alert activity view, when the owner inspects it, then qualification evidence and each delivery outcome are distinct and other owners' details remain hidden. |
| AC-020-05 | Given notification outage, when catalog/history/collection are otherwise healthy, then those workflows remain usable and delivery failure/recovery is visible without erasing observations. |

### UJ-021 — Archive, restore, or remove a product

**Requirements:** FR-CAT-006, BR-009. **Contracts:** 18, 20, 23–26, 30.

| ID | Given / When / Then |
|---|---|
| AC-021-01 | Given an active item, when archived, then it leaves the default active view, remains accessible in the documented archived view, and suppresses alerts under the dispatch boundary. |
| AC-021-02 | Given an archived item, when restored, then product/history accessibility returns but alerts do not silently re-enable. |
| AC-021-03 | Given confirmed removal, when cleanup executes, then private visibility/history follows retention policy and another owner's shared facts remain intact. |

### UJ-022 — Use the dashboard and complete workflows on both clients

**Requirements:** FR-CLIENT-001, FR-CLIENT-002. **Contracts:** 08, 23–24, 26, 31.

| ID | Given / When / Then |
|---|---|
| AC-022-01 | Given the release's included workflows, when using either supported client, then account, catalog, detail/comparison/history, rules, and settings are reachable and functional. |
| AC-022-02 | Given catalog data and failures, when opening the dashboard, then owner-scoped summaries match their defined backend scope and link to actionable views. |
| AC-022-03 | Given an empty catalog or partial current data, when viewing summaries, then no sample production records, invented totals, or unsupported savings claims appear. |

### UJ-023 — Synchronize changes and recover from network loss

**Requirements:** FR-CLIENT-003, FR-CLIENT-004, FR-CLIENT-005. **Contracts:** 07, 23–26; Q-009.

| ID | Given / When / Then |
|---|---|
| AC-023-01 | Given a committed web change, when native performs the documented revalidation, then it shows the same catalog/rule/preference state; repeat in the other direction. |
| AC-023-02 | Given concurrent edits, when a stale revision is submitted, then no silent overwrite occurs and the safe draft survives explicit reconciliation. |
| AC-023-03 | Given lost connectivity, when reads/writes are attempted, then authorized cached reads retain actual freshness and failed/uncertain writes are not shown as saved or silently queued for later submission. |
| AC-023-04 | Given an API refetch of an old observation, when it succeeds, then only page/cache fetch age changes; price observation age remains unchanged. |

### UJ-024 — Complete accessible and responsive interactions

**Requirements:** FR-CLIENT-006, NFR-009. **Contracts:** 08, 21–24, 28; Q-004.

| ID | Given / When / Then |
|---|---|
| AC-024-01 | Given each included main workflow, when testing its loading/empty/success/validation/failure/degraded states, then readable feedback and a useful next action are available. |
| AC-024-02 | Given supported web environments, when navigating by keyboard/assistive technology and testing zoom, contrast, reflow, focus, dialogs, and charts, then document 08's complete-flow targets are met. |
| AC-024-03 | Given supported native devices, when using text scaling, screen readers, touch, keyboard, safe areas, foreground/background, and external navigation, then controls/content remain usable and polling respects visibility. |
| AC-024-04 | Given long names, large amounts, missing images, many categories, and dense histories, when rendering, then no essential identity, caveat, action, or data alternative is lost. |

### UJ-025 — Operate integrations and diagnose work safely

**Requirements:** FR-OPS-001, FR-OPS-002, FR-OPS-004, NFR-011, NFR-013. **Contracts:** 11–15, 18, 20, 27, 30.

| ID | Given / When / Then |
|---|---|
| AC-025-01 | Given restricted operator access, when a store is paused/disabled/re-enabled, then private catalogs persist, affected status is honest, and recovery obeys bounded missed-work policy. |
| AC-025-02 | Given collection/delivery failures, when inspecting operational records, then attempts/jobs/outcomes correlate through safe IDs without credentials, OTPs, destinations, or unnecessary private payloads. |
| AC-025-03 | Given approved retention/admission limits, when cleanup/backpressure executes, then required references and active subscriptions are preserved and terminal/deferred outcomes are visible. |
| AC-025-04 | Given an adapter change, when deterministic fixtures and permitted validation run, then failures remain isolated and live readiness is not inferred from fixture success alone. |

### UJ-026 — Deploy, restore, and qualify a release

**Requirements:** FR-OPS-003, NFR-001, NFR-005, NFR-008, NFR-010, NFR-012, NFR-014, NFR-015. **Contracts:** 11, 24–32; Q-004/Q-005/Q-009/Q-010.

| ID | Given / When / Then |
|---|---|
| AC-026-01 | Given reviewed release/migration plans, when deploying, then application/queue migrations have explicit ownership, environment isolation holds, and supported existing clients remain compatible. |
| AC-026-02 | Given a suitable backup and required keys, when restoring in isolation, then expected catalog/history and deletion/revocation state recover without live effects and measured objectives match approved targets. |
| AC-026-03 | Given controlled crashes around commit/enqueue/acknowledgement, when work restarts, then durable intent and business deduplication prevent lost work and duplicate logical observations/events. |
| AC-026-04 | Given the frozen workload/resource budget, when load is measured, then agreed API/client/collection/recovery targets and bounds are satisfied; undefined numeric targets cannot count as passed. |
| AC-026-05 | Given the dependency/distribution inventory, when qualifying the release, then no required new spending/trial-only service is introduced and the chosen native install/update path is actually demonstrated. |
| AC-026-06 | Given the release traceability map, when reporting completion, then every included obligation has appropriate evidence, explicit blockers/deferrals, and consistent phase/progress records. |

## 6. Mapping the original acceptance scenarios

| Existing scenario | Expanded journey coverage |
|---|---|
| AS-001 — Private catalog | UJ-004, UJ-006 |
| AS-002 — Exact variant | UJ-008, UJ-010, UJ-014, UJ-016 |
| AS-003 — Unknown shipping | UJ-014 |
| AS-004 — Threshold boundary | UJ-016 |
| AS-005 — Retry and repeat | UJ-016, UJ-020, UJ-026 |
| AS-006 — Failed refresh | UJ-013, UJ-023 |
| AS-007 — Quiet hours/cancellation | UJ-018, UJ-020 |
| AS-008 — Insufficient history | UJ-015, UJ-017 |
| AS-009 — Shared listing | UJ-004, UJ-011, UJ-012, UJ-021 |
| AS-010 — URL security | UJ-009 |
| AS-011 — Closed clients/restart | UJ-012, UJ-026 |
| AS-012 — Cross-client change | UJ-008, UJ-023 |
| AS-013 — Unsupported integration | UJ-009, UJ-025 |
| AS-014 — Live capability | UJ-012, UJ-014, UJ-019, UJ-020; live gate in Section 7 |
| AS-015 — Recovery | UJ-005, UJ-026 |

This is a journey-level mapping. Document 32 adds individual requirement-to-task/test/evidence links and the remaining non-functional security/precision/freshness checks. No requirement is retired by grouping it into a journey.

## 7. Live acceptance and release boundaries

Full cross-store acceptance requires at least two independently validated integrations for equivalent product variants. A one-store milestone may pass its own collection criteria but cannot complete the cross-store comparison claim. Amazon, Flipkart, Myntra, and Nutrabay remain candidates until their gates pass.

For AS-014, use an authorized controlled live product/destination and record source URLs/context, observed time, access method, identity evidence, actual extracted values, comparison basis, rule configuration/version, event/delivery IDs, provider result, and confirmed receipt. Redact destination secrets and personal details. Never fabricate a qualifying live price merely to make a message arrive.

If natural live price conditions do not qualify, fixture evaluation can verify the formula and a deliberate live test can verify the channel separately. Report that separation; it does not demonstrate a naturally qualifying live collection-to-notification event. Any combined controlled live procedure must be explicitly documented and honestly attributed.

Live email receipt validates the account-message route; it does not validate email price alerts. Telegram test receipt validates one delivery path; it does not prove every rule episode/retry boundary. Installed native acceptance requires the specified real platform/build/update evidence; a shared codebase or simulator alone is insufficient for device claims.

No scenario authorizes paid fallback, access-control bypass, real-message testing without authorization, or destructive production testing. Externally blocked live criteria remain blocked until resolved or explicitly deferred in the release scope.

## 8. Acceptance recording and agent rules

For each executed criterion, record: AC ID, requirement IDs, task ID, specification versions, environment/build, fixture or live input provenance, procedure/command, expected and actual outcome, evidence path, timestamp, limitations, and result.

Use these acceptance results:

| Result | Meaning |
|---|---|
| NOT RUN | No adequate execution evidence yet |
| PASS | All applicable expectations satisfied with the required evidence type |
| FAIL | Executed outcome violates an expectation |
| BLOCKED | Named prerequisite prevents execution or reliable assessment |
| DEFERRED | Explicit release-scope decision excludes the criterion for that release; not a pass |

All criteria in this newly authored document start **NOT RUN**. Gate dependencies are identified but their actual resolution must be inspected before execution. Do not create a percentage from scenario counts without a defined denominator and release scope. Acceptance results and implementation task statuses are distinct records.

Agents must read the journey's authoritative contracts before coding or testing. When exact values/policies are absent, record the blocker and continue independent authorized tasks. Do not invent expiry/formula constants, weaken a criterion to match the code, or mark mocked integration evidence as live completion.

Store evidence under `Documents/Implementation/Evidence/` using the assigned phase/task identifiers. Update the owning phase, `PROGRESS.md`, handoff, decision/blocker records, and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md) according to the project protocol once those implementation documents exist. Only this requested document is authored here.

Release acceptance requires included requirements, implementation, platform/live/operational evidence, and progress records to agree. Optional discovery, phone/Google login, WhatsApp/SMS/push, history imports, purchase reminders, and offline writes require their own approved journeys before inclusion.
