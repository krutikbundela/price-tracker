# 09 — System Architecture and Data Flow

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed architecture baseline; domain policies and executable contracts pending |
| Architecture | Modular shared backend with separate API and worker processes |
| Clients | React web and React Native mobile |
| Persistence | PostgreSQL application data and pg-boss queue schema |
| Hosting | Existing server and domain; no required paid infrastructure |
| Intended location | `Documents/09_System_Architecture_and_Data_Flow.md` |

## 1. Purpose and authority

This document explains how user intent becomes durable catalog data, how store observations become price history and buying signals, and how qualifying rules become personal notifications. It defines component responsibilities, process boundaries, trust boundaries, transaction points, recovery behavior, and the evidence needed before implementation is called complete.

Inputs are [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [structure](04_Project_Structure.md), [database design](05_Database_Design.md), [API design](06_API_Design.md), [state management](07_State_Management_Architecture.md), and [UX guidelines](08_UI_UX_Guidelines.md). Reference-project architecture and progress do not apply.

This document owns interactions between components. Documents 12–18 own store access, matching, collection, scheduling, normalization, calculations, and delivery policies. Documents 19–20 own authentication/security. Documents 25–26 freeze executable persistence/API contracts. Documents 29–30 own deployment, retention, and recovery procedures. No infrastructure or integration described here is claimed to be implemented or validated.

## 2. Architecture decisions

| Decision | Reason and consequence |
|---|---|
| One shared backend | Both clients use the same ownership, price, comparison, and alert rules |
| Modular server package | Domain services can be reused by API and workers without duplicating business logic |
| Separate API/worker processes | Store latency and recurring work do not depend on an open client or API request |
| PostgreSQL plus pg-boss | Durable records and jobs use the existing database; no Redis requirement |
| Application transactional outbox | Business changes and work intent commit together |
| Store-specific adapters | Extraction failures and access policy changes remain isolated |
| Shared internal collection targets | Equivalent public work is reused while private subscriptions remain isolated |
| Telegram-first external alerts | Backend-driven personal notifications; no mandatory paid channel |
| Optional isolated browser renderer | Added only after a permitted source and resource need are validated |
| Single-server initial deployment | Fits existing hosting; shares a failure domain and is not high availability |

This is not a fleet of independently deployed microservices. The first release uses a shared codebase with explicit modules and a small set of runtime roles. Additional services require a measured need and synchronized specifications.

## 3. System context and network topology

```mermaid
flowchart TD
    C["Web and native clients"] -->|HTTPS| E["Caddy: web assets and API proxy"]
    E --> A["API process"]
    A --> D["PostgreSQL: app and queue schemas"]
    W["Worker process"] --> D
    W -->|bounded permitted requests| S["Validated store sources"]
    W -->|link updates and messages| T["Telegram Bot API"]
    W -->|conditional account mail| M["Validated SMTP service"]
    W -.-> R["Optional isolated renderer"]
    R -.-> S
```

Only the public HTTPS ingress serves normal clients. Database, renderer, queue administration, and operational interfaces are private. The web app is static output; native binaries are installed through the separately validated distribution route.

Clients never access PostgreSQL, store-extraction tools, bot credentials, or SMTP secrets directly. External retailer navigation is an ordinary user action, separate from backend collection.

The arrows describe logical communication, not a final firewall configuration. Document 29 must define actual network segments, addresses, inbound/outbound restrictions, TLS termination, credentials, and reverse-proxy trust. Existing server inventory is a prerequisite.

## 4. Component responsibilities

| Component | Responsibilities | Excluded responsibilities |
|---|---|---|
| Web/mobile | User interaction, accessible rendering, authorized memory cache, safe drafts | Price collection, canonical signals, delivery retries |
| Caddy | HTTPS ingress, static assets, API proxy | Domain authorization or store extraction |
| API | Validate input/auth, invoke domain services, return safe DTOs | Inline retailer fetch, Telegram sending, recurring scheduler loop |
| Domain services | Ownership, lifecycle, matching policy, mutations, read models, transaction boundaries | Dependence on UI or Fastify request objects |
| Repositories | Scoped SQL/Drizzle access and constraint-backed persistence | Provider network calls |
| Coordinator | Admit due target work with stable run identities | Independent unbounded per-user timers |
| Outbox dispatcher | Claim committed intents and submit stable-key jobs | Treat queue retention as the only business record |
| Collection consumer | Claim run, perform permitted adapter access, persist attempts/facts | Fabricate prices or bypass store blocking |
| Evaluation consumer | Evaluate current eligible rule scope, persist episode/event/evidence | Send messages inside evaluation transaction |
| Delivery consumer | Authorize current delivery, submit via transport, record outcome | Guarantee human reading or exactly-once external effects |
| Telegram receiver | Durably ingest updates and verify destination challenges | Accept arbitrary chat IDs as ownership proof |
| Maintenance/reconciler | Recover leases/intents, expire work, bounded cleanup | Reset production or replay everything blindly |

The initial worker can host coordinator, dispatcher, consumers, Telegram receiver, and maintenance loops. They retain distinct lifecycle and concurrency ownership. Replicating that process must not accidentally start multiple uncoordinated Telegram receivers.

## 5. Domain and persistence boundaries

The central identities are distinct:

- A **catalog item** is the owner's intended product and variant attributes.
- A **tracked listing** is that owner's private association, match decision, requested frequency, and lifecycle.
- A **store listing** identifies a source listing/variant/seller.
- A **collection context** identifies the supported public conditions affecting price.
- A **collection target** combines listing and context as a reusable work identity.
- A **logical run** identifies one admitted collection occurrence; attempts are retries of it.
- An **observation** is a validated source fact from that run.
- A **rule event** records a qualifying personal decision and its evidence.
- A **delivery** is an intended submission to one destination revision; attempts record submission outcomes.

Reusing an observation does not expose another user's catalog, preferences, rules, or destination. API read models traverse the owner's associations, not a public global history endpoint. Personal retail account sessions and personalized checkout contexts are outside the baseline.

Documents 05/25 define tables, owner composite keys, uniqueness, and deletion actions. PostgreSQL remains authoritative; queue rows and client caches are replaceable execution/read state.

## 6. Flow: account and catalog setup

1. A client submits the approved authentication input through its platform transport.
2. The API validates shape and abuse policy; auth services update account/challenge/session state atomically.
3. Required account-message intent is persisted and delivered through the validated mail path; lack of functioning mail is a visible feasibility gate.
4. Once identity is verified under the auth contract, the client creates a private cache scope.
5. Product/category mutation derives the owner from that principal, validates references/revision, and commits canonical state.
6. The API returns the approved DTO. The client updates/invalidate relevant views; other clients observe the change through revalidation.

Secrets needed transiently for account-message delivery must follow the protected challenge/message design: queue/outbox payloads use record references rather than plaintext OTPs. Any necessary transient encrypted content has bounded retention and key handling. Exact construction belongs in documents 19–20/25.

No SMTP call occurs while a database transaction is open. Authentication responses follow enumeration-safe and credential-replay policies rather than copying ordinary business-response replay mechanically.

## 7. Flow: attach and resolve a store link

1. The user provides a link and intended product attributes.
2. The API validates the input and saves the owned association, including unresolved/unsupported state where permitted.
3. Supported resolution work is recorded as durable intent. Recognition alone does not enable an adapter.
4. The worker reloads current state and validates the allowed source/destination before access.
5. Adapter output supplies attributable source identity/attributes; matching determines confirmed, uncertain, or mismatched eligibility according to document 13.
6. Equivalent listing/context identities are resolved under database constraints. The association attaches to a target only when the identity/context is established.
7. Scheduling demand and public status are updated transactionally; comparison/rule eligibility is recalculated through the appropriate durable intent.

The worker must not attach a result to a product whose identity revision changed while resolution ran. Retain diagnostics and request renewed review rather than overwriting the new identity. Changed source variants must not relabel old observations as a new product.

Automatic cross-store equivalent-link discovery is not part of this flow. The user supplies links first; each candidate store requires independent permitted-access validation.

## 8. Flow: shared demand and scheduling

The coordinator works with active eligible associations and enabled target/store policy. Equivalent demand shares collection; pausing one user's association does not stop a target still needed by others.

Requested intervals must be supported for the source and capacity. Document 15 freezes how multiple demands select the effective target cadence, how due slots are named, and whether missed slots are skipped/coalesced. Do not claim every user's selected interval is an exact timing guarantee.

Within a short transaction, the coordinator claims a bounded due schedule set, creates or finds stable logical runs, inserts collection outbox intent, and advances due state consistently. Concurrent coordinators must not allocate uncontrolled duplicate occurrences.

Document 15 selects and tests the locking/conditional-write strategy. PostgreSQL provides row locks, but their correct use and deadlock handling are application responsibilities. [S02] External access never happens while the coordinator holds these locks.

The dispatcher submits committed intent to the collection queue. pg-boss provides PostgreSQL-backed background processing, scheduling, and retry/concurrency capabilities; pin and verify the exact API/configuration selected for this project. [S01]

Do not use both a per-target pg-boss recurring schedule and an independent application schedule as competing authorities. The selected model keeps domain due state in application data with a bounded coordinator; any queue timer wakes that coordinator only.

## 9. Flow: collection and observation commit

```mermaid
sequenceDiagram
    participant W as Collection worker
    participant D as PostgreSQL
    participant S as Store source
    W->>D: Claim run and register attempt
    D-->>W: Current claim generation
    W->>S: Bounded permitted request
    S-->>W: Source response or failure
    W->>D: Finalize with claim and identity checks
    Note over W,D: Valid fact, run outcome, and evaluation intent commit together
```

Before accessing the source, reload target identity, store enablement, claim ownership, and current policy. Apply global/store/target bounds, timeout, response-size/content controls, and safe network resolution/redirect handling. Record source/adapter version and relevant context.

The adapter returns structured extraction outcomes. Normalization validates identity, currency, price basis, availability, fees/conditions, and quality under document 16. A timeout or parse error records an attempt failure, not a zero-price observation. Explicit out-of-stock can be an attributable availability observation with unknown price.

Finalization checks the run lease/generation and target identity revision. A superseded worker cannot commit its result as authoritative. At most one accepted observation belongs to one logical run; a new run with the same amount still records a new observation time.

Commit accepted fact, attempt/run outcome, and evaluation intent atomically. Failed attempts preserve earlier observation timestamps. Late completed work cannot replace a newer current observation merely because it committed last. Separate latest attempt, latest availability fact, and latest eligible price in read models.

Retries reuse the run identity and create bounded attempt records. Document 15 defines lease expiry, retryable/permanent outcomes, cooldowns, terminal handling, and claim renewal. Store block/CAPTCHA/access denial is not permission to bypass controls or switch to a paid proxy.

## 10. Flow: comparison, history, and buying signals

Clients request owner-scoped read models through the API. Services resolve eligible associations, accepted observations/reviews, availability/freshness, and compatible context/currency. They return ranked entries plus exclusions and reasons, not an unexplained single cheapest number.

History is queried with bounded ranges, series, and aggregation. The response identifies period, coverage, gaps, basis, and calculation version. Source history begins with attributable data; the system does not invent observations before tracking began.

Buying signals use the documented historical statistic and weighting from document 17. A store's MRP is not the historical baseline. Insufficient evidence returns an explicit unavailable result. A lower observed amount is not a guaranteed personal checkout cost or a forecast of future prices.

Initially compute bounded read models from authoritative PostgreSQL data with appropriate indexes. Do not require another cache/database or precompute an undefined formula. If later materialized projections are justified, specify their source watermark, owner/identity scope, update/rebuild behavior, and staleness before adoption.

A chart refetch, client cache refresh, or projection rebuild never changes the underlying observation time. Corrections retain provenance and invalidate affected calculations under documents 16–17.

## 11. Flow: personalized rule evaluation

Observation or relevant lifecycle/configuration changes create evaluation intent. Evaluation targets only the affected current private rules, subject to matching and eligibility. Large fan-out is chunked with durable continuation/cursors and bounded resources; a process-local loop must not lose remaining owners on restart.

The evaluator serializes each rule's current version/state, resolves its eligible scope using the documented data cutoff, calculates readiness/condition, and determines whether a new qualifying episode exists. Event arrival order is not observation order.

If a new episode qualifies, atomically persist the event, evidence snapshot, intended destination-revision deliveries, updated episode/cooldown state, and delivery outbox intents. Duplicate jobs or competing store prices do not create separate product-level episodes unless the final rule policy explicitly requires that behavior.

Evidence includes rule/formula versions, item identity, relevant observation inputs, comparison period/statistic, and coverage/explanation. Document 17 specifies whether exact input replay remains possible after retention or only a saved summary survives. A fingerprint cannot reconstruct deleted facts.

Rule edit, pause/resume, new-listing attachment, identity change, and late observations need explicit transition policies in document 18. Do not implement them as arbitrary “last message was long ago” checks. Destination verification affects delivery eligibility without making every previous observation a fresh trigger.

## 12. Flow: delivery and external uncertainty

```mermaid
sequenceDiagram
    participant W as Delivery worker
    participant D as PostgreSQL
    participant P as Provider
    W->>D: Claim and authorize current delivery
    D-->>W: Committed dispatch authorization
    W->>P: Submit message outside transaction
    P-->>W: Accepted, rejected, or unknown outcome
    W->>D: Persist attempt outcome and next state
```

Authorization checks account/item/rule/destination lifecycle and revisions, verification, quiet hours, expiry, and applicable transport limits. The transaction persists the attempt and authorization point; it then commits before any network call.

Lifecycle mutations and dispatch authorization must use a compatible locking/conditional-write protocol so this check cannot race a committed pause or disconnect. A transaction containing an ordinary unlocked read is insufficient. Document 25/18 must specify lock order and revision checks for this boundary.

A pause/disconnect committed before authorization prevents submission. Once authorization is committed, a later pause cannot guarantee that the external call will be prevented. Do not promise stronger cancellation than this boundary or hold a database transaction across the provider call.

Provider acceptance is distinct from user reading. A timeout after submission can leave an uncertain outcome: the provider may have accepted the message. A crash after provider acceptance but before outcome persistence has the same ambiguity. Retry policy must address possible duplicate external messages explicitly.

Logical delivery uniqueness and bounded retries prevent many accidental repeats; they do not establish exactly-once external effects. Document 18 defines quiet-hour deferral, retry limits, expiration, uncertainty handling, and safe repair/redrive. Provider credentials and decrypted destination values stay in the transport/worker security boundary.

Paid Telegram broadcasting is not enabled. Email/other channels require separately validated scope and cost conditions. No automatic paid fallback is part of this architecture.

## 13. Flow: Telegram destination linking

The authenticated user requests a short-lived purpose-bound challenge. They perform the required bot interaction; the receiver obtains a provider update and correlates it with the challenge and owning account.

Use one active long-polling receiver initially. Telegram documents `getUpdates` offsets for confirming updates; the receiver must manage offsets deliberately rather than treating receipt as completed processing. [S03]

Persist each relevant update in a bounded, deduplicated application inbox and persist a safe received watermark before advancing confirmation beyond it. Process challenge consumption/destination verification from durable inbox state with an atomic single-use transition. A duplicate update must not link another account or change the destination again.

Persist only the data required for linkage/security, not every incoming chat message indefinitely. Ignore unsupported commands/messages safely. Document 18 freezes inbox retention, offset recovery, stale-update handling, challenge expiry, and same-chat/multi-account ownership policy.

A restart can resume from persisted ingestion/processing state without depending on provider updates remaining available forever. Failures after ingestion are retried from the inbox. Do not use arbitrary chat IDs submitted by clients as verification or log link secrets/bot tokens.

## 14. Cross-cutting reliability protocol

| Boundary | Durable protection |
|---|---|
| Client to mutation | Ownership/revision checks and operation-specific idempotency |
| Mutation to background work | Business state plus outbox in one transaction |
| Outbox to queue | Stable intent/job key plus durable consumer deduplication |
| Schedule to run | Stable occurrence identity and atomic admission |
| Run to observation | Accepted-observation uniqueness plus claim/identity fencing |
| Observation to personal evaluation | Durable bounded fan-out/continuation and per-rule serialization |
| Evaluation to delivery | Event/delivery identities plus one atomic state transition |
| Delivery to provider | Recorded authorization/attempt, bounded handling of uncertainty |
| Provider updates to linkage | Durable inbox/watermark plus single-use challenge |

All jobs are safe under repeated execution at the application level. Queue completion is acknowledged only after the consumer's durable domain transition is committed. If a commit succeeds but queue acknowledgement fails, reprocessing detects the existing state and finishes without repeating the domain effect.

Outbox submission and acknowledgement are not a single atomic cross-boundary action in the selected dispatcher design. A submission may repeat after a crash; stable keys and database invariants still protect business state after queue deduplication retention expires.

Outbox states, recovery scans, deduplication horizons, leases, attempts, dead-letter/terminal behavior, and maintenance bounds are frozen in document 15/25. Never delete a pending intent merely because it is old without recording the documented terminal outcome.

## 15. Lifecycle, deletion, and restore effects

Item archive, link pause/detach, rule disable, destination disconnect, account deletion, and store disable are distinct transitions. Transactions change current state/revisions and persist the needed reconciliation/cancellation intents. Every consumer rechecks current state before effects.

Pausing one user's link does not erase shared observations or stop others' demand. Deleting private data must not cascade through reusable targets still used by other owners. Shared-data retention follows approved policy, not indefinite preservation by default.

Account deletion revokes access and suppresses future effects, then performs bounded cleanup and destination handling. API caches/drafts are cleared under document 07. Queued payloads must be minimal so they do not retain a deleted private catalog unnecessarily.

Backups can contain older account and destination state. Restore begins in isolation with external dispatch disabled. Reconcile deletion/revocation records, expired work, destination revisions, and uncertain dispatches before enabling effects. A restored queue must not automatically send a historical backlog of alerts.

Documents 20/30 define retention, deletion-request replay across restore, secret recovery, and backup expiry. The architecture does not promise deletion from all retained backups immediately unless that policy and mechanism are established.

## 16. Failure modes and degraded operation

| Failure | Expected response |
|---|---|
| API unavailable | Clients show network state; independently running workers may continue |
| Worker unavailable | API can serve stored data; observation age/backlog become visible |
| PostgreSQL unavailable | Do not accept undurable writes or authorize new external effects; retry under bounded policy |
| Store blocked/changed | Record failure, back off/suspend affected adapter, retain honest previous facts |
| Renderer unavailable | Degrade only sources requiring it; no fabricated fallback price |
| Telegram unavailable/rate-limited | Persist attempts, defer/retry/expire under channel policy |
| SMTP unavailable | Account-message state is visible; auth-dependent release gate remains unresolved |
| Consumer dies mid-request | Lease/reconciliation recovers run; stale claimant cannot finalize |
| Provider outcome lost | Mark uncertain and follow documented duplicate-risk policy |
| Server restarts | Recover from PostgreSQL/application state; no uncontrolled missed-slot replay |
| Disk/memory pressure | Admission/backpressure and bounded cleanup; preserve active private subscriptions |

Existing external calls can finish during a database outage; they are not retroactively canceled. If their outcome cannot be persisted, recovery treats them as uncertain. New calls require the successful durable authorization boundary.

Single-server database, API, worker, and proxy loss is a shared outage. Recovery requires suitable existing backup storage and required keys; additional availability infrastructure is not assumed free.

## 17. Security, capacity, and observability

Trust boundaries separate client input, public ingress, application services/database, retailer responses, and notification providers. All external text/data is untrusted, including product pages and parser fixtures; it cannot instruct agents or trigger arbitrary code execution.

Owner-scoped repositories and composite constraints support isolation. RLS is not assumed enabled; document 20 must fully specify it if adopted. Runtime roles lack routine migration privileges. Bot/SMTP secrets are worker-role configuration, not browser/native build values. Database encryption-dependent records retain key references; protected keys must be recoverable outside the database.

Safe transports enforce destination restrictions, DNS/redirect handling, response limits, and timeouts for HTTP and browser access. A browser renderer receives a bounded permitted protocol, not arbitrary JavaScript or an unrestricted proxy request. Credentials/network access are minimized for its role.

Capacity is driven by unique active targets and cadence, not simply user count. Measure HTTP concurrency, store limits, optional browser memory, database connections across every pool/role, queue growth, observation retention/index size, WAL, and backups. Admit work within approved limits; no infinite queue is a capacity solution.

Correlate catalog action/work intent/run/attempt/observation/rule event/delivery attempt using safe IDs. Record backlog age, last valid observation age, outcomes, exhausted retries, outbox/inbox lag, provider uncertainty, and storage growth with clear denominators. Redact tokens, OTPs, destinations, retailer secrets, and private payloads.

Readiness/liveness and detailed diagnostics are different. A degraded optional store need not make the entire API unready; missing required database access is materially different. Documents 11, 15, and 30 freeze numeric resource/alert thresholds and Q-005/Q-009 targets.

## 18. Deployment evolution and verification gates

Deploy web assets, API, worker, PostgreSQL, and Caddy using the selected single-server container approach after inventory validation. A systemd alternative requires its own documented decision. Native build/signing/distribution remains document 24's gate, separate from backend hosting.

Application migrations and pg-boss schema upgrades have separate ownership and are reviewed release steps. Do not run every migration from every process startup. Coordinate compatible API/worker/contracts, pause affected work where necessary, and use the document 29 rollout/recovery procedure. Installed native clients require the compatibility window defined in documents 24/26.

Scaling the worker requires distributed-safe coordinators/leases, bounded total connections, enforced provider limits, and explicit single-receiver Telegram ownership. Scaling API replicas requires compatible auth/rate enforcement. Do not assume adding replicas alone resolves correctness or capacity.

| Gate | Required evidence |
|---|---|
| Source feasibility | Independent permitted live validation for each enabled store; unsupported stores remain honest |
| Ownership | Cross-user API, read-model, worker, cache, and destination negative cases |
| Durability | Crashes before/after business commit, enqueue, consumer commit, and queue acknowledgement |
| Collection | Duplicate runs, claim expiry, late completion, variant drift, failed parsing, and explicit stock outcomes |
| Evaluation | Duplicate/out-of-order events, competing listing triggers, rule revision changes, and durable fan-out |
| Delivery | Quiet hours, expiry, disconnect/pause races, provider uncertainty, throttling, and bounded retries |
| Linkage | Duplicate updates, ingress restart, expired/single-use challenges, and offset recovery |
| Operations | Measured load, backpressure, migration compatibility, isolated restore, and suppressed external replay |

Use real PostgreSQL for transaction/constraint checks and fake external transports for ordinary automated tests. Permitted live source/message validation is separately authorized and documented. Test fixtures are not proof of live reliability, and a successful build is not proof of crash recovery.

## 19. Handoff and technical references

Before implementing a flow, agents read its authoritative domain spec, exact schema/API contract, assigned task, and acceptance evidence requirements. Missing formulas, lease rules, retry ceilings, or lifecycle decisions remain blockers for dependent behavior; do not infer them from diagram arrows.

Documents 12–18 must freeze store/context identity, shared cadence/missed-slot behavior, normalization, calculation cutoff, fan-out, episodes, and delivery uncertainty. Documents 19–20 must freeze credentials, challenge transport, network restrictions, deletion, and privacy. Documents 25–26 must freeze record/payload/endpoint contracts. Documents 29–30 must freeze deployment and measured recovery/capacity objectives.

Trace flows to document 02 and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Phase/progress records reflect actual implementation and evidence, not the completion of this architecture document.

Official references checked on 2026-10-01:

- **S01:** [pg-boss maintainer repository](https://github.com/timgit/pg-boss) — PostgreSQL-backed Node background processing and available scheduling/retry capabilities; verify the pinned release API before use.
- **S02:** [PostgreSQL 18 explicit locking](https://www.postgresql.org/docs/18/explicit-locking.html) — locking behavior and concurrency considerations.
- **S03:** [Telegram Bot API: getUpdates](https://core.telegram.org/bots/api#getupdates) — update retrieval and offset confirmation semantics.

The topology, outbox/inbox workflows, transaction boundaries, privacy separation, and recovery expectations above are project design choices. Provider/library capabilities do not demonstrate an implemented service or guarantee exactly-once external delivery.
