# 29 — Deployment and Environment Standards

> Project: Personal Price Tracker — working title  
> Version: 1.0.0  
> Date: 2026-10-02  
> Status: authoritative deployment standard; server inventory, configuration, builds, deployment and acceptance NOT RUN by this document  
> Placement: `Documents/29_Deployment_and_Environment_Standards.md`  
> Applies to: local development, isolated testing, staging, production and recovery environments

## 1. Purpose and authority

Deploy the shared backend and web application reproducibly on the user's existing server/domain. A release must preserve private ownership, exact data contracts, durable work, permitted source access and notification authorization. It must be possible to identify what is running, stop new effects safely, and recover from a failed application release without blindly reversing data or resending notifications.

The selected initial deployment is Docker Engine plus the Compose plugin on an existing supported Linux host, Caddy 2, separate Node API/worker processes, and PostgreSQL 18. This is one host and one failure domain. It is not a high-availability design, and no zero-downtime, uptime, capacity or automatic retailer-support promise is made.

This document owns environment identity, configuration loading, host/network boundaries, release artifacts, migration sequencing, activation, rollback and deployment evidence. It does not deploy anything during document authoring.

| Authority | Responsibility |
|---|---|
| [AGENTS.md](../AGENTS.md), [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) | Scope, workflow, authorization, scripts and truthful completion |
| [03_Tech_Stack.md](03_Tech_Stack.md), [04_Project_Structure.md](04_Project_Structure.md), [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md) | Selected stack, paths, processes and shared backend boundaries |
| Documents 12–20 | Access rights, domain limits, durable work, auth, privacy, keys and effect authorization |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Persistence, migrations, consumer contracts and dedicated replay behavior |
| [23_Web_Application_Spec.md](23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](24_Mobile_Application_and_Distribution_Spec.md) | Client delivery/security and native builds/distribution |
| [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md) | Isolated verification, fixtures, live/device gates and evidence |
| This document | Deployment/environment standards and restricted operational probe contract |
| Planned document 30 | Numeric retention, backup/restore, RPO/RTO, incident and monitoring procedures |
| Planned documents 31/32 and `Implementation/` files | Approved scope, traceability, assigned tasks, decisions and progress |

The uploaded Saar/health-project documents are structural references. Their database reset commands, MERN stack, deployment assumptions and progress records do not apply. Future paths and commands below are implementation responsibilities, not existing resources or completed tasks.

## 2. Budget and deployment gates

No required new subscription, paid proxy, hosted database, device farm, build service, registry, monitoring system or backup storage is introduced. Use the existing host/domain and suitable existing build/storage resources. Open-source software alone does not establish that every external dependency or native release can operate without spending.

| Gate | Required evidence before the dependent production claim |
|---|---|
| Host | Actual OS/architecture, Docker capability, existing workloads, memory/disk/network headroom and responsible administrator |
| Public origin | Owned DNS route, valid HTTPS, canonical origin, reachable challenge mechanism and restricted management access |
| Store integration | Independent current permitted route/profile/cadence and safe egress validation for each enabled store |
| Authentication email | Existing suitable no-additional-cost route with actual verification/recovery receipt evidence |
| Telegram | Current provider limits, private-chat linkage, authorized delivery and paid sending disabled |
| Capacity | Measured pools, queues, resources and cadence under the approved workload |
| Recovery | Approved document 30 policy, suitable existing independent destination, required keys/reconciliation records and isolated restore |
| Native | Existing platform build/signing/device/distribution resources; Android/iOS assessed separately |
| Release scope | Approved document 31 included features and named deferrals; required document 28 checks passed |

An unverified store stays disabled while its safe bookmark can remain. Missing mail does not enable verification bypass: affected registration/recovery operations expose the document 26 capability-unavailable behavior. Missing native resources leave the relevant platform gate open. Do not describe a fixture demonstration as a full live production release.

If the host cannot accommodate the selected deployment, first assess a documented systemd variant with equivalent isolation, roles, target guards and recovery. Do not silently mix PM2, Compose and systemd ownership for the same process, buy infrastructure, or introduce Kubernetes/Redis as a workaround. Any alternative requires a synchronized architecture decision.

## 3. Environment identity and separation

### 3.1 Environment classes

| Class | Data | Effects | Deployment intent |
|---|---|---|---|
| Development | Synthetic/private development data on a dedicated local target | Fake mail/store/Telegram by default | Rapid iteration; never a production fallback |
| Automated test | Run-owned disposable databases, queues, origins and synthetic owners | Fake external transports; real provider egress denied | Document 28 verification |
| Staging | Dedicated synthetic/minimized acceptance dataset, distinct credentials and origin | Disabled by default; separately authorized controlled routes only | Release rehearsal on existing resources if capacity permits |
| Production | Real owner catalogs and permitted source observations | Only explicitly enabled, validated capabilities plus current domain authorization | User-facing deployment |
| Recovery | Isolated restored data, treated as sensitive | Private access and all external effects disabled initially | Document 30 reconciliation/restore acceptance |

Do not require an always-running staging environment if the host lacks headroom. A temporary isolated rehearsal can be used on existing suitable resources, but production test coverage cannot simply be omitted. Record resource constraints and the achieved rehearsal scope.

### 3.2 Identity contract

Each installed environment has an immutable deployment identifier, explicit environment class, canonical origin, Compose project identity, database/cluster identity, queue schema, secret namespace and configuration revision. A release identifier is separate: changing the application release must not change the environment's encryption-associated-data identity or accidentally initialize a new database.

Use `NODE_ENV=production` for production-mode builds/runtime where applicable; it is not an adequate deployment selector. Staging can use optimized production-mode code with a distinct explicit environment identity. Runtime constructors receive validated typed configuration; shared libraries do not read ambient environment variables on import.

Production, staging, development and tests have distinct databases, credentials, cookie origins, keys and provider routes. Do not share a production Telegram bot with test polling: it can consume updates intended for production. If another bot/mail route is unavailable, use fakes and leave its live gate open rather than reuse production secrets.

An operator target guard checks the declared deployment against independently provisioned cluster/database identity, restricted role and installed deployment metadata. A database name containing `prod` or a Compose label alone is not sufficient proof. Operational metadata belongs to the deployment provisioner outside the consumer application model; do not add an undocumented application table or seed endpoint to satisfy this guard.

The migration, seed, cleanup, restore and release procedures accept only allowlisted targets and verified run/deployment identities. No target defaults to production. Missing configuration is an error, not permission to select the first available DSN.

## 4. Host preflight and administration

Before implementation assumes server resources, inventory them without printing secrets or changing existing services:

- OS release/support status, CPU architecture, available administrator access and filesystem ownership.
- CPU/RAM/swap, free disk/inodes, disk layout, storage persistence and other applications' resource commitments.
- Current listeners, edge proxy, firewall backend, IPv4/IPv6 routes, DNS records and domain control.
- Docker Engine/Compose versions, storage driver, available image space and existing project/volume names.
- Clock synchronization, UTC server time, reboot policy and automatic service restart behavior.
- Existing build computer, artifact-transfer method, backup destination and recovery administrator.

Preserve unrelated workloads. Do not run a global service stop, upgrade the host blindly, replace another site's proxy or alter its firewall to make this app fit. Coordinate shared port 80/443 ownership; if an existing Caddy instance serves other sites, add an isolated reviewed route rather than launch a competing listener.

Use attributable key-based administration and narrowly scoped deployment credentials. Restrict SSH/management access to the actual allowed path. Docker daemon/socket access is privileged operational access, not a harmless runtime capability; never mount the daemon socket into API, workers or Caddy. Do not give an application user host administration merely to read logs.

Production runs compiled artifacts. No Vite dev server, Metro, TypeScript watcher, debugger or publicly reachable database/admin console is deployed. Runtime OS/tool versions and security maintenance procedures are recorded in the release/operations evidence; a floating `latest` tag is not a version policy.

## 5. Service topology and process ownership

| Service | Responsibilities | Network/storage scope |
|---|---|---|
| Caddy/web edge | HTTPS, canonical host, static release assets, API routing and security headers | Public 80/443 as required; private API route; persistent Caddy state; read-only assets |
| API | Fastify consumer endpoints, auth, scoped reads/writes, restricted probes | Private edge network and database; no public port or worker startup |
| Worker | Coordinator, outbox/inbox, collection/evaluation/delivery, Telegram receiver | Database plus explicitly authorized outbound routes; no public port |
| PostgreSQL | Application facts, auth/rate controls and pg-boss state | Private database network; durable verified volume |
| Migration job | One reviewed application/queue schema transition | Temporary DDL credentials and database; no collection/sending |
| Browser worker, conditional | Restricted permitted rendering only | Separate image/role/resource and enforced egress boundary; disabled baseline |

Begin with one API and one worker replica. Durable database claims and quotas are still required; a single replica does not eliminate crashes or retries. Scaling requires measured budget and compatibility evidence, not a Compose multiplier alone. Telegram polling remains lease-owned and durable even if worker replicas are later introduced.

Do not start the coordinator, browser or Telegram receiver inside API construction. Do not deploy a second scheduler beside the document 15 algorithm or create a per-user client timer as deployment infrastructure.

Use Compose restart policies and a single documented host startup owner. Reboot restores the installed release/configuration without migrations or automatic effect enablement. An intentional disabled capability remains disabled after restart.

## 6. Files, permissions and persistent state

Repository infrastructure follows document 04: `infra/compose/{development,test,production}.yaml`, `infra/docker/{api,worker,web}.Dockerfile`, `infra/caddy/Caddyfile`, role-specific `infra/env/*.env.example` and reviewed scripts. This specification creates none of those files.

Choose the following initial host layout during provisioned installation; record approved deviations for existing host conventions. Replace `<deployment-id>` and `<release-id>` with validated identifiers, not untrusted path fragments.

| Host path | Responsibility |
|---|---|
| `/srv/price-tracker/<deployment-id>/releases/<release-id>/` | Immutable nonsecret release manifest, Compose/config artifacts and web assets |
| `/srv/price-tracker/<deployment-id>/current` | Operator-owned active-release locator; switch only through the release procedure |
| `/etc/price-tracker/<deployment-id>/` | Nonpublic runtime configuration, read-only secret files and restricted keyring |
| `/var/lib/price-tracker/<deployment-id>/postgres/` | Provisioned PostgreSQL persistent storage mapped to the pinned image's actual data layout |
| `/var/lib/price-tracker/<deployment-id>/caddy/` | Persistent certificate/account and Caddy state |
| `/var/lib/price-tracker/<deployment-id>/operations/` | Restricted deployment state, locks and safe evidence references |
| Existing approved backup destination | Protected backup archives and independent recovery records under document 30 |

Secrets directories default to owner-only access; files default to mode 0600 and directories 0700 where compatible with the selected reader UID. When a service needs group-readable access, use an explicit dedicated group and narrower documented ownership rather than world-readable files. Validate effective container UID/GID and mount permissions; file-mode notation alone is insufficient.

Web roots contain only approved public assets. Exclude repository content, environment files, databases, archives, keys, internal source maps and operations logs. Mount assets/config read-only in their runtime readers. Releases must not contain copies of secrets even if their directory permissions look restrictive.

For the official PostgreSQL 18 image, verify the version-specific data directory and mount point: its 18+ layout uses `/var/lib/postgresql/18/docker`, with persistence mounted at `/var/lib/postgresql`. Do not reuse a pre-18 `/var/lib/postgresql/data` recipe without review. Confirm the exact pinned image configuration and actual on-disk data after recreation. [S07]

Database/Caddy volumes have stable deployment identities independent of release directory names. Renaming a Compose project must not silently create an empty replacement volume. A missing expected initialized volume is a hard stop requiring investigation; it is not permission to initialize a new production database.

Never use `docker compose down -v`, volume prune, development seed or reset in the production release path. Prune only identified unneeded artifacts after rollback/backup retention checks, preserving unrelated host resources. Same-disk backup copies do not protect against losing the host.

## 7. Configuration schema and loading

### 7.1 Configuration groups

The exact typed loader belongs in role-specific `env.ts` and shared server configuration under document 04. The groups below define required semantics; implementation tasks freeze actual names/types in the schemas and examples rather than inventing incompatible per-process spellings.

| Group | Required values | Exposure |
|---|---|---|
| Identity | Environment class, immutable deployment ID, release ID, config revision | Safe operational metadata; only approved public build metadata in clients |
| Origin/transport | One canonical web origin, API binding, trusted edge identity/topology, allowed native configuration | Origin/API base can be public; server topology remains server-side |
| Database | Role-specific credential file, exact target/queue schema, bounded pool/acquisition/query settings | Server/migration only |
| Crypto | Purpose/key IDs, write key, allowed read/verification set, namespace and formats | Server roles that require each purpose |
| Mail | Validated route/TLS settings, credential file, sender, capability/effect policy | Mail-capable server role only |
| Telegram | Bot identity/token file, effect policy, documented receive/send settings | Worker only unless a specified API operation genuinely requires a restricted capability |
| Collection | Approved profiles/access evidence references, transport/egress settings, capability gate and measured concurrency | Collection role only |
| Operations | Probe binding, shutdown/startup limits, log rotation, deployment mode and reconciliation state | Operator/server only |
| Public client | Canonical environment API origin/base, safe release metadata and intentionally public settings | Web/native bundle; never credentials |

Secrets load from explicitly named read-only runtime files/Compose secret mounts, not shell command arguments or public build variables. `_FILE` is a project loader convention only if implemented and validated; do not assume every dependency reads it automatically. Reject conflicting inline/file inputs, missing files, unsafe paths, malformed keyrings and development placeholders.

Loading precedence is explicit: the deployment's validated configuration plus its named secret references. Do not let a repository `.env`, current working directory or ambient developer configuration override production identity. Compose interpolation input and application runtime environment are separate concerns; validate both without dumping resolved secrets.

Boolean/numeric/duration settings parse strictly with bounds and units. Reject unknown settings where the schema requires it. Do not accept string `false` as truthy, silently coerce `0` to unlimited timeout, or substitute a floating default. UTC is the server/database time basis; owner quiet-hours timezone stays an explicit IANA preference.

### 7.2 Capability and effect gates

Configuration distinguishes collection, Telegram delivery/receiving, authentication mail and conditional rendering. They are disabled unless explicitly enabled for the target with required evidence. Startup rejects test adapters/transports or synthetic production seed settings in a production identity.

Environment-level capability policy is an additional deny gate. It cannot replace document 25's current account/rule/destination/source controls, grant unsupported rights, or force a user subscription enabled. Every external admission also checks current domain state, leases, permissions and quotas.

For a maintenance/restore deployment, stop and fence all old effect-capable processes before starting the restricted configuration. Editing a file alone does not change the policy already loaded in a running worker. Record each running role/config revision and prove old processes have stopped; terminate/restrict their network access if graceful drain fails. Already-authorized transmitted calls may have an uncertain outcome and cannot be “unsent.”

This standard does not introduce a new consumer gate/reset endpoint or undocumented application control table. If a later implementation needs a dynamically shared deployment gate, its model/locking/operator contract must be specified in documents 25/30 first. The initial procedure uses serialized deployment, process fencing and validated configuration, while preserving existing domain transaction checks.

### 7.3 Public client settings

Anything compiled through Vite/Expo public settings is readable by users. Permit only public API location and approved nonsecret settings. Server keys, DSNs, bot tokens, SMTP credentials, destination identifiers and operator credentials never appear there.

Serve web/API on one production HTTPS origin with relative `/api/v1` routing. A production native build has the reviewed HTTPS API origin from document 24; it must not default to localhost, emulator host, cleartext transport or a staging origin. Keep platform credentials/signing material outside app source and public artifacts.

### 7.4 Initial configuration names

Use one spelling across role schemas, examples, Compose and operator tooling. Additional measured pool/resource settings live in the versioned, strictly validated deployment configuration file; their values are not invented here.

| Name | Contract |
|---|---|
| `PT_ENVIRONMENT` | Required enum: `development`, `test`, `staging`, `production`, `recovery` |
| `PT_DEPLOYMENT_ID` | Required immutable identifier; lowercase ASCII `[a-z][a-z0-9-]{0,63}`; matches provisioned target |
| `PT_RELEASE_ID` | Required identified artifact; ASCII `[a-z0-9][a-z0-9._-]{0,79}`; exact manifest match, never a free path |
| `PT_PROCESS_ROLE` | Required installed role: `api`, `worker`, `application_migrator`, `queue_migrator`, `browser_worker` |
| `PT_CONFIG_FILE` | Required absolute path to role-readable versioned deployment configuration; not a source for shell evaluation |
| `PT_DATABASE_CREDENTIALS_FILE` | Required absolute path to the role's protected database credential configuration; no inline secret alternative |
| `PT_KEYRING_FILE` | Protected keyring path required only when the role has included cryptographic purposes; validate under documents 20/25 |
| `PT_SMTP_CREDENTIALS_FILE` | Protected file required only for an enabled real mail transport; never sent to client/Caddy/rendering roles |
| `PT_TELEGRAM_TOKEN_FILE` | Protected file required only for enabled real worker receive/send capabilities |
| `PT_COLLECTION_ENABLED` | Literal `true`/`false`; default false |
| `PT_TELEGRAM_SEND_ENABLED` / `PT_TELEGRAM_RECEIVE_ENABLED` | Separate literal booleans; default false |
| `PT_AUTH_MAIL_ENABLED` / `PT_RENDERER_ENABLED` | Separate literal booleans; default false |
| `PT_PRIVATE_ACCESS_ENABLED` | Literal boolean; default false during installation/recovery; permits normal private authorization/session issuance only after its gate passes |
| `VITE_PT_API_BASE_PATH` | Public web value `/api/v1` for the initial same-origin deployment |
| `VITE_PT_RELEASE_ID` | Optional intentionally public web artifact identifier; contains no private metadata |
| `EXPO_PUBLIC_PT_API_ORIGIN` | Required public native build HTTPS origin for its declared environment |
| `EXPO_PUBLIC_PT_RELEASE_ID` | Optional intentionally public native artifact identifier |

The private-access deployment gate is an additional deny condition, not a new authentication mechanism. Consumer failures use the existing applicable unavailable contract; lifecycle logout/revocation remains safe. Recovery cannot open this gate before its document 30 reconciliation. An effect flag alone cannot create provider permissions or override current domain checks. Require explicit true values in the installed approved configuration; reboot does not synthesize an enablement.

Credential/keyring files have typed schemas, purpose/role validation and bounded loading; never treat their contents as arbitrary executable configuration. Database target fields must agree with provisioned identity. Migrators do not receive provider keys merely because they share a config directory. Unknown, duplicate or contradictory configuration entries fail validation. Public prefixes are prohibited for every secret-bearing field.

## 8. Secret and key lifecycle

Inject each service only the secrets it actually requires. Migration/backup credentials are temporary operational inputs, not permanent API environment values. Never log the resolved environment, connection string, keyring, header set or provider URL containing a token.

Compose secrets provide explicit service-level file mounts. They do not by themselves replace host protection, key backup or a secret-management procedure. Validate effective access for the chosen Compose/image versions rather than assume ownership/mode options always achieve the requested result. [S01]

Keys remain separated by environment and purpose as documents 20/25 require. Validate algorithm/schema/key IDs, lengths, selected write key and authorized read/verification set at startup without printing material. Missing required session/auth/crypto keys block core startup; invalid optional capability material leaves that capability disabled, with no plaintext fallback.

Key rotation is a reviewed version transition: install compatible old/new read paths, select the new write namespace, perform conditional envelope migration where authorized, preserve fingerprint uniqueness/rate counters, then retire only when live/retained backup dependencies permit. Crypto-only re-encryption must not change destination routing revisions or create an alert episode.

An application rollback uses the current compatible authorized keyring, not an old secret file copied from the old release. If old code cannot read the current envelope/key format, rollback is blocked pending a safe forward repair/recovery decision. Do not restore a compromised key or resume an old write-key/nonce namespace to make old code run.

Document 30 owns secure backup/custody of keys, nonce ledger dependencies, provider credential compromise and retirement. A database dump without its required recovery inputs is not a proven recoverable deployment.

## 9. Network, proxy and egress standards

### 9.1 Inbound boundaries

| Path | Initial policy |
|---|---|
| Internet → Caddy | Only canonical public site/API HTTPS; HTTP limited to appropriate challenge/redirect handling |
| Caddy → API | One documented private route; API unreachable directly from the internet |
| API/worker → PostgreSQL | Private deployment database network and restricted credentials |
| Operator → management | Attributable restricted management route; probes not publicly proxied |
| Client → store/Telegram | Intentional user navigation under client specs, not secret-bearing backend control |

Expose no API, PostgreSQL, worker, browser, metrics or Caddy admin port publicly. Use isolated networks and explicit service attachments; avoid host networking for application convenience. An internal network alone does not prove egress or inter-service authorization.

Docker port publishing can bypass ordinary UFW assumptions because Docker traffic is routed through its own rules. Validate the effective Docker/firewall backend and probe exposure from an independent allowed network. Do not assume an UFW deny makes a published PostgreSQL port private, or disable Docker's firewall machinery without a reviewed replacement. [S03]

Internal single-host transport must have a documented trust boundary. Off-host database access requires verified TLS and certificate/hostname validation; never `rejectUnauthorized=false` as a deployment fix. This baseline does not move PostgreSQL off-host. Any added CDN, tunnel, load balancer or proxy hop requires a new trust/topology review and no-spending assessment.

### 9.2 Forwarded identity and origin

Caddy discards/rebuilds untrusted forwarding headers and forwards only the supported chain. Fastify trusts only the installed edge peer/topology, not arbitrary private networks or a hop-count shortcut. Derive auth redirects/cookie policy from configured canonical origin, not an attacker-supplied Host/forwarded host.

The release checks actual pinned Fastify advisories and spoofing regressions. Maintainer advisories demonstrate that correct-looking proxy configuration alone cannot establish safety on an affected version; choose a reviewed compatible patched release and test direct/untrusted paths. Do not freeze a vulnerable patch merely because an earlier document cited its documentation. [S09, S10]

Canonicalize network identity per document 20 and retain deployment-wide durable abuse budgets. IPv4/mapped IPv6, alternative IPv6 hosts in a /64 and proxy-hop variations cannot reset admission. Unavailable authorization/rate storage fails closed.

### 9.3 Outbound boundaries

Collection permits only approved source/profile destinations through the common safe transport: scheme/port/host, DNS/connection addresses, redirects, TLS, response/decoded-size and time budgets. Enforce host/container egress in addition to application checks wherever document 20 requires it. Infrastructure database/DNS/SMTP endpoints are explicit role-specific exceptions, not an allowlist for arbitrary private URL fetches.

Separate provider mail/Telegram traffic from user-supplied source URLs. Bot/SMTP credentials are restricted to their transport; no arbitrary user-provided provider endpoint can receive them. Do not introduce paid sending, paid proxies or an alternate bypass route when access is denied.

A conditional browser worker stays disabled until its enforcement blocks direct proxy bypass and validates every resource path, including TLS, subframes, service workers, WebSockets and redirects, under documents 14/20. A Docker bridge or CONNECT hostname allowlist alone does not prove this. Record the installed proxy/firewall/resolver mechanism and actual zero-connection rejection tests before enabling it.

If an enforceable permitted method is unavailable, keep that adapter/rendering capability blocked. Deployment health is not permission to weaken source/SSRF controls.

## 10. HTTPS, static routing and browser headers

Caddy's automatic HTTPS needs the real DNS/route, reachable applicable challenge, certificate-authority access and persistent state. Verify IPv4 and any published IPv6 record, certificate hostname/chain, renewal and restart behavior. Use a scoped CA staging/test route for repeated rehearsal where appropriate; do not consume production issuance limits with every build. Caddy documents these deployment requirements. [S04]

Use one canonical HTTPS origin. Redirect approved aliases deliberately; do not treat arbitrary Host values as trusted aliases. Keep the Caddy admin interface private. Preserve certificate/account state across application releases and restrict its readers.

Routing order is explicit:

1. Deny operational/private paths and unrecognized hosts from public routing.
2. Route `/api` and `/api/*` to the API without stripping its expected prefix; unknown operations remain API errors.
3. Serve valid static assets with the selected cache policy; missing asset/chunk paths remain 404.
4. For eligible GET/HEAD page routes, resolve the SPA shell; other missing resources/methods do not become successful HTML.

Caddy documents reverse proxy and SPA patterns, but the application's API/asset exclusions require explicit tested matchers. Do not paste an unrestricted `try_files … /index.html` fallback ahead of API routing. [S05]

| Response class | Policy |
|---|---|
| Auth/private API and operational probes | `Cache-Control: no-store`; no public proxy/service-worker cache |
| HTML shell | Revalidate/no-cache deployment policy; do not leave an old shell indefinitely cached |
| Content-hashed immutable assets | Long-lived immutable cache only while URL/content truly remain immutable |
| Missing API/asset and upstream failure | Honest non-success status; never substitute 200 shell/sample data |
| Restricted source maps/config/backups | Excluded from public artifacts/routes |

Keep current and rollback-eligible asset hashes available for the documented open-client compatibility window. Never rebuild different bytes under the same hashed asset path. Coordinate asset retention with document 30; do not delete old chunks immediately while supported old tabs can still request them.

Apply enforcing headers from documents 20/23, including reviewed CSP, frame restriction, MIME handling, referrer policy and permissions policy. Verify auth/proof no-referrer behavior and third-party navigation. Stage HSTS deliberately after HTTPS/host behavior passes; includeSubDomains/preload requires explicit validation of all affected hosts. Do not add third-party analytics/CDN scripts to solve delivery or diagnostics.

The initial production header values are frozen below. Apply them coherently at the edge/API without contradictory duplicate policies. Verify actual successful and error responses, public shell routes, authentication flows, charts, dialogs and theme initialization under enforcement.

| Header | Initial value/policy |
|---|---|
| `Content-Security-Policy` | `default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-elem 'self'; style-src-attr 'unsafe-inline'; connect-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; worker-src 'none'; manifest-src 'self'` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY`, consistent with CSP frame ancestors |
| `Referrer-Policy` | `no-referrer`, including auth/proof/status routes and errors |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Strict-Transport-Security` | After validated HTTPS, `max-age=31536000`; no includeSubDomains/preload in the baseline |
| Shell `Cache-Control` | `no-cache`; shell has no owner-specific HTML |
| Auth/private/probe `Cache-Control` | `no-store` |

The sole inline allowance is style attributes required by reviewed chart/positioning components. Stylesheet elements remain self-only; script inline/eval and script attributes remain forbidden. CSP cannot limit that attribute allowance to a particular trusted component, so input/rendering must still reject untrusted style text and arbitrary style properties. CSP Level 3 separates attribute and element directives. [S11]

Do not broaden `style-src` to blanket inline styles for an older browser or a library injecting `<style>` elements. Use compiled/self-hosted styles or a separately reviewed compatible stylesheet strategy, and keep the affected browser/component gate open until it works under the enforcing policy. A future service worker, remote image route, embedded content or alternate API origin requires synchronized security/client/deployment changes; it is not enabled by a release flag alone. Caddy's header directive supports explicit response policies; test the resulting headers rather than assume a configuration line ran. [S12]

At the edge and API, align document 20's body/header/target/deadline bounds without broadening endpoint limits. Reject request compression where unsupported. Proxy timeouts must accommodate the documented bounded API work, while collection remains asynchronous; do not turn a price request into a long synchronous scrape.

## 11. Database roles, pools and persistence readiness

| Role | Required privilege boundary |
|---|---|
| API runtime | Necessary application DML/functions; no superuser, schema ownership, DDL or arbitrary extension installation |
| Worker runtime | Necessary application/queue DML and reviewed runtime functions; no general migration privileges |
| Application migrator | Reviewed application schema transition and grants, available only during the serialized release |
| Queue migrator | Reviewed pg-boss schema lifecycle for the pinned version, separate explicit responsibility |
| Backup/restore operator | Only approved procedure privileges; absent from normal API/worker configuration |
| Test provisioner/runner | Dedicated test cluster/run-owned resources under document 28; no production access |

Application SQL and queue SQL have distinct lifecycle ownership. Use document 04's single application migration history/runner; do not create a parallel schema history in a release script. Grant only actual tested runtime requirements, including sequences/functions/default privileges as needed; a role that happens to work as superuser is not acceptance evidence.

pg-boss can install/migrate storage during startup unless configured otherwise. Its documented migration controls support a restricted runtime, but the exact pinned version's queue creation and maintenance privileges must be verified. Runtime schema creation/migration and privilege-requiring automatic maintenance are disabled or placed under a reviewed operational owner; required queues are provisioned in the release step. A schema-name/case error must fail compatibility checks rather than create empty parallel storage. [S08]

Database readiness checks role/target, required migrations, supported queue schema and necessary durable controls. `pg_isready` or `SELECT 1` alone cannot establish application compatibility, correct grants, tables, quota controls or queue operation.

Configure finite pool size, acquisition timeout, query/statement budgets and connection recovery per role. Count all application pools, pg-boss pools, dedicated listeners, migration/rehearsal connections and administrative reserve:

`sum(max connections of all live pools) + dedicated connections + migration/operations reserve < installed database connection budget`

Do not let defaults independently allocate ten connections to each new instance without counting them. Freeze actual values in the deployment resource manifest after measurement under documents 28/30. Admission/history limits remain authoritative regardless of a larger pool.

Recreate/reboot the database container in isolation to prove persistence, ownership and recovery. Schema metadata and real records must survive; an empty freshly initialized cluster is not a successful persistence test. Major PostgreSQL upgrades use a separate reviewed upgrade/restore procedure; changing `postgres:18` to another major is not an in-place application release. PostgreSQL distinguishes minor updates from major data-format upgrades. [S06]

## 12. Build and release artifacts

### 12.1 Reproducible build

Build from an identified reviewed commit/worktree and the committed lockfile, using the selected Node/pnpm/platform-compatible stack. Pin resolved image digests and record exact runtime versions/CPU architecture. Do not use a floating registry tag, download a latest generator at activation, or update dependencies silently on the production host.

Use root workspace build context with a restrictive `.dockerignore`. Build shared exports in dependency order. Multi-stage images contain only needed compiled runtime files/dependencies; no development fixtures, fake transport selectors, repository secrets or migration credentials. Browser binaries belong only to the conditional image.

API/worker run as tested non-root UIDs, with a read-only root filesystem where compatible, narrowly scoped writable temporary paths, bounded resources, dropped unnecessary capabilities and no Docker socket. Database/Caddy need their actual writable state and service-specific permissions; do not copy application hardening flags blindly if they prevent durable operation.

Build on an existing suitable machine or the server only if measured headroom allows it. Stage before maintenance where possible. A build consuming production memory can cause an outage; the release plan records that risk and its resource reservation. No paid hosted registry/builder is required: verified local image archives and static artifacts can be transferred over the existing authorized route.

### 12.2 Release manifest

Each immutable release records:

- Release ID, source revision, build UTC time, lockfile digest and selected tool versions.
- API/worker/edge/static artifact checksums or image digests and CPU architecture.
- Application migration IDs/checksums and queue library/schema compatibility range.
- Supported consumer API/mobile versions and known open-tab compatibility window.
- Environment configuration schema version and nonsecret required key IDs/formats, without material.
- Approved capability/profile/permission references and measured resource/shutdown limits.
- Required tests/evidence, remaining live/device gates, rollout sequence and rollback compatibility decision.

Stage artifacts in a new release directory and verify checksums/architecture before selection. Release/configuration manifests contain no raw secret hashes intended for public publication; key IDs are operational references, not a key backup. Never overwrite an installed immutable release to repair it: create a new identified release.

Static asset selection and application activation are coordinated steps. An atomic locator switch is a filesystem action, not proof of an atomic multi-service deployment. The release procedure records which images, configuration and assets actually started.

## 13. Restricted probes and shutdown

### 13.1 Operational probe contract

These routes are deployment diagnostics, outside document 26's consumer API. Bind/expose them only on the private management path; Caddy does not publicly proxy them. Unknown public requests to them receive a normal denial/404, not internal topology.

| Probe | Response/meaning |
|---|---|
| `GET /internal/live` | 200 JSON `{ "status": "ok" }` when this process can execute its local probe; no provider calls |
| `GET /internal/ready` | 200 JSON `{ "status": "ready" }` only when this role can safely admit its configured core work; otherwise 503 `{ "status": "not_ready" }` |
| Worker local executable probe | Exit 0 only for this running instance with validated startup, current database/queue readiness and nonstale loop state; nonzero otherwise |

Probe responses use no-store and reveal no DSN, user count, recipient, tokens, keys, schema details or private payloads. Restrict detailed diagnostics to an attributable operator procedure. Worker checks identify the current PID/instance and monotonic lifecycle; a leftover healthy file from yesterday cannot pass.

Core readiness includes validated identity/configuration, required crypto/control storage, compatible schema/grants and non-draining state. Worker readiness also checks queue compatibility and that enabled role loops can run safely. Deliberately disabled optional sources/Telegram do not make the catalog API unavailable; expose truthful capability degradation separately. A provider outage must not cause every API container to restart endlessly.

Liveness does not contact retailers or send a message. Readiness does not create jobs, consume proofs or perform schema migrations. Probe timeouts/intervals/retry counts are finite, measured and recorded in the environment manifest. Compose dependency conditions can order startup on a healthy dependency or completed migration job, but runtime recovery and compatibility checks are still necessary. [S02]

An unhealthy Docker status alone is not assumed to restart a running container. Use the chosen restart/lifecycle mechanism and tested process fail/exit behavior deliberately; record supervision gaps. Detailed operational alerting belongs in document 30.

### 13.2 Graceful termination

On SIGTERM, mark readiness false, stop new intake/admission, stop scheduling/polling and begin bounded drain. Preserve heartbeats only while claims remain valid and finish admitted work only within its authoritative deadline. Close listeners, queue consumers, provider connections and pools in the correct order.

For provider calls already authorized, persist the known acceptance/rejection/uncertainty outcome where possible. Do not mark a transmitted-but-unresolved request as unsent or successful because a container is being replaced. Claim generation/leases fence a stale worker; shutdown must not invent a second retry layer.

Freeze a finite shutdown grace per role after actual source/provider/library timing tests. Compose stop grace and orchestration wait must exceed the tested application drain budget or deliberately exercise safe forced-stop recovery. Never wait forever for a 15-minute logical run merely because the process is draining; incomplete work recovers from durable state under document 15. Missing measured grace is an open deployment gate, not a reason to guess a universal timeout.

## 14. Migrations and compatibility

### 14.1 Serialized release ownership

One deployment release controller holds an exclusive target-scoped operational lock for activation/migrations/rollback. The lock has an attributable owner, operation/release identity and safe recovery procedure; do not delete it just because another terminal is waiting. Do not hold an application transaction across a build, external provider call or long transfer.

Before migration, validate target identity, installed release/schema, expected migration checksums, privileges, backup/recovery preconditions and old/new compatibility. A changed already-applied migration is an error. Startup replicas do not run application migrations automatically.

Use a dedicated one-off migrator from the staged reviewed artifact. Apply application and pg-boss transitions in the release's explicit tested order; dependencies determine the order, not a universal guess. Prepare required queue definitions/grants through the reviewed pinned API/SQL path. Stop on any failure and leave old effects fenced until a valid compatible state is established.

Transactional migrations roll back their transaction on failure where PostgreSQL supports it. Nontransactional/concurrent-index operations have named pre/postconditions, bounded lock/statement budgets and resumable verification. Do not hide partial work by manually editing migration metadata or wrapping an incompatible operation in a transaction.

### 14.2 Expand, migrate, contract

Prefer additive compatible changes, bounded resumable backfill and delayed removal. Validate old/new application behavior and queue payload versions against the intermediate schema. A migration that rewrites all history without bounds is not a safe release step.

Destructive/irreversible data changes need their separately authorized concrete plan and document 30 recovery procedure. A user-authorized ordinary release is not blanket permission to erase data or reset the database. Preserve original price/provenance timestamps, money representation, owner relationships, retained proof/replay windows and deletion obligations.

Application rollback compatibility includes queue schema, unfinished jobs/outbox payloads, encryption formats, auth/renewal replay and mobile clients. Reverting JavaScript alone may be unsafe after a queue upgrade. Do not use a generic `down` migration as the default rollback mechanism.

Installed native clients cannot all be upgraded immediately. Keep included older supported v1 contracts valid, or specify a safe required-update/degraded path in document 24/26/31 before activation. Old tabs/native builds must not silently submit incompatible mutations; explicit failures follow the documented recovery class.

## 15. Release procedure

The initial production strategy is a bounded maintenance deployment with one API/worker set. Blue/green or rolling operation is optional only after measured spare capacity and mixed-version fencing/compatibility evidence. Do not claim zero downtime from Compose replacement.

| Step | Required action/result |
|---|---|
| 1 — Inspect | Confirm authorized target, running versions/config, existing changes, required scope and environmental blockers |
| 2 — Verify/stage | Build identified artifacts, run applicable document 28 checks, verify manifest/checksums and stage without changing active traffic |
| 3 — Plan | Record exact target, migration/queue changes, drain/grace, maintenance behavior, backup reference, capability gates and rollback eligibility |
| 4 — Enter maintenance | Edge rejects new consumer API work with honest non-success status; old API/worker admission stops; drain/fence old effect-capable processes |
| 5 — Protect/revalidate | Meet document 30 backup/recovery preconditions and verify actual database identity/volume; no seed/reset |
| 6 — Migrate | One-off reviewed application/queue transitions, grants and compatibility checks; stop on failure |
| 7 — Start restricted | Start staged roles with external effects disabled; verify core readiness and private network/security probes |
| 8 — Smoke | Safe read/auth/cross-owner/schema/static/routing checks using designated controlled accounts; no automatic real OTP or message |
| 9 — Select/open | Select the coordinated asset/application release and open consumer API only after private acceptance; observe actual new version |
| 10 — Enable approved effects | Enable only validated target capabilities under the planned operation; restart/fence configuration owners as required and revalidate queues/current rights/expiry |
| 11 — Observe/record | Check durable work/lag/resources, honest provider outcomes and error rates under document 30; record exact result/limitations |

Maintenance responses must not appear as successful JSON/HTML writes. Preserve document 26 error shapes when the API can respond. If edge-only rejection is required, keep an honest 503 non-success response and ensure clients classify the outcome conservatively; do not issue a fabricated mutation receipt.

For a normal release, enable private access only behind the still-closed public maintenance route after core schema/auth checks, so the controlled authenticated smoke can exercise the real server. Keep external effects disabled. A recovery deployment additionally requires document 30 reconciliation before this private-access transition. Verify the selected configuration actually reached every role; only then open public consumer traffic.

Production smoke checks do not seed synthetic price history or send a live notification by default. A separately scoped live test uses the authorized private destination and dedicated document 18 test record. Existing controlled accounts and safe reads are preferred; mail challenges or catalog writes require their actual intended verification scope and cleanup policy.

After downtime, coalesce due collection work and enforce current deadlines/quotas. Expired alerts/proofs are not sent as a backlog. Provider-accepted or uncertain attempts remain recorded and are not automatically redriven. A deploy cannot reset episode cooldowns or manufacture a fresh observation.

If any required step fails, leave the affected route/effects closed, record the installed partial state and perform only the compatible recovery path. Do not announce success because containers are merely running.

## 16. Rollback and recovery distinction

| Failure point | Initial response |
|---|---|
| Build/stage verification fails | Active release remains unchanged; correct the staged artifact |
| Drain/migration preconditions fail | Keep maintenance/effect fencing as needed; restore a known compatible admission state only after verification |
| Migration fails transactionally | Verify actual rollback and installed schema; restart old release only if its compatibility still holds |
| Nontransactional/schema/queue transition partially applies | Inspect recorded state; safe resumable forward repair or approved recovery; no guessed reverse SQL |
| New app fails on backward-compatible schema | Fence new work, select identified compatible prior images/assets with current valid configuration/keyring and reverify |
| Data corruption/irreversible incompatibility | Document 30 isolated restore/reconciliation procedure; application rollback alone insufficient |
| Suspected credential compromise | Suspend affected capabilities, rotate/revoke under incident policy; never restore old compromised secrets |

An application rollback changes code/assets/configuration only within their proven compatibility envelope. It preserves current catalog commits, observations, ownership, idempotency records and already-authorized effects. It does not undo sent Telegram/mail, successful user mutations or account deletion.

A database restore is recovery with a different data-loss/reconciliation boundary. Start isolated with private access/effects closed, invalidate restored auth/proofs/replay material, reconcile independent deletion/revocation/source-right records, use fresh write-key/nonce namespaces, and suppress expired/accepted/uncertain work. Production restore is not a casual release toggle.

Keep at least the currently installed and one identified rollback-eligible application artifact available when resources permit, then freeze the actual asset/artifact retention window in document 30. If the host cannot retain even a valid rollback artifact plus required staging/backup space, resolve that capacity gate before claiming rollback ready. Never remove backup/key dependencies through artifact cleanup.

## 17. Planned command interfaces and operator safety

Existing root script interfaces remain owned by document 27. Implement these deployment argument semantics in their assigned tasks; this document does not create scripts or executable server commands.

| Interface | Required argument/behavior contract |
|---|---|
| `pnpm run verify:environment` | Explicit deployment configuration/role selection; nonmutating target/config validation; redacted output |
| `pnpm run db:migrate` | Explicit allowlisted target and staged release/config; single reviewed server runner; serialized migration with target guards |
| `pnpm run db:seed:development` | Dedicated development identity; reject production/test/staging/recovery targets and wrong cluster/deployment markers; automated tests use their own guarded fixture harness |
| Planned `scripts/operations/release.ts` | Target/release/subcommand selection for inspect, stage, plan, activate, verify and compatible rollback |
| `scripts/operations/backup.sh` / `restore.sh` | Document 30 owns exact options, destination guards, custody, restore isolation and failure behavior |

The future release interface takes a validated allowlisted target ID, immutable release ID and explicit subcommand; never a raw remote URL, arbitrary SQL or secret value. Inspect/plan/verify are nonmutating except bounded safe probe effects. Stage installs inactive artifacts only. Activate/rollback require the session's applicable deployment authorization and the concrete plan/evidence; they do not send arbitrary provider messages.

Freeze these initial argument interfaces in the assigned implementation task:

- Release runner: `<inspect|stage|plan|activate|verify|rollback> --target <deployment-id> --release <release-id> --config <absolute-path>`. All selectors are required; rollback selects an explicitly identified compatible release.
- Environment verifier: `--target <deployment-id> --role <installed-role> --release <release-id> --config <absolute-path>`; performs no migration or provider call.
- Application migration runner: `--target <deployment-id> --release <release-id> --config <absolute-path> --mode <verify|apply>`. Require an explicit mode; verify does not apply SQL, apply uses the serialized reviewed target/migration plan.

These are planned argument contracts, not executable examples or proof that the scripts exist. Reject unknown/duplicate arguments, relative configuration paths and target/release mismatches. Exit 0 means the selected operation actually succeeded, 2 means invalid input/target configuration, and 1 means an execution/precondition failure. A flag cannot manufacture session authorization; no `--yes` or `--force` disables identity, compatibility or effect guards. Compose/service operations use the verified project/file manifest through the runner, not the caller's working directory.

Run tools through argument arrays and validated paths. Do not interpolate secret/user values into shell text, print `env`, echo DSNs, enable shell tracing around secrets, or paste credentials into process arguments. Use a reviewed input file/secret mount for sensitive material. A full resolved `docker compose config` dump may expose values; use quiet validation and a redacted operational manifest instead.

Stop at failed steps, preserve exact exit/result and avoid chained one-line stop/build/reset/seed/restart commands. Never use `--if-present` or `echo success` to hide missing checks. Scope service/container operations to this verified Compose project; no global PM2 stop, Docker prune, database reset or unrelated process kill.

Authorized reversible preparation, inspection and local fixes proceed without repeated permission questions. Where deployment/destructive/external action is not authorized, finish the reviewable artifacts, tests and concrete plan first, then request only the needed final action. This authoring request authorizes the document, not server administration or sending.

## 18. Resources, logs and operational handoff

Set explicit CPU/memory/process/concurrency budgets after inventory and measured document 28 workloads. Include PostgreSQL buffers/work memory, all pools, API, worker, Caddy, optional browser, OS, unrelated services, build/staging and backup/WAL growth. Container limits must be proven effective on the selected Engine/Compose/cgroup configuration.

Finite queues, request/history limits, per-source/provider admission and durable reservations remain defined in documents 15–20/25/26. A restart must not reset quotas, retries, cooldowns or source breakers. Reject/defer safely on capacity exhaustion rather than append infinite work.

Use Pino structured logs and bounded Docker/host log rotation. Ensure the chosen Docker logging driver/rotation actually bounds storage; console output is not automatically safe or finite. Redact Caddy and API access logs, URL queries, headers and provider credential-bearing paths under document 20. No mandatory hosted analytics/error-monitoring service is introduced.

Logs identify safe role/release/config/operation IDs and outcomes. Operational summaries distinguish observation age, attempts, queue lag, uncertain dispatches and disabled capabilities. Public green health does not prove retailers/email/native/backup support. Numeric warning/critical thresholds, log retention, observation retention, audit minimization and incident runbooks are frozen in document 30 before production acceptance.

Use actual UTC database time for durable deadlines and synchronized host clocks. Owner timezone remains a display/quiet-hour policy, not a server locale setting. Clock anomalies do not extend proofs, freshness or leases.

Keep schema/volume/config/key references, provider profiles, release artifacts and independent recovery records recoverable under document 30. If that policy or existing destination is missing, leave recovery acceptance open rather than retain sensitive data indefinitely or claim a backup without a tested restore.

## 19. Native build and distribution boundary

The server release deploys API/worker/web. Native Android/iOS binaries are separate artifacts using the same backend contract and explicit environment origin. They are not generated automatically by `pnpm build` or served as proof of device compatibility.

Document 24 owns platform build tools, signing identity, credentials, install/update/distribution and no-spending gates. Record binary checksum, platform/application ID, version/build number, supported API contract, build environment, signing fingerprint and actual device acceptance without private keys.

Do not rebuild an already distributed binary under the same version/hash, silently rotate signing identity, delete device data or publish to a store during a backend release. Use an approved existing no-cost route only after current conditions and resources are validated. Missing iOS resources are an iOS blocker; Android and web proceed only within their independently approved scope.

Backend changes honor still-supported installed clients. A native rollback/distribution event has its own installation/update constraints and cannot be treated as an immediate Compose container replacement.

## 20. Deployment acceptance and evidence

All checks below are NOT RUN at document creation. Add concrete task/test/evidence links during implementation, preserving these identifiers.

| ID | Required result |
|---|---|
| DEP-01 | Host inventory, versions, existing workload preservation and no-extra-spending gates recorded |
| DEP-02 | Development/test/staging/production/recovery identities cannot accidentally share targets/secrets/effects |
| DEP-03 | Runtime configuration fails closed, refuses production fakes/seeds and leaks no secrets to artifacts/logs |
| DEP-04 | Public TLS/canonical-origin behavior and actual certificate persistence/renewal path verified |
| DEP-05 | API/database/admin/probe ports unreachable publicly; actual Docker/firewall IPv4/IPv6 behavior tested |
| DEP-06 | Forwarded-header spoofing/direct-hop regressions rejected using a reviewed patched runtime |
| DEP-07 | Application/conditional-browser egress controls reject unsafe destinations before connection |
| DEP-08 | Restricted roles, grants, total connection budget and runtime-disabled schema changes verified |
| DEP-09 | PostgreSQL/Caddy state survives recreation/reboot with actual pinned-image volume mapping |
| DEP-10 | Identified clean artifacts, checksums, workspace exports and non-root/bounded runtime restrictions pass |
| DEP-11 | Serialized migration/queue upgrade succeeds on empty and supported existing schema; partial failure is safely handled |
| DEP-12 | Private probes distinguish live/ready/capability degradation and never create external effects |
| DEP-13 | Graceful/forced shutdown preserves durable work, claim fencing and honest uncertain provider outcomes |
| DEP-14 | Maintenance/release sequence installs the planned versions without seed/reset or expired alert catch-up |
| DEP-15 | Compatible application rollback is rehearsed; incompatible/data-recovery paths remain separately gated |
| DEP-16 | Static/API/asset routing, cache/security headers and open-client compatibility pass |
| DEP-17 | Production capability enablement has individual store/mail/Telegram evidence; fixtures cannot close live gates |
| DEP-18 | Capacity, bounded logs and monitoring/retention/recovery decisions satisfy documents 28/30 |
| DEP-19 | Native artifact/environment/signing/device gates recorded separately from backend deployment |
| DEP-20 | Reboot/restart preserves installed identity, compatible schema and intentional disabled capability state |

Evidence records target/release/config identity, source/artifact digests, actual versions, measured resource/grace values, procedures/results, migration state, backup reference, live/device scope and remaining blockers. Store safe references under `Documents/Implementation/Evidence/`; progress/traceability show PASS, FAIL or NOT RUN checks and separate task BLOCKED states truthfully.

Initial unresolved dependencies include real host/resource inventory, canonical domain/DNS route, exact pinned compatible images/queue version, effective role grants/egress, mail/store/live Telegram gates, shutdown/resource measurements, native resources, and document 30 retention/restore/RPO/RTO decisions. This is a specification, not a completed installation or release plan execution.

## 21. Official references

Checked 2026-10-02. Record exact installed versions at execution; moving pages and example defaults do not supersede the pinned project contract.

| ID | Official source | Use |
|---|---|---|
| S01 | [Docker Compose — Secrets](https://docs.docker.com/compose/how-tos/use-secrets/) | Explicit service-scoped secret file mounts |
| S02 | [Docker Compose — Startup/shutdown order](https://docs.docker.com/compose/how-tos/startup-order/) | Dependency health/completion ordering |
| S03 | [Docker Engine — Packet filtering/firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/) | Actual Docker/UFW/firewall behavior |
| S04 | [Caddy — Automatic HTTPS](https://caddyserver.com/docs/automatic-https) | DNS/challenge/state and HTTPS operation |
| S05 | [Caddy — Common Caddyfile patterns](https://caddyserver.com/docs/caddyfile/patterns) | Reverse proxy/SPA routing mechanics |
| S06 | [PostgreSQL 18 — Upgrading a cluster](https://www.postgresql.org/docs/18/upgrading.html) | Separate major-version upgrade lifecycle |
| S07 | [Docker Official Image — PostgreSQL documentation](https://github.com/docker-library/docs/blob/master/postgres/content.md) | Pinned-image persistence and 18+ data layout |
| S08 | [pg-boss — Constructor](https://pgboss.io/api/constructor), [Database install](https://pgboss.io/install) | Explicit schema/migration lifecycle; verify the installed version |
| S09 | [Fastify maintainer advisory — Proxy hop-count spoofing](https://github.com/fastify/fastify/security/advisories/GHSA-3m5p-2c4r-xxw2) | Pinned-runtime proxy security review |
| S10 | [Fastify maintainer advisory — Forwarded protocol/host spoofing](https://github.com/fastify/fastify/security/advisories/GHSA-444r-cwp2-x5xf) | Direct/untrusted peer regressions |
| S11 | [W3C — Content Security Policy Level 3](https://www.w3.org/TR/CSP3/) | Separate style/script element and attribute restrictions |
| S12 | [Caddy — Header directive](https://caddyserver.com/docs/caddyfile/directives/header) | Explicit response-header handling |

These sources establish tooling behavior, not this application's implementation, permitted retailer access, provider delivery or deployment acceptance. All deployment verification remains NOT RUN.

## P01 local execution profile — 2026-10-08

DEC022 selects portable Windows PostgreSQL18 for isolated local verification; production Docker architecture is unchanged. Strict JSON schemaVersion1/configRevision, protected role files and an independently protected release manifest are implemented in server configuration. This restricted profile permits loopback targets, includes no crypto purposes and rejects provider/private enablement. Actual target identity, grants and run ownership are independently verified before mutation. Compose remains an optional unverified local recipe; real portable PG18 must pass the same database gates.

P01 final local profile (2026-10-10): resources are created only for the selected marked namespace/role at port 55432. Offline preflight rejects wrong namespaces, ports, role identities and pool sizes before constructing a client/pool. Application pool cap is two; runtime 6 plus migration/administrative allocation totals 13 against 32 installed slots (29 ordinary). Protected configuration rejects UNC/device-network paths. Imports, static checks and builds construct no resource. These are local test boundaries; production capacities, controls, TLS and deployment qualification remain open.

## P02 web validation and CSP finding — 2026-10-11

Web production and gallery entry points import the validation policy before schema-owning modules. Pinned Zod 4.6.5 uses `z.config({ jitless: true })` so object validation remains interpreted and makes no unsafe-eval capability probe. This is composition-root configuration; shared contracts do not configure consumer globals. Enforcing CSP is unchanged. The setting follows the [official CSP guidance](https://zod.dev/compile); installed schema-construction code and actual WebKit product interactions established the need for initialization before schemas are created. Direct compilation remains prohibited in these web entry points.

Playwright 1.64 WebKit screenshot preparation briefly inserts/removes a `body {}` stylesheet to synchronize animations; enforcing CSP correctly rejects that tool-generated style. Image capture is separate from product CSP assertions, which capture violations from before initial application load and remain strict. No test exception admits application styles or eval. [Primitive coverage](Implementation/Evidence/P02/P02-S02-T008_Browser_Coverage.md) records the tested scope and unqualified browser/manual rows.

## P03 protected cryptographic profile — 2026-10-24

Deployment configuration retains schemaVersion1 and now permits a unique bounded `cryptoPurposes` set for implemented roles. Empty sets reject unneeded PT_KEYRING_FILE; nonempty sets require it. API can receive the declared auth purposes; workers currently receive account_mail only; migrators/renderers receive none. All effect/private flags remain disabled by the foundation profile. Parsing material does not enable authentication routes, private access, mail or core readiness.

The protected keyring has exactly `schemaVersion:1`, `environment`, `deploymentId`, `role`, `configRevision`, `selections` and `keys`. Each selection has `purpose`, `currentKeyId`, `previousKeyId` (explicit null allowed). Each key has `keyId`, `purpose`, `algorithm`, `state` (`write/read_only`) and `material` (canonical43-character base64url encoding of32 bytes). Key IDs use lowercase `[a-z][a-z0-9_.-]{0,79}`. At most18 selected purposes/64 keys; one current writer per purpose, at most two HMAC keys or eight explicitly configured AES read/write keys per purpose. Reject duplicate IDs/purposes/material, missing selections, unknown fields, wrong algorithm/role/environment/revision and obvious repeated-byte placeholders. The existing bounded protected-file/ACL loader rejects source-tree paths and duplicate JSON keys. A valid file still requires matching actual SQL registry/controls.

Implemented AES purposes are `account_mail` and `renewal_replay`; HMAC purposes are `session_access`, `session_renewal`, `email_flow`, `email_code`, `preauth_context`, `browser_context`, `csrf`, `reauth_grant`, `renewal_operation`, `abuse_email`, `abuse_network`, `abuse_account`, `abuse_session`, `idempotency_key`, `idempotency_fingerprint`, `api_cursor`. Each purpose has independent material; adding a future purpose requires an owning implementation/configuration review. No Telegram or other provider key is loaded by this profile.

API auth-material composition explicitly requires all18 purposes, a pinned intact local blocklist and verified registry/control identity. The blocklist is a nonsecret licensed release resource with an explicit path/URL and fixed content hash, packaged with provenance/license; no empty or online fallback exists. Worker crypto composition does not construct a password service. File/registry administration and key rollout are operational work, not runtime UPDATE privileges. The locally verified public-corpus/Argon2 installation does not qualify deployment-image binaries, aggregate replica hash capacity, production keys or independent recovery. [Task evidence](Implementation/Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md) records the exact result.

## P03-S01-T004 implementation note — 2026-10-25

Auth budget readers use the same protected, role/revision-bound keyring as cryptographic operations. Startup/rotation must agree with active current/previous registry controls; stale instances fail unavailable rather than resetting counters. Selection locks fence overlapping admissions. Aliases are lazily backfilled only from a known submitted identity, never derived from an old digest. Run-owned test input and generated keys remain outside source and are removed only after verified cleanup. No automatic production trust-peer, role, retention or ingress configuration is established by the primitive. Target header rebuilding, direct API exclusion and aggregate capacity still require target-specific checks. [Primary evidence](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md).

## P03-S01-T005 implementation note — 2026-10-25

Restricted-registration control files have exactly schemaVersion1, environment, deploymentId, configRevision, registrationEnabled and registrationAllowlist. Identity must match the current API deployment configuration; protected loading rejects source-tree paths, unsafe ACLs/symlinks, duplicate JSON keys and wrong revision. At most256 validated/canonical-distinct addresses fit within the existing protected-file byte bound; enabled-empty and public-registration/unknown fields refuse. The disabled infra/env/registration-policy.example.json is sanitized guidance only and must be reviewed/copied outside the checkout with the correct target identity. No environment-variable/default-account bypass or assumed hot reload exists. Allowlisting does not establish SMTP/host/readiness; production effect flags remain disabled until owning qualification. [Primary evidence](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md).

## P03-S01-T007 implementation note — 2026-10-25

[Account-mail setup](Implementation/ACCOUNT_MAIL_SETUP.md) owns the explicit queue/route procedures and protected schemas. Neither provisioning command enables a sender. Current runtime supports one explicit rolling route quota and exactly two persisted slots; unrepresentable/changed policy refuses pending reviewed operational work. Protected files bind environment/deployment/revision; runtime cannot reset policy or expand slots. SMTP uses fixed465 implicit TLS or587 required STARTTLS, certificate/name verification, no debug logs and no arbitrary URL/header/file/proxy input. Loader checks the loaded worker's mail capability before reading credentials. Default effect validation still rejects enabled mail; production entry registers only keyless maintenance. [Evidence](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) distinguishes actual guarded test results from unavailable SMTP/host qualification. No provider quota, domain or credential value is invented.
