# 05 — Database Design

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed architecture baseline; executable schema specification pending |
| Database | Self-hosted PostgreSQL 18 |
| Access layer | Drizzle ORM with node-postgres |
| Background queue | pg-boss, with separate queue-schema ownership |
| Intended location | `Documents/05_Database_Design.md` |
| Inputs | [Requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [structure](04_Project_Structure.md) |

## 1. Purpose and authority

This document defines persistence boundaries, entities, relationships, integrity rules, transaction behavior, access patterns, and data lifecycle. It explains how the database supports private catalogs, trustworthy price history, and recoverable alert processing.

[25_Data_Model_Spec.md](25_Data_Model_Spec.md) will freeze every column, type, enum, constraint, index name, and migration-ready definition. Table names below are proposed canonical names to carry into that specification. They are not executable DDL and do not imply that a database or migration has been created.

Documents 13–18 own matching, price meaning, scheduling, formulas, and notification behavior. Documents 19–20 own authentication and privacy policies. This design must remain consistent with those contracts as they are authored.

## 2. Persistence principles

1. A user's saved product is distinct from a retailer's listing.
2. Private ownership and subscription data remain separate from reusable public observations.
3. A listing alone does not identify a comparable price: variant, seller, currency, and collection context matter.
4. Failed requests are operational attempts, never zero-price observations.
5. Source facts retain their original meaning; corrections and reclassification are traceable.
6. Business-state writes and the intent to perform background work commit together through an outbox.
7. Database constraints protect identities and relationships; service rules protect domain transitions.
8. Retries are normal. Stable work identities and durable records make repeated processing safe.
9. Money is exact, timestamps are unambiguous, and unknown values remain unknown.
10. Retention, deletion, backup, and restoration must preserve both privacy and honest historical claims.

## 3. Database and schema boundaries

Use separate databases for development, automated integration tests, and production. They may share a PostgreSQL installation only where resource isolation and credentials are explicitly configured. A native client does not have a separate authoritative database; both clients use the API.

| Boundary | Contents | Owner |
|---|---|---|
| Application schema, proposed `app` | Accounts, catalogs, observations, rules, deliveries, outbox, operational state | Reviewed Drizzle migrations |
| Queue schema | pg-boss-managed tables and indexes | Pinned pg-boss migration lifecycle |
| Migration metadata | Applied application migration history | Application migration runner |
| Test database | Synthetic data and sanitized fixtures | Test harness, explicitly isolated from production |

Keep queue internals out of application entity definitions. Application records may retain a queue-job identifier for diagnostics, but must not depend on queue rows remaining forever or use them as the only alert/delivery record.

Database URLs, passwords, encryption keys, Telegram bot tokens, and SMTP credentials belong in runtime secret configuration. The database can contain encrypted destination values and token hashes; it must not become a plaintext secret vault.

## 4. Ownership model and core relationships

### Private catalog versus shared source data

| Concept | Meaning | Ownership |
|---|---|---|
| Catalog item | Product the user intends to track, with their name, category, and matching attributes | Private to user |
| Tracked listing | User's association between a catalog item and a particular source/collection target | Private to user |
| Store listing | A concrete retailer listing/variant/seller identity | Reusable source data where permitted |
| Collection context | The explicitly supported public pricing context | Reusable only when equivalent and non-sensitive |
| Collection target | A store listing combined with a collection context | Shared work identity |
| Observation | Facts obtained for one target at a recorded time | Reusable internally under access policy |
| Alert rule | User's target or historical-baseline condition and selected scope | Private to user |

Shared means reusable by backend services, not publicly queryable by any client. API reads reach shared data through the requesting user's authorized associations. Do not expose follower identities or allow unrestricted listing-history enumeration.

```mermaid
erDiagram
    USERS ||--o{ CATALOG_ITEMS : owns
    CATALOG_ITEMS ||--o{ TRACKED_LISTINGS : includes
    COLLECTION_TARGETS ||--o{ TRACKED_LISTINGS : supports
    STORE_LISTINGS ||--o{ COLLECTION_TARGETS : identifies
    COLLECTION_CONTEXTS ||--o{ COLLECTION_TARGETS : scopes
    COLLECTION_TARGETS ||--o{ PRICE_OBSERVATIONS : records
```

This compact diagram covers attached, resolved links. An unsupported or unresolved saved link may have no collection target yet. Diagrams describe conceptual cardinality; document 25 owns nullable fields and foreign keys.

### Catalog decisions

The initial design assigns at most one category to a catalog item. Removing a category makes its items uncategorized. A many-to-many tagging system is outside this baseline and would require a requirements change.

No mandatory global “master product” catalog is introduced. A user's product identity and its listing-match decisions are private. Two users can track the same source while naming or categorizing their products differently.

## 5. Logical entity inventory

The inventory is organized by responsibility, not by an instruction to create all tables immediately. Implement each entity with its owning phase. Combine or split a logical entity in document 25 only if its invariants and lifecycle remain explicit.

### Accounts and security

| Table | Purpose and important relationships |
|---|---|
| `users` | Account identity, verification/lifecycle state, and canonical email identity. |
| `password_credentials` | User password hash and credential-change metadata; no plaintext password. |
| `user_preferences` | One current preference set per user, including timezone and global alert pause. |
| `sessions` | User session identity, client transport, validity, revocation, and session-family state. |
| `session_tokens` | Hashed issued/rotated credential records needed for renewal and replay detection. |
| `auth_challenges` | Purpose-bound email-verification, recovery, and linking challenges; protected verifier, expiry, attempt count, and consumption state. |
| `auth_attempt_buckets` | Durable bounded abuse-control state, keyed by the documented privacy-preserving scope. |
| `account_message_deliveries` | Durable verification/recovery email intent and outcome, separate from price-alert delivery. |

Keep account email delivery separate from price notifications because it has different eligibility, expiry, and account-verification rules. If an OTP must survive a restart before sending, store only a short-lived encrypted delivery payload in addition to the protected verifier, with keys outside the database. Remove that payload after its sending/expiry lifecycle; never reconstruct a code from its hash or log it.

### Catalog and tracking

| Table | Purpose and important relationships |
|---|---|
| `categories` | Owner-scoped category identity and display name. |
| `catalog_items` | User's product name, structured matching attributes, category, lifecycle, and identity revision. |
| `tracked_listings` | Owned item-to-target association, sanitized saved URL, match decision/revision, requested interval, and pause/detach state. |
| `stores` | Supported store identity and configured adapter/support state, without authentication secrets. |
| `store_listings` | Store-specific product/variant/seller identity and safe canonical URL. |
| `collection_contexts` | Versioned, normalized public market/currency/context definition. |
| `collection_targets` | Unique listing/context combination with operational enablement and identity revision. |
| `collection_schedules` | Current due-work policy for a target, next due time, and schedule generation. |

Private association fields must not leak into `store_listings` or shared contexts. Do not place a delivery address, retail login, membership credential, or private coupon in reusable context JSON. Personalized collection is not enabled by this design; any future private context requires an owner-scoped extension and a privacy review.

### Collection and history

| Table | Purpose and important relationships |
|---|---|
| `collection_runs` | Logical scheduled work identity for a target and scheduled occurrence; tracks overall completion. |
| `collection_attempts` | Individual fetch attempts/retries within a run, including start/end times and typed outcomes. |
| `price_observations` | Accepted price/availability facts from a run, attributed to its successful attempt and source. |
| `observation_reviews` | Append-only correction/invalidation decisions and reasons for recorded facts. |

One run can have multiple attempts and at most one accepted observation in the initial design. Another scheduled run may legitimately record the same amount at a new time. Do not deduplicate history by amount.

### Alerts and notification delivery

| Table | Purpose and important relationships |
|---|---|
| `alert_rules` | Owned rule identity, catalog item, enabled state, and current revision. |
| `alert_rule_versions` | Immutable rule definitions, including condition, price basis, currency, and scope mode. |
| `alert_rule_listings` | Explicit selected private associations for a rule revision when its scope is selected listings. |
| `alert_rule_state` | Serialized evaluation cursor, episode/cooldown state, and revision reference. |
| `notification_destinations` | Owned verified destination, protected address/chat identifier, lifecycle, and revision. |
| `alert_rule_destinations` | Owner-consistent linkage from a rule to its chosen destinations. |
| `alert_events` | Immutable qualifying decision with rule revision, trigger evidence, and explanation snapshot. |
| `notification_deliveries` | One logical delivery per alert event/destination revision, including cancellation/expiry state. |
| `delivery_attempts` | Individual external calls and accepted, rejected, or uncertain outcomes. |

### Operational records

| Table | Purpose and important relationships |
|---|---|
| `outbox_events` | Committed intent to enqueue work, with stable deduplication identity and dispatcher state. |
| `inbound_updates` | Provider update identity and processing state to make Telegram linking/update handling idempotent. |
| `api_idempotency_records` | Scoped request keys, request fingerprints, and safe replay results for designated mutation endpoints. |
| `audit_events` | Restricted metadata for sensitive lifecycle/configuration changes; never full secrets or unrestricted payload dumps. |
| `deletion_requests` | Account-removal workflow state and completion evidence under the retention policy. |

No rollup, materialized-current-price, or forecast table is mandatory initially. Introduce derived storage only after its query/performance benefit is measured and its recomputation semantics are specified.

## 6. Listing identity, contexts, and matching

Identify a listing using store identity plus a stable retailer product/variant identifier and seller dimension where relevant. A URL is a locator, not sufficient proof of identity. Preserve identity-significant URL parameters and remove known tracking or secret-bearing values using the approved normalization rules.

Create a collection target from the listing and an explicitly normalized context. Canonical serialization and a versioned fingerprint can help deduplicate contexts, but retain the normalized fields and compare them on collision/conflict. Do not merge targets solely because their URLs look similar or their current prices happen to match.

Use non-null identity components or an explicit uniqueness treatment for optional components. Ordinary nullable uniqueness must not accidentally allow multiple indistinguishable default-context rows. Document 25 must choose the exact representation and constraint. [S01]

`tracked_listings` records whether source attributes match the user's current item revision and the evidence/review behind that decision. A changed product size or flavor invalidates affected match decisions. A source listing that changes identity is quarantined/reclassified; old observations must not be relabeled as the new variant.

On link replacement, retire the old association and create or bind a distinct valid association as specified. Historical events retain the original identity. Cosmetic product-name changes do not rewrite source facts.

## 7. Price observations and historical truth

An observation records the target identity/revision, observation and receipt times, source/adapter version, currency, availability, listed amount when known, known fees, conditional offer details, and validation evidence required by document 16.

Use a typed bounded structure for conditional offer snapshots. Prefer relational columns for fields needed in frequent filtering and calculations; JSONB can hold variable source metadata, but must have a schema, size limits, and a version. Do not store arbitrary full pages or raw third-party payloads indefinitely.

| Outcome | Persistence behavior |
|---|---|
| Valid available price | Commit an accepted observation with exact amount and context. |
| Explicit out-of-stock result | May commit a valid availability observation, with amount unknown if absent; not a price of zero. |
| Valid page but ambiguous extraction/identity | Record attempt outcome and diagnostic evidence; do not publish an eligible price until resolved. |
| Timeout, block, or malformed response | Record failed attempt; preserve earlier facts without refreshing their timestamps. |
| Replay after accepted run | Return/reconcile the existing run observation; do not append another accepted observation for the same run. |

Distinguish latest attempt, latest accepted availability observation, and latest eligible priced observation. A newer out-of-stock result must not allow an earlier in-stock price to masquerade as currently purchasable. An older job completing late must not overwrite a newer observation as “current.”

Initially query indexed observations to derive these views. If a latest-observation pointer is added later, treat it as a rebuildable projection updated with an ordering check and target-consistent reference.

Source facts are append-only under normal application operations. Correction reviews describe why a fact is invalid or superseded; current eligibility resolves the applicable review. Restricted retention/deletion operations are separate. A review affecting history must invalidate any relevant cached/derived signals.

Document 17 defines whether historical summaries combine targets, how gaps are treated, and how differing sample frequency is weighted. SQL must not silently choose a simple sample average as the meaning of “usual price.”

## 8. Data types and common conventions

| Concern | Architecture choice | Contract still owned by document 25 |
|---|---|---|
| Entity identifiers | PostgreSQL UUID for public/domain identities; opaque API representation | Generation policy and exact defaults |
| Money | `bigint` integer minor units plus explicit currency | Supported scale, bounds, rounding, and JSON decimal-string representation |
| Quantities | Exact normalized quantity plus unit, with source description retained | Precision/scale and conversion policy |
| Event timestamps | `timestamptz` for instants; UTC exchange format | Required fields, ordering, and accepted source-time skew |
| Quiet hours | Local wall-clock values plus IANA timezone | Window semantics and DST policy from document 18 |
| Mutable records | Revision counter and update metadata | Conflict protocol and writable fields |
| Variable metadata | Versioned, bounded JSONB where justified | Schemas and maximum size |
| Security tokens | Protected verifiers/hashes and purpose/lifecycle metadata | Algorithms, expiry, replay handling, attempt limits |

Do not convert database `bigint` values to JavaScript `number` without a proven bound, and do not pass raw BigInt through JSON. The chosen wire format must remain consistent across contracts and clients. PostgreSQL supports exact integer/numeric types; floating-point amounts are unsuitable for the project's exact monetary comparisons. [S02]

PostgreSQL's timezone-aware timestamp represents an instant but does not preserve the originally supplied timezone name. Store the user's IANA timezone separately for recurring local-time behavior. [S03]

Use lower snake_case database names, named constraints, and explicit foreign keys. Important values require both nullability rules and validation constraints. Defaults must not turn unknown data into known zero/false values.

## 9. Integrity and uniqueness rules

| Invariant | Intended database protection |
|---|---|
| One account for a canonical email identity | Unique canonical-email key under document 19's normalization policy |
| One current preference set per account | Unique user reference |
| Category belongs to item's user | Owner-consistent composite reference or equivalent validated design |
| Association belongs to item's user | Composite ownership key between item and tracked listing |
| Rule and selected listing belong to the same user and item | Owner/item-consistent foreign keys in scope associations |
| Destination belongs to rule/event owner | Composite ownership reference across rule destinations and deliveries |
| One target per listing/context | Unique normalized identity key |
| One logical run per target/schedule generation/occurrence | Unique work identity independent of queue retries |
| One attempt number per run | Unique run/attempt key |
| At most one accepted observation per run | Unique run reference; observation/attempt/target relationships agree |
| Immutable rule version number per rule | Unique rule/revision key |
| One logical event for a rule revision and qualifying episode | Unique event identity defined by document 18 |
| One logical delivery for event and destination revision | Unique delivery identity |
| One processed provider update | Unique provider/bot/update identity |
| One application outbox intent for a business event | Unique event/deduplication key |
| Replayed mutation is the same request | Unique user/operation/idempotency key with fingerprint comparison |

A foreign key to an item ID alone proves existence, not same-user ownership. Composite foreign keys require corresponding unique referenced keys; document 25 must include them. Do not rely on cross-table `CHECK` expressions to enforce ownership: PostgreSQL's ordinary checks are row-oriented. [S01]

Amount validity, currency compatibility, rule types, and mutually exclusive scope modes need checks and service validation. Do not assume an MRP must always exceed an observed price; source data can be inconsistent and must be classified by document 16.

Rules with “all eligible tracked listings” scope should remain distinct from an explicit selected-list set. Adding a link affects only the former automatically, subject to match eligibility. Exact scope values and revision behavior belong in documents 18 and 25.

## 10. Transaction and concurrency design

Use short transactions around domain state changes. Network calls happen outside database transactions. The baseline uses PostgreSQL's normal transaction isolation with explicit locks/conditional updates where needed, unique constraints for races, and bounded retries for retryable conflicts. A read followed by a write is not automatically race-free under Read Committed. [S04]

### Catalog changes

Validate ownership, apply an expected-revision update, record matching invalidation where needed, and write associated outbox intents in one transaction. A conflicting stale edit returns the documented conflict result; do not silently overwrite newer state.

### Scheduling and collection

Claim due schedule rows using a concurrency-safe bounded process. Create the stable logical run and enqueue intent, then advance the schedule consistently. Queue retries reference that run; they do not allocate a new occurrence identity.

Register the attempt, perform external access outside the transaction, then atomically finalize the attempt/run, commit its accepted observation if valid, and insert evaluation intent. Use a lease/generation check so a superseded worker cannot finalize stale work as authoritative. Preserve late-result diagnostics without overwriting a newer accepted result.

### Outbox dispatch

Commit outbox rows with the business change. A dispatcher claims them and submits jobs using stable keys. If submission succeeds but acknowledgement persistence fails, a retry may submit again; durable consumer deduplication still protects business effects. Queue deduplication alone is insufficient once queue retention expires.

Mark dispatch completion only after the submission outcome is known. Bound retries and expose exhausted/stuck entries. Payloads contain identifiers and minimal immutable context, not tokens, OTP plaintext, or large source pages.

### Alert evaluation

Serialize state changes per rule, including its current revision and episode state. When an observation notification arrives, evaluate the current eligible comparison scope using a consistent read strategy rather than treating event arrival order as observation order.

Lock/check current rule state, determine whether this is a new qualifying episode, persist the event and rationale snapshot, create intended deliveries, and write outbox intent atomically. Competing listings satisfying the same product-level rule must not produce independent duplicate episodes unless document 18 explicitly defines per-listing behavior.

Document 17/18 must define the data cutoff, baseline version, late-arrival behavior, and rule-edit/resume transitions. Store these identities so the evaluator does not guess them from a last-sent timestamp.

### Delivery dispatch

Claim a logical delivery and check current account/item/rule/destination lifecycle, revision, quiet hours, and expiry. Persist the attempt and dispatch authorization, commit, then call the provider. Record the resulting accepted, failed, or uncertain outcome in another transaction.

Define the dispatch-authorization point as the boundary for cancellation races. A pause committed before authorization suppresses the call; a pause after authorization cannot guarantee prevention of a call already in flight. The UI and document 18 must describe that boundary honestly. External provider side effects cannot be rolled back with SQL.

### Challenge consumption and token renewal

Consume a challenge with a conditional single-use transition, enforcing expiry/purpose/attempt policy. Renew sessions atomically against the expected token state and retain enough rotation history to detect replay under document 19. Concurrent requests must not each succeed as if they owned the same unconsumed credential.

## 11. Alert evidence and destination privacy

```mermaid
erDiagram
    ALERT_RULES ||--|{ ALERT_RULE_VERSIONS : versions
    ALERT_RULES ||--|| ALERT_RULE_STATE : evaluates
    ALERT_RULE_VERSIONS ||--o{ ALERT_EVENTS : explains
    ALERT_EVENTS ||--o{ NOTIFICATION_DELIVERIES : routes
    NOTIFICATION_DESTINATIONS ||--o{ NOTIFICATION_DELIVERIES : receives
    NOTIFICATION_DELIVERIES ||--o{ DELIVERY_ATTEMPTS : attempts
```

An event keeps its rule version, triggering observation reference, item/variant identity snapshot, amount/currency/basis, comparison window, baseline statistic, coverage summary, formula version, and trigger explanation. Store enough evidence for the promised level of decision reproducibility. A query fingerprint alone cannot reconstruct deleted inputs.

Document 17 must define whether referenced inputs are retained for exact replay or whether only the saved decision summary remains after a stated period. UI/history claims must distinguish these cases. Deletion and privacy policy can override indefinite evidence retention.

Destination values requiring later delivery are encrypted with a key reference. A keyed fingerprint can support uniqueness/search without storing plaintext chat identifiers in indexes. Encryption keys live outside the database and must be included in the protected recovery process.

Destination verification, disconnect, and relinking change the destination revision. Unsent deliveries bound to an old revision are canceled or explicitly revalidated; they must not silently move to a new chat. Shared-chat/multi-account binding is not assumed: document 18 must settle the ownership policy before linkage constraints are finalized.

Provider-accepted is distinct from user-read. Timeouts after submission remain uncertain; retry policy must address possible duplicate external delivery without claiming exactly-once receipt.

## 12. Access control and database roles

All private repository operations require a trusted principal or explicit worker context. API clients cannot choose an arbitrary `user_id` that the server trusts. Worker jobs load current ownership and state from durable records instead of treating payload fields as authorization.

| Role | Intended access |
|---|---|
| Migration owner | Controlled schema/migration privileges during release operations |
| API runtime | Required application reads/writes for authenticated requests; no routine DDL |
| Worker runtime | Required collection/job/delivery writes and account-state reads; no routine DDL |
| Queue migration role | Permissions needed by the pinned queue-schema lifecycle |
| Backup/operator role | Explicit privileges needed for approved backup/diagnostics, with secrets protected |

The baseline enforcement is owner-scoped services/repositories plus relational ownership constraints and restricted database roles. PostgreSQL row-level security is not assumed enabled merely because the database supports it. If adopted in document 20/25, define pooled-connection context, transaction-local identity, worker policies, default-deny behavior, and tests for table-owner/bypass roles. RLS must supplement, not silently replace, application authorization. [S05]

Do not expose database ports to clients. Restrict diagnostic access and avoid logging SQL parameters that contain credential or private destination values.

## 13. Index and query strategy

| Access pattern | Initial index direction |
|---|---|
| Active catalog by owner/category | Owner-leading index with lifecycle/category and stable ordering key |
| Owned item and its associations | Owner/item lookup and association foreign-key indexes |
| Latest observation / history range | Target plus observation time and deterministic tie-breaker |
| Due collection | Next-due time for enabled schedules, with target identity |
| Run/attempt diagnostics | Target/run and time indexes, plus required unique work keys |
| Active rule lookup after target change | Association/scope joins and enabled rule lookup |
| Pending outbox/delivery work | State and next-attempt time, bounded claim ordering |
| Alert activity for owner | Owner and event time with stable pagination |
| Session/challenge verification | Unique verifier lookup and expiry/lifecycle cleanup indexes |

Measure index choices using representative data and query plans. Foreign-key columns are not automatically all indexed by declaring relationships; include needed lookup/delete paths in the migration review. Avoid duplicating indexes already supplied by primary/unique constraints. [S01]

Use bounded history ranges and stable pagination. Do not return all observations to a mobile client for it to compute every summary. Owner-scoped search may begin with simple normalized fields; a specialized text-search index is a measured optimization, not an immediate dependency.

If future partitioning is proposed, reassess uniqueness, foreign keys, retention, and migration procedures before adoption. Do not assume partitioning can be switched on without changing constraints.

## 14. Lifecycle, deletion, and retention

| Action/data | Required behavior |
|---|---|
| Pause item | Retain catalog/history; suppress owner-specific new dispatch according to the race boundary. |
| Archive item | Hide from default active views; retain data; restore does not silently resume alerts. |
| Remove category | Clear category association while preserving items. |
| Detach listing | Stop that private association's participation; preserve other users' subscriptions. |
| Delete account | Revoke access and suppress deliveries first, then process private data and residual evidence under deletion policy. |
| Shared listing/target no longer followed | Stop unnecessary collection; retain or purge source history according to policy, not arbitrary cascades. |
| Auth codes/sessions | Expire and purge according to security/audit needs; delete temporary encrypted message payloads promptly. |
| Attempts/queue rows | Shorter operational retention may apply than observations; retain required idempotency tombstones beyond the retry/replay horizon. |
| Outbox entries | Purge completed entries only after replay/deduplication guarantees remain satisfied. |
| Backups | Expire under the backup policy; restoration must reapply deletion/revocation state before enabling access or dispatch. |

Soft deletion is a state-management tool, not proof of erasure. Avoid blanket cascading deletion from users into shared listings or source observations. Private event payloads and private URLs need explicit cleanup; removing a user row alone is insufficient.

Referenced observations may need restricted retention or retained evidence snapshots. Define foreign-key behavior per relationship; do not choose `CASCADE` or `SET NULL` globally. A cleanup job must not silently break a historical explanation or leave it claiming full replayability.

Retention durations remain unresolved in Q-008. Freeze them in documents 20, 25, and 30 before enabling production cleanup. Until then, do not introduce irreversible automated purges.

## 15. Capacity planning and derived data

Estimate growth from unique active collection targets, not the number of private bookmarks alone. If multiple users share the same context, one collection can serve them; different contexts still require distinct work.

Illustrative calculation: 100 unique targets checked hourly produce up to 2,400 scheduled runs per day, or 72,000 over 30 days. At 30-minute intervals, this doubles. Retries add attempt rows, and each successful run may add an observation. These are workload examples, not promised support limits.

Measure actual table/index size with representative rows, conditional metadata, queue churn, and retention. Include backup space, WAL growth, and temporary migration space in the server assessment. No byte-per-row assumption in this document substitutes for measurement.

Derived daily summaries or cached latest-price records may later reduce query cost. Their design must include aggregation version, source coverage, correction invalidation, rebuild procedure, and the boundary between exact and aggregated history. Do not discard raw data before those semantics are settled.

## 16. Migrations, seeds, and recovery

Use the locations established in document 04:

- Schema definitions: `packages/server/src/database/schema/`.
- Reviewed application migrations: `packages/server/migrations/`.
- Migration runner: `packages/server/src/database/migrations/migrate.ts`.
- Development/test seed entry points: `packages/server/src/database/seeds/`.
- Root operational entry points: `scripts/database/` and `scripts/operations/`.

Review generated SQL, including constraints/indexes that need explicit migration code. Use expand/backfill/validate/contract steps for changes that affect existing data or supported mobile clients. Serialize migration execution. API and worker processes must not race to migrate on startup.

Queue-schema upgrades are performed under the pinned pg-boss lifecycle and documented release ordering. Do not edit queue tables through Drizzle to repair an application problem. A job's durable business status belongs in application records.

Seed only explicit development/test environments with synthetic users, variants, histories, failures, and alert scenarios. Production bootstrap may create approved reference configuration, but never populate fake price history or mark unvalidated stores supported.

Recovery must restore database contents, compatible application/queue versions, encryption keys, and required configuration. Start recovered services in a safe mode with external dispatch paused, reconcile due/expired work and deleted/revoked identities, then resume under an authorized runbook. Restoring a backup must not automatically resend historical alerts.

No migration or restore commands are executed by this document. Documents 29 and 30 own deployment, backup destinations, recovery targets, and operational procedures.

## 17. Required verification and specification handoff

| Area | Required evidence before acceptance |
|---|---|
| Ownership | Cross-user reads/writes fail; invalid category/item/rule/destination associations are rejected. |
| Identity | Concurrent equivalent listing/target creation resolves to one identity; materially different contexts remain distinct. |
| History | Failures never create zero prices; repeated prices from different runs remain; late results cannot replace newer current facts. |
| Collection | Crash/retry tests preserve one accepted observation per logical run and recover due work. |
| Outbox | Crashes before/after commit and before/after enqueue do not lose work or create duplicate business events. |
| Alerts | Concurrent qualifying listings and repeated evaluation obey one defined episode policy. |
| Delivery | Pause/disconnect, destination revision changes, expiry, and uncertain provider outcomes follow the dispatch boundary. |
| Authentication | Challenge consumption and token rotation remain safe under concurrent requests. |
| Cleanup | Deletion preserves other users' shared data and removes/suppresses the intended private state. |
| Recovery | Isolated restore proves useful data and required keys recover without accidental live notifications. |

Document 25 must supply the complete DDL-equivalent contract, including all ownership composite keys, nullability, enums, money bounds, UUID policy, deduplication-key construction, indexes, revision checks, and foreign-key deletion actions. No agent should infer these literal details from a conceptual diagram.

Documents 13–18 must settle identity/context rules, supported observation outcomes, formula evidence, scheduling slots, alert episodes, and dispatch expiry. Documents 19–20 must settle authentication, destination ownership, deletion, and security policies. Document 30 must settle numeric retention/capacity/recovery targets.

Map the implementation and tests to requirement IDs in document 02 and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Update only actual completion in the phase files and `Implementation/PROGRESS.md`.

## 18. Technical references

Official PostgreSQL 18 references checked on 2026-10-01:

- **S01:** [Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) — foreign keys, uniqueness, nullable keys, row checks, and index implications.
- **S02:** [Numeric types](https://www.postgresql.org/docs/18/datatype-numeric.html) — integer, exact numeric, and floating-point representations.
- **S03:** [Date/time types](https://www.postgresql.org/docs/18/datatype-datetime.html) — timestamp and timezone semantics.
- **S04:** [Transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html) — concurrency behavior and isolation guarantees.
- **S05:** [Row security policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) — policy behavior and bypass considerations.

Entity boundaries, table organization, transaction workflows, and retention decisions in this document are project design choices. The references explain database behavior; they do not establish that this design has already been implemented or tested.
