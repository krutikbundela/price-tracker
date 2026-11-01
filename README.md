# Personal Price Tracker

A private shopping catalog planned for React web and React Native Android clients using one shared Node.js backend.

## Current readiness

Phase 00 has 15 of 22 tasks accepted; six positive checks and closeout remain blocked. Phase 01 is DONE: 21/21 tasks and ten foundation gates passed on Windows. Phase 02 has 4/22 original tasks accepted, for 62/423 overall. Its reusable web controls, exact price/status views and bounded history chart are implemented in a synthetic development gallery; native/full-browser/manual acceptance remains open. Phase 03 has 22/30 original tasks accepted for its implemented authentication foundations; account/authentication capabilities retain their owning implementation and qualification checks. Production shells remain inert. API/worker processes are separate, and durable database/queue/outbox primitives have real isolated PostgreSQL evidence. Management readiness remains false until future core control validators and schemas exist.

No retailer, authentication-mail route, Telegram destination, signed product application, deployment, or independent recovery route is approved by creating these folders. Read [progress](Documents/Implementation/PROGRESS.md), [handoff](Documents/Implementation/HANDOFF.md), and [blockers](Documents/Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md) for current execution evidence.

## Repository map

| Path | Responsibility |
|---|---|
| `apps/web` | React/Vite browser UI and browser transport |
| `apps/mobile` | Expo/React Native UI and native credential/lifecycle handling |
| `apps/api` | Fastify HTTP boundary and explicit API startup |
| `apps/worker` | Background process bindings; collection, evaluation, delivery, and update intake |
| `packages/contracts` | Client-safe wire schemas and types defined by documents 25/26 |
| `packages/api-client` | Framework-neutral requests and injected platform transports |
| `packages/design-tokens` | Shared visual values; platform components remain separate |
| `packages/server` | Server-only domain services, repositories, adapters, jobs, and transports |
| `packages/test-support` | Synthetic fixtures; portable and Node-only helpers kept separate |
| `infra` | Future reviewed Compose, Docker, Caddy, and sanitized environment examples |
| `scripts/feasibility` | Isolated Phase 00 guard tooling and controlled validation procedures |
| `scripts/database`, `scripts/operations` | Explicit guarded database entry points; later operational procedures |
| `tests/e2e` | Built-shell browser smoke on a test-owned origin |
| `Documents` | Authoritative product and engineering specifications |

## Start here

Read [AGENTS.md](AGENTS.md), the [documentation index](Documents/README.md), and the [execution protocol](Documents/Implementation/AGENT_PROTOCOL.md). The [Phase 00 plan](Documents/Implementation/Phase_00_Feasibility_and_Store_Access_Validation.md) owns its 22 tasks and the [project structure](Documents/04_Project_Structure.md) owns paths and package boundaries.

The selected architecture uses strict TypeScript/pnpm, React/Vite, Expo/React Native, Fastify, PostgreSQL, Drizzle, and pg-boss. Exact selected pins are in the [toolchain evidence](Documents/Implementation/Evidence/P01/P01-S01-T002_Toolchain_Matrix.md). Run the isolated Phase 00 checks using the [feasibility guide](scripts/feasibility/README.md). Its prototype remains separate from production packages.

## Validation boundary

Ordinary checks use synthetic inputs and cannot send real mail, Telegram messages, or collect retailers. Live checks need an independently permitted method, current resource evidence, a confirmed exact target, bounded work, and safe evidence retention. Missing resources remain named blockers under the existing-resource-only budget.

Keep runtime secrets, signing keys, private ledgers, and backups outside tracked source. Ignore rules help prevent accidental inclusion; they do not replace secure custody or review. `.gitkeep` files retain otherwise empty planned directories and are removed when those directories receive actual files.

## Local pinned setup

Windows verification uses project-scoped Node 24.21.0 and pnpm 12.10.1. From the [official Node release](https://nodejs.org/dist/v24.21.0/), download node-v24.21.0-win-x64.zip and SHASUMS256.txt; compare the archive SHA256 to its exact filename's entry. Extract under `%LOCALAPPDATA%/PriceTracker/P01/tools/`. Using that portable Node's npm, install `@pnpm/exe@12.10.1` with `--ignore-scripts --prefix <tools>/package-manager`. Its packaged Windows native executable is used directly. The wrapper refuses missing/wrong tools and restores PATH after each invocation. Global Node/pnpm/Java/Android installations are preserved.

For database suites, obtain [PostgreSQL Windows binary ZIP](https://www.postgresql.org/download/windows/) 18.6-5 through the official EDB route. The reviewed [archive](https://get.enterprisedb.com/postgresql/postgresql-18.6-5-windows-x64-binaries.zip) has SHA256 `e2246ba91d22345bc3d017586c09ede52d9df180b1eeb480f050445f1cad84e2` (local reviewed artifact identity, not a separately published vendor checksum). Extract its pgsql folder under `<tools>/postgresql-18.6/`. Both postgres.exe and pg_ctl.exe must be under pgsql/bin. Cluster creation is an explicit test operation, never installation/build behavior.

Run commands from the repository root. Build/export first so boundary checks can inspect actual emitted Node, Vite and Metro artifacts. Browser downloads are a separate explicit setup command; ordinary tests never download a missing engine.

```powershell
./scripts/pnpm.ps1 install --frozen-lockfile
./scripts/pnpm.ps1 exec playwright install chromium
./scripts/pnpm.ps1 run build
./scripts/pnpm.ps1 run verify:mobile
./scripts/pnpm.ps1 run check:static
./scripts/pnpm.ps1 run test:unit
./scripts/pnpm.ps1 run test:integration
./scripts/pnpm.ps1 run test:mobile
./scripts/pnpm.ps1 run test:web-e2e
./scripts/pnpm.ps1 run verify:checks
./scripts/pnpm.ps1 run verify:records
```

Checks do not install missing dependencies implicitly (`verifyDepsBeforeRun: false`). Mandatory peers are explicit, strict peer checks stay enabled, and build scripts are allowlisted only for esbuild and unrs-resolver. Ordinary tests must use run-owned resources and cannot access providers. Dependency downloads are a separate explicit setup operation.

Browser-auth protocol integration also uses an existing OpenSSL3 CLI and installed Playwright Chromium for isolated loopback HTTPS; see [browser authentication setup](Documents/Implementation/BROWSER_AUTH_SETUP.md). It generates no trusted machine certificate and downloads nothing during checks. A missing tool/engine fails explicitly.

The existing Phase 00 feasibility prototype remains isolated under its documented native Node runner; new application, package and foundation source uses strict compiler/lint checks. No production package imports that prototype.

`format:check`, `lint`, `typecheck`, `verify:boundaries`, `verify:environment`, `check:static`, `build`, and the four test commands have distinct scopes. `verify:environment` requires explicit protected configuration and constructs no resource; missing configuration is a nonzero refusal. `verify:foundation` aggregates already prepared static/test/integrity/record gates; it does not install, build/export, migrate or seed implicitly. Formatting changes are separate from checks. Vendor declaration exceptions are limited to mobile/server/root compiler projects as recorded in DEC-025/026; maintained source remains strict and its rejection is tested.

## Guarded local database and processes

The explicit portable profile creates only a dedicated loopback cluster at 127.0.0.1:55432 with SCRAM, 32 slots and no Windows service. It refuses an occupied foreign port or wrong on-disk cluster identity. Cluster data, credentials and run metadata live outside the checkout under `%LOCALAPPDATA%/PriceTracker/P01/`. Application pools are capped at two per role; the conservative allocation including queue/migration/administrative reserve is 13, below the ordinary 29 available slots. This is local capacity, not a production estimate.

```powershell
./scripts/pnpm.ps1 run db:test:provision
# Copy only the printed nonsecret run UUID, never credential file contents.
$runId = '<printed UUID>'
$runDirectory = Join-Path $env:LOCALAPPDATA "PriceTracker/P01/runs/$runId"
$env:PT_ENVIRONMENT = 'test'
$env:PT_DEPLOYMENT_ID = 'p01-test'
$env:PT_RELEASE_ID = 'foundation-1'
$env:PT_PROCESS_ROLE = 'application_migrator'
$env:PT_CONFIG_FILE = Join-Path $runDirectory 'application_migrator-config.json'
$env:PT_DATABASE_CREDENTIALS_FILE = Join-Path $runDirectory 'application_migrator-credentials.json'
./scripts/pnpm.ps1 run verify:environment
./scripts/pnpm.ps1 run db:migrate
$env:PT_PROCESS_ROLE = 'queue_migrator'
$env:PT_CONFIG_FILE = Join-Path $runDirectory 'queue_migrator-config.json'
$env:PT_DATABASE_CREDENTIALS_FILE = Join-Path $runDirectory 'queue_migrator-credentials.json'
./scripts/pnpm.ps1 run db:queue:migrate
```

Before starting the default worker, select the protected `queue_migrator` configuration and run `./scripts/pnpm.ps1 run db:queue:auth-cleanup` explicitly. This provisions the implemented `delete_account` queue; startup never installs it implicitly. Select the worker configuration afterward. To start one process, select that role's protected config/credentials filenames and use `./scripts/pnpm.ps1 exec node apps/api/dist/index.js` or `apps/worker/dist/index.js` in a separate terminal. Ctrl+C drains the owned process. API management routes are private loopback `/internal/live` and `/internal/ready`; live is not account/catalog readiness. Worker executable probe is `exec node apps/worker/dist/index.js probe <protected-record-file> <expected-current-instance-UUID>`; never choose an old healthy file as identity. Probe requires a live random challenge and currently compatible resources. Default worker readiness remains false. Its keyless mail/replay maintenance and bounded auth-cleanup loop register only implemented capabilities. Production sending stays disabled. [Mail setup](Documents/Implementation/ACCOUNT_MAIL_SETUP.md) describes explicit mail queue/route provisioning and isolated test composition. P03-S03-T006 provides verified local auth cleanup and approved erased-context tombstones; its evidence records the precise tested scope. Independent recovery, deployment and wider account journeys retain their own gates.

After stopping those owned processes, `./scripts/pnpm.ps1 run db:test:cleanup <run UUID>` validates the independent marker, actual database/role/cluster and protected run record before removing only that database/roles. It retains protected metadata/cleanup receipts; cluster data remains task-owned outside Git. Integration suites provision/clean separate marked databases serially. No development/production fallback, generic truncate, schema push or startup migration exists.

`db:seed:development <profile>` always refuses unsupported profiles with a nonzero result until feature-owned profiles arrive. No positive application seed is available in Phase 01. The Compose test recipe is an optional unverified alternative; it is not used for this acceptance. Migration hashes are immutable once applied. Queue schema lifecycle/maintenance belongs to queue_migrator, separate from application migrations. Recover/repair forward after reviewing schema, payload, code and key compatibility; arbitrary down migrations are not promised.

## Foundation limits

The browser uses `/api/v1`; the native inert configuration uses `https://api.price-tracker.invalid`. Startup sends no request. Metro Android export and native render tests do not establish signing, installation or distribution. Existing Java 8/API 32–34 tools are not a verified SDK 57 native build environment. Authentication, catalogs, source access, product alerts, integrated recovery and production deployment remain their owning phases. Preserve P00 blockers and exact-target confirmation for live actions.

## Design-system execution

Canonical typed tokens and deterministic CSS generation are implemented. The web foundation exposes device-local System/Light/Dark preferences under enforcing-CSP browser checks. Native styles and its separate enum preference adapter have partial implementation; actual Android runtime verification is pending at the user's direction. Reusable controls, galleries and domain/chart components remain gated by the owning [P02 task dependencies](Documents/Implementation/Phase_02_Design_System_and_Shared_Components.md). Current accepted counts and next action are in [PROGRESS](Documents/Implementation/PROGRESS.md).

```powershell
./scripts/pnpm.ps1 tokens:generate  # explicit update after canonical token changes
./scripts/pnpm.ps1 tokens:check     # read-only drift verification
./scripts/pnpm.ps1 --filter @price-tracker/web exec vite build
./scripts/pnpm.ps1 test:web-e2e     # built assets, test-owned loopback origin, enforcing CSP
./scripts/pnpm.ps1 test:mobile     # rendered native tests; does not establish device coverage
```

Do not hand-edit generated `packages/design-tokens/src/web.css`. Feature UI must use the governed tokens rather than introducing private palettes. Production and synthetic gallery entries remain separate, with production graph/artifact exclusion checks.
## Website-first development gallery

The approved [execution overlay](Documents/Implementation/WEB_FIRST_EXECUTION_PLAN.md) prioritizes web/backend implementation while native/live/full browser qualification stays open. Run `scripts/pnpm.ps1 dev:gallery:web` for the isolated synthetic gallery; `build:gallery:web` writes ignored `apps/web/dist-gallery`. `test:components:web` exercises that built gallery on a run-owned loopback origin with enforcing CSP and denied API/provider dispatch. Build it explicitly before the tests.

`build:web` checks generated token drift, builds the production entry and verifies its actual graph/assets contain no development gallery or fixtures. `test:web-e2e` remains the separate production-built suite. Neither build runs migrations, seeds, providers or services. Gallery passes establish only their recorded engine/implementation coverage; the full D23 browser/manual matrix remains required.

`verify:web --milestone P02-theme` runs the implemented token/theme web gate serially, including strict checks, unit tests, actual builds, component tests and production tests. Unknown milestones fail. This implementation result leaves native, full real-browser and manual qualification open.

`verify:web --milestone P02-primitives` additionally requires every implemented web primitive scope and proves a deliberate component-runner failure propagates. `FOUNDATION_WEB_BROWSER` selects one explicit automation target: `chromium` (default), `firefox`, `webkit`, `chrome`, or `msedge`; unsupported or unavailable targets fail. Run engines serially. Chrome/Edge channels use isolated contexts, not your existing browser profile. Install only needed pinned engines explicitly with `scripts/pnpm.ps1 exec playwright install firefox webkit`. Installation alone establishes no runtime coverage. See the [browser coverage](Documents/Implementation/Evidence/P02/P02-S02-T008_Browser_Coverage.md) and [manual review procedure](Documents/Implementation/Evidence/P02/P02-S02-T008_Manual_Web_Review_Procedure.md); neither an engine pass nor axe scan closes manual, stable-version or real-device obligations.

`verify:web --milestone P02-components` (also `verify:design-system --scope web`) requires the committed primitive/domain/history web prerequisites and runs the complete implemented web gate, including the deliberate failing-runner probe. `verify:design-system` without an explicit supported scope returns non-success because native/runtime/full-browser/manual acceptance remains open. These commands qualify only their stated implementation scope. The [integrated state inventory](Documents/Implementation/Evidence/P02/P02-S03-T006_Web_State_Coverage.md) maps concrete checks to reusable components; feature journeys and authenticated query coordination remain in later phases.
