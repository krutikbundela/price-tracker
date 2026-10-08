# 02 — Features and Requirements

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed requirements baseline for specification and implementation planning |
| Intended location | `Documents/02_Features_and_Requirements.md` |
| Audience | Product owner, implementation agents, reviewers, and testers |
| Inputs | [Project overview](01_Project_Overview.md), [AGENTS.md](../AGENTS.md), and the user's stated requirements |
| Release authority | [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md) |
| Traceability authority | [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md) |

## 1. Purpose and interpretation

This document defines observable product behavior and acceptance criteria for a private catalog that tracks selected products across supported stores. React web and React Native mobile clients use one shared backend. Node.js is preferred; final technologies belong in document 03.

The requirements below elaborate the user's goals into a proposed engineering baseline. They describe what must be true when a capability is delivered, not what is already implemented. Material scope changes must be recorded and reconciled with document 31. The attached Saar documents provide structural examples only.

### Requirement conventions

- `FR-<module>-<number>` identifies a functional requirement.
- `NFR-<number>` identifies a quality or operational requirement.
- `BR-<number>` identifies a cross-cutting business rule.
- `OPT-<number>` identifies a deferred or conditional capability.
- `Q-<number>` identifies an unresolved decision that blocks particular implementation or acceptance work.
- **Must** describes required behavior for an included capability. **Proposed** identifies a planning choice that has not been independently confirmed by the owner.

Functional requirements in Sections 5–13 form the proposed core product. Provider-dependent requirements remain required outcomes, but their live acceptance is gated by feasibility. A failed dependency does not automatically remove the requirement or turn mock behavior into completion.

Exact field names, database enums, request schemas, visual values, formulas, numeric limits, and timeout values belong in their designated specifications. Terms used here describe behavior and are not automatically persistence or API enums.

## 2. Objectives, actors, and boundaries

| Objective from document 01 | Requirements primarily supporting it |
|---|---|
| O01 — Personal catalog | FR-CAT, FR-LINK |
| O02 — Useful comparison | FR-LINK, FR-PRICE, BR-001–BR-005 |
| O03 — Recorded history | FR-HIST |
| O04 — Relevant alerts | FR-ALERT, FR-NOTIFY |
| O05 — Shared experience | FR-AUTH, FR-CLIENT |
| O06 — Budget compliance | FR-COLLECT, FR-OPS, NFR-001, OPT requirements |
| O07 — Maintainable delivery | NFR-011–NFR-015, Section 17 |

| Actor | Allowed responsibility |
|---|---|
| Account owner | Manage their own catalog, store associations, rules, destinations, and preferences. |
| Backend worker | Perform authorized collection, evaluation, and delivery under server-controlled ownership and configuration. |
| Operator | Maintain integrations, configuration, jobs, logs, deployment, and recovery through restricted operational access. |
| Unauthenticated visitor | Access public entry points and permitted registration/recovery flows; no private catalog data. |

A second account must remain isolated even if the first deployment is used by one person. An operator role does not require a public administration dashboard. Shopping checkout and payment remain on the retailer's platform.

## 3. Scope and feasibility gates

| Area | Baseline | Gate or boundary |
|---|---|---|
| Web | React catalog, comparison, history, rules, and settings | Browser support is defined in document 23. |
| Native app | React Native client using the same account and API | Operating systems and distribution route must pass Q-004. |
| Authentication | Email/password and verification/OTP workflow | OTP purpose and viable delivery must pass Q-002. |
| Input | User enters product details and store links | Automatic product discovery is OPT-001. |
| Collection | Backend checks supported listings | Each store passes Q-001; 30-minute/hourly options depend on Q-003. |
| Comparison | Matching listings from multiple validated stores | Full cross-store acceptance requires at least two live validated integrations. |
| History | Valid observations collected by this system | Earlier history is not promised. Import is OPT-007. |
| Alerts | Personal target-price and below-usual rules | Formula and delivery policies must be settled in Q-006 and Q-007. |
| External delivery | Telegram is the first channel to validate | Live linking and delivery must pass Q-007. Other channels are optional. |
| Budget | Existing server and domain, no required additional spending | Costs and capacity must pass Q-005. |

A one-store implementation may be a useful milestone but must not be represented as a completed cross-store product. A web milestone does not complete the native-client requirements. Unsupported sources remain visibly unsupported.

## 4. Shared business rules

| ID | Rule |
|---|---|
| BR-001 | Compare only listings that meet documented variant, quantity, currency, price-context, availability, and freshness rules. Store names alone do not establish equivalence. |
| BR-002 | Separate listed price, delivery fees, unconditional adjustments, and eligibility-dependent offers. An unknown component remains unknown. |
| BR-003 | Qualify the lowest price as the lowest comparable observation among the user's eligible tracked listings. Show ties without implying a uniquely cheapest store. |
| BR-004 | A historical low or below-usual signal must name its observation period and basis. It must not imply complete market history or predict a guaranteed future price. |
| BR-005 | Store each valid observation with provenance and time. Missing prices and failed requests must never become zero-price observations. |
| BR-006 | Account ownership is server-enforced. Public listing data may be shared internally only across equivalent contexts; private subscriptions, thresholds, and destinations remain isolated. |
| BR-007 | Collection and alert evaluation run without an active client. Pausing one user's tracking must not cancel another user's valid subscription to shared observations. |
| BR-008 | Alert generation follows the current enabled rule and valid price evidence. Delivery dispatch rechecks cancellation, ownership, destination, and expiry conditions defined in document 18. |
| BR-009 | Removing a user's association must not erase another user's history or a shared listing still needed by others. Retention and deletion follow documents 20 and 25. |
| BR-010 | Use validated permitted access methods. A blocked integration must degrade visibly; bypassing access controls or introducing paid fallback is not an acceptable recovery strategy. |
| BR-011 | Test data and manual/imported observations, if enabled, must retain clear source labels. They must not masquerade as automated live-store observations. |
| BR-012 | The application informs purchases; it does not place orders, handle payments, or promise savings. |

## 5. Accounts and access

**Owners:** documents 19, 20, 25, and 26. **Gate:** Q-002. Email verification and password-recovery codes are the proposed initial OTP uses; an OTP on every login is not assumed.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-AUTH-001 | A user must be able to register with email and password under the chosen registration policy. | Valid registration creates one account; invalid inputs are rejected; repeated or concurrent requests do not create duplicate identities. Private features remain restricted according to verification policy. |
| FR-AUTH-002 | The system must verify email using the specified challenge flow. | A valid, unexpired challenge verifies only its intended account and purpose. Invalid, expired, reused, or superseded challenges fail according to document 19; resend and attempt limits are enforced. |
| FR-AUTH-003 | A verified user must be able to sign in and sign out on supported clients. | Correct credentials establish the proper browser/native session; invalid credentials fail safely. Logout invalidates the relevant session, and protected requests using it are rejected. |
| FR-AUTH-004 | A user must be able to recover access and change a password securely. | Recovery does not disclose account existence through its public response; a valid recovery proof is required. Challenge reuse fails and affected sessions follow the documented invalidation policy. |
| FR-AUTH-005 | Sessions must expire and renew according to a shared server policy. | Expired or revoked credentials cannot read private data; renewal behavior is tested separately for web and native clients; failed renewal returns the user to an appropriate sign-in state. |
| FR-AUTH-006 | Users must access only their own private resources. | A second account cannot read, change, delete, or subscribe to the first account's private records by changing identifiers, including in list queries, charts, jobs, and notification destinations. |
| FR-AUTH-007 | Users must be able to request account deletion through an authenticated flow. | The configured confirmation process stops their alerts, revokes access, and processes private data under the documented deletion/retention policy. Shared public data needed by other users is not incorrectly removed. |

## 6. Personal catalog and categories

**Owners:** documents 10, 13, 23–26. Catalog membership means the product is saved; an additional independent bookmark system is not required.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-CAT-001 | Users must create a catalog item with a name and the applicable identifying variant details. | A valid item persists for its owner and is visible after reopening either client. Missing required identity details produce actionable validation. An item without links is allowed but shown as not tracking. |
| FR-CAT-002 | Users must edit an item's personal details without corrupting collected evidence. | Display-name changes do not rewrite source observations. Changes to matching attributes trigger listing revalidation and prevent comparison or alerts based on an outdated match. |
| FR-CAT-003 | Users must create, rename, and remove private categories and assign products. | Category names and relationships follow the schema. Removing a category leaves its products accessible as uncategorized; it does not delete them or change another user's categories. |
| FR-CAT-004 | Users must browse, search, filter, and sort their catalog. | Search includes documented product fields; category and tracking-status filters work together; stable sorting/pagination does not mix accounts. No-match and empty-catalog states are distinct. |
| FR-CAT-005 | Users must pause and resume tracking for a catalog item. | Paused items retain their details and history but produce no new owner-specific alert dispatches. Resume uses the documented current-rule evaluation policy; shared collection may continue for other users. |
| FR-CAT-006 | Users must archive, restore, or remove a saved item with explicit consequences. | Archiving removes the item from the default active view and suppresses alerts. Restore does not silently resume alerts. Removal requires confirmation and follows BR-009 and retention policy. |
| FR-CAT-007 | The system must make potentially duplicate catalog entries visible. | A duplicate candidate is presented without automatically merging distinct variants or deleting user data. The same store link is not silently attached twice to the same item. |

## 7. Store links and matching

**Owners:** documents 12–14, 20, 25, and 26. Amazon, Flipkart, Myntra, and Nutrabay are candidates, not validated integrations in this document.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-LINK-001 | Users must attach multiple store URLs to one catalog item. | Each attachment has an owner-scoped association, store identification, and visible status. One invalid link does not discard other successfully added links or the catalog item. |
| FR-LINK-002 | URLs must be validated and normalized without changing product identity. | Unsafe schemes/destinations are rejected. Approved normalization removes only known irrelevant parts; variant-selecting parameters are preserved. Short links and redirects follow a validated policy before any fetch. |
| FR-LINK-003 | A supported adapter must return only metadata it can establish. | Available title, variant, image reference, and store identity are attributed to the source. Missing metadata is shown as unknown or requires user review; metadata alone does not prove a current price. |
| FR-LINK-004 | The system must determine whether a listing matches the catalog item. | Different size, flavor, pack count, brand, or other relevant attributes exclude automatic equivalence. Uncertain matches require review and remain excluded from qualified ranking and alerts until resolved. |
| FR-LINK-005 | Users must see the support and collection state of every attached link. | Unsupported, pending review, paused, blocked, failed, and successfully observed listings have meaningful explanations. Saving an unsupported link as a bookmark must not schedule unsupported collection. |
| FR-LINK-006 | Users must be able to detach or replace a listing association. | Detaching suppresses future alerts for that association. Replacing with a different variant starts a distinct history association; it does not relabel earlier observations as the new product. |

## 8. Collection and scheduling

**Owners:** documents 11, 12, 14–16, and 30. **Gates:** Q-001, Q-003, Q-005.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-COLLECT-001 | Only validated, enabled adapters may perform automated collection. | Each enabled store has recorded access conditions and live validation evidence. Unsupported or disabled adapters are not used even if a client requests them directly. |
| FR-COLLECT-002 | Users must choose from the checking intervals supported for their listing. | The interface offers only valid options. The requested 30-minute and hourly intervals are available only where validated. Unsupported choices are rejected with a reason, not silently treated as exact promises. |
| FR-COLLECT-003 | Due collection must run independently of client activity. | With clients closed, the scheduler performs due work and records results. A restart retains or reconstructs due work without losing subscriptions or duplicating uncontrolled jobs. |
| FR-COLLECT-004 | Equivalent shared work must be deduplicated within the defined context. | Concurrent demand for the same listing/context does not create parallel uncontrolled fetches. Different location, variant, currency, or other material contexts are not merged into one observation. |
| FR-COLLECT-005 | Successful observations and failed attempts must be recorded separately. | Parse/network failure leaves the last valid observation unchanged and records a failed attempt. An explicit out-of-stock response is distinguishable from a timeout; retrying an attempt does not duplicate its observation. |
| FR-COLLECT-006 | Failed collection must use bounded recovery behavior. | Store limits, timeouts, backoff, retry ceilings, and suspension policy are enforced. Repeated blocking or malformed responses do not cause an infinite retry loop or access-control bypass. |
| FR-COLLECT-007 | Users must see when a listing was last successfully observed and its latest attempt outcome. | A failed recent check cannot make an old observation look fresh. Next-check information, if shown, is labeled as scheduled/estimated and changes when tracking is paused or delayed. |
| FR-COLLECT-008 | Collection must respect available capacity and durable job ownership. | Worker concurrency and queue bounds follow approved limits. Worker crashes recover safely; queue delay and exhausted retries remain observable instead of silently dropping work. |

## 9. Price display and comparison

**Owners:** documents 13, 16, 17, 23–26. **Gate:** Q-006.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-PRICE-001 | Every displayed current observation must show its price basis and freshness. | Users can identify source, currency, observation time, variant, and availability. Conditional offers and unknown fees are labeled; no observation is displayed as guaranteed checkout cost. |
| FR-PRICE-002 | The system must rank only eligible comparable listings. | Mismatched, stale, unavailable, unsupported, or incompatible-context observations are excluded with reasons. If none qualify, the view states that no comparable current price is available. |
| FR-PRICE-003 | Conditional and unconditional prices must remain distinguishable. | A bank/coupon/membership price is not silently ranked as available to everyone. Unknown eligibility cannot satisfy an unconditional target-price rule. |
| FR-PRICE-004 | Money and units must be handled consistently across the backend and clients. | Fixtures verify exact monetary calculations and currency matching. A lower pack price does not imply a lower unit price; different packs remain distinct unless an explicit comparison mode is later specified. |
| FR-PRICE-005 | Users must open the original store listing from its comparison entry. | The destination corresponds to the intended listing, is handled as an external link, and exposes no private authentication token. The tracker does not perform checkout. |
| FR-PRICE-006 | Comparison must be consistent across web and mobile. | For the same backend data and preferences, both clients show the same eligible listings, calculated values, and exclusions; display formatting may differ by platform. |

## 10. History and buying signals

**Owners:** documents 16, 17, 23–26. **Gate:** Q-006. A historical baseline means a documented statistic over eligible observations, not the store's advertised MRP.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-HIST-001 | Users must view recorded price history by product and listing over a selected period. | The chart identifies its series and currency and draws only from attributable records within the selected range. It does not invent observations before collection began. |
| FR-HIST-002 | History must make missing or unsuitable data visible. | No observations, limited coverage, and collection gaps are distinguishable. A chart must not imply uninterrupted fresh observations through outages; aggregation and interpolation conventions are disclosed. |
| FR-HIST-003 | Users must see the historical summary defined for the selected scope. | Minimum, maximum, and any baseline statistic match deterministic examples in document 17. The displayed period and listing/comparison basis are explicit. |
| FR-HIST-004 | The system must explain whether a valid current price is below the historical baseline. | Adequate data produces the documented signal and reason; insufficient history produces an explicit unavailable/insufficient-data result rather than a guessed recommendation. |
| FR-HIST-005 | Buying signals must be reproducible and bounded by their evidence. | The system can identify the inputs, comparison period, and calculation version. A baseline uses the prescribed time weighting/aggregation so more frequent checks do not accidentally redefine “usual.” |
| FR-HIST-006 | Historical corrections and retention must preserve meaning. | Invalidated observations are excluded from calculations with traceable correction handling. Retention or aggregation changes do not silently turn a limited-period low into an all-time claim. |

## 11. Personal alert rules

**Owners:** documents 17, 18, 25, and 26. **Gates:** Q-006, Q-007.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-ALERT-001 | Users must create, edit, disable, and remove a target-price rule for a saved product. | The rule stores the amount, currency, intended price basis, and applicable listing scope. A qualifying value at or below the target satisfies the price condition; invalid amounts or incompatible currencies are rejected. |
| FR-ALERT-002 | Users must configure an alert for a below-usual price when sufficient history exists. | Evaluation uses document 17's formula and data requirements. Missing historical eligibility does not trigger a notification; the user can see why the rule is waiting. |
| FR-ALERT-003 | Only eligible observations may satisfy an alert. | Stale, mismatched, failed, unavailable, or ineligible conditional prices cannot trigger the rule. Each alert identifies the observation and rule version used in evaluation. |
| FR-ALERT-004 | Repeated matching observations must follow an explicit alert-episode policy. | Duplicate events and retries do not create new logical alerts. Initial enablement, threshold crossing, recovery above threshold, cooldown, rule edits, and resume behavior have specified boundary tests. |
| FR-ALERT-005 | Users must control product alerts and a global pause without deleting catalog data. | The current pause/enable state is checked before dispatch. Alerts canceled before dispatch are suppressed; notifications already handed to an external provider are not represented as retractable. |
| FR-ALERT-006 | Users must configure quiet hours using their timezone. | Windows crossing midnight work correctly. Holding versus dropping alerts, daylight-saving handling, and revalidation when quiet hours end follow document 18 and are tested. |
| FR-ALERT-007 | Users must inspect recent alert activity for their products. | The view distinguishes why an alert qualified and whether delivery is pending, suppressed, accepted by the provider, or failed. It exposes no other user's rules or destination details. |

## 12. Telegram and delivery

**Owner:** document 18, supported by documents 19, 20, and 30. **Gate:** Q-007. This section defines required behavior, not current provider limits or pricing.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-NOTIFY-001 | Users must securely link a Telegram destination to their account. | A bounded, single-use linking flow proves the association. Typing an arbitrary username/chat identifier cannot claim another user's destination; ownership and relinking rules are tested. |
| FR-NOTIFY-002 | Users must see connection status, send an explicit test, and disconnect. | Tests require deliberate user action and respect limits. Disconnect prevents future unsent delivery to that association; revoked or unreachable destinations are shown as actionable failures. |
| FR-NOTIFY-003 | A price notification must provide enough information to act safely. | It includes product/variant, store, observed amount and currency, observation time, trigger reason, relevant conditions, and a listing/app destination. External content is escaped and length limits are respected. |
| FR-NOTIFY-004 | Delivery attempts must be durable and retryable within bounds. | Transient and permanent failures follow separate policies. Retries reuse the logical delivery identity; uncertain provider outcomes are recorded without claiming guaranteed exactly-once delivery. |
| FR-NOTIFY-005 | Queued delivery must respect changes that occur before dispatch. | Disabled rules, archived/deleted items, disconnected destinations, deleted accounts, and expired alerts are handled using current state. A stale queued bargain is not sent as a newly observed price. |
| FR-NOTIFY-006 | Notification outages must not destroy catalog or observation data. | Collection and account access remain independently usable where their own dependencies are healthy. Delivery failures remain visible and recover according to the configured policy. |

## 13. Web, mobile, settings, and operations

### Client behavior

**Owners:** documents 07, 08, 21–24, and 26. **Gate:** Q-004 for the supported native release.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-CLIENT-001 | Both clients must expose the release's account, catalog, product-detail, comparison, history, rule, and settings workflows. | Each included workflow is mapped to a screen and acceptance scenario; missing native flows are reported rather than hidden by web-only completion claims. |
| FR-CLIENT-002 | A dashboard must summarize the owner's tracked catalog and actionable states. | Counts and summaries come from owner-scoped data. Empty catalog, stale prices, disabled tracking, and delivery problems are shown without fabricated sample records in production. |
| FR-CLIENT-003 | Clients must synchronize through the shared backend. | A committed change becomes visible after the documented refresh/revalidation flow in the other client. Stale concurrent edits follow a defined conflict policy instead of silently overwriting newer data. |
| FR-CLIENT-004 | Network failures must not look like successful writes or fresh observations. | Failed writes retain an actionable error and safe retry behavior. Any cached read is labeled with freshness; advanced offline writes are not assumed. |
| FR-CLIENT-005 | Users must manage notification preferences and timezone. | Changes persist per account and affect server-side scheduling/delivery as specified; both clients display consistent values after synchronization. |
| FR-CLIENT-006 | Every main workflow must have usable loading, empty, success, validation, and failure states. | Keyboard and assistive-technology flows on web, native accessibility controls, long product names, and small-screen layouts pass the documented UI acceptance matrix. |

### Operator behavior

**Owners:** documents 11, 12, 15, 18, 27–30. Operator tooling may be commands or restricted interfaces; a separate admin UI is not required.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-OPS-001 | Operators must enable, pause, or disable a store integration without deleting private catalogs. | The change affects collection and visible listing status; recovery does not blindly replay all missed jobs or alerts. Access is restricted to authorized operators. |
| FR-OPS-002 | Operators must diagnose collection and delivery failures. | Logs/metrics connect attempts to relevant jobs and errors without exposing passwords, OTPs, tokens, or private message content unnecessarily. Failed work can be inspected safely. |
| FR-OPS-003 | Operators must deploy, migrate, and recover using documented procedures. | A release has environment configuration, backup prerequisites, rollback or forward-recovery steps, and a tested restore procedure. Development reset commands cannot target production accidentally. |
| FR-OPS-004 | Operators must apply approved retention and workload limits. | Cleanup and admission limits follow frozen policies, preserve required references, expose their effects, and never silently delete active private subscriptions to recover capacity. |

## 14. Non-functional requirements

Numeric targets pending validation are listed in Section 16. Their absence blocks the related performance/recovery acceptance claim; it is not permission to omit measurement.

| ID | Requirement | Acceptance evidence / specification owner |
|---|---|---|
| NFR-001 | Required builds, runtime, delivery, and distribution must require no additional spending beyond existing server/domain resources. | Dependency/cost inventory, validated limits, and failure behavior; no required paid fallback or expiring trial. Documents 11, 24, 29. |
| NFR-002 | All private operations must enforce account authorization at the server boundary. | Negative tests across APIs, jobs, caches, history, and delivery destinations, including tampered owner/resource IDs. Documents 19, 20, 26. |
| NFR-003 | External URL fetching must prevent access to internal or prohibited destinations. | Tests cover unsafe schemes, private/loopback/link-local targets, redirects, resolution changes, and resource limits for every server-side URL fetch, including images if fetched. Documents 14, 20. |
| NFR-004 | Credentials and private data must be protected in storage, transport, logs, and client caches. | Authentication, secret handling, encrypted transport, session protection, logout cache clearing, and retention checks match the security specification. Documents 19, 20, 29. |
| NFR-005 | Job and alert processing must tolerate retries and process interruption. | Crash/restart and duplicate-event tests demonstrate durable state and bounded recovery without uncontrolled repeated observations or logical alerts. Documents 15, 18, 28. |
| NFR-006 | Price calculations must be deterministic and precise. | Exact-money, currency, time-window, variant, and formula fixtures reproduce documented results across clients; invalid inputs are rejected. Documents 16, 17, 25. |
| NFR-007 | Observation freshness must be measurable and visible. | Agreed freshness targets are evaluated under defined load; delayed or failed work is reflected accurately in UI and metrics. Documents 11, 15, 16, 30. |
| NFR-008 | API and client responsiveness must meet agreed workload-based budgets. | Defined dataset, concurrent users/jobs, server resources, response-time percentiles, and resource ceilings are measured against frozen targets. Documents 11, 23, 24, 28, 30. |
| NFR-009 | Supported clients must be accessible and responsive. | Defined browser/device matrix covers keyboard, focus, labels, contrast, non-color cues, text scaling, and narrow layouts; actual evidence identifies tested platforms. Documents 08, 21–24, 28. |
| NFR-010 | Persisted data must be recoverable within approved recovery objectives. | Backup integrity and restoration are exercised; measured data loss/recovery time meet agreed targets, with storage and total-server-loss limitations documented. Documents 29, 30. |
| NFR-011 | Integration changes must remain isolated and testable. | Store parsing, business calculations, persistence, and transports follow documented boundaries; deterministic fixtures cover each enabled adapter without live calls in ordinary tests. Documents 09, 14, 27, 28. |
| NFR-012 | Configuration must separate environments and prevent unintended external effects. | Test fixtures/credentials are separate; automated tests do not send real messages or perform destructive production operations; secrets are absent from tracked configuration. Documents 20, 27–29. |
| NFR-013 | Failures and degraded operation must be observable. | Metrics expose due/backlogged work, successes/failures, observation age, delivery outcomes, and storage growth with defined denominators and restricted diagnostics. Document 30. |
| NFR-014 | Contracts and clients must remain compatible across releases. | Schema/API changes, migrations, and supported mobile-version compatibility are documented and tested; a server release does not silently break supported installed clients. Documents 24–29. |
| NFR-015 | Every accepted core requirement must be traceable to implementation and evidence. | Document 32 maps requirement IDs to specifications, tasks, tests, and evidence; phase/progress status matches actual acceptance results. Documents 27, 28, 32 and implementation control files. |

## 15. Deferred, conditional, and excluded capabilities

The following IDs preserve scope clarity. They are not core acceptance requirements until document 31 explicitly includes them. Once included, their detailed behavioral requirements must be added without reusing an existing ID for a different meaning.

| ID | Capability | Condition for inclusion |
|---|---|---|
| OPT-001 | Discover equivalent store listings from a product name or a single link | Validated search/data access and matching accuracy; user review for uncertain results. |
| OPT-002 | Google sign-in | Provider setup, linking/security behavior, and cost feasibility documented. |
| OPT-003 | Phone-number/OTP sign-in | Viable no-additional-cost delivery and abuse controls demonstrated; phone verification is not assumed from email support. |
| OPT-004 | Email price alerts | Validated delivery route, limits, preferences, and failure handling; separate from authentication email requirements. |
| OPT-005 | SMS or WhatsApp alerts | Explicit scope decision after current costs, eligibility, and delivery conditions are verified. |
| OPT-006 | Web/native push notifications | Supported platform and permission behavior, delivery limits, and cost conditions documented. |
| OPT-007 | Manual observations or imported historical prices | Provenance, validation, correction, and eligibility rules established; no equivalence to live automation implied. |
| OPT-008 | Share-sheet intake or browser extension | Capture permissions, URL validation, platform support, and distribution specified. |
| OPT-009 | Purchase logs, replenishment reminders, or budget reports | Separate user journeys and data model; catalog recurrence alone does not enable these features. |
| OPT-010 | Offline mutations, extra currencies/regions, or predictive forecasting | Separate scope and contracts; none is a dependency of the proposed core. |

Automatic checkout, payment processing, retail-account credential collection, public deal aggregation, compulsory paid infrastructure, and access-control bypass are excluded from the current product direction. No requirement promises the global cheapest price, complete past market history, or a guaranteed future discount.

## 16. Open decisions and acceptance blockers

| ID | Decision to resolve | Owner documents | Blocks |
|---|---|---|---|
| Q-001 | Supported stores, permitted access route, contextual coverage, and validation evidence per adapter | 11, 12, 14 | Live collection and full cross-store acceptance |
| Q-002 | Public versus restricted registration; verification/OTP role; email delivery; challenge/session/recovery policies | 19, 20, 26, 31 | Production account lifecycle acceptance |
| Q-003 | Supported intervals, per-store limits, job/concurrency bounds, retry/backoff values, freshness threshold, missed-run behavior | 11, 15, 16, 30 | Scheduling, load, and freshness acceptance |
| Q-004 | Native operating systems, minimum supported client environments, hardware/build access, installation/update route | 23, 24, 31 | Web/device compatibility matrix and native release |
| Q-005 | Server capacity, expected users/listings, storage growth, free-service limits, and backup destination | 03, 11, 29, 30 | Cost, throughput, capacity, and recovery acceptance |
| Q-006 | Variant/context matching, monetary representation, eligible price basis, history windows, minimum coverage, aggregation, and formulas | 13, 16, 17, 25 | Comparison, charts, statistics, and buying signals |
| Q-007 | Telegram ownership/linking, provider limits, alert episodes, initial/resume/edit behavior, cooldown, quiet hours, expiry, and uncertain deliveries | 18, 20, 26 | Alert/delivery boundary and live-channel acceptance |
| Q-008 | Data retention, removal/deletion semantics, backup retention, and treatment of shared observations | 20, 25, 30 | Deletion, cleanup, and privacy acceptance |
| Q-009 | API response budgets, workload, resource ceilings, client refresh/conflict policy, and recovery-time/data-loss objectives | 07, 11, 23–26, 28–30 | Performance, synchronization, and recovery gates |
| Q-010 | Exact release scope, store/platform coverage, numeric account/catalog limits, and any core deferrals | 31 and master plan | Final release acceptance |

Before implementing an affected contract, settle the applicable decision in its owning specification and record it in `Implementation/DECISIONS_LOG.md`. Store externally dependent blockers in `Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md` once that file exists. Do not create a runtime default merely because a numeric decision is still open.

## 17. Acceptance scenarios and handoff to implementation

These scenarios connect requirements into complete flows. Document 10 will expand them, document 28 will define test execution, and document 32 will track coverage. Example values below are synthetic, not current store data or production constants.

| Scenario | Given / when / expected result | Primary requirements |
|---|---|---|
| AS-001 — Private catalog | Given two accounts, when each lists or changes products, each sees and controls only its own records; tampered identifiers fail. | FR-AUTH-006, FR-CAT-001, NFR-002 |
| AS-002 — Exact variant | Given a 1 kg chocolate item, when a 2 kg or different-flavor link is attached, the mismatch is visible and excluded from qualified ranking and alerts. | FR-LINK-004, FR-PRICE-002, FR-ALERT-003 |
| AS-003 — Unknown shipping | Given Store A lists ₹1,750 with unknown delivery and Store B totals ₹1,800 with known delivery, the app must not declare A the cheapest final checkout total. It may compare labeled listed prices where otherwise eligible. | BR-002, FR-PRICE-001–003 |
| AS-004 — Threshold boundary | Given an enabled ₹1,800 target, eligible in-stock observations at ₹1,799 and ₹1,800 satisfy the price condition; ₹1,801 does not. Episode policy decides whether an alert is newly emitted. | FR-ALERT-001, FR-ALERT-004 |
| AS-005 — Retry and repeat | Given one qualifying observation, when evaluation or delivery processing retries, no second logical alert is created; uncertain external delivery is recorded honestly. | FR-ALERT-004, FR-NOTIFY-004, NFR-005 |
| AS-006 — Failed refresh | Given a valid old observation, when collection times out, its timestamp stays unchanged and the failure is visible; it cannot regain eligibility merely because a check was attempted. | FR-COLLECT-005, FR-COLLECT-007, FR-ALERT-003 |
| AS-007 — Quiet hours and cancellation | Given a queued alert, when the user pauses the rule or disconnects the destination before dispatch, it is suppressed. A quiet-hours delay triggers the prescribed expiry/revalidation policy. | FR-ALERT-005–006, FR-NOTIFY-005 |
| AS-008 — Insufficient history | Given less data than the configured historical minimum, the chart shows available observations but the below-usual signal/rule reports insufficient data. | FR-HIST-002, FR-HIST-004, FR-ALERT-002 |
| AS-009 — Shared listing | Given two users tracking the same eligible listing, when one archives their item, the other's collection and alerts continue and neither sees the other's settings. | BR-006–009, FR-CAT-006, FR-COLLECT-004 |
| AS-010 — URL security | Given a URL or redirect resolving to a private service, the fetch is rejected before accessing that service, including equivalent image-fetch paths. | FR-LINK-002, NFR-003 |
| AS-011 — Closed clients and restart | Given due work, when clients are closed and a worker restarts, scheduled processing resumes with durable state and bounded duplication behavior. | FR-COLLECT-003, FR-COLLECT-008, NFR-005 |
| AS-012 — Cross-client change | Given a rule edited successfully on web, native refresh shows the committed rule; stale editing follows the specified conflict policy. | FR-CLIENT-003, FR-CLIENT-005 |
| AS-013 — Unsupported integration | Given an unvalidated store, saving its link may retain a bookmark but must not display invented observations or claim active automated tracking. | FR-LINK-005, FR-COLLECT-001 |
| AS-014 — Live capability | Given validated integrations and a verified Telegram destination, authorized live checks demonstrate collection, equivalent cross-store comparison, and receipt of a qualifying test alert. Fixtures alone cannot satisfy this scenario. | FR-COLLECT-001, FR-PRICE-002, FR-NOTIFY-001–004 |
| AS-015 — Recovery | Given a documented backup, restoring into an isolated environment recovers the expected catalog and history without sending live alerts; recovery measurements match the approved objectives. | FR-OPS-003, NFR-010, NFR-012 |

### Requirement lifecycle

1. Preserve these IDs when refining wording; add new IDs for new obligations and record material changes.
2. Map each included requirement to authoritative specification sections and one or more task IDs such as `P04-S01-T001`.
3. Map acceptance checks to tests or live/manual verification procedures as appropriate.
4. Record evidence and limitations under `Documents/Implementation/Evidence/`.
5. Update phase task records and `PROGRESS.md` only when their acceptance conditions are met.
6. Record deferrals and blockers explicitly. Neither an unchecked requirement nor a failing external integration becomes complete by changing a dashboard label.

Release acceptance requires the included requirements to be satisfied with evidence, the applicable open decisions to be resolved, and any scope reductions to be explicit in document 31. Numeric budgets and provider facts must come from validated specifications rather than assumptions in code.
