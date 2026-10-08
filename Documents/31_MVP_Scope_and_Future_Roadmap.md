# 31 — MVP Scope and Future Roadmap

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/31_MVP_Scope_and_Future_Roadmap.md`  
> Status: release scope specification; implementation and release verification are not established by this document.

## 1. Purpose and authority

Define the smallest complete release that meets the user's original goal: maintain a private recurring-shopping catalog, compare the same product across supported stores, inspect attributable price history, and receive personal alerts while the website and phone application are closed.

This document owns release inclusion, exclusions, milestone classification, and roadmap priorities. It does not replace exact domain rules, database constraints, endpoint schemas, or the implementation task ledger.

| Authority | Responsibility |
|---|---|
| [AGENTS.md](../AGENTS.md), [README.md](README.md) | Reading order, agent guardrails, document index and authority map |
| [01_Project_Overview.md](01_Project_Overview.md), [02_Features_and_Requirements.md](02_Features_and_Requirements.md) | Product goals, stable requirement IDs and acceptance obligations |
| [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md) | Complete user journeys and acceptance scenarios |
| Documents 11–20 | Feasibility, access rights, matching, collection, prices, signals, alerts, authentication and privacy |
| Documents 03–09 and 21–24 | Selected stack, boundaries, state ownership, visual system and client behavior |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Exact data and API contracts; this document introduces no runtime fields or endpoints |
| Documents 27–30 | Coding, verification, deployment and operations |
| Planned document 32 and `Implementation/` records | Requirement-to-task-to-test mapping, phase execution, evidence and actual progress |

The supplied Saar material is a structural reference for documents. It provides no implementation, release, store-access, server-capacity or cost evidence for this project.

“Included” means required for the release. “Implemented” and “verified” require separate evidence. A written formula or architecture decision does not prove that a provider works, an application exists, or a recovery target has been measured.

## 2. MVP release definition

**The v1.0 MVP is a private React website and an installable React Native Android application using one Node.js backend, with at least two independently validated store integrations, exact-variant comparison, recorded price history, personal alert rules, in-app alert activity, and verified Telegram delivery.** It must run using the existing server/domain and other evidenced existing resources without required additional spending.

The release supports manually entered products and links. It does not need automatic retailer search, a public deal feed, every requested store, iOS distribution, or predictions of future prices to satisfy this MVP.

The initial intended user is the owner maintaining their own shopping catalog. Registration is restricted to operator-allowlisted email addresses. The architecture remains account-isolated; a private deployment is not permission to omit authorization or to hard-code one shared account.

### 2.1 Minimum supported coverage

| Dimension | v1.0 scope | Required qualification |
|---|---|---|
| Clients | Responsive web and native Android | Included journeys pass on the declared browser/device matrix; Android installs as a signed release artifact |
| Android floor | Android 12+ initial project target from document 24 | Validate the owner's actual phone before freezing support; any floor change is a recorded specification decision with compatibility evidence |
| iOS | Conditional subsequent native release | Separate existing build/signing/device/distribution gates; no v1.0 iOS-support claim |
| Stores | At least two independently permitted and live-validated integrations | At least one exact equivalent product is collected and compared across both; each source has its own current approval evidence |
| Initial product coverage | Packaged supplement/consumable profile from document 13 | Brand, product line, flavor/unflavored state, quantity, package structure and other material distinctions are established by both approved sources |
| Market and money | Supported public INR context, exact monetary representation | Context and price basis are explicit; currency conversion and personal checkout eligibility are excluded |
| Scheduling | Backend durable collection; supported requested intervals | Expose 30-minute/hourly choices only where approved access limits and measured capacity permit them |
| External alerts | Telegram private chat linked to the verified account | Ownership proof, explicit connection, qualifying live alert and actual receipt evidence |
| Account email | Registration verification and recovery | Viable existing no-additional-cost mail route; different purpose from email price alerts |
| Hosting and operations | Existing server/domain, bounded single-host services | Deployment, monitoring, retention, independent backup and isolated restore gates pass within stated recovery boundaries |

This selects an initial collection profile, not a new free-form profile name or a new schema enum. Use documents 13–14 and 25–26 for registry identifiers and serialization. Additional profiles already described there remain eligible future integration work. A saved product outside validated coverage must show matching/tracking unavailable; a title-only fallback must not silently make it comparable.

Amazon, Flipkart, Myntra and Nutrabay are candidate stores. None is selected as “supported” by this document. Choose the first two through feasibility evidence, not retailer popularity or an assumption that one website is easier to collect. Supporting any two suitable approved candidates can satisfy coverage; supporting all four is not a v1.0 release requirement.

Two adapters that collect unrelated products do not establish cross-store equivalence. Two URLs from one store do not satisfy the two-store gate. A fixture adapter, manual price, screenshot or cached demo is not a live integration.

### 2.2 Product value and promise boundaries

The app answers: “Among my eligible tracked listings, what is the lowest observed price on the selected basis, how does it compare with the history collected so far, and should my configured rule alert me?”

It must not claim a guaranteed final checkout total when delivery or eligibility is unknown, the cheapest price on the whole internet, complete historical coverage, guaranteed savings, or certainty about the best future purchase date. The user's monthly/quarterly shopping habit motivates the catalog; it does not add replenishment reminders, purchase logging, budgeting, or automatic orders to this release.

## 3. Milestones and truthful release labels

Milestones provide useful stopping points without weakening the complete MVP definition. They are capabilities with gates, not delivery dates or task completion percentages.

| Milestone | Reviewable result | Release classification |
|---|---|---|
| M0 — Feasibility decision | Store-access evidence, available mail/build/backup resources, measured host prerequisites and unresolved blockers | Planning evidence; no usable product claim |
| M1 — Fixture preview | Shared contracts, private catalog and representative UI states using clearly identified deterministic fixtures | Developer preview; no production collection or live Telegram claim |
| M2 — First-store pilot | Qualified live collection from one approved store and safe private web workflows | Limited one-store pilot; cross-store MVP remains incomplete |
| M3 — Web shopping loop | Two-store comparison, history, target/below-usual rules and qualifying Telegram delivery through the integrated website | Private web pilot; native requirement remains incomplete |
| M4 — Full MVP candidate | Web plus signed Android application, shared state, included workflows and all mandatory gates | Release candidate until deployment/operational acceptance passes |
| M5 — v1.0 verified release | Authorized deployment and recorded release verification, limitations, operator handoff and restore evidence | Full private MVP on explicitly supported stores/platforms |

An early production pilot still requires applicable authentication, source rights, URL protection, owner isolation, secrets, retention, effect controls and recovery safeguards. “Pilot” does not authorize real data or external traffic under fixture-only protections. Live one-store work also requires explicit authorization for its controlled validation target and destination under the existing execution rules.

If a hard dependency cannot be satisfied without spending, retain a truthful preview or limited-pilot classification and record the blocked full-release gate. Do not silently replace Android with mobile web, email verification with an operator checkbox, two stores with one, or permitted collection with a paid/bypassing fallback.

## 4. Included capabilities and requirement coverage

All **63 core functional requirements** in document 02 are included, interpreted within the store/profile/platform scope above. All business rules `BR-001` through `BR-012` and non-functional requirements `NFR-001` through `NFR-015` apply. No core requirement is deferred by this edition.

| Requirement family | v1.0 behavior | Primary specification owners |
|---|---|---|
| `FR-AUTH-001`–`FR-AUTH-007` | Restricted registration, email verification, password sign-in, expiry/renewal, logout, recovery/password change, account isolation and deletion | 19, 20, 25, 26 |
| `FR-CAT-001`–`FR-CAT-007` | Private items, structured identity, editing, flat categories, search/filter/sort/pagination, pause/resume, archive/restore/removal and duplicate warnings | 10, 13, 23–26 |
| `FR-LINK-001`–`FR-LINK-006` | Multiple manually supplied links, safe normalization, attributed supported metadata, exact matching/review, visible support state and detach/replace | 12–14, 20, 25, 26 |
| `FR-COLLECT-001`–`FR-COLLECT-008` | Approved adapters, supported intervals, closed-client collection, context-safe deduplication, observations separate from attempts, bounded retries, freshness display and durable capacity controls | 11–16, 25, 30 |
| `FR-PRICE-001`–`FR-PRICE-006` | Precise labeled prices, eligible ranking/ties, context and component distinctions, unavailable/unknown states and attributable timestamps | 13, 16, 23–26 |
| `FR-HIST-001`–`FR-HIST-006` | Attributable history, bounded charts, selected windows, documented statistics/signals, honest insufficient-data states and eligibility-aware calculations | 16, 17, 23–26 |
| `FR-ALERT-001`–`FR-ALERT-007` | Target and below-usual conditions, current eligibility, episode/cooldown controls, pause/cancellation, quiet hours and explanatory alert activity | 17, 18, 25, 26 |
| `FR-NOTIFY-001`–`FR-NOTIFY-006` | Verified Telegram connection, relevant message content, durable delivery records, bounded outcomes, destination/preferences changes and authorized limited connection test | 18, 20, 25, 26 |
| `FR-CLIENT-001`–`FR-CLIENT-006` | Included-flow parity, actionable dashboards, server synchronization/conflicts, truthful failure states, preferences/timezone and accessible states | 07, 08, 21–24, 26 |
| `FR-OPS-001`–`FR-OPS-004` | Restricted integration controls, safe diagnostics, deployment/migration/recovery and retention/workload enforcement | 11, 12, 15, 18, 27–30 |

These ranges are a scope index. Document 32 must map each individual requirement to actual task IDs, verification procedures and evidence. A range in this table is not blanket test coverage or a completion record.

### 4.1 Accounts and isolation

- Email/password sign-in requires an active verified account. OTP/challenges serve registration verification and recovery as specified in document 19; mandatory OTP on every login and initial second-factor authentication are not included.
- Public registration, Google login and phone-number login are deferred. The allowlist controls admission, not ownership proof, and does not automatically create accounts or mark addresses verified.
- Include secure password changes, session management, logout and account deletion on both clients. Changing the login email is deferred under document 19; supported display-name/timezone preferences remain included.
- Test at least two independently owned accounts. Other users' IDs, pagination cursors, categories, prices, rules, sessions and destinations must not become readable or mutable through tampering.
- Account deletion suppresses effects and revokes access, then follows documented private purge, shared-data and backup reconciliation rules. Retaining needed shared facts never permits retaining a deleted user's private catalog or destination.

No mail delivery route is yet established by this document. Production code printing, operator verification, shared passwords, or Telegram recovery are not substitutes for the included email lifecycle.

### 4.2 Catalog, links and variant identity

The catalog item itself is the saved product; do not create a second independent bookmark subsystem. An item may exist without a category or links. Link attachment and catalog save do not certify live support or automatically start alerts.

Keep initial tracking/alert state and subsequent pause/resume/restore behavior consistent with documents 13, 18 and 25–26. A user must deliberately enable supported tracking and configure alerts. Resume requires the prescribed current evidence; it cannot replay old qualifying history as a fresh bargain.

Match the actual purchase unit. One 1 kg tub and two 500 g tubs are different package structures even if total weight is equal. A different flavor, formulation or pack count is excluded. Unknown attributes remain unknown; a confirmation button cannot override a known contradiction.

Safe unsupported links can remain saved with actionable status and no automatic collection. Unsafe URLs are rejected rather than fetched or retained as supported sources. Metadata suggestions require review and never silently overwrite the user's intended identity. Use the documented safe image behavior and app-controlled placeholders; metadata image references do not authorize arbitrary remote image requests.

### 4.3 Collection and comparison

Workers on the server collect prices independently of React or React Native client activity. Use the selected PostgreSQL-backed durable queue/outbox and documented job ownership; no second mobile backend, phone jobs, hidden store WebViews, Redis dependency or client-side retailer scraping is required.

Only enable approved routes with rights, context coverage, safe egress, bounded response parsing, store limits and tested extraction. A public URL alone is not access permission. HTTP/HTML/JSON collection is preferred where permitted; a browser renderer is not an automatic MVP fallback and requires its own feasibility/resource/security evidence before inclusion.

Offer 30-minute/hourly requests only when their effective limits are supported. Explain a stricter store cadence or delayed job honestly. Exact wall-clock execution is not promised. Collection retries must neither create duplicate observations nor reset an old observation's successful timestamp.

Rank only matching, available, fresh observations on equivalent supported contexts and the same eligible price basis. Display unknown fees, conditional offers, source identity and observation time. Listed-price comparison is useful when a final payable total is unknown, provided the basis is explicit. Do not mix listed price from one store with payable price from another in a “cheapest” ranking.

Source prohibition, identity changes, held observations and unavailable/unknown stock must affect eligibility immediately according to the domain contracts. A historical successful amount is not a current in-stock offer merely because it remains in the chart.

### 4.4 History and buying signals

Record actual permitted observations from the start of tracking. The history view supports documented bounded requests, gaps, periods and per-listing attribution. It must not invent earlier market prices, join incompatible identity segments, bridge unsupported gaps, or imply that the data covers every past sale.

Include both documented alert conditions: inclusive target price and below-usual price. Use document 17's prior 30 complete UTC-day weighted baseline, coverage/readiness rules and fixed 10% below-usual threshold; the client does not independently recalculate the formula or add configurable discount percentages.

Fresh installations legitimately have insufficient history. The baseline implementation and deterministic readiness tests are required at v1.0; enough elapsed real history to produce every live statistical signal is not an artificial launch prerequisite. Display the available history and the precise insufficient-data reason. A live below-usual claim becomes available only once genuine eligible coverage passes its gates.

The live MVP acceptance can demonstrate a target-price alert using a legitimately qualifying current observation and an authorized rule. A connection-test message proves connection only. A synthetic below-usual dataset proves formula behavior only. Neither replaces the qualifying live price-alert gate.

### 4.5 Personal alerts and Telegram

Support one enabled condition per item under document 18, documented listing selection, price basis, cooldown, quiet hours, timezone and owner/global controls. In-app alert activity remains valid without connecting Telegram; Telegram is an optional connection for an individual user but a required verified capability for the release.

The backend evaluates user-owned rules against qualified facts, persists episodes/events, and checks current rule, source rights, owner lifecycle, destination and expiry again before external dispatch. Cancelled, expired or stale events are not delivered merely because they were once queued. No public deal broadcast or automatic subscriptions to other users' products are included.

Use the verified private-chat connection flow, disconnect/relink controls and explicit bounded test action in documents 18 and 26. Do not request Telegram account credentials. Distinguish provider acceptance, confirmed acceptance-test receipt and uncertain delivery; ordinary provider acceptance does not establish that a person read a message. Uncertain outcomes cannot trigger blind bargain resends.

### 4.6 Both clients and operator tools

Web and Android expose the included account, category, catalog, listing, comparison, chart, rule, activity, preference, Telegram and security flows. Native navigation and input may differ, but authoritative prices, signals and committed settings must agree through the shared backend.

Include responsive/accessible loading, empty, validation, conflict, stale, unavailable, insufficient-data and failure states. Cached reads must not look like new retailer checks; failed writes must not look committed. Follow document 07's query/cache ownership and conflict/revalidation rules rather than building independent client business state.

Android uses a locally built, signed, installable release and tested update path under document 24. Expo Go, a simulator or a web preview does not prove this release. Record the existing primary physical phone and exact OS/model plus the declared emulator coverage. Manual signed APK updates are included; public app-store publication and over-the-air JavaScript updates are not dependencies.

Operator commands or restricted tooling are sufficient. A polished admin dashboard is not required. Store disablement, bounded admission/cleanup, diagnostics, deployment/migration/rollback, monitoring and recovery remain mandatory capabilities.

## 5. Hard feasibility and release gates

The following IDs are release checklist labels, not new requirement IDs or API enums. Every gate needs an owner, dated evidence, tested scope, outcome and remaining limitation in the implementation records. Provider evidence must still be applicable at release; a historical approval does not automatically remain valid after conditions change.

| Gate | Required result before full MVP release | Traceability |
|---|---|---|
| G31-01 — Store rights and coverage | Two independently approved sources, methods/contexts/retention conditions and actual equivalent-variant live observations; unsupported candidates remain disabled | Q-001; FR-LINK, FR-COLLECT; AS-002, AS-013, AS-014 |
| G31-02 — Account lifecycle | Existing mail route verified for challenges/recovery, restricted admission, sessions, password changes, deletion and two-account isolation verified | Q-002, Q-008; FR-AUTH; AS-001, AS-015 |
| G31-03 — Price/domain correctness | Exact money, matching/context exclusions, freshness, unknown components, chart windows, signal readiness and immutable evidence meet contracts | Q-006; FR-PRICE, FR-HIST; AS-002–AS-004, AS-006, AS-008 |
| G31-04 — Durable scheduling | Closed-client jobs, restart/crash recovery, shared work, effective cadence, retry/capacity bounds and honest observation age pass | Q-003, Q-005; FR-COLLECT; AS-005, AS-006, AS-009, AS-011 |
| G31-05 — Alerts and live channel | Episode/quiet-hours/cancellation/current-dispatch gates pass; linked private destination receives an actual qualifying live price alert | Q-007; FR-ALERT, FR-NOTIFY; AS-004, AS-005, AS-007, AS-014 |
| G31-06 — Web and Android | Included journeys, shared-state conflicts, accessibility and performance pass on recorded browsers and signed physical Android release/update | Q-004, Q-009; FR-CLIENT; AS-012 |
| G31-07 — Secure deployment | Existing target identity/capacity, guarded migrations, TLS/roles/secrets, environment/effect isolation, probes and compatible rollback verified | Q-005, Q-009; FR-OPS; NFR-001–NFR-005, NFR-012, NFR-014 |
| G31-08 — Operations and recovery | Retention/admission, bounded diagnostics, independent encrypted backup, isolated restore, reconciliation/fences and measured supported RPO/RTO pass | Q-005, Q-008, Q-009; FR-OPS; NFR-010, NFR-013; AS-015 |
| G31-09 — Scope and evidence | All included requirements traced to tasks/checks, workload and admission limits frozen, applicable blockers closed and release limitations explicit | Q-010; NFR-015; document 32 and implementation records |

A fixture test cannot close a live gate. A build cannot close device acceptance. A file checksum cannot close usable-backup acceptance. An email configuration value cannot close actual challenge delivery. Narrowly passing one aspect of a gate does not pass its remaining obligations.

### 5.1 Current readiness record

At document creation, this edition establishes scope and incorporates documented policies. It records no completed implementation or live verification.

| Area | Scope decision | Evidence/readiness at this document's creation |
|---|---|---|
| Release model | Private web plus Android; two-store packaged-consumable coverage | Implementation not established; release NOT RUN |
| Registration/OTP | Restricted admission; email verification/recovery | Policy specified; existing mail-route gate unverified |
| Candidate stores | Independent evidence required before selection | No store declared supported here; live gate unverified |
| Scheduling/money/signals | Existing domain contracts apply | Values specified where owning documents freeze them; code/load/live results not established |
| Android | First durable native target; support-floor validation required | Existing hardware/build/distribution evidence unverified |
| Telegram | Private verified chat; personal rule delivery | Connection/live-price receipt gate unverified |
| Hosting/backups | Existing resources only; documented bounded recovery | Host capacity, independent destination and restore measurements unverified |
| Account/catalog admission | Restricted enrollment and bounded workloads required | Deployment-specific numeric admission limits remain a pre-release decision |

Do not derive an overall percentage from this table. Actual task and verification state belong in `Implementation/PROGRESS.md` once authored.

### 5.2 Capacity and numeric limits

Document 28's reference workload—10 owners, 100 catalog items per owner, four links per item and five active clients—is a performance test definition, not an admitted production capacity or a new API quota. Use its separate bounded history and mobile workloads as specified. Workload measurements must include collection, queue and database pressure on the actual existing host.

Before production admission, freeze numeric account/catalog/listing/job limits and relevant performance budgets in the owning configuration/contracts and decision log using these measurements. Document 31 resolves the release's feature/platform/store scope portion of Q-010; it does not claim the resource-dependent portion is already resolved.

Until then, admission/capacity acceptance remains blocked. Do not invent permissive defaults, treat a test dataset as a guaranteed supported maximum, impose undocumented client-only limits, or silently truncate comparisons/history when a resource bound is exceeded. The configured email allowlist is finite admission control, not evidence that every admitted workload can be served.

### 5.3 Recovery scope and limitations

The initial single-host deployment has one compute/database failure domain. It includes operational monitoring, independent backups and recovery testing under document 30; it does not include high availability, automatic failover, zero ordinary-data loss or point-in-time recovery.

Retain document 30's initial ordinary-data RPO target of at most 24 hours and core recovery RTO target of at most four hours **within its declared prerequisite boundary**: usable independent backup/keys, existing recovery resources and complete security reconciliation evidence. Routine backups start every 12 hours at the documented UTC slots and meet the specified transfer/verification budget. These are targets requiring actual measurements, not achievements conferred by this scope document.

The supported initial recovery evidence must cover isolated restore and planned/controlled recovery cases where the required authority and final reconciliation checkpoint are available. Test restored deletion, session/revocation, source prohibition, destination versions and external-effect fences before opening private access or effects. Restore tests do not send bargain notifications or replay old backlogs.

Independent periodic journal copying has a possible uncopied tail. This release does not promise unconditional private recovery within four hours after total-host loss with unknown deletion/revocation coverage. In that case, keep affected private access and external effects quarantined under document 30; an old valid password is not evidence that an account was never deleted. Do not silently add an independent synchronous admission ledger or another service to claim stronger guarantees; such a mechanism requires separately approved, synchronized contracts and existing-resource proof.

A backup on the server's own disk alone does not meet independent-backup readiness. If no suitable existing independent destination, key recovery or reconciliation evidence exists, G31-08 remains BLOCKED even for the full private MVP. The fallback is a truthful preview/limited status, not an invented backup guarantee or an automatically purchased service.

## 6. Zero-additional-spending decision rules

Keep the stack selected in document 03 and repository/process boundaries in documents 04 and 09. This roadmap does not reopen the Node.js versus Python decision, change framework families, add a managed database or require a new queue service.

| Dependency | Permitted baseline | If unavailable within existing resources |
|---|---|---|
| Store access | Independently evidenced permitted methods and limits | Disable the source; seek another approved candidate; full release blocked if fewer than two qualify |
| Authentication mail | Existing viable route with required lifecycle delivery | Block production account lifecycle; no code exposure or verification bypass |
| Telegram | Existing bot/private-chat route with validated current conditions | In-app behavior can be developed; full external-channel gate stays blocked |
| Android build/device | Existing compatible local resources, signing and physical phone | Continue independent web/domain work; report native MVP blocker |
| iOS distribution | Existing qualifying resources and durable route, separately validated | Remain conditional; responsive mobile web remains available |
| Backup/recovery | Existing suitable independent encrypted storage, keys and reconciliation | Block operational readiness; do not treat local-only copies as independent |
| Host capacity | Measured bounded deployment on the existing server | Reduce proposed admission/collection workload by an explicit decision; do not buy capacity automatically |
| Monitoring/build tooling | Self-hosted/local tools and bounded logs/metrics | Choose an evidenced compatible existing route; no mandatory paid SaaS or expiring trial |

“No additional spending” means no required new payments for this project; it does not imply unlimited bandwidth, retention, free provider entitlement or guaranteed provider availability. Record existing-resource ownership, limits, failure behavior and verification date. Recheck external conditions before enabling a capability rather than encoding a timeless “free forever” assumption.

SMS, WhatsApp, phone OTP, managed scraping, paid proxies, cloud build subscriptions and public-store enrollment are not baseline dependencies. Finding an optional provider offering does not automatically add the feature or change the budget constraint.

## 7. Deferred and excluded scope

All optional IDs below remain **DEFERRED**. None becomes an implementation obligation merely because it appears in the roadmap.

| ID | Deferred capability | Reason and dependency |
|---|---|---|
| OPT-001 | Discover equivalent listings from a product name or one link | Search/data rights and measurable exact-variant matching accuracy are separate from collecting supplied links |
| OPT-002 | Google sign-in | Provider setup, linking and account-recovery/security contracts must be designed and validated |
| OPT-003 | Phone-number/OTP sign-in | No suitable no-additional-cost delivery and abuse-control route is established |
| OPT-004 | Email price alerts | Authentication mail does not establish alert-volume capacity, consent, suppression or delivery guarantees |
| OPT-005 | SMS or WhatsApp alerts | Current eligibility/cost/limits and account/destination privacy need independent validation |
| OPT-006 | Web/native push | Permissions, delivery behavior, platform support and provider conditions need separate contracts |
| OPT-007 | Manual observations or imported history | Provenance, correction, rights and analytical eligibility need explicit rules |
| OPT-008 | Share-sheet intake or browser extension | Capture, URL validation, privacy, platform/distribution and permission contracts are additional work |
| OPT-009 | Purchase logs, replenishment reminders or budget reports | New user journeys/data beyond a saved recurring-shopping catalog |
| OPT-010 | Offline mutations, extra currencies/regions or predictive forecasting | Each is a separate extension with synchronization, context or model-evidence obligations |

Other initial exclusions are durable native iOS release, additional validated product profiles, automatic OTA updates, barcode scanning, biometric authentication, a public catalog, social/shared lists and a dedicated admin UI. “Additional profiles” here refers to live validated coverage, not permission to discard profile concepts or fields already required by documents 13 and 25–26.

The following remain outside the current product direction: automated checkout/payments, collecting retail-account credentials or sessions to obtain personal offers, compulsory paid infrastructure, public deal aggregation, CAPTCHA/access-control bypass and invented history. A later roadmap item does not authorize these actions.

## 8. Dependency-based future roadmap

Prioritize improvements that make the owner's actual saved products reliably trackable. No fixed calendar dates, sprint counts, guaranteed store support or staffing assumptions are attached to this roadmap. Implementation estimates follow feasibility and task decomposition.

### 8.1 Next: reliability and useful coverage

| Candidate | User value | Entry conditions | Exit evidence |
|---|---|---|---|
| Extend the approved store set | Compare more of the owner's existing links | New source passes access, context, retention, extraction and capacity gates | Independent live validation and regression checks; support matrix updated |
| Extend matching-profile coverage | Track additional regular purchases safely | Material identity rules and attributable source fields available | Positive/negative exact-variant fixtures and supported live examples; synchronized registry/contracts |
| Improve incident diagnostics and resource use | Keep prices and alerts dependable as history grows | Measurements identify a real bottleneck or recurring failure | Measured improvement without weakened privacy/eligibility or new mandatory spending |
| Share-sheet intake, OPT-008 subset | Save a product link from another phone app with fewer steps | Capture/security/distribution design approved | Safe link enters a reviewable catalog draft; no automatic unsupported collection |
| Email alerts, OPT-004 | Offer an alternative external channel | Existing route validated for alert volume and consent/failure rules | Channel-specific end-to-end, quota, cancellation and delivery outcome evidence |

The share-sheet and email rows are candidates, not commitments. Reliability or an additional safe source may deliver more value than either feature. A retailer integration can be removed or paused if its access conditions cease to qualify.

### 8.2 Later: platform and workflow improvements

| Candidate | Dependencies and scope controls |
|---|---|
| Durable iOS application | Existing compatible Mac/toolchain, actual device, signing and durable no-additional-cost distribution; separate parity/upgrade acceptance |
| Google sign-in, OPT-002 | Existing provider feasibility, explicit identity linking, collision, recovery and revocation rules; email/password remains compatible |
| Equivalent-listing suggestions, OPT-001 | Permitted discovery route, profile-aware matching and measured false-equivalence behavior; uncertain results require review |
| Browser extension, OPT-008 remaining subset | Distribution, least-privilege permissions and intake privacy; no store-session harvesting |
| Web/native push, OPT-006 | Supported permission/lifecycle behavior, limits, destination revocation and uncertainty handling |
| Purchase log and reminders, OPT-009 | Explicit purchase data, user-controlled reminders, timezone/suppression rules and new acceptance journeys |
| Historical imports, OPT-007 | Documented rights, provenance, validation/correction and exclusion from live automation where appropriate |

Implement optional-ID subsets under new detailed requirement IDs; preserve the original optional ID as the parent scope reference. Completing share-sheet intake does not mark browser extension work complete, and implementing purchase logs does not imply budgeting or reminders exist.

### 8.3 Conditional research, with no delivery commitment

- Phone OTP, SMS and WhatsApp (`OPT-003`, `OPT-005`) only if a verified route meets the unchanged spending constraint and abuse/privacy requirements.
- Offline writes (`OPT-010` subset) only after an approved durable mutation/conflict/idempotency design; cached reads do not establish offline-write safety.
- Extra currencies/regions (`OPT-010` subset) only with context, monetary scale, price-basis and source coverage specifications; do not silently convert INR thresholds.
- Predictive forecasting (`OPT-010` subset) only after adequate genuine history, an evaluation method and honest uncertainty disclosures. Historical below-usual signals are already MVP behavior and do not need forecasting.
- Stronger host-loss recovery/availability only with suitable existing independent resources, a specified security-authority durability boundary and measured recovery tests. No new mandatory service or unconditional guarantee is introduced here.

Leave these items deferred when feasibility fails. Research findings may justify explicitly removing an item rather than keeping it as an implied future promise.

## 9. Handoff to phases, sprints and agents

This document provides scope for the planned `Documents/Implementation/` files. It does not create those files or assign completed work. Preserve the phase inventory already defined in the README.

| Planned phase file under `Implementation/` | Scope contribution |
|---|---|
| `Phase_00_Feasibility_and_Store_Access_Validation.md` | M0; validate independent source candidates, mail/build/backup routes and host prerequisites; record blockers before dependent work |
| `Phase_01_Foundation_and_Tooling.md` | Repository/tooling, shared types, environment isolation and durable service foundations |
| `Phase_02_Design_System_and_Shared_Components.md` | Accessible tokens/components and required UI states |
| `Phase_03_Authentication_and_App_Shell.md` | Verified restricted account lifecycle, server isolation and client shells |
| `Phase_04_Product_Catalog_and_Store_Links.md` | Owner-scoped items/categories, structured identity and safe links |
| `Phase_05_First_Store_Adapter_and_Price_Collection.md` | First approved source and attributed valid observations; M2 source capability |
| `Phase_06_Scheduling_and_Collection_Reliability.md` | Backend independent collection, durable leases/retries, sharing and capacity/freshness |
| `Phase_07_Multiple_Stores_and_Price_Comparison.md` | Second independently approved source and exact equivalent ranking |
| `Phase_08_Price_History_Charts_and_Buying_Signals.md` | History, bounded calculations and honest buying signals |
| `Phase_09_Alert_Rules_and_Telegram_Notifications.md` | Personal episode rules, in-app records, verified destinations and safe live delivery |
| `Phase_10_Web_Dashboard_and_User_Settings.md` | Integrated complete responsive web shopping loop and settings; M3 when applicable gates pass |
| `Phase_11_React_Native_Mobile_App.md` | Included native journeys, shared-contract parity, signed Android/device/update verification |
| `Phase_12_End_to_End_Testing_and_Hardening.md` | Integrated acceptance, security/concurrency/performance/recovery evidence; M4 readiness |
| `Phase_13_Deployment_and_Release_Verification.md` | Authorized existing-host release, operational verification and operator handoff; M5 |

Tests, accessibility, authorization and failure behavior belong in each affected phase. Phase 12 consolidates integrated evidence; it is not the first phase allowed to test or secure the product. Phase 10 integrates web flows already delivered with feature phases rather than postponing all feature UI. Phase 11 must reuse contracts and domain decisions established earlier, while native build feasibility is checked in Phase 00.

Each phase plan must divide work into reviewable sprints and tasks with identifiers such as `P04-S01-T001`. Each task states objective, dependencies, owning specification sections, expected modules, acceptance criteria, appropriate verification, evidence and documentation/progress updates. A sprint is an execution grouping; it does not create a calendar commitment.

Agents must follow `AGENTS.md` and the planned `Implementation/AGENT_PROTOCOL.md`, master plan, decision/blocker/progress/handoff files. Search for moved files before treating a required contract as missing. If it is genuinely absent, record the blocker and proceed only with independent authorized work; do not invent tasks, runtime contracts or live acceptance results.

Future implementation plans must distinguish:

- Included implementation that can proceed with deterministic fixtures.
- Provider/device/resource-dependent work requiring verified prerequisites.
- Live acceptance that cannot pass on fixtures.
- Operational acceptance that requires an actual safe restore and measured workload.
- Optional roadmap work excluded from the assigned MVP phase.

Only record `DONE` after implementation and applicable acceptance checks pass with evidence. A missing live/store/device gate remains `BLOCKED` or `IN PROGRESS` as appropriate; all checked coding tasks do not make the release ready. Documentation authoring does not contribute implementation progress.

## 10. MVP acceptance and evidence package

Use `AS-001` through `AS-015` from documents 02, 10 and 28. This table names evidence obligations without replacing their exact procedures.

| Acceptance group | Scenarios | Required evidence |
|---|---|---|
| Privacy and sharing | AS-001, AS-009 | Two accounts, negative authorization, owner-scoped decisions and safe shared-target lifecycle |
| Product and price meaning | AS-002, AS-003, AS-004 | Variant contradiction, unknown shipping, common price basis and inclusive threshold boundary |
| Collection/delivery failures | AS-005, AS-006, AS-007, AS-011 | Idempotency, uncertain delivery, failed refresh, quiet hours/cancellation, closed clients and crash recovery |
| Historical readiness | AS-008 | Correct insufficient-data state and documented valid/invalid weighted baseline fixtures |
| Clients and unsupported sources | AS-010, AS-012, AS-013 | SSRF boundaries, committed cross-client change/conflict and safe unsupported bookmarks |
| Actual live capability | AS-014 | Independent two-store live observations, exact equivalence, eligible comparison and qualifying Telegram price-alert receipt |
| Operational recovery | AS-015 | Isolated verified restore with effects disabled, reconciled deletion/revocation and measured supported RPO/RTO |

AS-014 must record approved URLs/context, source method, observation times, actual values and identity evidence; rule/version, event/delivery references, provider result and receipt confirmation. Redact secrets and destination details. Do not alter source facts or invent a discount to force a message. A safe authorized threshold can qualify a real observation; describe the test configuration honestly.

Use document 28's deterministic, real PostgreSQL, web/native, live and operational verification boundaries. Ordinary CI tests must not collect stores, send authentication messages or deliver real Telegram notifications by default. Live checks require the controlled execution configuration and authorization already specified elsewhere; a roadmap does not grant it.

The final release evidence package must contain:

1. Release artifact identifiers, API/schema compatibility, supported web/Android versions and exact tested device/browser matrix.
2. Store approval/support matrix with context/profile limitations and current live evidence for both required sources.
3. Individual requirement-to-task-to-check links through document 32, including NFR/BR coverage and any blocked results.
4. Mail/Telegram lifecycle results, privacy/security/URL checks and durable job/delivery failure tests.
5. Frozen workload/admission/performance limits and measurements on the existing target.
6. Deployment/migration/rollback, retention, independent backup and isolated restore measurements with declared failure boundaries.
7. User-facing limitations, native install/update instructions, operator runbooks and actionable handoff.

No pending hard gate or unsupported mandatory journey is compatible with the label “verified full MVP.” Release documentation must identify limitations precisely, including unvalidated stores, unsupported profiles/platforms, insufficient real history and recovery prerequisite boundaries.

## 11. Success measures

Evaluate usefulness through actual owner workflows and bounded operational evidence, rather than invented adoption targets or savings promises.

| Measure | Evidence and interpretation |
|---|---|
| Private shopping loop works | Owner saves an exact product and two supported links, sees attributable comparison/history, configures a rule and receives its qualifying notification |
| Clients agree | Web and Android show the committed backend values and handle a concurrent-edit conflict without losing newer data |
| Product meaning is trustworthy | Contradictory/unknown variants, conditional totals, stale prices and insufficient history are excluded or labeled correctly |
| Collection is dependable within scope | Approved cadence/freshness, backlog, failure/retry and restart measurements meet frozen limits; denominator and observation period are recorded |
| Alerts remain personal and controlled | No cross-owner leakage or duplicate logical episode in acceptance; pause/relink/expiry and uncertainty behavior match contracts |
| Operations are maintainable | Operator can diagnose/disable a source, deploy compatibly, enforce retention and execute the supported isolated recovery procedure |
| Spending constraint holds | All required resources and delivery/build routes have a validated no-additional-spending path and bounded failure behavior |

Actual purchase savings may be noted by the owner, but are not a release acceptance metric: the app cannot establish an unobserved counterfactual checkout price or guarantee future discounts.

## 12. Scope changes and release decisions

Before adding a deferred feature or reducing coverage, write a concrete change proposal: user need, affected requirement IDs, feasibility/cost/privacy implications, contracts, tasks, acceptance evidence and release-label impact. Follow existing user authorization and agent rules; this document adds no separate approval ritual for routine work already in scope.

For an approved material change, update this document and the owning requirements/domain/model/API/client specifications together, then synchronize the decision log, traceability, phase plan, progress and handoff. Do not implement an undocumented enum, endpoint or default and promise to repair the documents later. Preserve existing IDs; add new requirement IDs for new obligations rather than repurposing old ones.

If changing a core requirement, make the deferral explicit and explain which original user outcome remains incomplete. A one-store or web-only release can be useful but must keep its limited classification. Lowering a gate merely because an adapter is blocked, mail is unavailable or an Android build fails does not complete the original MVP.

Document 32 and the implementation-control/phase files remain planned until separately authored. The next planning work should translate this scope into traceable dependencies and reviewable tasks, with every unverified resource/provider gate carried forward as an explicit blocker.
