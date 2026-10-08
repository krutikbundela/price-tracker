# 04 — Project Structure

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Canonical proposed repository layout for implementation planning |
| Intended location | `Documents/04_Project_Structure.md` |
| Inputs | [Requirements](02_Features_and_Requirements.md), [technology stack](03_Tech_Stack.md), [AGENTS.md](../AGENTS.md) |
| Owns | Folder paths, package responsibilities, import boundaries, file placement, and build-output ownership |

This document defines the application repository to be built. The trees are planned paths, not evidence that code already exists. Create files as their owning tasks are implemented; do not fill the repository with empty feature stubs. Detailed fields, endpoints, formulas, and operational policies remain in their owning specifications.

## 1. Repository approach

Use one pnpm workspace containing separately runnable web, mobile, API, and worker applications. Shared packages hold client-safe contracts and helpers, design tokens, and the server implementation. All packages are private by default.

One shared backend means one authoritative domain implementation and persistence model. It does not require HTTP request handling, collection, and message delivery to run in one process.

| Location | Responsibility |
|---|---|
| `apps/web/` | React/Vite website and browser-specific behavior |
| `apps/mobile/` | Expo/React Native application and device-specific behavior |
| `apps/api/` | Fastify HTTP boundary and API process startup |
| `apps/worker/` | Scheduled work, queue consumers, and Telegram update-receiver startup |
| `packages/contracts/` | Client-safe schemas, DTOs, and wire errors |
| `packages/api-client/` | Framework-neutral typed requests, query keys, and transport interfaces |
| `packages/design-tokens/` | Shared visual values and platform representations |
| `packages/server/` | Server-only services, repositories, persistence, adapters, jobs, and transports |
| `packages/test-support/` | Development-only fixtures and isolated test helpers |
| `infra/` | Deployment definitions and example infrastructure configuration |
| `scripts/` | Repository maintenance and verification entry points |
| `tests/e2e/` | Integrated browser/API workflow tests |
| `Documents/` | Requirements and engineering specifications |
| `Documents/Implementation/` | Task plans, progress, decisions, handoffs, and evidence |

The workspace uses root `pnpm-workspace.yaml` patterns for `apps/*` and `packages/*`, with local dependencies declared through `workspace:*`. These conventions follow pnpm workspace documentation. [S01]

## 2. Root tree

```text
price-tracker/
├── AGENTS.md
├── README.md
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.base.json
├── eslint.config.mjs
├── .prettierrc.json
├── .editorconfig
├── .gitignore
├── .dockerignore
├── .node-version
├── apps/
│   ├── web/
│   ├── mobile/
│   ├── api/
│   └── worker/
├── packages/
│   ├── contracts/
│   ├── api-client/
│   ├── design-tokens/
│   ├── server/
│   └── test-support/
├── infra/
│   ├── compose/
│   ├── docker/
│   ├── caddy/
│   └── env/
├── scripts/
├── tests/
│   └── e2e/
└── Documents/
    ├── README.md
    ├── 01_Project_Overview.md
    ├── 02_Features_and_Requirements.md
    ├── 03_Tech_Stack.md
    ├── 04_Project_Structure.md
    ├── 05_Database_Design.md
    ├── 06_API_Design.md
    ├── remaining numbered specifications from the agreed index
    └── Implementation/
        ├── 00_Master_Implementation_Plan.md
        ├── AGENT_PROTOCOL.md
        ├── PROGRESS.md
        ├── DECISIONS_LOG.md
        ├── BLOCKERS_AND_OPEN_QUESTIONS.md
        ├── HANDOFF.md
        ├── PHASE_TEMPLATE.md
        ├── phase files from the agreed index
        └── Evidence/
            └── README.md
```

The two descriptive lines in the documentation tree summarize files listed in [Documents/README.md](README.md); they are not literal filenames or new documents.

Root `README.md` is the implementation repository's setup/navigation guide. `Documents/README.md`, already specified, is the engineering-document index. Do not overwrite one with the other.

Use `.node-version` and the root `packageManager` field to record pinned tooling. Use one root lockfile; do not add separate npm/Yarn locks inside applications.

## 3. Workspace package identities and dependency rules

| Path | Package name | Allowed project dependencies |
|---|---|---|
| `apps/web` | `@price-tracker/web` | contracts, api-client, design-tokens |
| `apps/mobile` | `@price-tracker/mobile` | contracts, api-client, design-tokens |
| `apps/api` | `@price-tracker/api` | contracts, server |
| `apps/worker` | `@price-tracker/worker` | contracts, server |
| `packages/contracts` | `@price-tracker/contracts` | No other project package |
| `packages/api-client` | `@price-tracker/api-client` | contracts |
| `packages/design-tokens` | `@price-tracker/design-tokens` | No other project package |
| `packages/server` | `@price-tracker/server` | contracts |
| `packages/test-support` | `@price-tracker/test-support` | contracts; server only through explicitly Node-only test entry points |

Test-support dependencies are allowed in development/test configurations, never in production client bundles. Public contracts may depend on Zod; they must not import Node APIs, database schemas, environment secrets, or React.

```mermaid
flowchart TD
    W["Web and mobile"] --> C["API client"]
    W --> T["Design tokens"]
    C --> D["Contracts"]
    A["API and worker"] --> S["Server package"]
    A --> D
    S --> D
```

This diagram shows code imports, not network calls. Clients communicate with the API over HTTP; they never import the server package.

Each package defines explicit `exports` and TypeScript declarations. Applications import supported package subpaths, such as `@price-tracker/contracts/catalog`; they must not reach into another package's `src/` directory. Do not expose every internal file through a wildcard barrel.

Use `@/` only for imports within a single application's `src/`, configured consistently with its compiler, bundler, and tests. Cross-package imports use package names. TypeScript path mappings alone must not be relied on to make Node production imports work.

## 4. Web application structure

```text
apps/web/
├── package.json
├── index.html
├── vite.config.ts
├── tsconfig.json
├── vitest.config.ts
├── public/
│   └── static assets added by approved tasks
└── src/
    ├── main.tsx
    ├── app/
    │   ├── App.tsx
    │   ├── router.tsx
    │   ├── providers.tsx
    │   └── query-client.ts
    ├── layouts/
    │   ├── PublicLayout.tsx
    │   └── AuthenticatedLayout.tsx
    ├── features/
    │   ├── auth/
    │   ├── dashboard/
    │   ├── catalog/
    │   ├── categories/
    │   ├── listings/
    │   ├── comparison/
    │   ├── history/
    │   ├── alert-rules/
    │   ├── alert-activity/
    │   └── settings/
    ├── components/
    │   ├── ui/
    │   ├── layout/
    │   ├── feedback/
    │   └── charts/
    ├── lib/
    │   ├── api.ts
    │   ├── browser-transport.ts
    │   └── cn.ts
    ├── theme/
    │   ├── ThemeProvider.tsx
    │   └── theme.css
    ├── styles/
    │   └── global.css
    └── test/
        └── setup.ts
```

Descriptive asset lines mean “add actual approved assets here”; do not create files with those labels.

Use this feature pattern when it is needed:

```text
src/features/catalog/
├── pages/
│   ├── CatalogPage.tsx
│   └── ProductDetailPage.tsx
├── components/
│   ├── ProductCard.tsx
│   └── ProductForm.tsx
├── hooks/
│   ├── useCatalog.ts
│   └── useProduct.ts
├── catalog.ui-types.ts
└── index.ts
```

Feature hooks own TanStack Query integration. Query keys and typed request methods come from the shared API-client package. A feature may own local view-model types; it must not redefine server DTOs or calculate authoritative buying signals.

`components/ui/` holds reusable controls. Feature-specific product cards stay with catalog until reuse justifies promotion. `components/charts/` wraps Recharts rendering and accessible summaries, using backend-defined data. `lib/browser-transport.ts` handles browser credentials and CSRF; components do not read or store session tokens.

Routes map to feature pages. `router.tsx` contains route composition and boundaries, not catalog logic. A development component gallery can be placed at `src/dev/ComponentGallery.tsx` when the design-system phase implements it; production builds must not expose development-only tools by accident.

## 5. Native application structure

```text
apps/mobile/
├── package.json
├── app.config.ts
├── tsconfig.json
├── metro.config.js
├── jest.config.cjs
├── assets/
└── src/
    ├── app/
    │   ├── _layout.tsx
    │   ├── index.tsx
    │   ├── (auth)/
    │   │   ├── _layout.tsx
    │   │   ├── sign-in.tsx
    │   │   ├── sign-up.tsx
    │   │   ├── verify-email.tsx
    │   │   └── recover-access.tsx
    │   └── (signed-in)/
    │       ├── _layout.tsx
    │       ├── (tabs)/
    │       │   ├── _layout.tsx
    │       │   ├── dashboard.tsx
    │       │   ├── catalog.tsx
    │       │   ├── alerts.tsx
    │       │   └── settings.tsx
    │       └── products/
    │           └── [productId].tsx
    ├── bootstrap/
    │   ├── providers.tsx
    │   └── query-client.ts
    ├── features/
    │   ├── auth/
    │   ├── dashboard/
    │   ├── catalog/
    │   ├── listings/
    │   ├── comparison/
    │   ├── history/
    │   ├── alert-rules/
    │   ├── alert-activity/
    │   └── settings/
    ├── components/
    │   ├── ui/
    │   ├── feedback/
    │   └── charts/
    ├── lib/
    │   ├── api.ts
    │   ├── native-transport.ts
    │   ├── credential-store.ts
    │   └── app-lifecycle.ts
    ├── theme/
    │   └── ThemeProvider.tsx
    └── test/
        └── setup.ts
```

Expo Router treats files under `src/app/` as routes. Keep helpers, tests, schemas, components, and providers outside that directory. `_layout.tsx` composes navigation/providers; individual route files delegate presentation to feature screens. `index.tsx` resolves the initial authenticated/unauthenticated destination. [S02]

The route tree is a planning baseline, not a frozen complete screen inventory. Document 24 must specify remaining verification/recovery screens, deep links, protection, and device behavior before corresponding tasks.

Use `Screen.tsx` naming for feature-level native screens, such as `features/catalog/screens/ProductDetailScreen.tsx`. Native query hooks can differ from web hooks while using the same DTOs, query keys, and API methods. Categories may be managed within catalog screens; no separate native category-navigation destination is implied.

`credential-store.ts` wraps SecureStore. `native-transport.ts` owns credential attachment/renewal. `app-lifecycle.ts` connects app focus and connectivity to cache behavior. Neither route files nor chart components perform scheduled store collection.

Expo-generated `android/` and `ios/` directories are conditional build artifacts of the selected native-generation workflow. The default policy is to regenerate them from versioned app configuration/plugins; do not manually edit generated native files and then ignore the only copy of the change. If custom native source becomes necessary, explicitly change the tracking policy in document 24. Keystores and provisioning secrets never belong in those tracked directories.

## 6. API application structure

```text
apps/api/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── main.ts
    ├── build-app.ts
    ├── config/
    │   └── env.ts
    ├── plugins/
    │   ├── dependencies.ts
    │   ├── validation.ts
    │   ├── security.ts
    │   ├── authentication.ts
    │   └── openapi.ts
    ├── http/
    │   ├── error-handler.ts
    │   ├── request-context.ts
    │   └── response.ts
    ├── modules/
    │   ├── auth/
    │   │   ├── browser.routes.ts
    │   │   └── native.routes.ts
    │   ├── accounts/
    │   ├── catalog/
    │   ├── categories/
    │   ├── listings/
    │   ├── prices/
    │   ├── history/
    │   ├── alert-rules/
    │   ├── notifications/
    │   └── health/
    └── test/
        └── setup.ts
```

Every route module follows `catalog.routes.ts` and, where useful, `catalog.handler.ts`. Tiny handlers may remain beside route registration; a second wrapper is not required merely to rename the same function.

`main.ts` loads role-specific configuration, constructs dependencies, starts listening, and handles shutdown. `build-app.ts` builds a testable Fastify instance without opening a port or starting collection workers. API tests use that factory.

Plugins register compatible serializers, validation, authentication, cookie/CSRF handling, and request-scoped dependencies. Browser/native credential transports stay explicit. Handlers translate validated requests into service calls, then map domain outcomes to the document 26 response/error contract.

API handlers must not import Drizzle table definitions, perform SQL, fetch store pages, send Telegram messages, or start recurring timers. A user-triggered action may request authorized work through services/outbox records; it must not bypass collection limits by doing the fetch inline.

## 7. Server-only package structure

```text
packages/server/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── drizzle.config.ts
├── migrations/
│   └── reviewed SQL and Drizzle metadata
└── src/
    ├── runtime/
    │   ├── create-api-runtime.ts
    │   ├── create-worker-runtime.ts
    │   └── shutdown.ts
    ├── config/
    │   └── shared-config.ts
    ├── core/
    │   ├── errors.ts
    │   ├── principal.ts
    │   ├── clock.ts
    │   └── transaction.ts
    ├── database/
    │   ├── connection.ts
    │   ├── schema/
    │   │   ├── accounts.ts
    │   │   ├── catalog.ts
    │   │   ├── listings.ts
    │   │   ├── observations.ts
    │   │   ├── alerts.ts
    │   │   ├── delivery.ts
    │   │   ├── outbox.ts
    │   │   └── index.ts
    │   ├── migrations/
    │   │   └── migrate.ts
    │   └── seeds/
    │       ├── development.ts
    │       └── test.ts
    ├── modules/
    │   ├── auth/
    │   ├── accounts/
    │   ├── catalog/
    │   ├── categories/
    │   ├── listings/
    │   ├── observations/
    │   ├── comparison/
    │   ├── history/
    │   ├── signals/
    │   ├── alert-rules/
    │   ├── alert-events/
    │   ├── delivery/
    │   └── preferences/
    ├── collection/
    │   ├── adapter.ts
    │   ├── adapter-registry.ts
    │   ├── collection.service.ts
    │   ├── normalization.ts
    │   └── stores/
    ├── integrations/
    │   ├── http/
    │   │   ├── safe-http-client.ts
    │   │   └── destination-policy.ts
    │   ├── browser/
    │   │   ├── renderer-port.ts
    │   │   └── protocol.ts
    │   ├── telegram/
    │   │   ├── telegram-client.ts
    │   │   └── linking.service.ts
    │   └── email/
    │       └── smtp-client.ts
    ├── jobs/
    │   ├── queue.ts
    │   ├── payloads.ts
    │   ├── scheduling.service.ts
    │   └── outbox-dispatcher.ts
    └── observability/
        ├── logger.ts
        └── health.ts
```

Schema filenames organize related tables; they do not settle their columns or imply one table per file. Document 25 owns exact schemas. `packages/server/migrations/` contains generated/reviewed migration artifacts; `src/database/migrations/migrate.ts` is the runner. Do not keep two independent application migration histories.

Use this pattern inside a domain module:

```text
src/modules/catalog/
├── catalog.service.ts
├── catalog.repository.ts
├── catalog.mapper.ts
├── catalog.service.test.ts
├── catalog.repository.integration.test.ts
└── index.ts
```

Services enforce business rules using an explicit principal/context. Repositories alone perform application persistence queries. Mappers convert persisted values into approved DTOs, including exact money and timestamps. Add a mapper only when mapping is needed; do not create ceremonial empty layers.

Cross-module code uses the target module's public service/interface, not its private repository. Multi-module transactions share the documented transaction context and must not accidentally open unrelated connections. A domain service does not depend on Fastify request/reply objects.

Runtime factories are composition roots. They create role-appropriate connections, services, and transports without side effects at import time. The API runtime must not initialize the worker loop, Telegram long polling, or a browser. Dependency construction makes the clock and external transports replaceable in tests.

### Store-adapter placement

Create a store directory only after its access path and owning implementation task are established:

```text
src/collection/stores/<validated-store-key>/
├── adapter.ts
├── parser.ts
├── parser.test.ts
└── adapter.integration.test.ts
```

The placeholder is replaced by the approved store key. Amazon, Flipkart, Myntra, and Nutrabay remain candidates; their requested names must not cause auto-enabled adapters to appear in the registry. Parser fixtures live in test support with source metadata and sanitization. Store adapters use the common safe transport and return collection outcomes; they do not choose personal alert thresholds.

Queue payloads are internal worker contracts in `jobs/payloads.ts`, not public client DTOs. Keep job payloads minimal and reload current owner/rule/destination state before effects. Public collection status and alert activity schemas still belong in `packages/contracts/`.

## 8. Worker application structure

```text
apps/worker/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── main.ts
    ├── config/
    │   └── env.ts
    ├── bootstrap/
    │   ├── start-worker.ts
    │   └── shutdown.ts
    ├── coordinator/
    │   └── due-listings.ts
    ├── handlers/
    │   ├── collect-listing.ts
    │   ├── evaluate-alerts.ts
    │   ├── deliver-notification.ts
    │   └── dispatch-outbox.ts
    ├── telegram/
    │   └── update-receiver.ts
    └── test/
        └── setup.ts
```

Worker files bind internal queue types to server services. Scheduling rules, retry policy, alert eligibility, and persistence are implemented in the server package so they cannot diverge across entry points.

The update receiver has explicit single-instance ownership and a persisted update-processing policy. Running two worker processes must not accidentally run two independent Telegram receivers. Document 15 owns job recovery and document 18 owns notification/linking behavior.

Handle termination by stopping new intake and shutting down queue/database resources according to the documented lease/recovery behavior. Importing a handler in a test must not start the whole worker process.

### Conditional browser worker

If a validated adapter genuinely requires rendering, add `apps/browser-worker/` with its own entry point, package manifest, tests, and Dockerfile. It depends only on permitted server browser-protocol exports/contracts and its rendering tools. The API does not depend on this application.

This process owns the Playwright browser dependency and resource restrictions. The server package holds a renderer interface and restricted protocol, not an eager import of Playwright. A browser task is an authorized store operation, not a public arbitrary-URL rendering endpoint. Enable this application only with the access/resource/security evidence required by documents 11, 12, 14, and 20.

## 9. Client-safe shared packages

```text
packages/contracts/
├── package.json
├── tsconfig.json
└── src/
    ├── common/
    │   ├── envelopes.ts
    │   ├── pagination.ts
    │   └── wire-values.ts
    ├── auth.ts
    ├── accounts.ts
    ├── catalog.ts
    ├── categories.ts
    ├── listings.ts
    ├── prices.ts
    ├── history.ts
    ├── alert-rules.ts
    ├── notifications.ts
    └── errors.ts

packages/api-client/
├── package.json
├── tsconfig.json
└── src/
    ├── create-client.ts
    ├── transport.ts
    ├── errors.ts
    ├── query-keys.ts
    └── resources/
        ├── auth.ts
        ├── catalog.ts
        ├── listings.ts
        ├── prices.ts
        ├── history.ts
        ├── alert-rules.ts
        └── notifications.ts

packages/design-tokens/
├── package.json
├── tsconfig.json
└── src/
    ├── colors.ts
    ├── typography.ts
    ├── spacing.ts
    ├── themes.ts
    ├── index.ts
    └── web.css
```

Contracts contain wire schemas and types, not database entities. No passwords, private challenge values, or credential hashes appear in general account response DTOs. Document 26 defines the intentional credential fields in authentication responses, where applicable.

The API-client package is framework-neutral and accepts an injected request transport. It must not import React, TanStack hooks, SecureStore, browser global state, or server code. Browser/native auth mechanics live in their application transport implementations. Export endpoint helpers only when their contracts exist; do not guess routes from feature names.

Design tokens contain values, not components. Web consumes CSS/token exports; native consumes typed values. Document 21 owns those values. Do not maintain hand-edited contradictory light/dark palettes in both applications.

Put a pure formatter in the package that actually owns it: wire decoding in api-client, visual formatting with relevant client code initially. Create another utility package only when established reuse justifies it. A generic `shared/` dumping ground is not part of the baseline.

## 10. Tests and fixtures

```text
packages/test-support/
├── package.json
├── tsconfig.json
├── fixtures/
│   ├── stores/
│   ├── prices/
│   └── alerts/
└── src/
    ├── portable/
    │   ├── factories.ts
    │   └── synthetic-data.ts
    └── node/
        ├── test-database.ts
        ├── fake-clock.ts
        ├── fake-transports.ts
        └── fixture-loader.ts

tests/e2e/
├── playwright.config.ts
├── catalog.spec.ts
├── comparison.spec.ts
├── alert-settings.spec.ts
├── ownership.spec.ts
└── support/
    └── test-runtime.ts
```

These test filenames are planned acceptance areas; create them with their owning implementation tasks. Unit/component tests live beside the behavior they verify. Repository tests use a real isolated PostgreSQL instance. Job tests verify worker recovery/idempotency, not merely whether a function was called.

Use explicit `@price-tracker/test-support/portable` and `/node` exports. Native/web tests may import portable synthetic data; they must not resolve a barrel that also imports Node/database helpers. Test support stays in `devDependencies`.

Sanitized store fixtures carry a metadata record describing source, collection date, method, scenario, and redactions. Real user credentials, private retail sessions, OTPs, and destination tokens are excluded. Expected extraction values must be independently reviewable.

Native tests stay outside `src/app/` and use the Expo/Jest configuration selected in document 03. Live store and messaging validation are separately authorized procedures with evidence; ordinary tests use fake transports and cannot contact production destinations.

## 11. Infrastructure, scripts, and environment files

```text
infra/
├── compose/
│   ├── development.yaml
│   ├── test.yaml
│   └── production.yaml
├── docker/
│   ├── api.Dockerfile
│   ├── worker.Dockerfile
│   └── web.Dockerfile
├── caddy/
│   └── Caddyfile
└── env/
    ├── api.env.example
    ├── worker.env.example
    ├── web.env.example
    ├── mobile.env.example
    └── database.env.example

scripts/
├── verify-boundaries.ts
├── verify-environment.ts
├── database/
│   ├── migrate.ts
│   └── seed-development.ts
└── operations/
    ├── backup.sh
    └── restore.sh
```

Scripts are entry points into reviewed implementations, not duplicate business logic. The root migration command calls the server package's runner. Shell procedures are introduced only when document 29/30 defines their target checks, secret handling, and failure behavior.

Environment examples contain variable names, descriptions, and unmistakable placeholders. Role-specific environment schemas in API/worker validate required configuration before startup. Shared server configuration defines common types without reading process environment on import. Web/mobile receive public build settings only.

Real runtime configuration, database volumes, backups, logs, TLS state, signing keys, and SMTP/Telegram secrets live outside tracked source or in explicitly ignored local paths. Document 29 establishes server paths and deployment commands; this document does not invent them.

Production builds use root workspace context so shared package manifests, outputs, and the lockfile are available. Build stages may compile/test; final images contain only required runtime artifacts and dependencies. Browser binaries are confined to the conditional browser-worker image. Add its Dockerfile only when that process is enabled.

## 12. Build outputs and generated files

| Artifact | Owner/location | Tracking policy |
|---|---|---|
| Web static build | `apps/web/dist/` | Generated; ignored; served by Caddy |
| API JavaScript | `apps/api/dist/` | Generated; ignored; included in release image |
| Worker JavaScript | `apps/worker/dist/` | Generated; ignored; included in release image |
| Shared package JS/types | Each package's `dist/` | Generated; ignored; built before consumers |
| Mobile native/build outputs | Expo/Gradle/Xcode-generated paths | Follow document 24; no credentials tracked |
| Drizzle application migration SQL/metadata | `packages/server/migrations/` | Reviewed and committed |
| pg-boss queue schema state | Database-managed under its lifecycle | Separate migration owner; not fabricated Drizzle table history |
| Generated OpenAPI snapshot | `Documents/Implementation/Evidence/openapi/` when a task requires it | Committed only as reviewed contract/compatibility evidence; scrub environment-specific details |
| Test coverage/browser traces | Tool output paths defined by test config | Generated; ignored unless a sanitized evidence artifact is intentionally retained |
| Phase evidence | `Documents/Implementation/Evidence/` | Committed after secret/private-data review |

Compile shared packages to ESM and declarations with explicit exported entry points. Configure Node applications and shared server output so production imports resolve to real emitted files without TypeScript-only aliases. Configure Vite and Metro to consume supported workspace exports; do not add ad hoc source aliases to hide broken package builds.

Root build order follows the package dependency graph: contracts/design-tokens, then api-client/server, then consuming applications. Mobile binary builds are separate from the web/API production build and require the documented platform tools. Expo's monorepo guide should be consulted for the pinned SDK and package-manager setup before changing Metro resolution. [S03]

Application migrations are reviewed release steps, not automatic startup actions in every API/worker replica. Queue-schema initialization/upgrades have explicit ownership and privileges. Documents 05, 15, and 29 define the execution sequence.

## 13. Naming and placement standards

| Kind | Convention | Example |
|---|---|---|
| React component | PascalCase `.tsx` | `ProductCard.tsx` |
| Web page / native screen | `Page` / `Screen` suffix | `CatalogPage.tsx`, `CatalogScreen.tsx` |
| Expo route | File-based route convention | `[productId].tsx`, `_layout.tsx` |
| React hook | `use` prefix | `useProduct.ts` |
| Backend role | Domain plus role suffix | `catalog.service.ts`, `catalog.repository.ts` |
| HTTP route module | Domain plus routes suffix | `catalog.routes.ts` |
| Unit/component test | Colocated `.test.ts` / `.test.tsx` | `parser.test.ts` |
| Database/integration test | `.integration.test.ts` | `catalog.repository.integration.test.ts` |
| Browser E2E test | `.spec.ts` in `tests/e2e/` | `ownership.spec.ts` |
| Contract module | Domain-based lowercase filename | `alert-rules.ts` |
| Package path | Lowercase kebab-case | `design-tokens/` |

Use `index.ts` only for intentional public exports. Avoid circular barrels and folders named `misc`, `helpers`, or `utils` that accumulate unrelated behavior. Search existing implementations before adding another formatter, auth helper, component, or query key.

## 14. Import enforcement and file-placement decisions

| Change | Correct location | Must not happen |
|---|---|---|
| Add an API response field | Contract module, mapper/service, route schema, client use, document 26 | Handwritten competing client DTOs |
| Add a persisted column | Server schema, reviewed migration, repository, document 25 | Direct SQL from UI or route handler |
| Change buying-signal formula | Server signals/history module and document 17 | Separate web/native calculations |
| Add a store | Validated adapter, registry, fixtures, documents 12/14 | Unrestricted fetch scattered across endpoints |
| Add Telegram behavior | Server transport/service plus worker binding, document 18 | Bot credentials in API-client or native bundle |
| Add a reusable control | Platform's reusable components and document 22 | Browser component imported into native |
| Change a color/spacing token | Design-token package and document 21 | Independent hardcoded palettes in clients |
| Add a scheduled job | Server job contract/service and worker handler, document 15 | Client timer or API-process loop |

Enforce the dependency table through ESLint restrictions and `scripts/verify-boundaries.ts` or equivalent repository checks. Checks must inspect imports and transitive package dependencies so a client-safe package cannot indirectly pull in server code. Review builds for unintended secret-bearing modules and development-only code.

Do not allow applications to import one another. Do not bypass a module boundary with a relative path or re-export. Internal server imports are permitted only within their documented layer/module interfaces.

## 15. Agent implementation handoff

Phase tasks must reference exact paths from this document and name any new paths they introduce. Agents should inspect the current repository before creating files; a moved implementation may satisfy the same responsibility without duplication, but material layout changes must update this document and the decisions log.

| Phase area | Primary locations |
|---|---|
| Foundation | Root tooling, app manifests/entry points, shared package exports, infra development/test configuration |
| Design system | design-tokens, platform components/themes, component gallery |
| Authentication | Contracts, API auth routes/plugins, server auth/accounts modules, client auth transports/features |
| Catalog and links | Catalog/listing contracts, server modules, API routes, client features |
| Collection and scheduling | Server collection/integrations/jobs, worker coordinator/handlers, adapter fixtures |
| Comparison and history | Server comparison/history/signals, contracts, client chart/detail features |
| Alerts and Telegram | Server rules/events/delivery/integrations, worker bindings, client settings/activity |
| Native implementation | Mobile routes/features/bootstrap and native credential/lifecycle integrations |
| Release and operations | Infrastructure, scripts, migrations, E2E tests, documented evidence |

This request creates only the structure specification. No code scaffold, database, deployment, or feature-completion record is implied. Later implementation tasks will create the planned repository progressively, guided by [AGENTS.md](../AGENTS.md) and the implementation protocol.

## 16. References and next specifications

- **S01:** [pnpm workspace documentation](https://pnpm.io/workspaces) — root workspace configuration and local dependency protocol; checked 2026-10-01.
- **S02:** [Expo Router core concepts](https://docs.expo.dev/router/basics/core-concepts/) — route directory, layouts, and placement of non-route code; checked 2026-10-01.
- **S03:** [Expo monorepo guidance](https://docs.expo.dev/guides/monorepos/) — SDK-specific workspace/bundler considerations; checked 2026-10-01.

The detailed layouts, package names, and module responsibilities above are project design decisions. The cited sources establish tooling conventions, not that this layout has already been built or tested.

[05_Database_Design.md](05_Database_Design.md) will explain persistence architecture. [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md) will specify service interactions and transactional flow. [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md), and [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) will freeze implementable schemas, endpoint contracts, and enforcement procedures.
