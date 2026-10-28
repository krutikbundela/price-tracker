# 03 — Technology Stack

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date / external documentation checked | 2026-10-01 |
| Status | Selected planning baseline; exact dependency lock and deployment validation pending |
| Intended location | `Documents/03_Tech_Stack.md` |
| Inputs | [Project overview](01_Project_Overview.md), [requirements](02_Features_and_Requirements.md), [AGENTS.md](../AGENTS.md) |
| Scope | Technology choices, rationale, compatibility, costs, dependencies, and implementation constraints |

This document selects the stack for the new price-tracking project. The Saar reference project's MERN stack is not inherited. Exact package patches must be resolved and tested during foundation work; this document is not an installed dependency manifest or evidence of working store integrations.

Numbered source references identify official documentation or maintainer repositories checked for this document. Design decisions and tradeoffs are project judgments, not vendor guarantees. Provider conditions must be rechecked when implementation or release begins.

## 1. Selected stack at a glance

**Use TypeScript throughout, React with Vite for the web, React Native with Expo for mobile, Node.js with Fastify for the API and workers, and self-hosted PostgreSQL for application data and durable jobs.**

| Layer | Selection | Purpose |
|---|---|---|
| Language | TypeScript, strict mode | Shared types and consistent development across clients and backend |
| Runtime | Node.js 24 LTS | API, background workers, development tooling |
| Workspace | pnpm workspaces | One repository and lockfile, separate applications and shared packages |
| Web | React 19.2 family + Vite + React Router | Client-rendered application served as static assets |
| Web styling | Tailwind CSS 4 + Radix Primitives | Theme tokens, accessible interaction primitives, responsive components |
| Mobile | Expo SDK 57 + its supported React Native 0.86 / React 19.2 combination | Native app with local build capability |
| Mobile UI | React Native primitives, StyleSheet, shared design-token values | Native presentation without importing browser-only components |
| Server state | TanStack Query 5 | API reads, caching, mutations, and invalidation in both clients |
| Local UI state | React state, reducers, and narrowly scoped context | Temporary UI state; no separate global state library initially |
| Forms | React Hook Form + Zod | Form state and validation using shared contract schemas |
| API | Fastify 5, REST/JSON | Shared authenticated service for web and mobile |
| Contracts | Zod 4 + compatible Fastify type provider + OpenAPI | Runtime validation, typed DTOs, generated API description |
| Database | PostgreSQL 18, self-hosted | Users, catalogs, listings, observations, rules, sessions, and operational records |
| Data access | Drizzle ORM + node-postgres (`pg`) | Typed SQL access and reviewed migrations |
| Jobs | pg-boss on PostgreSQL | Durable collection, alert evaluation, and delivery jobs |
| Collection | Bounded Node HTTP client + Cheerio; Playwright only where justified | Supported JSON/HTML extraction; conditional browser rendering |
| Notifications | Telegram Bot API through a small backend transport | Personal external price alerts |
| Authentication email | Nodemailer SMTP transport | Verification and recovery through a separately validated mail service |
| Authentication primitives | Argon2id, Node crypto, database-backed opaque sessions | Password protection, secure random tokens, revocable sessions |
| Web charts | Recharts | Price-history visualization |
| Native charts | A small shared-contract chart component using `react-native-svg` | Native history rendering with accessible text summaries |
| Tests | Vitest, Testing Library, Fastify injection, real test PostgreSQL, Playwright; Jest/Expo preset for native | Layer-appropriate verification |
| Deployment | Docker Engine + Compose on an existing Linux server; Caddy 2 | Repeatable services, static web hosting, reverse proxy, HTTPS |
| Logs and operations | Pino JSON logs, health endpoints, bounded log retention, PostgreSQL backup tools | Initial diagnostics and recovery without a hosted monitoring dependency |

The initial runtime has one database and no Redis dependency. This reduces the number of services the owner must operate. It does not eliminate resource limits or make the server highly available.

## 2. Why these choices fit the project

### Node.js and TypeScript

The requested work consists mainly of HTTP calls, validation, scheduling, database access, and message delivery. Keeping these services in Node.js allows agents to share contract definitions and selected pure logic with both React clients. Python is not required for the baseline. A separate Python service would need a concrete capability that justifies its operational cost.

Node's release page identifies version 24 as LTS and version 26 as Current at the checked date. Node recommends production use of supported LTS lines. Select Node 24 and update within that line through tested maintenance releases. [S01]

### Fastify

Use one modular API application rather than a microservice per feature. Fastify provides the routing/plugin foundation, with validation and logging integrated into the project configuration. Its LTS policy follows supported Node release lines, but exact plugins and Node 24 must still pass our compatibility gate. [S03]

Express could implement the same product. Fastify is selected to standardize schema-driven routes, test injection, and modular registration. Do not install Express or NestJS alongside it as a second API framework without a documented architecture change.

### PostgreSQL

The domain has strong relationships: users own catalog associations and rules; listings have many time-ordered observations; delivery records refer to alert events and destinations. PostgreSQL is selected for relational constraints, transactions, and SQL reporting, and can also host the job queue.

Use standard PostgreSQL tables and indexes initially. MongoDB, a time-series extension, and a separate analytics database are not required. This is a project fit decision, not a claim that those alternatives cannot work. PostgreSQL 18 is a supported line; the official policy recommends keeping its maintenance release current. Its license permits use without a database subscription. [S02, S04]

## 3. Version and compatibility policy

### Baseline release lines

| Component | Selected line or rule | Compatibility notes |
|---|---|---|
| Node.js | 24 LTS | Pin an exact supported patch in runtime/tool configuration and release images. |
| PostgreSQL | 18 | Pin maintenance release and image digest; upgrade with reviewed database procedures. |
| Fastify | 5 | All `@fastify/*` plugins must declare compatibility with the selected Fastify major. |
| Expo | 57 stable | Select its supported native package set as a unit. No beta/canary dependency by default. |
| React Native | Expo 57-supported 0.86 line | Resolve the exact patch through Expo's compatibility tooling. |
| React | 19.2 family | Expo's checked matrix lists React 19.2.3 for SDK 57. Pin compatible patched versions; never force an unrelated React version into native. |
| Vite | Supported stable release compatible with Node 24 and React | Freeze exact version after the web production build passes. |
| Tailwind | 4 | Use the Vite integration; this is the web styling stack only. |
| TanStack Query | 5; web pin 5.105.0 in P03-S02-T005 | React peer ^18 or ^19. Use this same compatible release when native query integration is implemented; no second state manager or persistence plugin. |
| Zod | 4 | If using Fastify type-provider version 7 or newer, satisfy its Zod 4.2+ requirement. |
| Drizzle ORM / Drizzle Kit | Compatible stable pair | Do not copy `@rc` tags from documentation into production manifests. |
| pg-boss | Stable version compatible with Node 24 / PostgreSQL 18 | Freeze exact release and queue schema lifecycle in Phase 01. |
| TypeScript, pnpm, other tools | Supported stable versions compatible with the whole workspace | Record exact versions after installation and verification. |

Expo's SDK table ties each SDK to a specific React Native and React combination. Its SDK 57 table also lists Android 7+, iOS 16.4+, and Xcode 26.4+ as platform/tool baselines. These are upstream constraints, not our tested device coverage. Document 24 must confirm the user's actual devices and build hardware. [S05]

The checked Vite guide lists Node requirements satisfied by the selected Node 24 line; individual templates may impose additional constraints. The pg-boss repository lists Node 22.12+ and PostgreSQL 13+ as minima. These minima support the selection but do not replace integration tests. [S06, S07]

The Fastify Zod provider documents different compatibility ranges and response-serialization behavior across versions. Pin it together with Zod and test both request validation and response serialization. Avoid transformations that make wire types ambiguous. [S08]

### Freeze process

During foundation work, the implementing agent must:

1. Resolve stable releases in the selected lines and inspect engines, peer dependencies, licenses, and relevant advisories.
2. Pin the package manager in `packageManager`, commit `pnpm-lock.yaml`, and record the Node version in repository/runtime configuration.
3. Record exact direct dependency versions and container digests in this document or the phase evidence referenced here.
4. Validate installation, TypeScript compilation, web production build, API startup, database migration, queue round-trip, and a native development build against the chosen SDK.
5. Run Expo's compatibility checks and verify there is no accidental duplicate React/native module in the app bundle.
6. Use frozen-lockfile installs thereafter; handle dependency/security upgrades as reviewed changes.

Do not use floating `latest` tags, `--force`, or ignored peer errors to declare a compatible production stack. An exact untested package list would give false certainty; resolving the lockfile is an explicit Phase 01 deliverable.

## 4. Web application

### Application and routing

Build a React single-page application with Vite. Serve its compiled files from Caddy, with `/api/` routed to Fastify on the same origin. Use React Router's declarative routing for protected screens, navigation, and route-level loading boundaries. The selected approach does not require server rendering or a second Node web server. [S06, S09]

The private dashboard does not currently justify a Next.js or React Server Components dependency. A public marketing site with separate SEO requirements can be assessed later.

### Styling and components

Use Tailwind 4 with its Vite plugin. Define semantic tokens once in document 21, then represent them as CSS variables for web and typed values for native. Radix Primitives provide the basis for appropriate web dialogs, menus, tabs, and other accessible interactions. Components still require application-specific keyboard, focus, and screen-reader testing. [S10, S11]

Use small local wrappers for consistent variants; add `clsx`, `tailwind-merge`, and `class-variance-authority` only with a defined component use. Do not mix Material UI, Emotion, or a second design system into the baseline.

### Forms and charts

Use React Hook Form with Zod and compatible resolvers. Server validation remains authoritative. Avoid embedding API requests or price calculations inside form components. React Hook Form's maintainer project supports web and React Native usage. [S12]

Use Recharts for browser charts. Keep `react-is` aligned with the installed React version as the maintainer recommends. Chart data comes from backend-defined aggregation; tooltips must expose time, currency, source, and gaps. [S13]

P02-S03-T004 installs Recharts **3.10.1** and `react-is` **19.2.3** only in the web package. Its Redux Toolkit **2.13.0** transitive dependency needs the reviewed declaration-only patch in `apps/web/patches/`, recorded by pnpm's `patchedDependencies` and lockfile. Three optional-property declarations in each ESM/CommonJS type entry are corrected for the strict exact-optional compiler; runtime JavaScript is unchanged. Application compiler flags and dependency families are unchanged. Redux is internal to Recharts; it is not an application state store. Remove the patch only after an approved compatible dependency change passes strict compilation and the chart gate. See DEC-031 and the owning task evidence.

## 5. Native application and distribution

Use Expo SDK 57 with Expo Router and native React Native components. Expo is the development framework; paid Expo Application Services are not a required runtime or build dependency. Local compilation uses installed Android tooling or Xcode. Release signing must be configured separately from a successful debug build. [S05, S14]

Native styling uses `StyleSheet` and shared token values. Web Radix components, Tailwind DOM markup, and Recharts are not native components. Use `react-native-svg` for the initial simple line chart, backed by the same server data and text summary; it is documented in Expo's supported-library reference. Complex chart interaction should be justified before adding another native rendering engine. [S15]

Use `expo-secure-store` for native session credentials. General app preferences may use ordinary local storage, but credentials must not be placed there. SecureStore is a device credential-storage mechanism, not the source of account truth or a backup system. [S16]

P03-S02-T006 pins `expo-secure-store`57.0.4 and `expo-crypto`57.0.4 within the installed Expo57.0.27 dependency map, plus the existing Zod4.6.5 for the local envelope. The adapter uses asynchronous native random bytes; the pinned synchronous Crypto helper has a development fallback and is not used for credentials. Native lifecycle/backup qualification remains P11; no emulator is required for the injected controller checks. See [D24](24_Mobile_Application_and_Distribution_Spec.md#p03-controller-implementation-boundary--2026-10-29).

The2026-10-29 online Expo checker recommends newer57-family patches for existing framework packages and returns nonzero. Preserve the assigned frozen pins; [BLK-008](Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md#blk-008--remote-expo57-patch-recommendations-differ-from-the-frozen-baseline) records the exact differences and controlled revalidation condition. Installed-map compatibility and actual test/export evidence are separate from this unpassed online recommendation check.

### Distribution decision

| Route | Decision for this budget |
|---|---|
| Local Android development and signed APK | Preferred first native feasibility route, using existing hardware and target devices. Validate installation and updates. |
| Hosting a signed Android APK on the existing server | Candidate personal distribution route; Android documents website distribution, but device/user opt-in and current verification requirements must be checked. |
| Google Play | Not a zero-new-cost default: Google lists a US$25 one-time registration fee. An already-owned eligible account would require separate confirmation. |
| Local iOS development | Conditional on access to compatible macOS/Xcode hardware and the required signing setup. Do not assume the Linux server can build iOS binaries. |
| Standard Apple Developer Program distribution | Not a zero-new-cost default: Apple lists US$99 per membership year, with regional pricing and limited waiver eligibility. Do not assume a waiver. |
| Mobile browser | Available through the responsive web app. This does not satisfy native-app completion criteria. |

Sources: Android distribution and verification [S17, S18], Google Play [S19], Apple membership [S20], Expo local builds [S14].

Android verification conditions are evolving. The checked official page describes a limited-distribution route for up to 20 devices without a registration fee, alongside a broader verification rollout. Treat that as a route to validate for the user's actual audience, region, and devices, not a permanent unrestricted exemption. Document 24 owns the release decision. [S18]

Prefer full signed-binary updates for the initial native release. Do not make hosted OTA updates, EAS Build quotas, or an Expo Go session prerequisites for continued production use. Preserve signing keys in the recovery plan.

## 6. Client state and shared packages

Use TanStack Query for server-owned state in both clients. Its React Native guidance requires integration with native connectivity and app-focus behavior; those signals must be configured, not assumed to behave like browser events. [S21]

| State | Owner |
|---|---|
| Catalog, observations, alerts, account preferences | Shared backend; cached with TanStack Query |
| Form edits and field errors | React Hook Form |
| Open modal, selected local tab, transient control state | React state or reducer |
| Web search/filter navigation | URL parameters where useful |
| Theme and cross-screen UI preference | Narrow React context, with server synchronization where specified |
| Credentials | HttpOnly cookies on web; SecureStore-backed native credential handling |

Do not duplicate the server catalog in Redux or Zustand. Add a dedicated client state library only if a concrete later workflow cannot be handled clearly by this baseline.

Use pnpm workspaces to share contracts, typed API helpers, pure formatting utilities, and token values. Keep database access, cryptography keys, adapters, and server configuration out of browser/native packages. Use peer dependencies correctly for any React-bearing shared package. Expo documents monorepo support, but workspace module resolution still needs validation. [S22, S23]

Use platform-specific auth transports behind a shared API-client interface. Invalidate the right query keys after mutations and clear account-scoped caches on logout/account switch. Query caching does not provide offline conflict resolution; document 07 owns that policy.

## 7. Backend API and contracts

Build a modular Fastify application with domain modules for accounts, catalog, listings, prices, history, rules, notifications, and operations. Use explicit service and repository boundaries. Worker entry points reuse business services rather than calling public HTTP endpoints to perform internal work.

Use Zod DTO schemas in a client-safe contracts package. Integrate them with `fastify-type-provider-zod`, register compatible validation and serialization compilers, and generate OpenAPI through compatible `@fastify/swagger` tooling. Generated output must match document 26; it must not become a conflicting second contract. [S08]

Use `@fastify/cookie`, `@fastify/helmet`, and a compatible rate-limit plugin where required. CORS is an allowlist for explicitly supported browser origins, not a replacement for authentication. Web is same-origin in production; development origins must be configured deliberately. Cookie-authenticated mutations require the CSRF design in document 19.

Use Pino through Fastify for structured logs and correlation IDs. Redact secrets, cookies, authorization headers, SMTP credentials, and Telegram bot-token URLs. A process-local rate limit may protect a single process, but OTP attempts and other security-critical counters must have durable/shared enforcement in PostgreSQL; they must not reset into unlimited access after restart.

Compile TypeScript to JavaScript for production. Use `tsx` only for development and explicitly defined maintenance scripts. Keep API and worker processes separate so a collection crash does not take down request handling.

## 8. Database and migrations

Use PostgreSQL 18 with separate databases or otherwise explicitly isolated resources for development, test, and production. The production database is private to the application network and is not exposed for direct client access.

Select Drizzle ORM with the `pg` driver and Drizzle Kit for reviewed SQL migrations. Drizzle documents both node-postgres and postgres.js drivers; choose node-postgres consistently. Its current documentation includes release-candidate installation examples, so the agent must deliberately select the stable ORM/Kit pair instead of copying `@rc`. [S24]

Design decisions to carry into documents 05 and 25:

- Use foreign keys and unique constraints for identities, associations, observation/job deduplication, and alert events.
- Store monetary values exactly, using integer minor units with an explicit currency/scale policy. Specify bounds, conversions, and JSON-safe DTO representation in document 25; never serialize a raw JavaScript BigInt or round money through binary floating point.
- Store instants with timezone-aware database semantics, exchange UTC timestamps, and retain the user's IANA timezone for quiet hours.
- Use indexes shaped around owner-scoped catalog queries and listing/time history queries; measure actual query plans.
- Use ordinary relational columns for core data and limited JSONB for source-specific metadata that truly varies.
- Keep sessions, challenge records, rules, alert events, and delivery outcomes durable.
- Review migrations before applying them. Never use automatic schema push or a development reset command against production.

Begin without partitioning, TimescaleDB, an external search engine, or a separate cache. Add them only when measured data volume or query behavior justifies a documented change. Queue and application schemas must have distinct migration ownership.

## 9. Durable work and scheduling

Select pg-boss because it uses the existing PostgreSQL database and offers durable job processing, scheduling, retry, and concurrency features. This avoids operating Redis solely for a queue. [S07]

Use separate logical queues for collection, evaluation, and delivery. Keep due-listing schedules and personal rules in application data. A bounded coordinator selects due work and submits jobs; a user's requested interval is not an independent forever-running timer in the API process.

Use a transactional outbox in application tables when business-state changes must result in work. A dispatcher submits outbox entries with stable application deduplication keys. Submission and completion retries remain safe through constraints and idempotent handlers. Do not perform an unprotected database-write-plus-enqueue sequence that can lose an alert on a crash.

Queue-level guarantees do not imply exactly-once HTTP effects at Telegram or a store. Keep alert identity, delivery attempts, uncertain outcomes, and retry/expiry policies explicit in document 18. An accepted external message cannot be retracted merely by rolling back a local transaction.

On one server, the initial worker can host the coordinator, consumers, and Telegram update receiver with clear lifecycle ownership. Prevent duplicate update receivers if worker replicas are added. Database pool totals, queue retention, and concurrency must fit the resource assessment in document 11.

## 10. Store adapters and collection tools

Use the following progression only for sources validated under document 12:

1. Prefer a usable permitted structured API or feed when available.
2. Use a constrained HTTP transport to retrieve supported HTML/JSON and parse it with Cheerio where appropriate.
3. Use Playwright with Chromium only when permitted browser rendering is necessary and its resource cost has been validated.

Cheerio parses markup; it is not a browser and does not execute page JavaScript. Playwright supplies browser automation, but neither tool guarantees store access or reliable extraction. [S25, S26]

The HTTP transport must control redirects, timeouts, response size, content type, resolved destination, and network access. Node's ordinary `fetch()` must not be treated as an SSRF protection layer. Use an explicit transport abstraction, with Undici where connection/DNS control is needed, and verify the exact API in the pinned release.

If browser rendering is enabled, isolate it from the API, retain the browser sandbox where supported, run without unnecessary privileges, and enforce egress restrictions for navigation and subresources. Validating only the first page URL is insufficient. Match the Playwright package, browser binaries, and container version.

Adapters must return evidence and typed outcomes; they must not own user-alert preferences. Do not add CAPTCHA solvers, stealth plugins, paid residential proxies, or an LLM extractor as automatic failure recovery. A changed or blocked store becomes an operational status to investigate.

Playwright for application E2E testing is selected independently of whether any production collection adapter needs a browser.

## 11. Authentication and notification technologies

### Authentication

Use the `argon2` package with Argon2id for passwords, Node crypto for secure random values and token hashes, and PostgreSQL for revocable opaque sessions. The Argon2 binding supports Argon2id; benchmark the actual hashing parameters and native-binary compatibility on the deployment image. [S27]

Web credentials use Secure, HttpOnly cookies under the CSRF/origin policy. Native credentials use a distinct bearer transport with platform secure storage. Use high-entropy opaque session/renewal tokens, persist only their hashes, and define expiry, rotation, and replay handling in document 19. A native endpoint must not become an escape from browser CSRF controls. No managed authentication subscription or JWT infrastructure is required for this baseline.

Email verification and password recovery use single-use, expiring challenges. Protect low-entropy OTP verification with a keyed hash and persistent attempt limits; a plain fast hash alone does not protect a short OTP from offline guessing. Exact lifecycle and security parameters must be specified and reviewed before authentication implementation.

### Email

Use Nodemailer with SMTP. Nodemailer supplies a transport client; it does not supply an inbox, SMTP account, sender reputation, or a guaranteed free delivery service. [S28]

First assess an already available SMTP service. Record sending limits, sender-domain authentication, credentials, and successful receipt on actual target inboxes. Self-hosting a mail server is not assumed to solve delivery. A development mail sink can support tests but cannot pass the production verification/recovery gate. If no viable zero-additional-cost route exists, report the blocker and obtain an explicit scope decision rather than bypassing email verification.

### Telegram

Use Telegram Bot API calls behind a typed backend transport, with the token supplied through server secrets. Start with one long-polling update receiver for account linking and queued outbound HTTP delivery. A webhook can be introduced later if operationally useful; it is not required to send price alerts.

Telegram's FAQ says default bot messages are free within rate limits and describes paid higher-volume broadcasts. Disable paid broadcasts and never opt into a paid sending flag. Handle throttling and provider retry instructions; freeze numeric limits in document 18 after rechecking them. [S29]

Link a destination using a short-lived, single-use challenge associated with the authenticated user. Never let an arbitrary submitted chat identifier establish ownership. Store linking and delivery state durably, recheck disconnect/pause state at dispatch, and do not log the bot token or full private message payloads.

SMS, WhatsApp, push, Google login, and paid email services are not baseline dependencies. Future additions must pass their separate scope and cost gates.

## 12. Testing and developer tools

| Concern | Selected approach | Boundary |
|---|---|---|
| Type checking | TypeScript compiler with strict project configurations | Check web, native, server, and shared packages with the proper platform configs. |
| Formatting / linting | Prettier + ESLint with compatible TypeScript/React integrations | Pin configurations; do not force incompatible plugin versions. |
| Pure logic and backend units | Vitest | Money, matching, signals, job identity, and alert policies use deterministic fixtures. |
| API behavior | Vitest + Fastify `inject()` | Test validation, cookies/bearer separation, ownership, and errors without requiring a public port. |
| Database and workers | Isolated real PostgreSQL 18 + pg-boss | Do not substitute SQLite for PostgreSQL constraint, transaction, or concurrency tests. |
| Web components | React Testing Library under Vitest/jsdom | Include accessibility-relevant interactions and loading/error states. |
| Browser workflows | Playwright Test | Run against the actual built web app and API in a test environment. |
| Native components | Jest with `jest-expo` + React Native Testing Library | Match Expo's supported configuration; do not assume web jsdom tests exercise native code. |
| Native end-to-end acceptance | Scripted device/emulator checks and recorded evidence initially | Automation framework selection may follow document 28; real device coverage remains required for release claims. |
| Adapter behavior | Stored, sanitized fixtures plus separately authorized live checks | Offline tests do not establish current live-store access. |

Vitest documents its Vite-based testing workflow, while Expo documents the `jest-expo` testing preset. Using a native test runner is an intentional platform distinction, not permission to introduce multiple redundant runners within each application. [S30, S31]

Use repository scripts for lint, type checking, tests, builds, migrations, and development startup. Exact script names and task gates belong in document 27 and the phase plans. Paid CI, hosted browser testing, and cloud mobile builds are not required. Local or self-hosted checks are the baseline; any hosted free allowance is optional and must not silently create costs.

## 13. Hosting, configuration, and recovery

The proposed deployment target is an existing Linux server with Docker Engine and the Compose plugin. Confirm the operating system, permissions, CPU architecture, memory, disk, and current workloads before adopting this route. Docker's Linux Engine installation is distinct from Docker Desktop; no paid Desktop entitlement is assumed. [S32]

| Service | Deployment responsibility |
|---|---|
| Caddy 2 | Serve built web assets, reverse-proxy API traffic, manage public HTTPS. |
| API process | Serve Fastify REST endpoints and health/readiness checks. |
| Worker process | Coordinate jobs, run consumers, and receive Telegram updates. |
| PostgreSQL 18 | Persist application and queue state on durable volumes. |
| Browser worker, conditional | Run permitted browser-backed adapters with separate resource and network restrictions. |

Caddy supports automatic HTTPS, but the real domain, DNS, reachable challenge route, certificate authority access, and persistent certificate storage must be configured. Do not assume installing Caddy alone makes an unreachable server publicly trusted. [S33]

Use Compose restart policies for service lifecycle. Do not put PM2 inside every container or introduce Kubernetes for the initial single-server deployment. If the server cannot support containers, document a deliberate systemd-based deployment variant instead of silently mixing operating models.

Production secrets are injected at runtime and excluded from source control, images, client bundles, and examples. Only intentionally public configuration may use web/mobile build-time public prefixes. Use separate database credentials with restricted roles; migration privileges need not remain available to the API process.

Use Pino JSON logs with rotation, health/readiness endpoints, and restricted operational summaries initially. Persist critical job and delivery outcomes in PostgreSQL so a process restart does not erase the operational record. Do not add hosted logging, analytics, or error reporting as a requirement.

Start backup design with PostgreSQL's standard dump/restore tooling, encrypted archives, and an existing separate storage destination. Document 30 must establish frequency, retention, recovery targets, and a tested restore. Back up necessary configuration, signing keys, and secrets through an appropriate protected process. A database dump without the required keys may not restore the complete application.

The selected single-server stack has a shared failure domain. It is not a high-availability design, and this document makes no uptime or capacity guarantee.

## 14. Cost and dependency boundaries

| Item | Cost treatment | Required validation |
|---|---|---|
| Core application libraries and self-hosted database | Choose open-source dependencies; no managed-service subscription selected | Check exact-version licenses and transitive dependencies during lockfile review. |
| Existing server/domain | Already available according to the user | Confirm resource headroom, renewal assumptions, storage, and network limits. |
| Telegram | Default free bot delivery, within documented limits | Disable paid sending, link real destination, exercise throttling/failure behavior. [S29] |
| Authentication email | Unresolved external delivery dependency | Validate existing SMTP or another explicitly suitable zero-cost route; Nodemailer itself does not settle this. [S28] |
| Store data | No paid access service selected | Validate each source's access and technical viability independently. |
| Android local builds/direct distribution | Candidate using existing hardware and eligible distribution route | Validate signing, installation, verification conditions, and updates. [S14, S17, S18] |
| Google Play / standard Apple distribution | Additional fees ordinarily apply | Excluded as assumed zero-cost paths unless existing eligible access changes the assessment. [S19, S20] |
| iOS build hardware | Not confirmed | Existing compatible Mac/Xcode access required for the local build route. [S14] |
| Backups | Use suitable existing separate storage | If none exists, record the recovery gap instead of inventing free capacity. |
| Cloud CI/builds/monitoring | Not required | Optional services need a separate limits and billing review. |

No new paid subscription is needed merely to adopt the selected core architecture. That does not prove the entire requested release can operate at zero additional cost: email delivery, store access, server capacity, native hardware, and distribution remain explicit feasibility gates.

## 15. Alternatives and dependency guardrails

| Alternative | Baseline decision |
|---|---|
| Python backend | Not selected; Node meets the intended service responsibilities and user preference. |
| Express / NestJS | Not selected; maintain one Fastify API framework. |
| MongoDB | Not selected; PostgreSQL matches the relational domain and queue consolidation. |
| Redis + BullMQ | Not selected initially; pg-boss avoids a separate queue datastore. Reassess only for measured needs. |
| SQLite production database | Not selected for the shared multi-process backend. Do not use it as an equivalent integration-test substitute. |
| Supabase / Firebase / hosted auth | Not required; managed quotas and platform dependencies are unnecessary for the baseline. |
| Next.js / server-rendered web runtime | Not selected for the private dashboard; Vite static output is sufficient for current scope. |
| Redux / Zustand | Not selected initially; TanStack Query owns server state and React owns local state. |
| NativeWind / shared DOM UI | Not selected; use native styles and share tokens/contracts rather than forcing identical components. |
| Kubernetes, Elasticsearch, time-series extensions | Deferred until a demonstrated operational requirement exists. |
| Paid proxies, CAPTCHA services, scraping SaaS, paid AI | Excluded as required dependencies under the current constraints. |

Do not install the entire ecosystem at scaffold time. Add selected dependencies when their owning module begins, retaining the central lockfile and clear runtime/development separation. Any substitution must update this document, affected contracts, and the decisions log before divergent implementations spread across agents.

## 16. Phase handoff and unresolved gates

| Stage / requirement | Stack evidence needed |
|---|---|
| Phase 00; Q-001, Q-003, Q-005 | Server inventory, viable store access, resource measurements, and achievable scheduling constraints. |
| Phase 01; NFR-011, NFR-014 | Exact version lock, clean workspace build, schema migration, queue transaction/retry proof, and shared-contract compilation. |
| Authentication; Q-002 | Real email receipt, password/token/challenge behavior, CSRF and transport separation, durable attempt limits. |
| Collection; FR-COLLECT requirements | Safe HTTP transport, adapter evidence, retry/concurrency behavior, failure and freshness states. |
| Alerts; Q-006, Q-007 | Deterministic signal fixtures, transaction/outbox behavior, real Telegram linking/delivery, cancellation and duplicate handling. |
| Mobile; Q-004 | Compatible SDK/native dependency set, release signing, target-device validation, and viable installation/update route. |
| Release; Q-008, Q-009 | Validated retention, load budgets, backup/restore, security checks, and environment configuration. |

This document resolves the preferred technology families. It does not resolve all numeric limits, authentication policies, formulas, store access, or distribution eligibility. Carry those decisions to their designated owners in document 02.

Next, [04_Project_Structure.md](04_Project_Structure.md) will define the repository layout around the selected applications and shared packages. Documents 05 and 25 own database architecture and exact schemas; documents 06 and 26 own API conventions and contracts; document 09 owns service boundaries; document 29 owns deployment execution.

## 17. Sources and verification notes

Sources were checked on **2026-10-01**. They substantiate upstream capabilities, compatibility rules, and provider conditions cited above. They do not prove this project's selected packages have been installed together or that a particular store can be tracked.

- **S01:** [Node.js release status](https://nodejs.org/en/about/previous-releases) — supported runtime lines and production LTS guidance.
- **S02:** [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/) — supported database lines and maintenance guidance.
- **S03:** [Fastify LTS policy](https://fastify.dev/docs/latest/Reference/LTS/) — framework/runtime support policy; plugin compatibility still requires checking.
- **S04:** [PostgreSQL license](https://www.postgresql.org/about/licence/) — database usage license.
- **S05:** [Expo SDK reference](https://docs.expo.dev/versions/latest/) — SDK, React Native, React, Node, OS, and Xcode compatibility table.
- **S06:** [Vite guide](https://vite.dev/guide/) — tooling and runtime requirements.
- **S07:** [pg-boss maintainer repository](https://github.com/timgit/pg-boss) — PostgreSQL job queue, features, runtime minima, and license.
- **S08:** [Fastify Zod type provider](https://github.com/turkerdev/fastify-type-provider-zod) — Zod compatibility, validation/serialization, OpenAPI integration.
- **S09:** [React Router declarative installation](https://reactrouter.com/start/declarative/installation) — selected browser routing mode.
- **S10:** [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite) — web styling setup.
- **S11:** [Radix Primitives introduction](https://www.radix-ui.com/primitives/docs/overview/introduction) — web interaction primitives.
- **S12:** [React Hook Form maintainer repository](https://github.com/react-hook-form/react-hook-form) — forms for web and native.
- **S13:** [Recharts maintainer repository](https://github.com/recharts/recharts) — browser chart library and React peer requirement.
- **S14:** [Expo local compilation](https://docs.expo.dev/guides/local-app-development/) — Android/Xcode local tooling and debug versus release/signing distinction.
- **S15:** [Expo react-native-svg reference](https://docs.expo.dev/versions/latest/sdk/svg/) — native SVG dependency.
- **S16:** [Expo SecureStore reference](https://docs.expo.dev/versions/latest/sdk/securestore/) — protected native credential storage and lifecycle considerations.
- **S17:** [Android alternative distribution](https://developer.android.com/distribute/marketing-tools/alternative-distribution) — direct website/APK distribution and installation opt-in.
- **S18:** [Android developer verification](https://developer.android.com/developer-verification) — evolving distribution verification and limited-distribution route.
- **S19:** [Google Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435) — registration fee and account conditions.
- **S20:** [Apple Developer Program enrollment](https://developer.apple.com/programs/enroll/) — standard membership fee, regional variation, and waiver conditions.
- **S21:** [TanStack Query for React Native](https://tanstack.com/query/latest/docs/framework/react/react-native) — native state-cache lifecycle integration.
- **S22:** [pnpm workspaces](https://pnpm.io/workspaces) — workspace package management.
- **S23:** [Expo monorepos](https://docs.expo.dev/guides/monorepos/) — native workspace and dependency considerations.
- **S24:** [Drizzle PostgreSQL integration](https://orm.drizzle.team/docs/get-started-postgresql) — supported drivers; checked examples include prerelease tags, which this project must not adopt by default.
- **S25:** [Cheerio introduction](https://cheerio.js.org/docs/intro/) — HTML parsing and browser limitations.
- **S26:** [Playwright installation](https://playwright.dev/docs/intro) — browser tooling and associated binaries.
- **S27:** [node-argon2 maintainer repository](https://github.com/ranisalt/node-argon2) — Argon2 support and native package considerations.
- **S28:** [Nodemailer SMTP transport](https://nodemailer.com/smtp) — SMTP client configuration; mail-service availability is separate.
- **S29:** [Telegram Bots FAQ](https://core.telegram.org/bots/faq) — update reception, default free messaging limits, and optional paid broadcasts.
- **S30:** [Vitest guide](https://vitest.dev/guide/) — web/server test tooling.
- **S31:** [Expo unit testing](https://docs.expo.dev/develop/unit-testing/) — Jest/Expo native testing setup.
- **S32:** [Docker Engine installation](https://docs.docker.com/engine/install/) — supported Linux Engine deployment paths.
- **S33:** [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https) — certificate automation and configuration conditions.

Where a source uses a moving `latest` documentation URL, freeze the actual installed version and matching reference during implementation. This document intentionally contains no copied installation script that could silently adopt a new major or prerelease.

## P00 bootstrap note — 2026-10-08

[DEC-021](Implementation/DECISIONS_LOG.md#dec-021) records directory-only setup and an isolated feasibility exception: existing Node.js 24.13.1 executes erasable .mts and built-in node:test without workspace installation. This is not the application test family or strict compiler setup; production TypeScript/pnpm, React/Vite, Expo/React Native, Fastify, PostgreSQL/Drizzle/pg-boss and documented test choices are preserved. Exact compatible dependency pins and manifests remain P01.

[Local inventory](Implementation/Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md) found pnpm 8.7.5, Java 8 and Android API 32–34 outside PATH. A compatible selected native toolchain is unverified. No package upgrade, compiler configuration or generated native application was installed by P00. Native stripping does not type-check; the global TypeScript 5.1.6 installation is not accepted as the project's compiler.

## P01 execution freeze — 2026-10-08

The exact selected matrix is recorded in [P01-S01-T002](Implementation/Evidence/P01/P01-S01-T002_Toolchain_Matrix.md); manifests/lockfile own installed resolutions. Node 24.21.0 and pnpm 12.10.1 are project-scoped. TypeScript 6.0.3 matches the lint integration; Expo 57.0.27/RN 0.86.3/React and renderer 19.2.3 remain a unit. Optional server-component tooling is excluded. Installation and consumer builds remain separately accepted tasks.

Execution verification, 2026-10-10: frozen installation, actual emitted Node consumers, Vite production build, Metro Android export and Expo compatibility passed; [integrated evidence](Implementation/Evidence/P01/P01-S03-T006_Foundation_Gate.md) records scope and exact checks. Portable PostgreSQL 18.6 is the verified Windows local test provider. No global tool replacement, signed native distribution or production deployment is established.

## P02 web form dependencies — 2026-10-11

The web package now pins React Hook Form 7.89.0, @hookform/resolvers 5.9.1 and the existing Zod 4.6.5. Strict peer installation and a repeated frozen-lockfile install passed without forced peers. Installed metadata admits React 19 for Hook Form, Hook Form ^7.55.0 and Zod ^4 for the resolver. Controlled field consumers passed the actual gallery build and browser tests; production graphs exclude these synthetic examples. [Task evidence](Implementation/Evidence/P02/P02-S02-T003_Implement_Accessible_Field_And_Selection_Composition.md) records exact checks and limits. No native pin or framework family changed.

## P03 authentication primitive pin — 2026-10-24

Server-only `argon2`0.45.1 retains the selected node-argon2/Argon2id family. The pinned maintainer package declares Node>=16.17.0 and MIT licensing. Actual Windows x64 N-API installation and hashing passed on Node24.21.0; installed native artifact SHA256 is7d1716c8eafe32d54a12af5c0d3024cd715a7e1fdc8092eea84fd369d267075c. Six required dependency additions preserve all prior package artifacts/direct pins; frozen installation passes. No client dependency, Node upgrade or alternative hash family is introduced. Target deployment image compatibility/capacity remains unverified. [Owning evidence](Implementation/Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md) governs complete task acceptance; [pinned upstream metadata](https://raw.githubusercontent.com/ranisalt/node-argon2/v0.45.1/package.json) is the compatibility source.

## P03 account-mail transport pin — 2026-10-25

Server-only Nodemailer10.2.1 supplies included declarations and requires Node>=20. Installation/frozen reuse and emitted Node consumers pass on existing Node24.21.0/pnpm12.10.1. The lock diff adds only this package/importer/snapshot; prior pins/integrities remain unchanged. Use SMTPConnection for explicit connection ownership/teardown; nonpooled high-level transport close does not stop an active send itself. Sources: [pinned package](https://raw.githubusercontent.com/nodemailer/nodemailer/v10.2.1/package.json), [connection API](https://nodemailer.com/extras/smtp-connection). [Evidence](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) owns acceptance. No sender, free-provider entitlement or inbox receipt is established; production mail remains disabled.
