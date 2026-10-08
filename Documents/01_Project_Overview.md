# 01 — Project Overview

## Personal Price Tracker

| Field | Value |
|---|---|
| Working project name | Personal Price Tracker; final product name is undecided |
| Document version | 1.0.0 |
| Date | 2026-10-01 |
| Document type | Product vision, scope, objectives, and system overview |
| Project stage | Documentation and feasibility planning |
| Intended location | `Documents/01_Project_Overview.md` |
| Audience | Product owner, implementation agents, reviewers, and operators |
| Governing documents | [AGENTS.md](../AGENTS.md), [documentation index](README.md) |

This document establishes the product direction. It does not certify store support, provider availability, or completed implementation. Detailed requirements belong in document 02; exact release boundaries belong in document 31. Referenced specifications are being authored separately.

## 1. Executive summary

Personal Price Tracker will help a user decide when and where to buy products they already need. The user creates a private catalog, adds links to equivalent products from different stores, and chooses when to receive alerts. A shared backend collects supported price observations, maintains history, evaluates personal alert rules, and serves both the website and phone app.

The central question the product should answer is:

> “For this exact product I regularly buy, which tracked store has the lowest comparable observed price, and is that price low compared with the history we have recorded?”

The intended clients are React for the web and React Native for mobile, with Node.js preferred for the backend. The system must fit within the user's existing server and domain budget, with no required additional spending. Telegram is the preferred external alert channel to validate first.

The main uncertainty is dependable access to store data. Each store requires its own feasibility assessment. The product must clearly distinguish supported automated tracking from unsupported links, stale observations, and manual entries.

## 2. Problem statement

The user buys some products every month or quarter. Discounts appear at different times across stores, making it difficult to know whether today's offer is useful or merely looks attractive compared with an advertised reference price.

The current manual process involves repeatedly opening store pages, checking whether listings are the same variant, remembering earlier prices, and deciding whether to buy now. This takes time and can miss short-lived opportunities.

The user wants a personal catalog centered on their own saved products, rather than a general feed of deals. Existing services, including BuyHatke, are inspiration for the problem space; this specification makes no claim that competitors lack a particular feature. The project is justified by the user's desired workflow, ownership, and budget constraints.

## 3. Vision and objectives

Create a reliable personal purchase-planning tool that explains its price comparisons and helps users act on relevant information without requiring constant manual checking.

| Objective | Intended outcome |
|---|---|
| O01 — Personal catalog | Users organize products they actually intend to buy and maintain their own store links. |
| O02 — Useful comparison | Users compare equivalent variants using clearly identified price components and observation times. |
| O03 — Recorded history | Users see observed price changes and understand gaps or insufficient data. |
| O04 — Relevant alerts | Users receive notifications only for their enabled product rules and verified destinations. |
| O05 — Shared experience | Web and mobile use the same account, catalog, history, and settings through one backend. |
| O06 — Budget compliance | Required functionality fits the existing infrastructure budget without automatic paid fallback. |
| O07 — Maintainable delivery | Agents build from explicit specifications, preserve progress, and provide verification evidence. |

Success means more informed purchasing decisions and less repeated checking. The product does not promise a particular amount of savings or guarantee the lowest future price.

## 4. Intended users and operating context

### Primary user

An individual who regularly buys products such as supplements, household supplies, personal-care products, or other repeat purchases and wants to compare their saved listings over time.

The initial planning context is Indian shopping sites and prices in INR. Supported currencies, locations, and formatting rules must be finalized in the price and data-model specifications. Cross-currency conversion is outside the proposed initial scope.

### Account model

The first user may be the owner of the server. Nevertheless, every catalog, category, alert, and notification destination must be associated with its owner. If additional accounts are enabled, one user's private data must not become visible to another user.

Public store observations may be reusable internally where the same listing and price context apply. Sharing an observation must not expose which users follow it or their personal thresholds.

### Operator

The operator maintains the server, credentials, backups, store adapters, and delivery configuration. This role does not imply a customer-facing administration dashboard in the first release. Operational tooling and access permissions will be specified separately.

Public registration, expected account count, catalog limits, server capacity, and initial mobile operating-system coverage remain planning decisions.

## 5. Confirmed direction and decisions still open

| Area | Current direction | Still to resolve |
|---|---|---|
| Web | React website | Framework, component stack, and supported browser matrix |
| Mobile | React Native phone app using the shared backend | Android/iOS release order, builds, installation, and updates |
| Backend | Node.js preferred | Framework, runtime version, worker and queue design |
| Database | Durable history and private account data required | Engine, schema, retention, and backup strategy |
| Hosting | Existing user-owned server and domain | Operating system, resources, network access, and deployment configuration |
| Authentication | Email/password with email verification or OTP requested | OTP purpose, delivery route, recovery, and session contracts |
| Product input | User supplies product details and store links | Metadata extraction and optional discovery behavior |
| Candidate stores | Amazon, Flipkart, Myntra, Nutrabay, and other user-requested stores | Per-store permitted access, reliability, and support status |
| Collection | Requested 30-minute or hourly checks | Supported intervals, quotas, capacity, and freshness thresholds |
| Notifications | Telegram preferred | Account linking, delivery behavior, and verified cost conditions |
| Budget | No required spending beyond existing server/domain | Feasible external services and mobile distribution route |

Google login, phone login, SMS, WhatsApp, email alerts, and native push are options to evaluate, not committed integrations. No provider is assumed to be permanently free or unlimited.

## 6. What “real price” means in this product

The product must show a price with enough context for the user to interpret it correctly. A number extracted from a listing is not automatically the final amount a particular user will pay.

| Term | Product meaning |
|---|---|
| Observed listed price | A price obtained from a specific source at a recorded time for an identified listing and variant. |
| Conditional offer | A discount dependent on an action or eligibility, such as a coupon, membership, payment method, or quantity. |
| Known payable total | A total calculated only when all required components and applicable conditions are known. |
| Comparable price | A price that meets the documented variant, currency, availability, context, and freshness rules. |
| Historical low | The lowest valid observation within an explicitly stated recorded period and scope. |
| Buying signal | A documented interpretation of available observations, such as a target being met or a price being below a historical baseline. |

The system must preserve product variant, seller where relevant, availability, currency, observation time, source, and any known location or eligibility context. Unknown delivery charges or unavailable price components must remain unknown.

“Lowest price” must be qualified as the lowest comparable observed price among the tracked supported listings. “Historical low” must not imply an all-time market low when the system has only a limited observation period.

History begins with valid collection or a separately approved import with provenance. The system must not invent earlier prices. Sparse history should produce an insufficient-data state instead of a confident recommendation.

Exact normalization rules and buying-signal formulas belong in documents 16 and 17.

## 7. Example user journey

The following prices are fictional examples for explaining behavior. They are not current store prices or release constants.

1. The user creates an account and completes the specified verification flow.
2. They add “Nutrabay whey protein, 1 kg, chocolate” to a Supplements category.
3. They paste store links for that exact product. Each link is checked for support, safety, and variant identity.
4. A listing for 2 kg or a different flavor is flagged for review rather than silently treated as equivalent.
5. The user sets an example alert threshold of ₹1,800, selects an available checking interval, and links their Telegram destination.
6. The backend schedules supported collection even when both clients are closed.
7. A valid observation reports ₹1,750. The system checks the rule, data quality, availability, and duplicate-alert conditions.
8. If eligible, the alert identifies the product, store, observed price, time, and relevant conditions. Unknown shipping remains visible as unknown.
9. The user opens the app to compare current observations and view the recorded history. A below-usual signal appears only if its historical-data requirements are satisfied.
10. The user follows the store link, confirms the current checkout amount, and completes the purchase on the store's site or app.
11. They can pause tracking, change the threshold, or keep the item in the catalog for a future purchase.

The tracker does not place the order or handle payment. A price can change between collection, notification, and checkout.

## 8. Functional scope

The following capabilities form the proposed product baseline. Document 02 will turn them into detailed requirements, and document 31 will finalize release inclusion and deferrals.

| Module | Expected capability |
|---|---|
| Accounts | Register, verify, sign in, sign out, recover access, and manage account settings. |
| Personal catalog | Create, edit, categorize, archive or remove tracked products, with clearly defined lifecycle behavior. |
| Store listings | Attach multiple links to a product, identify variants, and display support and tracking status. |
| Collection | Obtain observations through validated adapters and record successful checks separately from failed attempts. |
| Comparison | Compare eligible listings and explain exclusions such as mismatched variants or stale data. |
| History | Display recorded prices over selected periods with source labels and visible gaps. |
| Buying signals | Explain target-price and historical-baseline signals without predicting guaranteed future outcomes. |
| Personal alerts | Configure product rules, pause them, select destinations, and review delivery status. |
| Web experience | Provide catalog, product detail, comparison, history, and settings screens. |
| Mobile experience | Provide the agreed native workflows using the same backend and ownership rules. |
| Operations | Observe collection and delivery failures, manage configuration, and recover stored data. |

Recurring purchases motivate the catalog. Automatic replenishment, stock estimation, subscriptions, and repeat ordering are not implied by this scope.

### Deferred or optional capabilities

- Automatic search for matching listings from only a product name.
- Extra notification and sign-in providers after feasibility and cost validation.
- Browser extensions, direct share-sheet capture, and advanced offline behavior.
- Purchase logging, replenishment reminders, or budget reports.
- Additional currencies, regions, store integrations, and sophisticated forecasting.

These may be considered in the roadmap. They must not become hidden prerequisites for the first usable release.

### Outside the proposed scope

- Tracking every product or every store on the internet.
- Guaranteed collection of prices visible only inside third-party apps or private accounts.
- Circumventing access restrictions to keep an adapter working.
- Automatic checkout, payment processing, or storing retail-account credentials.
- Paid AI, paid scraping infrastructure, or paid messaging as required dependencies.
- A public deal feed, advertising platform, or affiliate monetization system.
- Guaranteed cheapest-ever prices, future-price predictions, or universal pre-existing history.

## 9. System overview

The system has one logical backend serving both clients. Collection and notification workers may run as separate processes on the existing server while sharing the approved contracts and persistence model.

| Part | Responsibility |
|---|---|
| React web client | Account access, catalog management, comparisons, charts, and settings. |
| React Native client | Native presentation of the agreed workflows and secure platform-specific account handling. |
| Shared API | Authentication, ownership enforcement, validation, and access to catalog and price data. |
| Scheduler and workers | Select due listings, run bounded collection jobs, and recover from interruptions. |
| Store adapters | Isolate source-specific access and extraction behind a common interface. |
| Price and signal services | Validate observations, build comparable views, and evaluate documented buying signals. |
| Alert and delivery services | Evaluate personal rules, manage delivery attempts, and prevent avoidable duplicate alerts. |
| Database | Persist accounts, private catalog associations, listings, observations, rules, and operational state. |
| Operational tools | Support configuration, health checks, logs, backups, restoration, and incident diagnosis. |

The normal flow is: a user saves a listing; the backend validates it; a worker obtains an observation; the system validates and stores it; eligible rules are evaluated; delivery jobs are created; both clients read the resulting state through the API.

Authoritative scheduling, price calculations, and alert evaluation must not depend on the mobile app remaining open or a browser tab staying active. Exact process boundaries, deployment units, schemas, and libraries belong in documents 03–07, 09, 25, and 26.

## 10. Feasibility and fallback approach

Store access must be established before dependent implementation is presented as viable. Phase 00 will investigate official or otherwise permitted data routes, practical collection reliability, contextual differences, and resource costs for each candidate integration.

Providing a product URL does not itself establish permission or a reliable extraction method. A web listing and a third-party app view must not be assumed to expose the same price or access path.

| Situation | Required product behavior |
|---|---|
| Automated access is validated | Enable tracking within the documented support conditions. |
| Store has not been validated | Show pending or unsupported status; do not present fabricated automation. |
| Collection fails temporarily | Retain the last successful observation with its age; record the failed attempt separately. |
| Store blocks access or changes behavior | Pause or degrade the integration, expose its status, and investigate within permitted access rules. |
| Comparable price cannot be determined | Explain the missing information; avoid an unqualified ranking or alert. |
| No usable history exists | Show the collected data and an insufficient-history state. |

Manual entries and user-provided imports are fallback candidates for documents 11–14. If included, they must carry an explicit source label and separate validation rules. A manual catalog is a reduced capability, not proof that automated tracking has been delivered.

If no suitable automated source is validated, record that the core automation goal is blocked and present a concrete reduced-scope alternative for the owner's decision. Do not silently redefine success.

## 11. Budget and infrastructure boundaries

“No additional spending” means no required new paid service, subscription, messaging charge, proxy, build service, or distribution purchase beyond the server and domain the user already maintains. Existing resource availability must still be checked; storage, bandwidth, CPU, and maintenance effort are not unlimited.

Evaluate costs across development, builds, runtime, notification delivery, backups, and mobile installation. A time-limited trial must not be the foundation of a required feature. A free service must have documented limits and a defined response when those limits are reached. Do not automatically upgrade to a paid plan.

The deployment design must determine the available server resources, persistence locations, backup destination, and restore route. A second copy on the same server alone does not address total server loss; the no-additional-cost recovery plan must identify suitable existing storage or record the limitation.

No current provider price, quota, store permission, or app-distribution entitlement is certified by this overview. Verification and dated sources belong in documents 11, 12, 18, 19, and 24.

## 12. Quality expectations

| Area | Expected outcome | Detail owner |
|---|---|---|
| Accuracy | Valid observations, equivalent variants, explicit unknowns, and traceable calculations. | Documents 13, 16, 17 |
| Reliability | Durable work, bounded retries, visible failures, and recovery without silent data loss. | Documents 14, 15, 30 |
| Freshness | Users see observation age and collection status; requested frequency is distinct from actual success. | Documents 15, 16 |
| Privacy | Private catalogs, rules, and destinations remain isolated by account. | Documents 19, 20 |
| Security | Safe URL fetching, protected credentials, controlled sessions, and server-side authorization. | Documents 19, 20, 26 |
| Usability | Clear comparisons, accessible controls, responsive layouts, and useful empty/error states. | Documents 08, 21–24 |
| Performance | Workload limits and response-time targets reflect measured server capacity. | Documents 02, 11, 28, 30 |
| Maintainability | Adapter boundaries, shared contracts, relevant tests, and synchronized documentation. | Documents 09, 14, 25–28 |
| Recoverability | Backups and restore procedures are tested against agreed recovery targets. | Documents 29, 30 |

Numeric service targets, supported catalog sizes, retention periods, freshness thresholds, and recovery objectives must be defined in their owning specifications before related acceptance gates. They must not be invented in implementation code.

## 13. Success measures and release evidence

| Measure | Evidence of success |
|---|---|
| Personal workflow | A user can create a catalog item, attach supported listings, configure an alert, and manage it from the agreed clients. |
| Automated collection | A validated live source produces attributable observations through the scheduled backend workflow. |
| Cross-store comparison | At least two validated store integrations supply equivalent listings in a demonstrated comparison. A single-store milestone is labeled accordingly. |
| Price explanation | The interface identifies source, time, currency, variant, known conditions, and missing cost components. |
| Alert usefulness | A qualifying observation triggers the intended user's enabled rule; invalid, stale, or repeated data follows the documented suppression policy. |
| Delivery | A verified destination receives an authorized test notification; provider acceptance is distinguished from proof that a user read it. |
| Shared state | Changes made through one client are reflected through the shared backend in the other under the documented synchronization behavior. |
| Isolation | Tests demonstrate that one account cannot access or modify another account's private resources. |
| Recovery | Documented restart and restore exercises produce the expected state and expose any gaps. |
| Cost compliance | The release lists required dependencies and demonstrates that they fit the approved budget and available resources. |

Operational measurements should include successful and failed collections, observation age, job backlog, alert delivery outcomes, and storage growth. Thresholds and denominators belong in the monitoring specification.

Savings may be measured later if users record purchases and a valid comparison basis exists. Do not claim financial savings from a notification alone.

## 14. Main risks and unresolved decisions

| Risk or decision | Impact | Planned response / owner document |
|---|---|---|
| Store access is unavailable or unstable | Core tracking may work for fewer stores than requested. | Validate early and publish support status; 11–14. |
| Wrong variant or conditional price | Comparison or alert can mislead the user. | Enforce equivalence and price-context rules; 13, 16. |
| Little or incomplete history | A “cheap compared with usual” signal may lack evidence. | Define coverage requirements and visible gaps; 17. |
| Duplicate, delayed, or failed notifications | User trust and usefulness decline. | Specify delivery state, retries, suppression, and preferences; 18. |
| Email delivery is not viable within budget | Verification and recovery flows may be blocked. | Validate delivery before dependent auth acceptance; 11, 19. |
| Mobile build or distribution exceeds constraints | Native release scope may require adjustment. | Assess each platform and installation route; 24, 31. |
| Server capacity or backup resources are insufficient | Freshness, reliability, or recovery targets cannot be met. | Measure resources and set explicit limits; 11, 29, 30. |
| Agents implement conflicting assumptions | Clients, adapters, and contracts diverge. | Maintain authoritative specs, decisions, task references, and evidence; AGENTS.md and implementation protocol. |

The owner must ultimately settle product name, release platform coverage, account scale, release store coverage, and any material scope change. Agents should resolve routine implementation details within documented constraints and record their rationale.

## 15. Delivery approach and document boundaries

The agreed plan starts with Phase 00 feasibility, followed by foundations, design system, authentication, catalog, first-store collection, reliable scheduling, additional stores, history, alerts, complete web workflows, the native client, integrated hardening, and deployment verification.

The phase index is in [README.md](README.md). Detailed ordering, dependencies, and release gates belong in [00_Master_Implementation_Plan.md](Implementation/00_Master_Implementation_Plan.md). Every phase will contain sprints and tasks with specification references, acceptance criteria, and progress updates.

The application will be implemented by agents. A phase file must provide enough context for an agent to continue safely, but it cannot replace reading the referenced requirements or inspecting existing code. Planning does not count as implementation, and mock integrations do not establish live readiness.

This overview owns product intent and high-level boundaries. The next specification, [02_Features_and_Requirements.md](02_Features_and_Requirements.md), will define the detailed requirements. Final release inclusion belongs in [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md), and requirements-to-task-to-test coverage belongs in [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md).

**Product principle:** help the user buy the products they need using relevant, explainable, and honestly limited price information.
