# 25 — Data Model Specification

> Project: Personal Price Tracker — working title  
> Version: 1.1.2
> Date: 2026-10-24
> Status: authoritative persistence contract; P01 foundation/outbox implemented, P03 auth admission/locking reconciled, remaining models require owning implementation evidence
> Database: PostgreSQL 18, application schema `app`, Drizzle with node-postgres  
> Placement: `Documents/25_Data_Model_Spec.md`

## 1. Purpose, authority, and implementation boundary

Freeze the persisted fields, types, limits, enums, relationships, uniqueness, indexes, and concurrency invariants required by the already authored specifications. This document refines [05_Database_Design.md](05_Database_Design.md); it does not replace the business policies in documents 13–20.

The database supports one shared backend for web and native clients. Private ownership records are distinct from reusable, permitted source facts. Shared observations are internal backend data, not an anonymously searchable public catalog.

| Authority | Responsibility |
|---|---|
| Documents 01/02/10 | Product requirements and observable acceptance |
| Documents 03/04/05/09 | Stack, repository, persistence architecture, shared services |
| Document 13 | Intended variants, equivalence, private review and duplicate behavior |
| Documents 12/14/15 | Store permissions, adapters, durable collection and admission |
| Documents 16/17 | Exact price meaning, quality, current ordering, history and formulas |
| Documents 18/19/20 | Alerts, delivery, authentication, encryption, ownership and privacy |
| This document | Exact database contract and integrity mechanisms |
| Planned document 26 | Endpoint schemas, writable/readable DTOs, errors and operation-specific replay |
| Planned documents 27–32 | Coding, testing, deployment, retention, scope and traceability |

The supplied health-application files are structural references only. Their MongoDB/Mongoose models, health entities, numeric money, task completion claims, and APIs are not imported. A similarly named reference document does not establish this project's schema.

This is a specification, not executable migration output. Implement tables in their owning phases, with real isolated PostgreSQL tests. Do not create all tables merely to claim foundation completion. If an assigned task depends on the uncreated API or retention contract, record the dependency and continue independent work.

## 2. Global types, defaults, and naming

The tables below use macros to avoid inconsistent copies. A macro expands to the exact columns stated here; it is not permission to choose extra fields.

| Notation | Exact meaning |
|---|---|
| `R` / `N` | Required `NOT NULL` / nullable; nullable defaults to SQL `NULL` |
| `ID` | `id uuid R`, application-generated cryptographic UUID v4; primary key |
| `C` | `created_at timestamptz(3) R DEFAULT clock_timestamp()` |
| `M` | `C`, `updated_at timestamptz(3) R DEFAULT clock_timestamp()`, `revision bigint R DEFAULT 1 CHECK revision >= 1` |
| `O` | `user_id uuid R`; owner reference to `users.id` |
| `T` | `timestamptz(3)`; UTC instant on wire, millisecond precision |
| `V` | `bigint`, positive revision/version; JSON decimal integer string |
| `AMT` | `bigint`; nullable or required as stated; integer minor units, range 0–1,000,000,000,000 |
| `DIG` | `bytea` with `octet_length = 32`; purpose-bound HMAC-SHA-256 where secret/private input is involved |
| `TXT(n)` | `text`, at most `n` Unicode characters and at most `4n` UTF-8 bytes; nonblank if R unless explicitly allowed |
| `ASCII(n)` | `text`, at most `n` bytes, ASCII only; nonblank if R |
| `J(name,n)` | `jsonb`, exact named schema in section 4, UTF-8 serialized database representation at most `n` bytes |
| `SECRET(key,digest)` | Named key ID `ASCII(80) R` and named digest `DIG R`; raw secret never persisted |
| `CL` | `claim_generation bigint R DEFAULT 0`, `claim_owner uuid N`, `lease_expires_at T N`, `heartbeat_at T N` |

Unless explicitly stated otherwise, required columns have **no default**. Services must supply them after validation. ID generation has no database default. Immutable records use `C`; mutable records use `M`. Updates explicitly set `updated_at` and increment revision with a compare-and-set or row lock. An ORM timestamp option alone does not enforce concurrent-update policy.

Use lower snake_case names. Deterministic constraint names are `pk_<table>`, `uq_<table>_<label>`, `fk_<table>_<label>`, and `ck_<table>_<label>`; nonunique indexes are `ix_<table>_<label>`. Labels are those stated in the table definitions. If a name exceeds PostgreSQL's identifier limit, retain the first 54 ASCII characters, then `_` and the first eight lowercase hex characters of SHA-256 of the full name. Never rely on silent truncation.

All `user_id` columns, including nullable real/decoy challenge owners, reference users unless the audit exception is stated. All persisted URL columns have a 2,048 UTF-8 byte ceiling and canonical safe HTTPS syntax; URL safety and route recognition still require service/network validation.

Grouped field rows, such as `issued_at, expires_at`, define each named column with the stated type/nullability. Required enum values use `text` plus named `CHECK ... IN (...)`, shared TypeScript/Zod constants, and no implicit unknown-to-default conversion. Enum changes require a reviewed migration and compatible clients.

Every AMT column gets `ck_<table>_<column>` for its range. Positive payable/threshold values additionally require `> 0` when eligibility applies. The hard cap is a broad storage safety limit, not evidence that a source supports such a price; source/profile limits may be much lower. Intermediate arithmetic uses exact BigInt/numeric and rechecks bounds, never SQL/JavaScript overflow or floating-point rounding. [S02]

Every owner-scoped table with both ID and user_id adds `UNIQUE (id,user_id)` as `uq_<table>_owned`. Composite references described below are essential. A UUID-only foreign key proves existence, not ownership.

## 3. Common referential and lifecycle rules

All foreign keys use `ON UPDATE RESTRICT`. Unless specifically overridden, `ON DELETE RESTRICT` prevents cleanup from silently removing evidence. The cleanup service deletes dependents explicitly, in documented order, after effects are fenced.

A nullable composite reference uses ordinary `MATCH SIMPLE`; required ownership columns remain nonnull. Where two optional identity columns form one reference, a row-local check requires both null or both nonnull. Never use a partial-null composite as an ownership bypass.

Parent reference keys:

- `catalog_items`: `(id,user_id)`.
- `tracked_listings`: `(id,user_id,item_id)` and `(id,target_id)` when target is resolved.
- `alert_rules`: `(id,user_id,item_id)`.
- `alert_rule_versions`: `(rule_id,version,user_id,item_id)`.
- `sessions`: `(id,user_id)`.
- `notification_destinations`: `(id,user_id)`.
- `collection_target_versions`: `(target_id,identity_revision)`.
- `collection_runs`: `(id,target_id,target_identity_revision,admission_sequence)`.
- `collection_attempts`: `(id,run_id)`.
- `price_observations`: `(id,target_id,target_identity_revision)`.

The macros and additional-source keys in section 19 are part of every table's expansion. Name each corresponding unique constraint `uq_<table>_<label>` using `owned_item`, `target`, `owned_version`, `segment`, `provenance`, or `run` as applicable. Do not create duplicate indexes for identical primary/unique keys.

`CHECK` constraints protect row-local invariants, with explicit nullability. Cross-table equality, current lifecycle, permission, and count limits use foreign keys and transactional services, not functions reading other tables from a CHECK. PostgreSQL explicitly limits ordinary checks in this respect. [S01]

Account, item, association, rule, and destination states are separate. There is no universal `is_deleted` flag. Application reads apply their domain lifecycle and ownership predicates. Soft archival is not physical erasure.

## 4. Versioned JSON contracts

Unknown means `null` or an explicit typed state, never empty string/zero fabricated as knowledge. Objects reject unknown properties at service validation. Persist `schemaVersion: 1`; semantic version keys below are explicit reviewed identifiers, not free-form executable instructions.

| Schema | Exact content and bounds |
|---|---|
| `AttributesV1` | Object with `schemaVersion`, `profileVersion`, `attributes` map of at most 32 profile-allowlisted keys. Each value has `state: known/unknown/not_applicable`, `display: string\|null` (256 chars), `normalized: string\|null` (256 chars), `provenance: owner/source/rule`, and `sourceField: string\|null` (80 chars). Only known values have nonnull normalized values. Quantity/package values use the separate exact schema below, not lossy numbers. |
| `PackageV1` | `schemaVersion`, `dimension: mass/volume/count/unknown`, `unit: g/ml/unit/null`, `perUnit: decimal-string\|null`, `packageCount: integer\|null` (1–10,000), `structure: single/multipack/bundle/unknown`, and `bundleParts` (at most 16 entries with profile-validated identifiers and exact quantity). A known mass/volume uses positive `numeric(24,6)`-compatible decimal grammar; count is a positive integer. Unknown dimension requires null unit/value. |
| `ContextV1` | `schemaVersion`, `market` (ASCII region identifier, max 32), `currency` (three uppercase letters), `pricingMode: public`, and at most 16 route-allowlisted nonpersonal material conditions (keys 80/value 128 chars). No address, retail session, user identifier, membership credential or private coupon. |
| `PolicyV1` | `schemaVersion`, `adapterVersion`, `urlRuleVersion`, `normalizationVersion`, `identityPolicyVersion`, `capabilities` with boolean `resolve/currentPrice/history/derivedSignals/notifications`; `allowedHosts` (max 32 ASCII hostnames); `minimumIntervalSeconds`, `freshnessCeilingSeconds`, `identityEvidenceMaxAgeSeconds` (positive bounded integers or null while disabled); `rightsExpiresAt` UTC string/null; source-specific limits as named bounded values; `evidenceReference` (internal reviewed reference, max 256 chars). Unknown permission never becomes true. |
| `OffersV1` | `schemaVersion`, `offers` max 16; each has `kind: coupon/membership/bank/subscription/basket/other`, `label` 256 chars, `amountMinor: decimal-string\|null`, `currency`, `condition` 512 chars, `eligibility: conditional/unknown`, `expiresAt` UTC/null, `stackingKnown` boolean, `sourceField` 80 chars. No assumed application or personalized eligibility. |
| `FeesV1` | `schemaVersion`, `components` max 16; each has `kind: delivery/handling/tax/other`, `state: known/unknown/not_applicable`, `amountMinor: decimal-string\|null`, `currency`, and safe `label` 128 chars. Known permits exact zero; unknown/not-applicable have null amount. Mandatory completeness is separately checked. |
| `MatchV1` | `schemaVersion`, `profileVersion`, `ruleVersion`, compared attribute pairs max 32, each with typed intended/source value and `result: equal/different/unknown/not_applicable`; safe reason codes max 16; source evidence reference/version/time. No confidence-based override or arbitrary uploads. |
| `QuoteV1` | Exact candidate/interpretation snapshot: currency; nullable listed/conditional/MRP/fee-total/mandatory-total decimal strings; fees state and `FeesV1`; `OffersV1`; availability; seller scope/identifier provenance; observed/source/freshness/expiry times; source/cache age bounds; identity/adapter/normalization/policy versions and safe reason codes. It uses the same field semantics as section 13, not a second calculation formula. |
| `ScopeV1` | `schemaVersion`, frozen bindings max 8, each association ID, binding revision, item identity revision, target ID/identity revision, match decision ID, context ID; stable sorted identity. No newly attached binding enters an existing event. |
| `KnowledgeV1` | `schemaVersion`, cutoff UTC; target vectors max 8 of target ID/identity revision/knowledge revision; rule/scope/quality/normalization/policy/formula versions. A maximum sequence alone is not a committed knowledge watermark. |
| `DecisionV1` | `schemaVersion`, candidate and observation/review references, exact P/T/B decimal strings or null, currency/basis, formula version, requested/effective window UTC endpoints, integer-string covered/effective/requested/recent durations, qualifying day count 0–366, readiness boolean/reasons, threshold basis points, original observation/freshness times, comparison result, and `KnowledgeV1`. All numerator/denominator statistics are exact, not rounded percentages. |
| `SafeMetadataV1` | `schemaVersion`, allowlisted reason/status/version/reference fields only; no arbitrary exception/request/provider dump, email, private title, URL, chat ID, token or OTP. Maximum 32 fields; string max 256 chars. |
| `OutboxV1` | `schemaVersion`, work kind, durable record ID, generation/revision, and bounded continuation reference; max 16 scalar fields. No source pages, plaintext credentials, destination addresses, OTP or password material. |
| `InboxV1` | Minimal validated update type, provider message time/ID, private/non-bot validation flags, link digest/key reference if present, and masked display label up to 128 chars. Necessary raw chat/sender identifiers live only in encrypted proof material. No unrelated text or raw start token. |
| `CryptoBodyV1` | Purpose-specific encrypted body: account mail uses exact email/code/purpose/expiry/message identity; destination/proof uses validated decimal-string chat/sender IDs; renewal replay uses exact access/renewal secrets, versions and deadlines. Reject unknown fields and enforce the envelope payload bound. |

JSON size checks use `octet_length(column::text)`; null columns pass only where allowed. Services also enforce input byte limits before allocating large objects. Database JSON type/size checks do not replace exact schema validation. Profile/alias registries are versioned code/configuration, not editable user JSON rules.

### 4.1 Exact nested-field conventions

These rules complete the schema descriptions above; they are persisted JSON contracts, not endpoint DTOs. Object properties listed as nullable must be present with null; unknown fields are rejected.

- UTC JSON times are ISO-8601 strings with milliseconds and `Z`; UUID fields validate UUID syntax. Monetary/revision/duration strings use canonical unsigned decimal grammar with no sign, exponent, whitespace or leading zero except `0`. Decimal quantities use at most 18 whole and six fractional digits, no exponent, and exact positive value; count cannot have a fraction.
- `QuoteV1` contains `schemaVersion` plus camelCase equivalents of every source-fact column in the price-observation field table, excluding `target_id`, `target_identity_revision`, `run_id`, `accepted_attempt_id`, `admission_sequence`, `received_at`, `provenance_kind`, and `import_reference`. Conversion is mechanical snake_case to lower camelCase. SQL nullable values remain null, bigint/AMT become exact decimal strings, timestamps UTC strings, enums unchanged, and fees/offers use their named schemas. This also includes listing/store IDs, age/lifetime snapshots and identity evidence. Candidate row fields provide excluded acquisition identity; a correction cannot change that identity or acquisition time.
- `ScopeV1.bindings` entries have exactly `associationId`, `bindingRevision`, `itemIdentityRevision`, `targetId`, `targetIdentityRevision`, `matchDecisionId`, `contextId`; all required. Root keys are `schemaVersion` and `bindings`.
- `KnowledgeV1` keys are `schemaVersion`, `cutoff`, `targets`, `ruleVersion`, `scopeRevision`, `qualityPolicyVersion`, `normalizationVersion`, `policyVersions`, `formulaVersion`. A target entry has `targetId`, `targetIdentityRevision`, `knowledgeRevision`. Policy entries have `storeId`, `version` (max eight). Rule/scope versions can be null for a non-rule calculation; other identifiers are required.
- `DecisionV1` keys are `schemaVersion`, `candidate`, `thresholdMinor`, `baselineMinor`, `currency`, `basis`, `formulaVersion`, `candidatePolicyVersion`, `requestedStart`, `requestedEnd`, `effectiveStart`, `effectiveEnd`, `coveredMs`, `effectiveMs`, `requestedMs`, `recentCoveredMs`, `recentSpanMs`, `qualifyingDays`, `baselineReady`, `readinessReasons`, `thresholdBasisPoints`, `predicate`, `resultTerms`, `scopeResults`, `knowledge`. Candidate is required and has `associationId`, `bindingRevision`, `targetId`, `targetIdentityRevision`, `observationId`, `reviewIds` (max 16), `amountMinor`, `observedAt`, `freshnessExpiresAt`. Result terms have exact `left` and `right` integer strings. Scope results (max eight) have `associationId`, `predicate`, `reasonCodes` (max 16). Predicate uses qualifying/nonqualifying/unknown/waiting. Target rules have null baseline/window/duration/percentage fields, zero qualifying days and false baselineReady; historical rules retain exact measurements even when not ready. Reason arrays use safe code grammar. Qualifying trigger/dispatch evidence requires valid predicate terms, not null placeholders.
- `SafeMetadataV1` keys are `schemaVersion`, `reasonCode`, `status`, `version`, `reference`, `correlationId`, `outcome`, `diagnosticCodes`, `httpStatus`; scalar fields nullable, diagnostic codes max 16. Status/version/outcome/reason are allowlisted safe identifiers max 80 ASCII chars; reference/correlation are UUID/null; HTTP status 100–599/null. Ordinary safe replay stores resource identity/revision/status separately; it does not store arbitrary original response JSON.
- `OutboxV1` keys are `schemaVersion`, `workKind`, `recordId`, `revision`, `generation`, `continuationReference`. Work kind matches outbox enum; record ID required UUID; revision/generation positive decimal-string/null; continuation UUID/null.
- `InboxV1` keys are `schemaVersion`, `updateType`, `providerMessageAt`, `providerMessageId`, `privateChat`, `nonBotSender`, `senderMatchesChat`, `linkDigestKeyId`, `linkDigestHex`, `maskedLabel`. Times/IDs/digest/label nullable as appropriate; digest is 64 lowercase hex chars with its key ID both present or both null. Flags are booleans from validated provider interpretation, never client assertions.
- Encrypted mail body keys are `schemaVersion`, `email`, `code` (exactly eight ASCII digits), `purpose`, `expiresAt`, `messageIdentity`; address body has `schemaVersion`, `chatId`, `senderId`; proof/inbox body additionally has `providerUpdateId` and `providerMessageAt`. Ordinary private chat/sender IDs are positive decimal strings and must agree under document 18's checks.
- Renewal replay body keys are `schemaVersion`, `accessSecret`, `renewalSecret`, `sessionId`, `rotationVersion`, `transport`, `accessExpiresAt`, `absoluteExpiresAt`, `idleExpiresAt`. Secrets are the issued opaque values; transport web/native; no unrelated owner/catalog response body is encrypted here.
- `PolicyV1` capability defaults are false when preparing disabled configuration. Its interval/evidence-age integers are 1–86400 or null while disabled; current-price route age must be validated before its capability is enabled. Source-limit keys/semantics come from the versioned document 14 adapter registry, with at most 16 entries and positive bounded 32-bit integers. Unknown keys or incompatible provider windows fail validation, not permissive fallback.
- Safe reason identifiers use lowercase ASCII `[a-z][a-z0-9_]{0,79}` and the reviewed core/adapter registry. Provider descriptions are not copied into reason fields. Registry additions are versioned fixtures/specification changes; endpoint-facing error contracts remain document 26's responsibility.

## 5. Account and preferences tables

### 5.1 `users` — private identity/control root

Columns: `ID`, `M`.

| Column | Type | Null/default | Meaning |
|---|---|---|---|
| email_address | ASCII(254) | N; required before terminal deletion | Validated delivery address; surrounding whitespace removed |
| canonical_email | ASCII(254) | N; required before terminal deletion | Entire address lowercased under `email-ascii-v1` |
| email_normalization_version | ASCII(40) | R, `email-ascii-v1` | Identity policy version |
| display_name | TXT(80) | N | Optional personal name |
| status | text enum | R, `pending_verification` | `pending_verification/active/suspended/deletion_requested/deleting/deleted` |
| email_verified_at | T | N | Independent mailbox proof |
| pending_expires_at | T | N | Original pending-account deadline, creation +48 hours |
| security_epoch, control_revision | V | R, 1 each | Credential invalidation and external-effect fencing |
| external_effects_enabled | boolean | R, false | Closed for pending/suspended/deletion states |
| deletion_requested_at, deleted_at | T | N | Logical lifecycle evidence |

`uq_users_email(canonical_email)` reserves identity including pending accounts until terminal cleanup. DB validates ASCII/byte lengths and canonical lowercase equality; service implements conservative dot-atom validation, local-part ≤64 bytes, domain labels ≤63, DNS-label syntax, no consecutive/edge dots, no IP literals/SMTPUTF8/display wrappers. No plus/dot alias merging. Every state except deleted requires both email fields. Terminal deleted state requires both email fields and display name null; the terminal cleanup transaction releases the unique email identity by nulling both, only after private purge/effect gates. Nullable uniqueness intentionally permits multiple minimized deleted tombstones. Active status requires email proof; nonactive status cannot enable effects. No writable user role column or phone number is included.

### 5.2 `password_credentials`

Primary key `user_id uuid R` referencing users; `M`.

Columns: `password_phc ASCII(512) R`, `password_policy_version ASCII(40) R`, `blocklist_version ASCII(80) R`, `changed_at T R`.

Store only validated Argon2id PHC output with embedded salt/cost. Provisional signup hashes belong to their challenge, not here. The DB bounds text; crypto service parses/validates approved algorithm/cost. Replacement uses expected credential revision/security epoch; hashing happens outside long transactions.

### 5.3 `user_preferences`

Primary key `user_id uuid R`; `M`.

Columns: `timezone ASCII(80) R DEFAULT 'Asia/Kolkata'`, `global_alerts_paused boolean R DEFAULT false`, `telegram_alerts_enabled boolean R DEFAULT false`, `quiet_hours_enabled boolean R DEFAULT false`, `quiet_start_minute smallint N`, `quiet_end_minute smallint N`.

Validate timezone against the server's IANA registry; the default is a disclosed starting choice, not a device-derived silent change. Minutes are 0–1439, both null when disabled, both nonnull and unequal when enabled. Document 18 owns overnight/DST behavior. Device theme is not stored here. Preference changes increment revision without restarting price episodes.

## 6. Sessions, browser contexts, and proof

### 6.1 `sessions` — one credential family

Columns: `ID`, `M`, `O`.

Additional columns: `transport text R` (`web/native`), `state text R DEFAULT 'active'` (`active/revoked/expired`), `security_epoch V R`, `issued_at, absolute_expires_at, idle_expires_at, last_used_at T R`, `revoked_at T N`, `revocation_reason ASCII(80) N`, `rotation_version V R DEFAULT 1`, `settling_until T N`, `csrf_revision V R DEFAULT 1`, `client_label TXT(80) N`, `browser_context_id uuid N`.

`absolute_expires_at = issued_at + interval '30 days'`; initial idle deadline is last accepted use +7 days. Validate expiry before updating idle time. Access deadline is bounded by token/family validity. Web may bind to a browser coordination context; native requires null. Session count ≤10 valid families across both transports is enforced under the account lock, not by counting an unlocked query. Valid means active, current security epoch, and idle/absolute deadlines strictly after the transaction's database time. Recheck account/credential revisions before any revocation/issuance.

Apply mandatory same-browser-context replacement first. If admitting the new family would then exceed ten, revoke exactly the oldest remaining valid family by `issued_at ASC, id ASC` and its current credentials, using `revocation_reason='session_limit'`, before inserting the new family in the same transaction. Preserve consumed-token/attempt evidence; revoked-family replay cannot return credentials. No additional eviction occurs when browser replacement already freed a slot. Failed/rolled-back admission revokes nothing. An unexpected preexisting valid count above ten fails admission unavailable for explicit reconciliation; do not silently bulk-evict arbitrary families. D19 requires user-facing disclosure before sign-in and in session management; D26's DTO shape is unchanged.

Indexes: `owner_state(user_id,state,last_used_at DESC,id)`, `expiry(state,absolute_expires_at,id)`, `idle(state,idle_expires_at,id)`.

### 6.2 `session_tokens`

Columns: `ID`, `C`, `O`.

Additional columns: `session_id uuid R`, `kind text R` (`access/renewal`), `transport text R` (`web/native`), `digest_key_id ASCII(80) R`, `token_digest DIG R`, `rotation_version V R`, `state text R` (`current/consumed/revoked/expired`), `issued_at, expires_at T R`, `consumed_at T N`, `consumed_operation_digest DIG N`, `revoked_at T N`.

FK `(session_id,user_id)` to sessions. `uq_session_tokens_digest(digest_key_id,token_digest)`; partial unique `current_kind(session_id,kind) WHERE state='current'`; unique `rotation_kind(session_id,rotation_version,kind)`. Consumption fields are both required only for consumed renewal tokens. Access tokens do not renew. Access expiry ≤ issuance +15 minutes; all effective validity also checks current family/account state. Consumed-token digests remain for meaningful reuse detection until the retention gate allows removal.

P03 session implementation note (2026-10-25): opaque session lookup uses the existing HMAC framing with purpose `session_access` or `session_renewal`, transport web/native, context `session_access_lookup_v1` or `session_renewal_lookup_v1`, and explicit null owner/record/epoch/revision fields. This permits indexed lookup without a client-supplied account locator. SQL binds the matched row to its owner/family through existing composite FKs; current account lifecycle/epoch, family/rotation, kind, transport and all governing deadlines must pass before access. Current/authorized previous keys may resolve retained tokens; current selection is revalidated under its metadata locks. Only digests and metadata persist; no token plaintext or new schema is added.

Session admission uses context-first operation fencing for browser participation, current account/credential revision rechecks after actual out-of-transaction verification, and account-locked bounded admission. Inspect at most11 valid families to detect an over-cap invariant; perform same-browser replacement before at most one oldest-family eviction. Current tokens are revoked atomically, while consumed evidence is retained. Conditional old-cost rehash preserves the original password-policy/blocklist provenance and changed_at; it is not a password change, new blocklist check or epoch reset. Access validation takes current crypto metadata, compatible account protection, then family/token locks; final current-time checks prevent a waited request from using a stale validity hint. Foreground idle writes coalesce at60 seconds, and background validation never writes activity. Private effect commits still need their own lifecycle/revision recheck. Cookies/CSRF/bootstrap, renewal and public route composition retain their owning P03 tasks.

### 6.3 `session_rotation_replays`

Columns: `ID`, `C`, `O`, encrypted `E(payload)` from section 18.

Additional columns: `session_id uuid R`, `rotation_version V R`, `operation_digest DIG R`, `operation_key_id ASCII(80) R`, `old_renewal_token_id, replacement_access_token_id, replacement_renewal_token_id uuid R`, `committed_at, replay_expires_at T R`.

FK session/owner; each token reference is session/owner consistent through the validated transition. Unique `rotation(session_id,rotation_version)`, unique `operation(session_id,operation_key_id,operation_digest)`. `replay_expires_at = committed_at +60 seconds`. Payload contains exact replacement credentials and deadlines, not hashes pretending to reconstruct them. Replay requires current account/family/transport/version; same-operation replay does not rotate or extend expiry. Erase payload at lookup expiry and within five minutes by maintenance; retain minimal operation/token tombstones as permitted.

P03 renewal implementation (2026-10-27): operation HMAC uses purpose renewal_operation, owner=user ID, record=family ID, current security epoch, null revision, actual transport and context `renewal_operation_v1`, with the canonical256-bit operation as input under section18 framing. Replay AES binds purpose renewal_replay, owner, replay-row ID and envelope revision1 to the existing rotation-table AAD prefix. Prepare outside SQL using a confirmed DB credential-issue snapshot; finalization rechecks unchanged control/epoch/family revisions and both DB/monotonic elapsed time≤2000ms. The snapshot supplies issued_at, accepted last_used_at and conservative credential/idle deadlines. The final transaction independently records committed_at and replay_expires_at=committed_at+60s, consumes old renewal, revokes old access, inserts the pair and advances family rotation/revision/settling atomically. This bounded pre-encryption snapshot is the explicit credential-time exception to section20's single transition timestamp; it never substitutes an ID/client clock for publication time or extends lifetime.

Forward0007 adds partial `ix_session_rotation_replays_payload_cleanup(replay_expires_at,id) WHERE payload_ciphertext IS NOT NULL` and a hardened keyless erasure function. Worker EXECUTE only, PUBLIC revoked, fixed pg_catalog/pg_temp search_path, limit1–20 and SKIP LOCKED; erase all six nullable envelope fields together, retain tombstones and acquire no later domain authority. Worker has no replay-ciphertext SELECT or token/family mutation privilege. The existing worker cycle dispatches at most five20-row batches every two seconds; target-host capacity/retention monitoring must sustain the five-minute bound. Family revocation invalidates pending grants and erases retained replay envelopes atomically. [Primary task record](Implementation/Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md) owns actual verification and limitations.

### 6.4 `browser_auth_contexts`

Columns: `ID`, `M`; `digest_key_id ASCII(80) N`, `context_digest bytea N` (32 bytes when present), `proof_erased_at T N`. The digest/key pair is required while proof_erased_at is null; both must be null after erasure. This explicit exception replaces the common required SECRET pair for this table only (DEC-049).

Additional columns: `expires_at T R` (creation +30 days), `operation_revision V R DEFAULT 1`, `current_session_id uuid N`, `current_user_id uuid N`, `last_operation text R DEFAULT 'none'` (`none/login/logout`), `last_operation_at T N`.

Unique `digest(digest_key_id,context_digest)`; current user/session both null or both present, composite FK to sessions. This anonymous context grants no private access. Login admission increments operation revision; stale hash completion cannot issue. Successful newer login revokes the context's previous family, including lost-response issuance. Logout fences pending issuance. Lock all required contexts in sorted ID order before account locks sorted by ID, then session rows; no account operation may acquire context after holding those account locks. At login completion, read the stable previous binding while holding its context lock, then lock the deduplicated previous/new accounts in sorted order. Context-only login admission commits before hashing; completion is a new ordered transaction. Renewal validates the bound family without advancing login/logout operation revision.

Erased tombstone invariant: proof_erased_at is nonnull and at least created_at; digest_key_id/context_digest and both current-binding fields are null; last_operation is logout and last_operation_at equals proof_erased_at. Original expires_at remains exactly created_at+30 elapsed days. Erasure is due at natural expiry, or earlier under isolated restore quarantine. It never resets that lifetime, retains a fake digest, or supplies a result/authentication capability. Every lookup/admission/renewal/authority path rejects erased contexts. An associated family's original reuse-evidence horizon is preserved independently; inactive/expired contexts do not count as valid families for admission or inventory.

Keep only this nonsecret referential row while session records require its existing FK. Delete an erased row once no session references remain, with bounded maintenance within five minutes of physical reference release; original family retention/physical purge deadlines remain D30's. This explicit referential exception is not the generic24-hour result-marker retention. Natural expiry may erase only the context under its own lock without acquiring an account later; any unit that also mutates account/family authority retains the global context-first order. A tombstone is never rebound or repopulated by application code.

Logical family revocation can leave an inert current-session pointer until a later ordered replacement/repair; it never makes that family valid. Account-only security/deletion transitions and cap eviction do not lock/rewrite another browser context after account locks. Cleanup of physical family/context references is a separate context-first unit; do not introduce a reverse-locking FK cascade. Family/account validity is rechecked at bootstrap/renewal/access, independently of the pointer.

### 6.5 `preauth_contexts`

Columns: `ID`, `C`, `SECRET(digest_key_id,context_digest)`; `expires_at T R` (creation +30 minutes), `csrf_revision V R DEFAULT 1`, `consumed_at T N`.

Unique `digest(digest_key_id,context_digest)`, index `expiry(expires_at,id)`. CSRF value is derived with the separate purpose-bound key, not persisted plaintext. Expired context never authenticates. Successful login invalidates the anonymous context independently of the long-lived coordination context.

P03 browser implementation note (2026-10-25): HMAC lookup uses purpose browser_context/preauth_context, transport web, context `browser_context_lookup_v1`/`preauth_context_lookup_v1`, and explicit null owner/record/epoch/revision. CSRF uses purpose csrf and input `synchronizer_v1`: anonymous binding has recordId=preauth ID, revision=csrf_revision, null owner/epoch, context `preauth_csrf_v1`; family binding has ownerId=user ID, recordId=session ID, securityEpoch=current family epoch, revision=csrf_revision, context `session_csrf_v1`. Both use web transport and the existing versioned framing. Constant-size digest comparison permits only the protected current/authorized previous key selection. No raw verifier is persisted.

Browser transactions lock coordination context, existing preauth context when needed, then crypto metadata before accounts/families. Anonymous consumption commits inside successful session issuance; expiry/supersession during hashing fences it. Bootstrap reads do not extend either original context lifetime. Reported CSRF expiry is capped by coordination expiry and its preauth/family deadlines. Ordinary private unsafe authorization accepts family CSRF only; anonymous proof is restricted to owning account-flow actions. Context-only logout can fence pending login without valid access, with current CSRF/expected revision; revocation and pointer/revision changes commit atomically. Existing applied schema is unchanged. See [browser setup](Implementation/BROWSER_AUTH_SETUP.md) and task evidence for tested scope; complete account routes, renewal, clients and live/qualification obligations remain separate.

### 6.6 `auth_challenges`

Columns: `ID`, `M`; nullable `user_id uuid N`, `SECRET(flow_key_id,flow_digest)`.

Additional columns: `purpose text R` (`registration/password_recovery`), `state text R` (`issued/consumed/superseded/exhausted/expired/cancelled/decoy`), `security_epoch V N`, `account_revision V N`, `credential_revision V N`, `code_key_id ASCII(80) N`, `code_digest DIG N`, `candidate_password_phc ASCII(512) N`, `password_policy_version ASCII(40) N`, `blocklist_version ASCII(80) N`, `issued_at, expires_at T R`, `attempt_count smallint R DEFAULT 0`, `consumed_at T N`, `superseded_by_id uuid N`.

Unique `flow(flow_key_id,flow_digest)`; partial unique `current(user_id,purpose) WHERE state='issued'`; index `expiry(state,expires_at,id)`. Attempts 0–5; expiry = issue +10 minutes. A real registration challenge requires its provisional PHC/policy/blocklist. Recovery does not contain a provisional signup hash. Decoy has no user/code/hash and can never verify. Old provisional material is erased at terminal transition. Successful verification installs only the current challenge's candidate hash and requires later normal login.

### 6.7 `auth_proof_attempts`

Columns: `ID`, `C`; `challenge_id uuid R`, `attempt_number smallint R`, `reservation_state text R` (`admitted/proof_valid/committed/rejected/expired`), `account_revision V R`, `security_epoch V R`, `credential_revision V N`, `admitted_at, expires_at T R`, `completed_at T N`.

FK challenge; unique `number(challenge_id,attempt_number)`; attempt number 1–5. Admission increments count once under the challenge lock and records this reservation. Finalizing the admitted fifth valid proof does not reject itself because count is now five. Recheck expiry/lifecycle/revisions and reservation identity, not a new attempt. A reset computes its new PHC outside the transaction; no plaintext new password is persisted.

Registration proof completion installs the current challenge-bound candidate and atomically advances user revision, control revision and security epoch when activating the pending account. No session is issued. Consume/erase current challenge material, cancel other issued challenges/actionable message payloads, commit the winning proof attempt and complete its safe receipt together. Current account then challenge/reservation/receipt locks follow section20; account-only proof does not acquire a browser context afterward.

P03-S03-T002 recovery profile (2026-11-01): recovery challenges and admitted reservations require the captured current credential revision in addition to account revision/security epoch. They retain no provisional PHC/policy/blocklist. Code verifier framing uses email_code, actual owner, challenge ID, captured epoch/account revision, null transport and context password_recovery. Completion locks account, credential and owned families before challenge/reservation/receipt, revalidates the captured revisions, then installs the independently computed writer PHC with a conditional credential-revision increment. Advance account/security/control revisions once, revoke owned families/tokens/pending grants, erase replay ciphertext and cancel remaining proof/mail work atomically. Preserve verified timestamp, catalog ownership/preferences and the effects gate; require normal login. Never acquire or clear a different browser coordination context after account locks. Applied migration history remains unchanged.

### 6.8 `reauth_grants`

Columns: `ID`, `C`, `O`, `SECRET(digest_key_id,grant_digest)`.

Additional columns: `session_id uuid R`, `security_epoch V R`, `action text R` (`password_change/account_delete/logout_all/session_revoke/telegram_confirm/telegram_replace/destination_release`), `bound_record_id uuid N`, `bound_revision V N`, `issued_at, expires_at T R`, `consumed_at T N`, `invalidated_at T N`.

Composite session FK, unique `digest(digest_key_id,grant_digest)`, index `expiry(expires_at,id)`. Lifetime five minutes; action and relevant resource/revision are server-bound. Consumption and sensitive mutation commit together. No generic reusable reauthenticated flag.

P03-S03-T001 verifier binding (2026-10-31): use the existing versioned protected HMAC framing with purpose `reauth_grant`, ownerId=actual account, recordId=issuing session family, securityEpoch=current account epoch, revision=target revision, transport=current family transport, context=`reauth_grant_v1:<action>:<target-record-id>`, input=the fresh 32-byte opaque grant. Account actions use the actual owner ID and account revision for bound_record_id/bound_revision; session_revoke uses the owned target family and its revision. Rotation version is deliberately excluded so same-family renewal need not invalidate an otherwise fresh grant. Store only digest/key metadata, never raw secret or current password. Grant expiry is exactly issued_at+300 seconds; future issue time, expiry, invalidation and prior consumption deny. Target ownership/revision/lifecycle and ordinary session authority are rechecked under ordered locks; conditional consumption and caller SQL effect commit together. This uses the existing schema without rewriting applied migration history. Telegram bindings retain their documented shape but require the future owning resource resolver; no grant is issued for absent tables.

## 7. Durable abuse admission and identity rotation

### 7.1 `auth_attempt_buckets`

Columns: `ID`, `M`; `policy_key ASCII(80) R`, `scope_kind text R` (`email/network/account/session`), `scope_record_id uuid N`, `window_seconds integer R`, `limit_count integer R`, `blocked_until T N`, `last_activity_at T R`.

Limits/window come from reviewed policies in documents 19/20, not user parameters. They are positive and ≤86,400 seconds/10,000 events per window. The record is a stable logical budget identity; lookup uses fingerprint aliases so rotating a key cannot reset it.

### 7.2 `auth_bucket_aliases`

Composite primary key `(policy_key,scope_kind,key_id,fingerprint)`; columns of matching types, `bucket_id uuid R`, `created_at T R`, `retired_at T N`. Fingerprint is DIG, key ID ASCII(80). FK bucket; unique aliases reserve identity across current/previous HMAC keys. A bucket's aliases must agree with its policy/scope under the locked migration service.

### 7.3 `auth_attempt_events`

Columns: `ID`, `C`; `bucket_id uuid R`, `admission_id uuid R`, `operation ASCII(80) R`, `admitted_at T R`, `expires_at T R`, `units smallint R DEFAULT 1`.

FK bucket; unique `admission(bucket_id,admission_id)`, index `window(bucket_id,admitted_at,id)`, index `expiry(expires_at,id)`, index `admission(admission_id,bucket_id)`. Units positive; count exact rolling-window admitted units before admitting atomically. One operation can consume multiple applicable buckets under stable ordered locks; all reservations commit together. Store no submitted address/password/IP. Fingerprints are sensitive metadata, not anonymous analytics.

Key rotation performs dual-key lookup/backfill while admissions are fenced; same logical identities share the same bucket and events. Retire old aliases only after no live window/admission depends on them. A lookup migration must merge genuinely duplicate legacy buckets transactionally without resetting counters or losing blocked deadlines.

P03-S01-T006 correlation refinement: a newly issued real or decoy email challenge uses the server-generated UUID of its confirmed `message` admission as its own ID. Its original per-policy events provide protected budget references for flow-only resend without retaining a decoy email or inventing another identity. Caller-discovered flow/purpose and original ten-minute lifetime must validate; missing/ambiguous references fail unavailable. Keep and merge the latest600 seconds of admitted facts even if their spacing window expired, so references follow canonical bucket merges. Older expired facts remain under D30 cleanup. The admission index bounds lookup. This is no client-supplied identifier or additional endpoint field; counter facts retain independent row IDs and no reverse FK to challenge lifetime. Forward-only0004 adds this index; prior applied SQL/snapshots remain immutable. [Implementation evidence](Implementation/Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md) distinguishes current checks from acceptance.

## 8. Account email intent and attempts

### 8.1 `account_message_deliveries`

Columns: `ID`, `M`, `O`, `CL`, `E(payload)`.

Additional columns: `challenge_id uuid R`, `message_identity uuid R`, `purpose text R` (`registration/password_recovery`), `state text R DEFAULT 'pending'` (`pending/deferred/in_progress/provider_accepted/failed/uncertain/cancelled/expired`), `not_before, expires_at T R`, `attempt_count smallint R DEFAULT 0`, `account_revision, security_epoch V R`, `terminal_at T N`, `last_reason ASCII(80) N`.

FK `(challenge_id,user_id)` requires `uq_auth_challenges_owned(id,user_id)` despite nullable decoys; real mail has nonnull owner. Unique `challenge(challenge_id)`, unique `message(message_identity)`, due index `(state,not_before,id)` under `pending/deferred`. Expiry equals challenge expiry; payload max 8 KiB, includes exact code/destination/message identity. No mail record for a decoy. Attempts ≤3 authorized sends.

### 8.2 `account_message_attempts`

Columns: `ID`, `C`, `O`; `delivery_id uuid R`, `attempt_number smallint R`, `claim_generation bigint R`, `authorized_at, start_deadline, send_deadline T R`, `started_at, finished_at T N`, `outcome text R` (`authorized/provider_accepted/definite_non_submission/temporary_rejection/permanent_rejection/uncertain`), `provider_message_id ASCII(256) N`, `retry_not_before T N`, `reason_code ASCII(80) N`.

Composite delivery FK; unique `number(delivery_id,attempt_number)`; attempt number 1–3. Authorization start ≤2 seconds; saved send deadline ≤20 seconds. Account/challenge/delivery locks authorize before SMTP outside SQL. Uncertain sends may retry identical code/message within document 19's bounds; never issue a new code in a transport retry. Erase encrypted payload on terminal state or within five minutes; SMTP acceptance is not inbox receipt.

P03-S01-T007 adds partial delivery indexes for claim lease expiry, uncertain retry time and terminal payload cleanup; original due/expiry indexes remain. Retriable uncertainty has null terminal_at and retained encrypted payload; exhausted uncertainty is terminal with payload erased. Record authorization, actual start and outcome separately. Safe diagnostics contain fixed reasons/IDs, never code/address/provider exception text.

Forward0005 adds the section12 records and hardened app.auth_mail_context(uuid), app.auth_mail_expire_proof(uuid), app.auth_mail_disable_route(uuid). Each fixes search_path and revokes PUBLIC execution; only worker gets the runtime grants. Lock helper returns metadata/credential revision, never PHC/code digests. Expiry uses DB time and only erases an already-expired delivery-bound proof; disable cannot enable. Attempt updates are column-scoped; API attempt INSERT/UPDATE and worker intent INSERT are revoked. Forward0006 adds terminal/mail-wake indexes without editing prior applied SQL.

## 9. Private catalog, associations, and matching

### 9.1 `categories`

Columns: `ID`, `M`, `O`; `name TXT(80) R`, `normalized_name TXT(80) R`.

Unique `name(user_id,normalized_name)`; normalize NFC, trim edges, collapse interior whitespace and lowercase under `category-name-v1`. No nested categories or tags. Index `owner_name(user_id,normalized_name,id)`. Category removal explicitly clears owned item assignments and increments affected revisions before deleting the category.

### 9.2 `catalog_items`

Columns: `ID`, `M`, `O`.

Additional columns: `display_name TXT(200) R`, `notes TXT(2000) N`, `category_id uuid N`, `profile_key ASCII(80) R`, `profile_version ASCII(80) R`, `attributes J(AttributesV1,16384) R`, `package J(PackageV1,4096) R`, `identity_revision V R DEFAULT 1`, `scope_revision V R DEFAULT 1`, `readiness text R DEFAULT 'incomplete'` (`incomplete/ready/unsupported_profile`), `status text R DEFAULT 'active'` (`active/archived/deleted`), `tracking_paused boolean R DEFAULT true`, `alerts_paused boolean R DEFAULT true`, `archived_at, deleted_at T N`.

Composite category FK `(category_id,user_id)`; unique `identity(id,user_id,identity_revision)` for consistency diagnostics, not immutable-version references. Indexes `owner_active(user_id,status,updated_at DESC,id)`, `owner_category(user_id,category_id,status,id)`. Separate intentional duplicate items are allowed; intended identity has no global unique index. Identity edits increment identity revision, create a version, invalidate matches and fence current evaluation. Display/category changes do not change identity revision.

### 9.3 `catalog_item_versions`

Composite PK `(item_id,identity_revision)`; `O`, `C`; `profile_key, profile_version ASCII(80) R`, `attributes J(AttributesV1,16384) R`, `package J(PackageV1,4096) R`.

Composite item FK. Unique `owned_identity(item_id,identity_revision,user_id)`. Immutable intended identity snapshot; does not duplicate personal names/notes unnecessarily. Revisions are retained only while needed under owner/evidence policy.

### 9.4 `tracked_listings`

Columns: `ID`, `M`, `O`.

Additional columns: `item_id uuid R`, `saved_url text R` (safe HTTPS, ≤2,048 UTF-8 bytes), `locator_digest DIG R`, `url_rule_version ASCII(80) R`, `store_id uuid N`, `target_id uuid N`, `binding_revision V R DEFAULT 1`, `status text R DEFAULT 'attached'` (`attached/detached/replaced`), `resolution_state text R DEFAULT 'pending'` (`pending/resolved/unsupported/failed`), `match_status text R DEFAULT 'pending_resolution'` (`pending_resolution/review_needed/mismatched/confirmed_automatic/confirmed_review/unavailable/invalidated`), `current_match_decision_id uuid N`, `requested_interval_seconds integer R DEFAULT 3600`, `tracking_enabled boolean R DEFAULT false`, `activated_at, detached_at T N`, `replaced_by_id uuid N`.

Composite item FK. Store/target/replacement references are resolved under safe service validation; replacement must belong to the same owner/item. Interval is exactly 1800 or 3600 seconds; permissions may force a slower effective cadence or deny work. `resolved` requires target; unresolved/unsupported records may have null target. Tracking demand additionally needs current confirmed matching and all lifecycle/route gates.

Partial uniques `active_target(user_id,item_id,target_id) WHERE status='attached' AND target_id IS NOT NULL` and `active_locator(user_id,item_id,locator_digest) WHERE status='attached'`. Compare retained normalized locator/identity on digest conflicts; a hash collision is not proof of equivalence. Indexes `item(user_id,item_id,status,id)` and `target(target_id,status,tracking_enabled,id)`.

Duplicate unresolved links converging on one target do not silently transfer settings: retain one active association using the earliest `(created_at,id)` order, retire the other as replaced, disable its tracking, invalidate affected selected-rule scopes and show review required. Existing selected rules do not automatically inherit the surviving binding; all-scope rules reevaluate current membership without resetting their episode. The API must expose this reconciliation outcome rather than claiming the losing attachment remains active.

### 9.5 `match_decisions`

Columns: `ID`, `C`, `O`.

Additional columns: `association_id, item_id uuid R`, `item_identity_revision, binding_revision V R`, `target_id uuid N`, `target_identity_revision V N`, `outcome text R` (same values as match status), `profile_version, matching_rule_version ASCII(80) R`, `evidence J(MatchV1,32768) R`, `source_evidence_at, evidence_expires_at T N`, `reviewed_by_user_id uuid N`, `decision_authority text R` (`system/owner_review`), `invalidated_at T N`, `invalidation_reason ASCII(80) N`.

FK `(association_id,user_id,item_id)`; FK immutable item version and target segment where resolved; reviewer, if present, equals owner. Add `uq_match_decisions_binding(id,association_id,user_id,item_id)`; tracked listing current-pointer uses that composite FK, not an unrelated decision ID. A decision is immutable except its explicit invalidation metadata. Server confirmations bind all current revisions and required evidence; owner input cannot override known contradictions or manufacture source proof.

Index `association(association_id,created_at DESC,id)`. Maximum attached catalog links is **32 per item** as a proposed input/storage bound. Alert/history calculation still caps applicable series at eight and reports overflow; it never silently chooses the first eight. Freeze this new catalog bound with document 26 before API implementation.

## 10. Shared source identities, contexts, and policy

### 10.1 `currencies`

Primary key `code text R` with `[A-Z]{3}` grammar; `minor_unit_scale smallint R`, `enabled boolean R DEFAULT false`, `registry_version ASCII(40) R`.

Scale 0–6. Initial enabled seed: INR, scale 2, registry `currency-v1`. Other rows cannot enable conversion or mixed-currency comparison. Registry scale is immutable once referenced.

### 10.2 `stores`

Columns: `ID`, `M`; `code ASCII(40) R`, `display_name TXT(80) R`, `state text R DEFAULT 'unverified'` (`unverified/enabled/suspended/unsupported`), `current_policy_version V N`, `control_revision V R DEFAULT 1`.

Unique `code(code)`; ASCII lowercase identifier grammar. Candidate identities may be seeded for requested stores, always unverified with capabilities disabled. A seed is not integration acceptance.

### 10.3 `store_integration_versions`

Composite PK `(store_id,version)`; `C`; `policy J(PolicyV1,16384) R`, `verified_at T N`, `valid_until T N`, `review_reference ASCII(256) N`.

FK store; stores current policy references `(store_id,version)` through `(id,current_policy_version)`. Version rows are immutable. Enabling requires reviewed current policy, applicable valid rights, verified acquisition/limits, and capability evidence; one boolean cannot imply all uses are allowed. Rights expiry is enforced at use, not only cleanup.

### 10.4 `store_listings`

Columns: `ID`, `M`; `store_id uuid R`, `retailer_product_id ASCII(256) R`, `variant_key ASCII(256) R`, `seller_scope text R` (`pinned/default_offer`), `seller_key ASCII(256) R`, `canonical_url text R` (safe HTTPS ≤2,048 bytes), `current_metadata_version V R DEFAULT 1`, `state text R DEFAULT 'active'` (`active/quarantined/retired`), `identity_policy_version ASCII(80) R`.

Unique `retailer_identity(store_id,retailer_product_id,variant_key,seller_scope,seller_key)`. All components are nonnull. A documented variantless product uses explicit `variant_key='none'`; default-offer scope uses `seller_key='default'`. These are identity conventions, not wildcards: unknown selected variant/seller cannot resolve a target under an unsupported identity policy. IDs are case-sensitive unless the approved adapter establishes otherwise.

### 10.5 `listing_metadata_versions`

Composite PK `(listing_id,version)`; `C`; `title TXT(500) N`, `attributes J(AttributesV1,16384) R`, `package J(PackageV1,4096) R`, `source_url text R` (safe URL), `image_url text N` (safe public URL, same bound), `extracted_at T R`, `adapter_version, evidence_version ASCII(80) R`, `permitted_until T N`.

FK listing. Current metadata pointer references its version. Source facts never accept personal catalog names. A material variant change creates a new target identity segment, quarantines incompatible current authority, and invalidates private decisions; it does not relabel historical versions.

### 10.6 `collection_contexts`

Columns: `ID`, `C`; `normalization_version ASCII(80) R`, `context J(ContextV1,4096) R`, `fingerprint DIG R`, `currency text R` FK currencies.

Unique `fingerprint(normalization_version,fingerprint)`. Contexts immutable. Canonical serialization is sorted-key UTF-8, explicit null/state semantics, and no insignificant whitespace; compare normalized context on conflict. A collision is a typed operational conflict, not an automatic merge. Only compatible permitted public contexts are shared.

### 10.7 `collection_targets`

Columns: `ID`, `M`; `listing_id, context_id uuid R`, `identity_revision V R DEFAULT 1`, `control_revision V R DEFAULT 1`, `state text R DEFAULT 'disabled'` (`disabled/enabled/quarantined/retired`), `last_admission_sequence bigint R DEFAULT 0`, `last_admitted_at T N`, `active_run_id uuid N`, `next_admission_not_before T N`, `knowledge_revision V R DEFAULT 1`.

Unique `listing_context(listing_id,context_id)`. This row is the target's admission and committed-knowledge guard. Admission sequence increments under its row lock only on new acquisition admission, not every retry/replay. Active-run pointer must reference a run for this target. Knowledge revision increments transactionally on accepted facts, relevant reviews/barriers/segment changes; it is serialized commit knowledge, not a sequence allocated before arbitrary transactions commit.

### 10.8 `collection_target_versions`

Composite PK `(target_id,identity_revision)`; `C`; `listing_id uuid R`, `listing_metadata_version V R`, `context_id uuid R`, `identity_policy_version ASCII(80) R`, `activated_at T R`, `retired_at T N`.

FK target, listing metadata version, immutable context. Segment content immutable except retirement timestamp. Current target segment FK is deferred until transaction end to allow initial creation. Updating an identity segment requires a new row, match invalidation, and observation/history barriers. Administrative source/policy revision and immutable identity revision are separate.

## 11. Schedules, resolution work, and private work receipts

### 11.1 `collection_schedules`

Primary key `target_id uuid R`; `M`; `enabled boolean R DEFAULT false`, `generation V R DEFAULT 1`, `anchor_at T R`, `effective_interval_seconds integer R`, `next_occurrence_index bigint R DEFAULT 0`, `next_due_at T R`, `policy_version V R`, `missed_occurrence_count bigint R DEFAULT 0`.

The coordinator policy version is initially 1 for document 15's scheduling rules, distinct from a run's source integration policy version. Interval ≥1800 and ≤86,400 seconds; slower approved route policy can impose effective cadence. Occurrence/missed counts nonnegative. Under the coordinator lock, nominal due = anchor + index × interval; checked exact arithmetic must reject overflow. Changes advance generation and obey last-admission/source gates. Partial index `due(next_due_at,target_id) WHERE enabled`.

### 11.2 `collection_runs`

Columns: `ID`, `M`, `CL`; `target_id uuid R`, `target_identity_revision V R`, `kind text R` (`scheduled/manual`), `schedule_generation V N`, `occurrence_index bigint N`, `manual_admission_id uuid N`, `scheduled_due_at T N`, `admitted_at, not_before, expires_at T R`, `admission_sequence bigint R`, `store_id uuid R`, `policy_version V R`, `store_control_revision, target_control_revision V R`, `state text R DEFAULT 'pending'` (`pending/deferred/claimed/succeeded/failed/exhausted/cancelled/superseded/expired`), `authorized_attempt_count smallint R DEFAULT 0`, `recovery_count smallint R DEFAULT 0`, `coalesced_count bigint R DEFAULT 0`, `terminal_at T N`, `reason_code ASCII(80) N`.

FK immutable target segment and `(store_id,policy_version)` to integration version; source/target guards must match the captured current revisions at authorization/finalization except documented cadence-only changes. Scheduled requires generation/index/due, no manual ID; manual requires manual ID, no nominal occurrence. Counts nonnegative; attempts ≤3, recoveries ≤5. Partial unique `occurrence(target_id,schedule_generation,occurrence_index) WHERE kind='scheduled'`; unique `manual(manual_admission_id)`; partial unique `active_target(target_id) WHERE state IN ('pending','deferred','claimed')`. A paused/superseded generation cannot authorize new work; admitted cadence-only runs can finish under their original bounded validity.

Expiry ≤ admission +15 minutes and no later than saved next nominal occurrence for scheduled work. Add `next_nominal_due_at T N` to preserve that admission-time bound; scheduled requires it. Indexes `due(state,not_before,id)` and `history(target_id,admitted_at DESC,id)`. Downtime skips/coalesces slots; it creates no backdated observations.

### 11.3 `collection_attempts`

Columns: `ID`, `C`; `run_id uuid R`, `attempt_number smallint R`, `claim_generation bigint R`, `authorized_at T R`, `acquisition_started_at, response_finished_at, finalized_at T N`, `deadline_at T R`, `outcome text R DEFAULT 'authorized'` (`authorized/accepted/availability_only/quality_held/blocked/unsupported/rate_limited/not_found/identity_conflict/parse_failed/timeout/network_failed/uncertain/cancelled`), `request_count integer R DEFAULT 0`, `compressed_bytes, decoded_bytes bigint R DEFAULT 0`, `monotonic_duration_ms bigint N`, `http_status smallint N`, `retry_not_before T N`, `reason_code ASCII(80) N`, `diagnostics J(SafeMetadataV1,4096) N`.

FK run; unique `number(run_id,attempt_number)`, unique `run(id,run_id)`; attempt 1–3; byte/count/duration values nonnegative; HTTP status 100–599 when present. Worker authorization counts the attempt conservatively even if outcome is uncertain. Route budgets in document 14 constrain individual and aggregate requests. Failed attempts never create zero-price observations.

### 11.4 `listing_resolution_work`

Columns: `ID`, `M`, `O`, `CL`; `association_id, item_id uuid R`, `binding_revision, item_identity_revision V R`, `store_id uuid R`, `store_policy_version, store_control_revision V R`, `state text R DEFAULT 'pending'` (run states), `not_before, expires_at T R`, `authorized_attempt_count smallint R DEFAULT 0`, `recovery_count smallint R DEFAULT 0`, `resolved_target_id uuid N`, `terminal_at T N`, `reason_code ASCII(80) N`.

Composite association FK and store/integration-version FK; resolution work exists only for a validated enabled route, not an unsupported bookmark. Unique `binding(association_id,binding_revision)`; same attempt/recovery/lifetime bounds as collection. Initial unresolved-locator guard is the approved canonical locator identity, not the rejected raw URL. Resolution publishes only against current binding/item/policy revisions. No invented price while resolving.

### 11.5 `resolution_attempts`

Same attempt columns/constraints as collection attempts, replacing `run_id` with `resolution_work_id` FK and unique `number(resolution_work_id,attempt_number)`. Override outcome to `authorized/resolved/blocked/unsupported/rate_limited/not_found/identity_conflict/parse_failed/timeout/network_failed/uncertain/cancelled`, default `authorized`; acquisition timing and budgets remain the same. No price observation references a resolution attempt. These are separate logical operations even if the adapter shares acquisition code.

### 11.6 `collection_run_requests`

Columns: `ID`, `M`, `O`; `association_id, item_id uuid R`, `binding_revision V R`, `target_id uuid R`, `target_identity_revision V R`, `run_id uuid R`, `request_kind text R` (`manual/initial`), `accepted_at T R`, `expires_at T R`, `request_operation_id uuid R`.

Composite association FK; composite `(run_id,target_id)` FK; capture current binding/segment at request admission and recheck receipt ownership on reads. Unique `operation(user_id,request_operation_id)`. Owners query this receipt, not an unrestricted shared run/follower list. A shared run's status cannot disclose another owner's identity or admission choice. Generation/scope changes recheck receipt access.

## 12. Distributed quota and concurrency records

### 12.1 `resource_admission_state`

Columns: `ID`, `M`; `resource_kind text R` (`acquisition_global/store/provider_account/route/target/locator/renderer/telegram_bot/telegram_chat/smtp`), `resource_key ASCII(160) R`, `policy_version ASCII(80) R`, `window_kind text R` (`fixed/rolling/spacing`), `window_seconds integer N`, `window_started_at, window_ends_at T N`, `limit_units bigint N`, `minimum_spacing_ms integer R DEFAULT 0`, `next_not_before T N`, `control_revision V R DEFAULT 1`, `enabled boolean R DEFAULT false`.

Unique `resource(resource_kind,resource_key)`: the stable guard is never recreated for a policy revision. Fixed windows require explicit start/end with positive duration and positive limit; rolling windows require positive window seconds/limit; spacing requires a positive spacing and no fabricated provider window. Advance provider windows only under the approved policy; an unrepresentable quota keeps the route disabled. Key is an internal UUID/config identity or protected fingerprint, never raw chat/IP/URL. Require approved source limits before enabling; no assumed generous free-tier default. Update policy metadata on this same locked guard; prior reservations/permits still count, so a policy edit cannot reset limits or allocate a second concurrency pool. If a stricter window needs history already purged, disable admission until a safe new window is established rather than claiming zero use.

### 12.2 `quota_reservations`

Columns: `ID`, `C`; `resource_state_id uuid R`, `operation_id uuid R`, `attempt_id uuid R`, `request_index integer R`, `units bigint R`, `reserved_at, counts_until, transmission_deadline T R`, `state text R DEFAULT 'spent'` (`spent/proven_unused`), `resolved_at T N`.

FK resource; unique `request(resource_state_id,operation_id,attempt_id,request_index)`. Positive units; index `window(resource_state_id,reserved_at,id)`. Every source request/hop/retry/dependency and every provider submission consumes applicable reservations. Only proven nontransmission under the domain policy permits `proven_unused`; uncertain work is never refunded. Reservations must persist beyond the active counting/recovery horizon.

### 12.3 `resource_permits`

Composite PK `(resource_state_id,slot_number)`; `operation_id uuid N`, `claim_generation bigint R DEFAULT 0`, `lease_expires_at, operation_deadline, recovery_not_before T N`.

FK resource; slot positive. Seed only the reviewed number of slots; acquisition global four, renderer conditional one, Telegram bot four, chat one, SMTP two under existing domain limits. All nullable ownership/deadline fields are consistently null for a free slot. Reclaim only after saved deadline plus recovery safety margin and appropriate uncertainty recording; expiry does not retract a request already sent.

P03-S01-T007 implements these three tables for SMTP now. The sole provisioned resource_kind is smtp, stable resource_key account-mail.primary. Explicit rolling window/limit and policy version must match senders; no default provider allowance. Application-migrator provisioning is idempotent for unchanged metadata and refuses policy/pool changes rather than resetting. Runtime cannot change quota policy or add slots. Every authorized attempt writes a spent reservation: operation_id=delivery ID, attempt_id=SMTP attempt ID, request_index1; conservative charging also keeps proven nonsubmission units. Permit operation_id is delivery ID, with an independent resource generation. Maintenance records an old delivery's uncertainty under its own account authority before conditionally releasing its expired permit; a sender cannot acquire another account lock while reclaiming that slot. Generic table enums enable no collection/Telegram rows or capability. Non-SMTP policies, quota retention and target capacity remain with their owning tasks.

### 12.4 `acquisition_backlog_state`

Primary key `singleton_id smallint R DEFAULT 1 CHECK singleton_id=1`; `M`; `nonterminal_count integer R DEFAULT 0 CHECK nonterminal_count BETWEEN 0 AND 1000`. Seed exactly one row.

The row serializes creation/termination of nonterminal collection/resolution work. Take its update lock before target/private controls whenever count changes, increment/decrement with domain transition, and periodically reconcile against durable rows under the same guard. A count mismatch blocks new admission pending reconciliation, never permits exceeding document 15's 1,000-work ceiling. No queue count or per-process semaphore replaces it.

## 13. Observations, held candidates, and quality authority

### 13.1 `price_observations`

Columns: `ID`, `C`.

| Column(s) | Type/null | Meaning |
|---|---|---|
| target_id | uuid R | Shared target identity |
| listing_id, store_id | uuid R | Source identity supporting metadata/policy foreign keys |
| target_identity_revision | V R | Immutable segment |
| run_id, accepted_attempt_id | uuid R | Exactly one accepted fact per run |
| admission_sequence | bigint R | Trusted same-time ordering, preserved on replay |
| observed_at, received_at | T R | Response completion and receipt/persistence time |
| source_quote_at, source_date_at | T N | Only attributable source times |
| source_quote_version | ASCII(128) N | Approved route ordering/version evidence |
| source_time_semantics | text R | `quoted_at/updated_at/unknown` |
| cache_age_seconds | integer N | Nonnegative evidenced response age; not assumed zero |
| freshness_basis_at, freshness_expires_at | T N | Null if no evidenced bounded freshness |
| source_age_bound_seconds | integer N | Nonnegative approved source/cache bound |
| effective_interval_seconds | integer R | Snapshot effective cadence, 1800–86400 seconds |
| route_max_age_seconds | integer R | Validated route age ceiling, 1–86400 seconds |
| freshness_lifetime_seconds | integer R | `min(2*effective_interval_seconds+300,route_max_age_seconds,7200)` |
| identity_evidence_at, identity_evidence_expires_at | T N | Original identity evidence and maximum-use boundary |
| history_use_until, derived_use_until, notification_use_until | T N | Independent applicable source-use deadlines |
| currency | text R | Currency registry FK |
| unconditional_listed_minor, conditional_display_minor, mrp_minor | AMT N | Roles never substituted |
| mandatory_fee_state | text R | `known/unknown/not_applicable` |
| mandatory_fees_minor, mandatory_total_minor | AMT N | Complete known mandatory components/total only |
| fees | J(FeesV1,8192) R | Component evidence |
| offers | J(OffersV1,16384) R | Conditional facts, not automatic eligibility |
| availability | text R | `available/out_of_stock/unavailable/unknown/unsupported_conditional` |
| quality_state | text R | `accepted/availability_only` at original acceptance |
| observed_seller_key | ASCII(256) N | Attributable seller provenance |
| adapter_version, normalization_version, quality_policy_version | ASCII(80) R | Original interpretation |
| store_policy_version | V R | Permission/source version at acquisition |
| metadata_version | V R | Original selected-identity evidence |
| provenance_kind | text R, `automated` | `automated/imported` |
| import_reference | ASCII(256) N | Required for an approved import; imports are otherwise disabled |

Unique `run(run_id)`; composite FK `(run_id,target_id,target_identity_revision,admission_sequence)` to runs; FK `(accepted_attempt_id,run_id)` to attempts; FK immutable target segment and its listing, listing/store identity, listing/metadata version and store/integration version. Required application validation ensures accepted attempt was authorized and attributable; lease recovery alone cannot rewrite provenance.

Nonnegative fee/amount checks, availability/price independent, zero payable amounts excluded unless an explicitly validated free-price profile exists (disabled baseline). Known fee state requires exact fees amount; unknown/not-applicable states require null fees/total. When unconditional amount and complete known mandatory fees both exist, mandatory total is required and equals their sum; otherwise total is null. Compare the sum using numeric to avoid intermediate overflow. A route establishing that all mandatory fees are waived stores `known` with exact zero; not-applicable is not permission to guess a total.

Accepted priced/availability facts require an actual acquisition start and response finish; observed time equals the saved trusted response completion at the same millisecond precision. Received time is not earlier than observed time. Freshness basis and expiry are both null or both present; expiry equals basis plus the saved freshness lifetime. Identity-evidence expiry must be after its evidence time if both are known. Freshness basis ≤ observed time; expiry strictly after basis and fixed at acquisition. Changing cadence, GET refresh, 304, replay, review or cache reconstruction never extends it. Null rights deadline is not permission: current immutable policy must affirm the use and its deadline semantics. Latest current facts rank by `(observed_at,admission_sequence,id)` descending within target segment, subject to attributable source quote/version ordering.

Indexes: `current(target_id,target_identity_revision,observed_at DESC,admission_sequence DESC,id DESC)`; `history(target_id,target_identity_revision,observed_at,id)`; `rights(history_use_until,id)` where nonnull. No unique amount index and no baseline/lowest-price materialization initially.

### 13.2 `price_candidates`

Columns: `ID`, `M`; `target_id uuid R`, `target_identity_revision V R`, `run_id, attempt_id uuid R`, `admission_sequence bigint R`, `observed_at T R`, `quote J(QuoteV1,32768) R`, `state text R DEFAULT 'held'` (`held/accepted/rejected/superseded/expired`), `reason_code ASCII(80) R`, `permitted_until T N`, `accepted_observation_id uuid N`.

Unique `run(run_id)`; same run/attempt/target provenance FKs as observation. Held candidate does not participate in current comparison, baseline, or alerts. Its original observation time remains fixed on later review. If its run already has an availability-only accepted observation, enrich interpretation through review overlay; never append another observation for that run.

### 13.3 `observation_reviews`

Columns: `ID`, `C`; `target_id uuid R`, `target_identity_revision V R`, `observation_id uuid N`, `candidate_id uuid N`, `review_revision V R`, `action text R` (`invalidate/correct/release_candidate/reject_candidate`), `authority text R` (`system/operator`), `actor_reference ASCII(80) N`, `reason_code ASCII(80) R`, `interpretation J(QuoteV1,32768) N`, `evidence_reference ASCII(256) R`, `effective_at T R`, `permitted_until T N`.

At least one affected observation/candidate; both, when set, refer to the same original run/segment. Unique `revision(target_id,review_revision)` allocated under target knowledge lock. Composite segment-consistent FKs; index `observation(observation_id,review_revision DESC,id)`. Reviews append; restricted retention cleanup is the explicit exception. Corrections overlay interpretation rather than rewriting original source facts or creating fresh-source events.

### 13.4 `quality_barriers`

Columns: `ID`, `C`; `target_id uuid R`, `target_identity_revision V R`, `basis text R` (`unconditional_listed/known_mandatory_total`), `barrier_revision V R`, `candidate_id uuid N`, `review_id uuid N`, `effective_observed_at T R`, `admission_sequence bigint R`, `state text R` (`held/invalidated/cleared/superseded`), `reason_code ASCII(80) R`, `cleared_at T N`, `superseded_by_id uuid N`.

Unique `revision(target_id,basis,barrier_revision)`; partial unique `current(target_id,target_identity_revision,basis) WHERE state IN ('held','invalidated')`; index `timeline(target_id,target_identity_revision,basis,effective_observed_at,admission_sequence,id)`. Candidate/review refs must agree with target segment. A barrier closes use of older apparently good amounts immediately; it is not bypassed because the candidate is outside the observation table. Later good facts and authorized reviews transition the barrier under target lock and knowledge-revision increment.

Retention must preserve barrier timing needed for historical gaps or explicitly downgrade replayability before purging. A released old quote remains old. The large-change policy stays exactly as document 16; the DB does not implement a separate floating-point anomaly threshold.

## 14. Alert rules, immutable definitions, and episodes

### 14.1 `alert_rules`

Columns: `ID`, `M`, `O`; `item_id uuid R`, `condition text R` (`target_price/below_usual`), `state text R DEFAULT 'disabled'` (`disabled/enabled/paused/deleted`), `current_version V R DEFAULT 1`, `routing_revision V R DEFAULT 1`, `activation_revision V R DEFAULT 1`, `activation_boundary_at T N`, `ever_enabled boolean R DEFAULT false`, `deleted_at T N`.

Composite item FK. Condition is immutable for this rule identity. Partial unique `enabled_condition(user_id,item_id,condition) WHERE state='enabled'`. A paused/disabled rule is not a second secretly enabled rule. Restoring/enabling must respect uniqueness under item/rule locks. Current-version FK is deferred to transaction end. Index `item(user_id,item_id,state,id)`.

### 14.2 `alert_rule_versions`

Composite PK `(rule_id,version)`; `C`, `O`; `item_id uuid R`, `condition text R` (same enum), `currency text R`, `basis text R DEFAULT 'unconditional_listed'` (`unconditional_listed/known_mandatory_total`), `scope_mode text R` (`all_eligible/selected`), `target_minor AMT N`, `threshold_basis_points smallint N`, `cooldown_hours smallint R DEFAULT 24`, `formula_version ASCII(80) R`, `episode_policy_version ASCII(80) R DEFAULT 'episode-v1'`.

Composite rule FK; currency FK; cooldown 1–168. Target requires positive target and null percentage; below-usual requires null target and exactly 1000 basis points. Immutable definitions contain no destination address. A semantic edit creates the next version; routing/preferences edits do not. Definition condition must equal parent rule condition under the locked service.

### 14.3 `alert_rule_listings`

Composite PK `(rule_id,version,association_id)`; `O`; `item_id uuid R`, `binding_revision V R`.

FK immutable owned rule version and composite association. Selected mode has 1–8 entries; all-eligible mode has none. Mode/count is checked within the semantic-version transaction. Immutable selection does not transfer to replacement bindings. All-eligible evaluation with >8 applicable bindings returns scope-limit uncertainty rather than truncating.

### 14.4 `alert_rule_state`

Primary key `rule_id uuid R`; `M`, `O`; `item_id uuid R`, `semantic_version V R`, `episode_state text R DEFAULT 'armed'` (`armed/qualifying`), `episode_number bigint R DEFAULT 0`, `episode_started_at, episode_ended_at T N`, `episode_disposition text R DEFAULT 'none'` (`none/event_created/cooldown_suppressed`), `next_event_not_before T N`, `last_aggregate text R DEFAULT 'unknown'` (`qualifying/nonqualifying/unknown/waiting`), `last_reason ASCII(80) N`, `last_evaluated_at T N`, `last_knowledge J(KnowledgeV1,16384) N`, `last_event_id uuid N`.

Composite rule FK; episode number nonnegative and never decreases, including semantic edits. Lock this row `FOR UPDATE` to transition. Qualifying starts one episode; unknown never rearms; a cooldown-suppressed episode is consumed, not queued for later. Semantic edit may rearm but preserves established cooldown. Pause/resume retains episode/cooldown and requires genuine observation after the boundary. Last event must belong to the same rule/owner.

### 14.5 `alert_evaluation_consumptions`

Columns: `ID`, `C`, `O`; `rule_id, item_id uuid R`, `semantic_version V R`, `work_kind text R` (`observation/initial_assessment/semantic_edit/resume`), `work_id uuid R`, `activation_revision V R`, `knowledge J(KnowledgeV1,16384) R`, `result text R` (`qualifying/nonqualifying/unknown/waiting/superseded`), `episode_number bigint R`, `event_id uuid N`.

Unique `work(rule_id,semantic_version,work_kind,work_id)`; rule/version/owner consistency. Write only with committed rule-state transition. Initial/edit assessment IDs originate from durable mutation/outbox identity; retrying an enable cannot invent another. Observation work records actual consumed current facts, not merely the incoming job's maximum sequence. Persist enough deduplication state beyond broker retention to prevent reprocessing from creating a second episode/event.

## 15. Destination ownership, encrypted versions, and Telegram inbox

### 15.1 `notification_bots`

Columns: `ID`, `M`; `code ASCII(40) R`, `provider_bot_id ASCII(32) R`, `username ASCII(80) R`, `state text R DEFAULT 'disabled'` (`disabled/enabled/suspended`), `control_revision V R DEFAULT 1`, `credential_reference ASCII(80) R`.

Unique code and provider identity. Credential reference names runtime configuration; it is not the token. Username is public configuration, not proof. No automatic bot creation, reply, paid broadcast, webhook deletion, or live messaging is authorized by a model row.

### 15.2 `destination_ownerships`

Columns: `ID`, `M`, `O`; `bot_id uuid R`, `state text R DEFAULT 'reserved'` (`reserved/released`), `reserved_at T R`, `released_at T N`.

Partial unique `owner_bot(user_id,bot_id) WHERE state='reserved'`. One app account/private chat per bot. Blocked/unreachable destinations retain reservation; only deliberate disconnect/release or terminal deletion cleanup releases it after old work is fenced. Ownership root contains no plaintext chat identifier.

### 15.3 `destination_fingerprint_aliases`

Composite PK `(bot_id,key_id,fingerprint,ownership_id)`; `key_id ASCII(80) R`, `fingerprint DIG R`, `ownership_id uuid R`, `created_at T R`, `released_at T N`.

FK bot and ownership; partial unique `reserved(bot_id,key_id,fingerprint) WHERE released_at IS NULL`. All aliases for one reservation change release state in the same transaction. Dual-key lookup and backfill happen **before** new-key binding writes are enabled. Conflicting alias insertion cannot steal or merge ownership. Recheck same bot/owner and all active key identities under sorted alias/reservation locks; a new key cannot create an independent owner for the same chat.

### 15.4 `notification_destinations`

Columns: `ID`, `M`, `O`; `channel text R DEFAULT 'telegram'` (only `telegram`), `bot_id, ownership_id uuid R`, `state text R` (`verified/unreachable/disconnected/deleted`), `current_version V R DEFAULT 1`, `routing_enabled boolean R DEFAULT false`, `verified_at T R`, `last_provider_update_at T N`.

Composite ownership FK `(ownership_id,user_id)` using its owned unique. Partial unique `current_account(user_id,channel) WHERE state IN ('verified','unreachable')`. Bot/ownership must agree. Current-version FK deferred. Disconnect increments destination business version, turns routing off, releases aliases atomically when authorized, and fences unauthorized deliveries. No link enables routing implicitly.

### 15.5 `notification_destination_versions`

Composite PK `(destination_id,version)`; `C`, `O`, `E(address)`; `bot_id, ownership_id uuid R`, `state text R` (destination states), `masked_label TXT(128) R`, `verified_at T N`.

Composite destination and ownership FKs; unique `owned_version(destination_id,version,user_id)`. Encrypted address body holds validated private chat and sender IDs as decimal strings; envelope ≤2 KiB. Dispatch selects exactly the event's frozen version. Crypto-only re-encryption increments envelope revision, not destination/business version, and cannot retarget or create events. Released/deleted versions erase address material when retention permits.

### 15.6 `telegram_link_challenges`

Columns: `ID`, `M`, `O`, `SECRET(digest_key_id,link_digest)`, nullable `E(proof)`.

Additional columns: `bot_id uuid R`, `security_epoch V R`, `session_id uuid R`, `state text R DEFAULT 'issued'` (`issued/proposed/confirmed/cancelled/superseded/expired/conflict`), `issued_at, expires_at T R`, `proof_update_id uuid N`, `proof_received_at T N`, `masked_label TXT(128) N`, `destination_id uuid N`, `consumed_at T N`.

Unique `digest(digest_key_id,link_digest)`; partial unique `pending(user_id) WHERE state IN ('issued','proposed')`. Session is owner consistent. Expiry = issue +10 minutes. One valid private-chat proof binds first; another chat cannot replace it. Raw start token never persists. Confirmation checks fresh action grant, account/session/epoch, proof/bot/ownership/expiry in one transaction. Expired proof cannot become a destination.

### 15.7 `telegram_receiver_state`

Primary key `bot_id uuid R`; `M`, `CL`; `receiver_epoch V R DEFAULT 1`, `next_offset bigint N`, `synchronization_state text R DEFAULT 'required'` (`required/synchronized/blocked`), `last_poll_started_at, last_poll_deadline, next_poll_not_before T N`.

One active receiver per bot, generation-fenced 60-second lease, 15-second renewal. Offset nonnegative when present. On ordinary restart reuse durable state after the saved old-request deadline +5 seconds. New/idle reset follows document 18's synchronization procedure; do not assume monotonically consecutive provider IDs forever.

### 15.8 `inbound_updates`

Columns: `ID`, `M`; `bot_id uuid R`, `receiver_epoch V R`, `provider_update_id bigint R`, `update_type text R` (`message/my_chat_member/ignored`), `provider_message_at T N`, `ingested_at T R`, `state text R DEFAULT 'pending'` (`pending/processed/ignored/expired/quarantined`), `normalized J(InboxV1,8192) N`, nullable `E(proof)`, `execution_count smallint R DEFAULT 0`, `not_before T R`, `terminal_at T N`, `disposition ASCII(80) N`.

Unique `provider_update(bot_id,provider_update_id)`; update ID nonnegative; executions ≤5. Persist each bounded batch's normalized updates/ignored dispositions and next safe offset together before acknowledgment. No raw unrelated text. Necessary chat proof uses ≤2 KiB encryption; erased by terminal +24 hours. Nonterminal work terminates by ingestion +24 hours. Keep minimal secret-free dedup/disposition for 30 days unless stricter deletion applies. A provider update is not a reauthentication proof or permission to send a price message.

### 15.9 `alert_rule_destinations`

Composite PK `(rule_id,destination_id)`; `O`, `M`; `item_id uuid R`, `destination_version V R`, `enabled boolean R DEFAULT false`.

Composite rule FK and owned destination-version FK. Current routing association is mutable and revision checked; at most one enabled Telegram route per rule initially. An event freezes its selected version; new connection/routing changes do not attach historical events to a new chat.

## 16. Decision evidence, events, tests, and attempts

### 16.1 `decision_evidence`

Columns: `ID`, `M`, `O`; `role text R` (`trigger/dispatch`), `scope J(ScopeV1,16384) R`, `decision J(DecisionV1,32768) N`, `replay_level text R DEFAULT 'summary_only'` (`full/summary_only/unavailable`), `evidence_deadline T N`, `content_erased_at T N`, `content_reason ASCII(80) N`.

Default is truthful summary-only replay; full replay needs retained permitted inputs/versions sufficient for all promised eligibility/calculation, not just a hash. Unavailable requires null decision, erased input rows, and a minimally identifying non-source-content disposition; any private scope is erased during account cleanup. A stricter source/deletion deadline overrides storage goals. Restricted privacy/crypto maintenance is the exception to content immutability; original decisions never change to a better price.

### 16.2 `decision_evidence_inputs`

Composite PK `(evidence_id,ordinal)`; `O`; `target_id uuid R`, `target_identity_revision V R`, `observation_id uuid N`, `review_id uuid N`, `interval_start, interval_end T R`, `amount_minor AMT R`, `currency text R`, `basis text R` (price bases), `weight_ms bigint R`, `normalization_version, rights_version ASCII(80) R`.

Composite owned evidence FK; segment-consistent observation reference; review must affect same segment. Positive interval/weight, weight equals interval elapsed milliseconds, amount positive for usable priced input. Ordinal 1–5,000 per evidence; overflow means summary-only retention, never a truncated calculation claiming full replay. Full calculation remains governed by the 100,000-record scan bound in document 17. No input copying overrides source rights. Full replay additionally requires attributable source/identity/quality versions still available.

### 16.3 `alert_events`

Columns: `ID`, `C`, `O`; `item_id, rule_id uuid R`, `rule_version V R`, `episode_number bigint R`, `activation_revision V R`, `item_identity_revision V R`, `scope_revision V R`, `trigger_association_id, trigger_observation_id uuid R`, `trigger_evidence_id uuid R`, `expires_at T R`, `event_kind text R DEFAULT 'price_condition'` (only `price_condition`).

FK owned rule version, owned item/version, owned trigger association, and owned evidence. Observation target must be present in frozen scope and same currency/basis/identity through publication service checks. Unique `episode(rule_id,rule_version,episode_number)`; episode positive. Index `activity(user_id,created_at DESC,id)` and `rule(rule_id,created_at DESC,id)`. Deadline is no later than event creation +24 hours and any stricter source-use deadline. Event creation consumes episode whether externally routed or not.

### 16.4 `notification_tests`

Columns: `ID`, `M`, `O`; `destination_id uuid R`, `destination_version V R`, `accepted_at, expires_at T R`, `request_operation_id uuid R`.

Composite destination version FK, unique `operation(user_id,request_operation_id)`. Expiry accepted +5 minutes. Dedicated harmless test intent, never fake product observations/events. One/minute and five/day admission under document 18. Manual repair/resend is not silently included by this table.

### 16.5 `notification_deliveries`

Columns: `ID`, `M`, `O`, `CL`; `event_id uuid N`, `test_id uuid N`, `destination_id uuid R`, `destination_version V R`, `channel text R DEFAULT 'telegram'` (only `telegram`), `state text R DEFAULT 'pending'` (`pending/deferred/in_progress/provider_accepted/failed/uncertain/cancelled/expired`), `not_before, expires_at T R`, `authorized_attempt_count smallint R DEFAULT 0`, `last_reason ASCII(80) N`, `terminal_at T N`.

Exactly one of event/test is present. Owner-consistent FKs; unique `event_destination(event_id,destination_id,destination_version)` where event nonnull and `test_destination(test_id,destination_id,destination_version)` where test nonnull. Attempts 0–5. Logical deadline never extends beyond parent/event/source deadline. Partial due index `due(not_before,id) WHERE state IN ('pending','deferred')`; owner activity index `(user_id,created_at DESC,id)`. Uncertain is terminal for automatic sending; a later disconnect does not rewrite an uncertain/accepted attempt as unsent.

### 16.6 `delivery_attempts`

Columns: `ID`, `C`, `O`; `delivery_id uuid R`, `attempt_number smallint R`, `claim_generation bigint R`, `dispatch_evidence_id uuid N`, `authorized_at, start_deadline, send_deadline T R`, `started_at, finished_at, recovered_at T N`, `outcome text R DEFAULT 'authorized'` (`authorized/provider_accepted/definite_non_submission/transient_rejection/rate_rejection/permanent_rejection/uncertain`), `provider_message_id ASCII(64) N`, `provider_retry_after_seconds integer N`, `retry_not_before T N`, `reason_code ASCII(80) N`, `safe_response J(SafeMetadataV1,4096) N`.

Composite delivery/evidence FKs; unique `number(delivery_id,attempt_number)`; attempt 1–5. Product attempt requires immutable fresh dispatch evidence; test uses its dedicated harmless payload and null price evidence. Start window ≤2 seconds, send deadline ≤10 seconds; current document 18 predicates control earlier expiry. Provider-accepted requires expected destination/message validation; response mismatch is uncertain. No request/response plaintext chat or bot token is logged here.

Every attempt has newly authorized current price/rights/lifecycle/destination evidence. The original event trigger and later dispatch candidate remain distinct. Price retries use document 18's bounded stored delays; uncertainty never triggers an automatic retry. Attempt authorization, quota/permit reservations and outbox/state transitions are durable before network access outside SQL.

## 17. Outbox, safe API replay, audits, and deletion

### 17.1 `outbox_events`

Columns: `ID`, `M`, `CL`; `kind text R` (`resolve/collect/evaluate/fanout/deliver/account_mail/delete_account/recompute`), `aggregate_id uuid R`, `deduplication_key ASCII(200) R`, `payload J(OutboxV1,4096) R`, `state text R DEFAULT 'pending'` (`pending/claimed/dispatched/exhausted/cancelled`), `not_before T R`, `expires_at T N`, `dispatch_count integer R DEFAULT 0`, `dispatched_at T N`, `queue_job_reference ASCII(100) N`, `last_reason ASCII(80) N`.

Unique `deduplication(deduplication_key)`; counts nonnegative; partial due index `due(not_before,id) WHERE state='pending'`. Payload references durable domain records, never grants authority by itself. Dispatch can repeat after uncertain queue acknowledgment; domain consumers remain idempotent after pg-boss rows expire. No FK to queue internals.

### 17.2 `fanout_progress`

Columns: `ID`, `M`, `CL`; `outbox_event_id uuid R`, `target_id uuid R`, `observation_id uuid R`, `continuation_association_id uuid N`, `generation V R`, `state text R DEFAULT 'pending'` (`pending/claimed/completed/cancelled`), `processed_count bigint R DEFAULT 0`.

Unique `intent(outbox_event_id)`; target-consistent observation FK. Continuation is opaque internal order, not an owner-list DTO. Enumerate stable IDs with lifecycle/ownership rechecks and committed continuation per bounded batch. Counts do not authorize skipped/new owners; active associations behind the cursor receive future legitimate observations rather than invented historical triggers.

### 17.3 `api_idempotency_records`

Columns: `ID`, `M`, `O`; `operation ASCII(80) R`, `key_digest DIG R`, `key_id ASCII(80) R`, `request_fingerprint DIG R`, `fingerprint_key_id ASCII(80) R`, `state text R DEFAULT 'in_progress'` (`in_progress/completed/conflict/expired`), `resource_id uuid N`, `resource_revision V N`, `response_status smallint N`, `safe_result J(SafeMetadataV1,8192) N`, `expires_at T R`.

Unique `operation_key(user_id,operation,key_id,key_digest)`; index `expiry(expires_at,id)`. Request key syntax and endpoint retention are document 26 dependencies. Store stable identifiers/safe outcomes, not arbitrary full DTOs, private request bodies, auth/link responses, or secret grants. Sensitive fingerprints use a separate HMAC domain. On replay recheck current principal/resource lifecycle; identical key with different fingerprint conflicts. Key rotation dual-lookup/migration preserves uniqueness until every live record expires. Do not assume a 24-hour general replay TTL that has not been specified.

Email proof receipt binding uses owner + exact expanded operation + transport for both independent idempotency HMAC domains, with record/epoch/revision null in the lookup binding so successful activation/reset does not invalidate the receipt. Registration body fingerprint covers flow handle and code; reset additionally includes the validated NFC new password. Only the separate keyed digest is stored, never plaintext request, password or new PHC in the receipt. Allocate after valid code proof; internal resource ID is the challenge, safe metadata contains only bounded challenge/attempt references and outcome. Its expiry is exactly the original challenge expiry. Completion returns no public owner/resource reference and no secret; lookup never replays or consumes a code. Reset safe metadata uses password_reset_v1/password_reset rather than claiming email verification. Supersession/exhaustion/competing completion expires other pending receipts and reservations; an invalid finish updates only its own pending pair. General replay/key migration and other mutations retain their owning tasks.

P03-S03-T003 private account receipts use existing idempotency_key/fingerprint domains with actual owner, context=exact operation ID (updateMe/changePassword), and null record/epoch/revision/transport. These shared routes remain recoverable by a fresh authorized family or other client transport of the same owner; possession of the key alone grants no access. Fingerprint the validated NFC request, including expected revision and, for password change, the grant/new password only through HMAC. Persist only owner/resource ID, original status/revision, safe_result and exact24-hour expiry from DB mutation admission. SafeMetadataV1 uses account_mutation_v1 and profile_updated/password_changed/account_mutation_pending/account_mutation_abandoned; reference is owner, correlationId is the bound grant ID for sensitive admission. Never cache original User JSON or submitted secrets.

R replay reconstructs current User under current authorization; S completion acknowledges only a safe outcome. In-progress password work is eligible only while its original referenced grant remains unexpired/unconsumed/uninvalidated; no new five-minute window is minted from receipt time. Definite pre-final failure may mark its own pending record expired. Final credential/grant/epoch/revocation and receipt completion share one transaction. Crypto receipt selections lock before accounts; sensitive composition locks credential, owned families and current account challenges before grant controls. No new reservation table, future domain table or applied migration rewrite is introduced.

### 17.4 `audit_events`

Columns: `ID`, `C`; `actor_kind text R` (`user/operator/system`), `actor_user_id uuid N`, `actor_reference ASCII(80) N`, `action ASCII(80) R`, `target_type ASCII(80) R`, `target_id uuid N`, `subject_user_id uuid N`, `reason_code ASCII(80) N`, `metadata J(SafeMetadataV1,4096) N`, `retain_until T R`.

Nullable user references use `ON DELETE SET NULL`; no private text/secret/URL in metadata. Indexes `subject(subject_user_id,created_at DESC,id)` and `retention(retain_until,id)`. Tombstones/IDs remain restricted potentially identifying data, not permanent anonymous history. Operator identity is a restricted configured reference, not a user-forgeable role. Retention must be frozen in document 30.

### 17.5 `deletion_requests`

Columns: `ID`, `M`, `O`, `CL`; `request_operation_id uuid R`, `state text R DEFAULT 'requested'` (`requested/processing/blocked/completed`), `requested_at T R`, `effects_closed_at T R`, `cleanup_stage ASCII(80) R`, `last_reason ASCII(80) N`, `completed_at T N`, `private_purge_verified_at, destination_release_verified_at, email_release_verified_at T N`.

Unique `account(user_id)`; unique `operation(request_operation_id)`. User/root remains a controlled deletion tombstone until terminal purge policy permits removal. After root removal this owner-linked request is removed too; any allowed residual receipt/audit is independently minimized. Completion requires explicit stage checks, not queue success. Terminal cleanup nulls the user's email/display fields in the same transaction that records email release and deleted state; a minimized root may then remain until its approved tombstone expiry. Deletion/revocation instructions must survive restore through document 30's independent reconciliation source; this same database alone cannot establish protection from an older full restore.

## 18. Cryptographic key metadata and nonce allocation

### 18.1 `crypto_key_versions`

Primary key `key_id ASCII(80) R`; `C`; `algorithm text R` (`aes_256_gcm/hmac_sha256`), `purpose ASCII(80) R`, `material_fingerprint DIG R`, `state text R` (`prepared/write/read_only/retired`), `environment_scope ASCII(64) R`.

Partial unique `writer(environment_scope,purpose) WHERE state='write'`; only the current compatible key can be selected for writes. Unique `material(material_fingerprint)` prevents registering the same actual key under a new label/purpose; fingerprint is SHA-256 of an independently generated high-entropy key, never a password digest. Key material is **not** in this table. Unique `algorithm(key_id,algorithm)` supports typed allocation references. Runtime startup compares fingerprints/lengths without printing keys. Purposes are allowlisted crypto-service constants: renewal replay, account mail, Telegram address/proof/inbox; token, code, link, action, context, CSRF, destination, abuse, cursor, and idempotency HMAC domains remain separate keys.

### 18.2 `key_rotation_controls`

Primary key `purpose ASCII(80) R`; `M`; `current_key_id ASCII(80) R`, `previous_key_id ASCII(80) N`, `state text R DEFAULT 'active'` (`active/preparing/blocked`), `transition_reference ASCII(80) N`.

Both keys reference registry, have the matching purpose/environment/algorithm, and differ. Shared lock protects a stable key selection; exclusive transition fences writers. Initial HMAC lookup uses current plus at most one previous key. Do not deploy a new writer before aliases/lookups and overlapping budgets are compatible.

For abuse and idempotency identities whose original plaintext is intentionally absent, backfill aliases lazily only when the same input arrives and can be validated under both keys. Never claim a new fingerprint can be derived from an old HMAC. Old live budgets/replay records remain discoverable through the previous key until expiry; configuration transition cannot restart them. Destination aliases can be explicitly backfilled through authorized decryption. If a live identity cannot be safely migrated within this bounded key set, block affected new writes or deliberately expire/revoke through the approved policy; do not silently ignore the old namespace.

### 18.3 `crypto_nonce_reservations`

Composite PK `(key_id,nonce)`; `key_id ASCII(80) R`, `nonce bytea R` exactly 12 bytes, `key_algorithm text R DEFAULT 'aes_256_gcm'` (only that value), `C`, `purpose ASCII(80) R`, `binding_reference ASCII(160) R`.

FK `(key_id,key_algorithm)` to registry. Generate nonce with Node cryptographic randomness; **reserve and commit** its unique key/nonce row in a short independent transaction before encryption can produce/publish ciphertext. Collision retries generate a fresh nonce. The later business transaction may roll back, but the committed reservation remains burned. Never release/reuse a nonce after failure, cancellation, timeout, or key-label change.

Allocation has no SQL transaction open during encryption/network calls. The independent reservation does not authorize a business effect; normal owner/revision checks still govern the later update. An uncertain allocation commit is reconciled by the exact proposed key/nonce identity before use. If durable allocation is unavailable, encryption-dependent writes fail closed.

Keep the ledger while its key can encrypt or retained live/backup ciphertext still requires its namespace. Cleanup/key retirement requires the operations contract. After database restore, use freshly generated write keys and new namespaces before fresh encryption; restored historical allocation rows alone cannot prove no nonce was used after the backup.

### 18.4 `E(prefix)` expansion and encryption invariants

Each `E(payload)`, `E(address)`, or `E(proof)` expands to:

| Column | Type/null | Rule |
|---|---|---|
| `<prefix>_crypto_version` | smallint N | Exactly 1 when present |
| `<prefix>_key_id` | ASCII(80) N | Registry reference for expected AES purpose |
| `<prefix>_nonce` | bytea N | Exactly 12 bytes; composite FK to committed nonce reservation |
| `<prefix>_ciphertext` | bytea N | Positive length, at most table-specific bound |
| `<prefix>_tag` | bytea N | Exactly 16 bytes |
| `<prefix>_envelope_revision` | V N | Starts at 1, increases on crypto replacement |

All six fields are null together or present together (`ck_<table>_<prefix>_complete`); a live record needing that payload cannot authorize use if it is absent. Unique prefix key/nonce within the owning table plus global reservation allocation protects normal writes; the crypto service forbids attaching one allocation to multiple encryptions. Named FK is `fk_<table>_<prefix>_nonce`.

AES-256-GCM uses a 256-bit key. Associated data is a versioned unambiguous encoding of environment, table/prefix purpose, owning record key (including version for composite keys), owner or intended bot/recipient scope, and envelope revision. A moved ciphertext must fail authentication. A reservation's binding must agree with those inputs; service validation rejects mismatch. Auth tag/key/version failure never falls back to plaintext.

Bounds: 8 KiB for mail/renewal replay; 2 KiB for Telegram address/link/inbox proof. Passwords are Argon2id PHC, not encrypted passwords. Token/code fingerprints are purpose-bound keyed verifiers, not encrypted bearer tokens. The renewal replay body is document 19's narrow, temporary exception.

P03 crypto implementation notes (2026-10-24): the forward custom0003 migration adds `app.auth_crypto_selection(text,text)` as a narrow security-definer metadata reader. It fixes search_path to pg_catalog/pg_temp, schema-qualifies relations, revokes PUBLIC execution, locks the purpose control first and then selected keys in sorted ID order, and grants only API/worker execution. Workers can select only account_mail. Runtime registry/control UPDATE remains denied. The service verifies exact purpose, algorithm, environment, active control/current/previous IDs, key state and protected-material fingerprints; this function does not return secret bytes.

New AES writes use versioned JSON-array AAD: `['pt.aes.v1',environment,deploymentId,purpose,tablePrefix,recordId,ownerId,envelopeRevision]`, with tablePrefix `account_message_deliveries.payload` or `session_rotation_replays.payload`. The nonce ledger binding_reference is `aad-v1:` plus the SHA-256 hex of these encoded bytes. HMAC input uses `['pt.hmac.v1',environment,deploymentId,purpose,ownerId,recordId,securityEpoch,revision,transport,context,input]`; nullable fields remain explicit null. These encodings are internal versioned cryptographic contracts, not endpoint DTOs.

Allocation commits independently before sealing, attempts at most three fresh proposals for definite nonce-PK collisions and never refunds an allocation. An uncertain allocation acknowledgement returns no ciphertext; any committed reservation remains burned, and a later attempt must propose fresh randomness. Encryption/decryption and native password computation refuse an ambient SQL transaction. A prepared envelope is single-use even across overlapping publication calls. Publication rechecks current selection and the exact reservation binding under the caller's live owned transaction before account locks; rotation or closure invalidates that write. The normal account/proof/lifecycle transaction still owns authorization and domain insertion. These primitives do not qualify independent backup/restore or live delivery.

## 19. Complete foreign-key and circular-reference rules

All references named in sections 5–18 must be implemented as actual foreign keys where the parent identity is fixed, with the owner/segment composite keys stated. References described as polymorphic operation/audit IDs are typed internal metadata and are not claimed as SQL referential integrity.

Additional required composite keys/FKs:

| Relationship | Exact protection |
|---|---|
| Observation → source versions | `uq_store_listings_store(id,store_id)`; `uq_collection_target_versions_listing(target_id,identity_revision,listing_id)`; observation references these and `(listing_id,metadata_version)` / `(store_id,store_policy_version)` |
| Rule state/consumption → definition | Exact `(rule_id,semantic_version,user_id,item_id)` owned-version reference; consumption adds `item_id uuid R` for this key |
| Replay token → family | `uq_session_tokens_family(id,session_id,user_id)`; all replay token columns bind to replay session/owner; type/rotation equality checked in locked service |
| Link challenge → family | `(session_id,user_id)` to sessions |
| Match → intended version | `(item_id,item_identity_revision,user_id)` to `catalog_item_versions` owned-identity key |
| Candidate → run/attempt | Same provenance tuple as observation; candidate attempt FK includes run |
| Candidate → accepted observation | `(accepted_observation_id,target_id,target_identity_revision)` to observations; run equality checked in review transaction |
| Delivery/event/evidence → owner | Composite `(id,user_id)` parent keys; no UUID-only private reference |
| Destination versions → reservation | `(ownership_id,user_id)` to reservation; bot equality checked before confirmation |
| Rule state → last event | `(last_event_id,user_id)` to event and same rule checked in transition |
| Run receipt → association | `(association_id,user_id,item_id)` to tracked listing |
| Fan-out observation → target | `(observation_id,target_id)` with `uq_price_observations_target(id,target_id)` |

Current pointers create legitimate cycles: store/current-policy, listing/current-metadata, target/current-segment, rule/current-version, destination/current-version, association/current-match, and target/active-run. Declare their FKs `DEFERRABLE INITIALLY DEFERRED`, insert parent/version within one transaction, and validate all at commit. Parent identities remain required. An active-run pointer additionally uses `(active_run_id,id)` against `uq_collection_runs_target(id,target_id)`; never accept a different target's run.

Cyclic references do not justify disabling integrity for migration or cleanup. Clear current/diagnostic pointers under the appropriate control lock before removing eligible dependents. A nullable evidence/reference is cleared only alongside an explicit replay downgrade or cleanup disposition, not to make history look complete after deleting its inputs.

Every private proof/work table without its own owner column is accessed only through its owner-scoped parent; absence of a duplicated owner column does not create a public lookup. No FK cascades an owner into shared stores, listings, targets, observations, bot configuration, resource limits, or nonce ledger. Removing A's private associations leaves B's permitted shared work intact.

## 20. Lock modes, transaction boundaries, and fencing

Use Read Committed for short ordinary transactions, explicit row locks/conditional updates, and bounded retry for deadlock/serialization/uniqueness races. A read then write is not automatically isolated. Fixed-cutoff calculation reads use a read-only Repeatable Read snapshot; publication rechecks the captured revision vector. No external source/provider call or password hash calculation runs while domain SQL locks are held. [S03]

| Lock tier | Actual rows | Mode and purpose |
|---|---|---|
| Browser coordination, only when needed | `browser_auth_contexts` | `FOR UPDATE` before account locks to fence login/logout issuance; never acquired later |
| Crypto publication, when needed | `key_rotation_controls`, selected `crypto_key_versions` | After any required browser context and before later domain locks: purpose controls then key IDs in stable order; compatible shared selection versus exclusive rotation. Independent allocation has no ambient domain transaction. |
| Shared policy/channel | `stores`, current integration/control records, `notification_bots`, backlog singleton when required | Dispatch/acquisition use `FOR SHARE`; revision/lifecycle changes and backlog count transitions use `FOR UPDATE` |
| Target authority | `collection_targets`, schedules; affected current quality authority | `FOR UPDATE` for admission/finalization/review/knowledge publication; sorted target IDs |
| Account/preferences | `users`, `user_preferences`; affected credentials | `FOR SHARE` for compatible effect authorization, `FOR UPDATE` for lifecycle/proof/security mutation |
| Private catalog | `catalog_items`, `tracked_listings` | Compatible share locks during dispatch; update locks for edits/membership changes, sorted IDs |
| Rule episode | `alert_rules`, `alert_rule_state` | `FOR UPDATE` during evaluation/publication; share protection for unchanged dispatch definition |
| Destination | `destination_ownerships`, destinations, relevant aliases | Share protection for dispatch, update for confirm/release; stable bot/fingerprint/ID order |
| Delivery/work/reservation | Events/delivery claims, attempts, domain quota/permit rows, outbox | Update locks/conditional predicates; collection quota order follows document 15's acquisition stage |

Cryptographic nonce reservation is an independent short transaction; it never holds a later domain lock while asking for an earlier one. Key-selection/rotation transactions similarly avoid reversed account/control lock acquisition. Outbox-only claim loops do not acquire domain locks in reverse; consumers release claim transactions then follow domain order for authorization.

Read hints first, acquire all relevant earlier locks, then revalidate scope. If discovered scope requires an earlier lock, roll back and retry. Browser participation is determined before account acquisition: login completion, context-bound web renewal and web logout take context first; native/account-only transitions do not acquire it later. Cross-account replacement holds the context while determining the stable previous/new account lock set. Account-only/native deletion admission starts with crypto/account controls because it changes neither shared source rows nor browser-context bindings; a web admission that validates its current browser context takes that context before crypto/account, never afterward; asynchronous cleanup processes context references and shared-demand/reference changes in separate correctly ordered units. Do not take a context/target/source lock after holding the account deletion lock.

Mandatory transaction recipes:

1. **Catalog mutation:** owner/expected revision, identity snapshot/match invalidation, scope revision, affected demand intent, and outbox commit together. Source/target binding changes take applicable earlier guards first.
2. **Schedule admission:** applicable source/backlog then target/schedule lock, current compatible demand/rights, unique run, admission sequence and source spacing, next due/coalesced slots, and outbox commit together.
3. **Collection finalization:** check current claim generation, segment/control/policy and deadlines; finalize attempt/run, at most one observation or held candidate/barrier, increment knowledge revision and write fan-out intent together. Original observed time/order are preserved.
4. **Quality review:** target/knowledge lock, attributable review evidence, current rights, append review and barrier transition, update interpretation authority and recomputation intent. Never create a second observation for an already accepted run.
5. **Alert publication:** consistent snapshot and cutoff outside locks; then current rule/scope/knowledge/rights validation, serialized episode, consumed work identity, event/evidence/deliveries and outbox commit together. Out-of-order jobs cannot regress consumed current state.
6. **Dispatch authorization:** compatible control locks, exact unchanged semantic/frozen scope and destination version, fresh qualifying evidence, quota/permit reservation and durable attempt before provider access. A pause committed before authorization suppresses the call; after authorization no recall guarantee exists.
7. **Renewal:** current token/family/epoch, same-operation replay or one rotation, consumed old secret, replacement token pair, encrypted replay and settling deadline commit together. No second rotation in settling window; expired consumed-secret reuse revokes the family.
8. **Email proof/reset:** attempt reservation/count once, valid fifth allowed, out-of-transaction hash, final recheck/one-time proof consumption and credential/security transition. Earlier rejected attempts cannot exhaust/cancel another already admitted valid final reservation merely because the shared count reached five.
9. **Telegram confirmation:** current account/session/action grant, bounded challenge proof, unique destination aliases/reservation, immutable address version, consumed proof and routing revision fence commit together.
10. **Deletion:** consume action proof, close effects, advance epoch/control revision, revoke sessions/grants/challenges and unauthorized mail, and durable cleanup intent atomically. An authorized external call may already be in flight.

`CL` requires nonnegative generation; owner and lease are null together, heartbeat may be null before first heartbeat. Claim generation increments atomically. Heartbeat/finalization use `WHERE claim_generation=:captured AND claim_owner=:worker AND lease_expires_at>clock_timestamp()` plus domain state/revision predicates. Terminal states clear active owner/lease while preserving attempt evidence. Lease is work ownership, never permission to send.

Use trusted database time for durable comparisons; equality with expiry is expired. Persist the transition's database timestamp in the committing transaction and use it consistently for its deadlines. A worker/device timestamp or preallocated ID is not database publication time. If a long commit makes a short authorization/replay window unusable, do not extend it to hide the delay.

## 21. Index contract and query budgets

Every stated PK/unique/partial unique and index is part of the initial schema contract. Single-column type/enum/length/range predicates share `ck_<table>_<column>`; additional stated row-local predicates are combined in one `ck_<table>_row` per table. This names the narrative checks deterministically without inventing per-migration labels. Add an index on each uncovered **leading foreign-key tuple** needed for lookup/cleanup, named `ix_<table>_<fk_label>_ref`, unless an existing PK/unique/index already has that prefix. This deterministic rule covers references omitted from per-table workload lists without producing duplicate indexes.

| Query | Required access path / rule |
|---|---|
| Owner catalog/category | Owner-leading active/category indexes; bounded pagination |
| Product associations/matches | Owner/item and association indexes; no cross-owner global search |
| Current/history observations | Target/segment/time/admission sequence; latest fact separate from latest attempt/priced fact |
| Target-to-owner alert fan-out | Target association index and resumable stable ID batches |
| Rule episode/evaluation replay | Unique work/episode keys and rule state PK |
| Due collection/outbox/delivery | Partial enabled/nonterminal due indexes and bounded claims |
| Credential lookup | Purpose/key/digest unique indexes and account/family current checks |
| Rights/secret cleanup | State/deadline indexes, never unrestricted full-table deletes |
| Provider update dedup | Bot/update identity unique, durable offset transaction |
| Destination ownership | Partial fingerprint reservations across active verification keys |

History: at most eight series, 366-day request range, raw pages default 100/max 500, at most 1,000 aggregate bins, and at most 100,000 input records per calculation. Exceeding a scan limit is an explicit narrow-scope/resource result; it never produces a biased partial baseline. Backend computes exact supported-time weighted statistics under document 17; mobile/web do not average all rows.

No mandatory Redis, search engine, separate time-series database, rollup table, or global product master. Validate query plans and PostgreSQL resource limits against the server before adding derived projections. Any future current-price pointer/cache must be rebuildable, segment/knowledge/rights-version bound, and unable to revive a newer unavailable/held quote.

## 22. Retention, erasure, and restore contract

| Record group | Mandatory lifecycle |
|---|---|
| Renewal replay | Enforce 60-second use; erase ciphertext within five minutes after expiry; digest tombstones under security retention |
| Email challenge/delivery | Ten-minute challenge; terminal provisional hash/payload removed promptly, maintenance within five minutes for payload |
| Pending unverified account | Original 48-hour lifetime; revoke proof/material before releasing canonical identity |
| Telegram inbox/proof | Nonterminal max 24 hours; terminal normalized proof erased by 24 hours; minimal dedup max 30 days unless stricter policy |
| Auth/abuse/idempotency | Preserve required live windows/reuse/replay coverage; exact residual durations must be frozen in documents 26/30 |
| Observations/candidates/reviews | Per-source permitted retention/use and owner-evidence policy; source rights override convenient chart ranges |
| Rule/event/dispatch evidence | Keep only permitted content, with explicit full/summary/unavailable replay state |
| Runs/attempts | Retain minimal provenance while referenced observations need it; diagnostics can expire sooner |
| Destination versions | Fence old routing before erasure/release; do not retain usable old addresses indefinitely |
| Nonce ledger | Retain while write key or allowed retained ciphertext/backup namespace needs it |
| Deletion/audit/tombstones | Defined minimized operational purpose, restricted access and approved expiry |

A nullable permission/retention field is not “retain forever.” Missing operational policy blocks the affected release claim. Document 30 must define physical purge deadlines, audit/tombstone limits, backup expiry, deletion reconciliation source, and total-server-loss limits. This document does not silently select universal 30/90-day retention.

Before purging referenced input, downgrade/erase dependent evidence and pointers transactionally or preserve the minimal allowed source metadata needed by the promised replay level. RESTRICT failures are a cleanup correctness issue, not a reason to disable constraints. Account cleanup explicitly deletes private rules/scopes/events/destinations/items/categories/credentials and releases identities after gates, while shared permitted history may remain for other owners.

After restore, keep private access/outbound effects paused. Reconcile independent deletion/revocation instructions, invalidate restored sessions, browser/preauth contexts, email/link/action proofs and replay payloads, require fresh sign-in/codes, and use new write keys/nonce namespaces. A restored old database must not recreate an erased account or revive an expired authorization. Restore evidence and encryption keys are separate required recovery inputs.

## 23. API mapping and migration rules

### P03 auth persistence implementation notes — 2026-10-24

`packages/server/src/database/auth-schema.ts` implements sections 5–8, 17.3–17.5 and 18 through the forward `0002_auth_persistence.sql` migration. It adds no catalog, collection, alert or fan-out tables. Applied foundation SQL remains unchanged. SQL artifacts use explicit LF checkout attributes so platform newline conversion cannot alter applied-artifact hashes. The application schema and queue schema retain separate owners; runtime processes do not migrate.

Fixed auth lifetimes mean elapsed seconds: 30 days = 2,592,000 seconds, 30 minutes = 1,800 seconds, ten minutes = 600 seconds and five minutes = 300 seconds. Row checks compare timestamp differences, so a session timezone or daylight-saving transition cannot turn the documented lifetime into a different elapsed duration. Idle remains seven elapsed days after accepted foreground use; effective credential validity independently checks the immutable absolute deadline. Current validity, trusted-time admission and retention cleanup still require their owning services.

Auth key-ID columns reference the key registry; envelope key/nonce tuples reference the allocation ledger. Key purpose/environment/algorithm compatibility, challenge/mail expiry equality, token kind/rotation compatibility and live-payload authorization remain locked service checks. Nullable encrypted fields may all be absent after erasure; a partial envelope is rejected, including a null crypto version. These constraints do not establish encryption or delivery capability.

In addition to stated workload indexes, `browser_auth_contexts.expiry`, `session_rotation_replays.expiry` and `account_message_deliveries.expiry` support bounded retention scans. The deterministic leading-FK index rule in section 21 applies to every new reference. The forward migration also supplies the previously missing outbox owner/lease pair check from section 20.

Runtime grants are explicit: API auth-state reads/inserts/updates; worker mail/attempt/deletion work and necessary control reads; audit insertion only; registry/control reads only; nonce allocation insertion/read only. Workers cannot read password PHCs or provisional challenge PHCs. No runtime DDL, key administration, nonce deletion or audit editing is granted. Later retention/rotation tasks must implement and verify their specific guarded authority rather than assume broad cleanup rights.

The auth repository acquires a participating browser context first, derives its stable prior owner, then locks at most two distinct accounts in sorted UUID order. Account-only calls acquire no browser context. Conditional control advancement checks both captured revision and security epoch inside that transaction; it is infrastructure, not proof of authentication or authorization. Hashing, encryption allocation and provider work remain outside these domain locks.

Database rows are not directly serialized as API responses. Documents 25/26 share exact safe validation types, but repositories map allowlisted owner-safe DTOs. Never expose verifier/key-digest material, encrypted payloads, nonce ledger, shared follower data, internal abuse buckets, raw destination IDs, or unrestricted diagnostics.

Money, quantities, bigint revisions/sequences and exact durations are JSON decimal strings where transmitted. UUIDs are opaque strings; timestamps are explicit UTC ISO-8601 milliseconds. Nullable known/unknown values retain their semantic reason. Document 26 decides writable fields and typed errors; it cannot let clients set owner, confirmed match, observed price, epoch, authorization, or provider-accepted state.

Generate reviewed Drizzle migrations from this contract. Preserve schema `app` separately from pg-boss's pinned queue schema. Pin ORM/driver versions and verify bigint/bytea/JSON/timestamp mappings. No queue-table FK or ordinary runtime DDL is permitted.

Migration review must verify defaults, all null checks, partial uniques, composite reference keys, circular deferral, CHECK names, actual index coverage, upgrade compatibility and cleanup behavior. Backfills operate in bounded resumable batches; validation precedes enabling stricter constraints. PostgreSQL integration tests use separate synthetic databases. Never reset production to test this document.

Bootstrap seeds only controlled currency/profile configuration and disabled/unverified candidate stores. Bot rows require an actual validated provider identity/configuration; no placeholder provider ID is treated as real. No default production passwords, fake observation histories, enabled destinations, or purported completed tasks. Existing real configuration values are supplied through the approved deployment process.

## 24. Acceptance, traceability, and open release dependencies

All checks below are **NOT RUN**. Writing this document creates no database or implementation evidence.

| ID | Verification required |
|---|---|
| DM-01 | All macros expand exactly; columns, nullability, checks, enum values and named indexes match migration introspection |
| DM-02 | Cross-owner category/item/association/rule/destination/evidence references fail in real PostgreSQL |
| DM-03 | Concurrent equivalent link resolution leaves one active binding, with explicit settings/scope reconciliation |
| DM-04 | Concurrent schedule/manual admission and queue replay create one current run/occurrence and one accepted observation |
| DM-05 | Failure/stock/unknown/held/late facts preserve distinct current/last-known states; no zero/freshness substitution |
| DM-06 | Same-time ordering, source quote ordering, review overlays and committed knowledge vectors remain deterministic |
| DM-07 | Duplicate/out-of-order evaluations, cooldown, semantic edits and resume cannot create duplicate rule episodes/events |
| DM-08 | Delivery pause/delete/relink before authorization blocks submission; after authorization evidence remains honest |
| DM-09 | Uncertain Telegram submission never automatically retries; account-email uncertainty uses only its documented identical-code policy |
| DM-10 | One chat cannot bind two app accounts across HMAC key rotation, disconnect races and cleanup |
| DM-11 | Fifth proof admission, signup provisional password, concurrent reset and browser issuance fencing obey document 19 |
| DM-12 | Renewal settling/replay/reuse, secret cleanup, max families and current security epoch hold under concurrent clients |
| DM-13 | Replica-wide rolling admission/quotas and key changes cannot reset counts or refund unknown network submissions |
| DM-14 | Committed nonce allocation survives business rollback/crash; wrong owner/purpose/tag fails; restore requires new write namespace |
| DM-15 | Retention cleanup preserves/downgrades evidence truthfully and does not remove another owner's shared history |
| DM-16 | Representative query plans fit workload budgets; older supported web/mobile contracts survive migrations |

Map these to the original requirement IDs in planned document 32, including NFR-002/003/004/005/006/007/008/010/011/012/013/014/015 and the relevant FR-AUTH/CAT/LINK/COLLECT/PRICE/HIST/ALERT/NOTIFY/CLIENT/OPS requirements. Use actual requirement IDs from document 02, not guessed suffixes. Phase tasks own implementation/evidence checkboxes.

Release dependencies remaining: exact API contract and operation replay TTLs; email Q-002; individual store permissions/limits/profile evidence; deployed keyring/rotation/nonce behavior; physical cleanup/backup/deletion reconciliation policy; resource/query measurements; native/web compatibility gates. These are independent of the schema contract and must not be marked complete from fixture or documentation work.

## 25. Official technical references

Reviewed on **2026-10-02**. The model, limits, and table choices above are project decisions grounded in prior domain specifications; official sources explain PostgreSQL behavior, not this application's readiness.

| Reference | Official source | Relevant fact |
|---|---|---|
| S01 | [PostgreSQL 18 constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) | Null/check behavior, foreign keys, uniqueness and index implications |
| S02 | [PostgreSQL 18 numeric types](https://www.postgresql.org/docs/18/datatype-numeric.html) | Exact integer/numeric representation and limits |
| S03 | [PostgreSQL 18 transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html) | Read Committed/Repeatable Read and concurrent transaction behavior |

Planned implementation owners: [26_API_Contract_Spec.md](26_API_Contract_Spec.md), [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md), [29_Deployment_and_Environment_Standards.md](29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](30_Monitoring_Backup_and_Recovery.md), [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md), and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Their references do not imply authored contents or implemented work.

## P03-S03-T006 partial maintenance implementation — 2026-11-01

Forward0008 adds `ix_users_pending_cleanup(pending_expires_at,id) WHERE status='pending_verification'`, `ix_deletion_requests_due(requested_at,id) WHERE state<>'completed'`, and `ix_deletion_requests_retention(completed_at,id) WHERE state='completed'`. It adds no future-domain relations or new account columns. The worker's former direct deletion-request UPDATE grant is replaced by exact bounded maintenance-function EXECUTE grants; API cannot invoke them. Functions have fixed pg_catalog/pg_temp search paths, qualified relations and PUBLIC execution revoked. Existing applied history is preserved.

Actual domain stage/lease/generation and current closed lifecycle are checked before erasure. Participating browser contexts lock before account; account-only later stages never follow an old family into another user's current binding. Final verification covers the installed current auth model and refuses unknown installed app relations/later unhandled migration versions before canonical release. Absence of future catalog/destination/shared-demand relations supplies no implemented future capability. Nonces/key namespaces remain intact. Completed requests/minimized users and live narrow receipts retain the existing contractual windows. The user resolved Q-008 by choosing section6.4 erased-context tombstones (DEC-049); forward0009 implements that representation while preserving committed0008 and its historical FK. Actual acceptance remains governed by [evidence](Implementation/Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md).

## P03-S01-T004 implementation note — 2026-10-25

Admissions lock active key selections before sorted alias advisory locks and stable bucket row locks, then recheck mappings. They use post-lock PG time with persisted last-activity floor; expiry equality is expired. Current/previous HMAC aliases backfill the same logical bucket. Legacy merging preserves unique admitted units and maximum blocked deadline; only identical admission ID/operation/units/timestamps deduplicate, and conflicting duplicate facts fail unavailable. Denial rolls back the whole endpoint reservation/merge. API DELETE is restricted to auth_attempt_events for exact duplicate removal; key metadata/control remains read-only. No applied migration or persisted model changes are required. Expired facts/old buckets remain until the owning bounded retention procedure; no unsafe eager key retirement is implemented. [Primary evidence](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md).

## P03-S01-T005 implementation note — 2026-10-25

The confirmed issuance admission's `admitted_at` is the logical challenge `issued_at`; expiry is that time+600 seconds and Flow resend time+60 seconds. The server admission port returns a cloned timestamp only after confirmed COMMIT for a live consumed ticket; ordinary admission response/telemetry shapes do not gain a timestamp field. Hash/encryption preparation never restarts these windows. New pending creation uses that logical admission time and its original+48-hour deadline. No additional persisted column is introduced.

Email-flow lookup uses the versioned HMAC framing from section18 with purpose email_flow, all nullable binding fields null and context auth_flow_lookup_v1; the opaque handle contains no record locator. Purpose/owner/lifecycle are validated on the discovered row. Registration code HMAC independently binds owner, challenge, security epoch, account revision and registration context, with null transport for the shared email-proof capability. Publication locks crypto before keyed identity/account/challenge rows. Challenge, encrypted message and stable-ID-only outbox insert atomically. Supersession cancels/erases the actionable delivery and advances its generation; API retains SELECT/INSERT-only outbox privileges. The worker must recheck delivery/challenge state even when an old outbox ID reaches its queue. No new schema or migration is required. [Primary evidence](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md).

P03-S03-T004 implementation disposition (2026-11-01): session navigation is a bounded owner query with fixed cutoff and a dedicated api_cursor HMAC selection; no new persisted cursor model is added. Granted family revocation and logout-all write their safe S receipt atomically with the exact existing session/token/replay/grant changes. Logout-all advances user security/control/revision without modifying credentials or preferences. General receipt namespace remains actual owner/operation with null transport and24-hour original expiry; only safe completion metadata is retained. Ordinary native logout locates a secret through the actual session_access digest and uses it only for revocation, never authorization. No applied migration or new account/catalog relation is introduced. [DEC-047](Implementation/DECISIONS_LOG.md) and [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) distinguish current source from device/live/operational qualification.

Browser marker resolution uses the bounded nonsecret acknowledgement key defined in D23 section20; matching intent identity resolves a marker logically without unsafe cross-tab compare-and-delete. No credential/private body or account identity is stored.

P03-S03-T005 uses existing deletion_requests and api_idempotency_records without a migration. The UUIDv4 request_operation_id is a client locator, never the request primary key or identity. One account/locator admission is serialized under existing controls; uniqueness races refuse atomically. Store only purpose-bound key/fingerprint HMACs, owned request reference/revision, original202 and SafeMetadataV1. Exactly24-hour expiry starts at requested_at/effects_closed_at. Safe audit retains its explicit at-most30-day deadline; delete_account outbox references the generated request ID and actual owner aggregate, with no password/code/body/key. Logical closure does not release email/private rows; staged cleanup and minimized-root retention remain T006/D30. No unimplemented source/catalog/destination schema is introduced. [Primary evidence](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md).
