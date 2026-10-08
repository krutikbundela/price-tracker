# 06 — API Design

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed architecture baseline; exact endpoint specification pending |
| Style | Versioned JSON REST API |
| Runtime | Node.js, TypeScript, Fastify |
| Consumers | React web and React Native mobile |
| Intended location | `Documents/06_API_Design.md` |

## 1. Purpose and authority

This document defines the shared API's resource boundaries, transport conventions, ownership enforcement, asynchronous behavior, and compatibility rules. Both clients use the same backend for catalogs, comparisons, historical signals, and alerts. Store collection and notification delivery continue when clients are closed.

The inputs are [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [project structure](04_Project_Structure.md), and [database design](05_Database_Design.md). The supplied Saar files are documentation references, not this project's contracts.

[26_API_Contract_Spec.md](26_API_Contract_Spec.md) will freeze exact methods, paths, request/response schemas, permissions, errors, bounds, and examples. Route families and examples below are proposed design conventions; agents must not implement an endpoint solely from this inventory. Document 19 owns authentication mechanics, document 20 security policy, and documents 13–18 domain behavior.

No endpoint, deployed service, store integration, or notification channel is claimed to exist yet.

## 2. Architecture and responsibility

The public API accepts validated user intent and returns authorized representations. It does not fetch retailer pages or send Telegram messages inline.

| Layer | Responsibility |
|---|---|
| Fastify route/plugin | Parse transport, validate schemas, establish principal, map outcomes to HTTP |
| Domain service | Enforce ownership, lifecycle, matching, quotas, and transaction rules |
| Repository | Perform scoped persistence and constraint-protected writes |
| Transactional outbox | Persist durable work intent with the business-state change |
| Worker | Collect prices, evaluate rules, link destinations, and submit notifications |
| Shared contracts | Client-safe DTOs and validation definitions |
| Shared API client | Typed methods using an injected browser/native transport |

Handlers stay thin and never import database tables directly. Workers reload current ownership and revisions rather than trusting a job payload as authorization. Queue internals are not public resources.

```mermaid
flowchart TD
    C["Web or mobile"] --> A["API validation and authorization"]
    A --> S["Domain service"]
    S --> D["Database and outbox"]
    D --> W["Background worker"]
    W --> D
    A --> C
```

This diagram describes the work boundary, not a guarantee that background work completes before the API response.

## 3. Base path, environments, and HTTP conventions

Use `/api/v1` as the proposed application base path. Production web assets and API should share the user's HTTPS origin where practical. Native uses the configured public HTTPS API origin. Development and test origins are separately configured; production clients must never select a database or environment through request parameters.

Requests and ordinary responses use `application/json`. Require explicit supported media types for body-bearing routes. The MVP has no general file-upload requirement. Add uploads only through a separately specified feature with size, storage, and content policies.

| Method | Intended behavior |
|---|---|
| GET | Read authorized data; no collection, delivery, or other business mutation |
| POST | Create a resource or request an explicit action |
| PATCH | Modify allowlisted fields with defined omission/null semantics |
| DELETE | Remove a resource or initiate its documented deletion lifecycle |

Do not put passwords, OTPs, session credentials, destination-link secrets, or raw retailer URLs in query strings. Read-only search and filter fields may use bounded query parameters. List routes must never accept arbitrary SQL expressions, column names, or database operators.

Document 26 must specify trailing-slash handling, path casing, unknown query-field policy, and content negotiation. HTTP status semantics follow RFC 9110; application-specific outcomes remain project decisions. [S02]

## 4. Authentication transports and principal

The baseline uses database-backed opaque credentials, as selected in document 03. Do not copy Saar's JWT or token lifetimes into this project.

| Consumer | Transport boundary |
|---|---|
| Browser | Server-managed Secure, HttpOnly session cookies; application JavaScript does not store bearer credentials |
| Native | Bearer credential transport with sensitive persistent credentials in OS secure storage; no embedded server secret |
| Worker | Internal service context and restricted database/network access; no user-facing login token |

The server creates a trusted principal from valid credential state. Private routes derive the owner from that principal; a request body cannot assign `userId` or transfer ownership implicitly.

Reject ambiguous cookie-plus-bearer requests according to the exact authentication contract. Renewal, revocation, replay detection, transport-specific credential issuance, password recovery, email verification, reauthentication, and token rotation belong in document 19 and are mirrored precisely in document 26. Concurrent native renewal must have a documented client coordination policy and server race behavior.

Cookie-authenticated unsafe requests need the selected CSRF defense and origin validation. Pre-authentication browser actions also need the applicable protection. Native bearer requests use their explicitly defined transport policy. CORS is an origin access policy, not authentication or CSRF protection.

Email verification depends on a validated zero-cost delivery route. Capabilities must describe an unavailable auth route honestly; the API must not claim that an OTP was delivered when no functioning transport exists. Google, phone, SMS, and WhatsApp authentication are outside the assumed baseline.

## 5. Ownership and resource visibility

Every private lookup, nested route, aggregate, cursor, asynchronous status read, and mutation enforces ownership. Validating the UUID format alone is insufficient.

For private IDs, return the same not-found result for an absent resource and a resource owned by another user. Use forbidden responses for a visible operation that the authenticated user cannot perform, without disclosing someone else's data. A nested listing ID must belong to the specified owned catalog item.

Shared store listings and observations are internal reusable records. Clients read them through their own tracked associations. The API exposes no unrestricted global listing history, follower counts, other users' catalogs, or destination identifiers.

Do not serialize database records directly. Response mappers allowlist fields and redact secrets, provider details, internal lease data, and infrastructure diagnostics. A user can see actionable collection or delivery failures without seeing raw HTML, internal IP addresses, credentials, or another user's identifiers.

## 6. Resource model and proposed route families

Paths below are relative to `/api/v1`. They describe responsibilities to freeze in document 26, not a complete executable endpoint list.

| Family | Proposed resources/actions | Key boundary |
|---|---|---|
| Authentication | `/auth/*` | Signup, verification, login, renewal, logout, recovery, browser protection bootstrap |
| Current account | `/me`, `/me/preferences`, `/me/sessions` | Safe account data, timezone/preferences, own session management |
| Categories | `/categories`, `/categories/{categoryId}` | Private organization; category removal makes items uncategorized |
| Catalog | `/catalog-items`, `/catalog-items/{itemId}` | Product identity, attributes, lifecycle, category |
| Tracked links | `/catalog-items/{itemId}/listings`, `/tracked-listings/{listingId}` | Private link, match decision, pause state, requested interval |
| Collection requests | `/tracked-listings/{listingId}/check-requests` | Optional authorized manual request; release scope and capacity gated |
| Request status | `/check-requests/{requestId}` | Own demand status, not direct access to shared queue jobs |
| Comparison | `/catalog-items/{itemId}/comparison` | Eligible prices and excluded listings with reasons |
| History | `/catalog-items/{itemId}/history`, `/tracked-listings/{listingId}/history` | Bounded attributable series and coverage |
| Buying signal | `/catalog-items/{itemId}/buying-signal` | Documented baseline and evidence or insufficient-data outcome |
| Rules | `/alert-rules`, `/alert-rules/{ruleId}` | Own rule scope, threshold, lifecycle, preferences |
| Destinations | `/notification-destinations/*` | Verified own channels, linkage, disconnect, optional test |
| Activity | `/alert-events`, `/alert-events/{eventId}` | Own alert decisions and delivery outcomes |
| Capabilities | `/capabilities`, `/stores` | Validated store/channel options and actionable availability |
| Account deletion | `/me/deletion-requests` | Reauthenticated deletion initiation and own lifecycle status |

An independent bookmark object is unnecessary: the private catalog is the saved shopping list. Do not introduce automatic equivalent-product discovery, checkout, payment, bulk imports, or public sharing merely because a route family could support them.

Public liveness/readiness probes use deployment-defined paths and minimal payloads. Operational summaries, queue administration, database tools, and adapter diagnostics are restricted and excluded from ordinary client capabilities. Telegram long polling is worker infrastructure; no public webhook endpoint is required by the baseline.

## 7. Request validation and domain validation

Use shared Zod DTOs with the compatible Fastify validator/serializer integration selected in document 03. Validate path, query, relevant headers, and body. Document 26 defines normalization and whether unknown fields are rejected or stripped; security-sensitive mutation inputs should reject unexpected fields.

Keep inexpensive shape validation separate from database and domain checks. Schema definitions are trusted code, never supplied by users. Fastify documents schema-based validation/serialization and recommends performing asynchronous checks after initial validation rather than database access during initial schema validation. [S01]

| Validation layer | Examples |
|---|---|
| Shape | UUID syntax, decimal money strings, timestamp syntax, bounded strings/arrays |
| Authorization | Item/category/rule/destination belongs to current owner |
| Domain | Variant match, currency compatibility, allowed interval, rule scope |
| Lifecycle | Account active, destination verified, integration usable, revision current |
| Persistence | Composite ownership keys, unique identities, atomic challenge consumption |

Reject mass assignment. Clients cannot set observed prices, adapter versions, delivery outcomes, owner IDs, or computed buying signals.

An external product URL is untrusted input. Saving or recognizing a URL does not authorize arbitrary network access. Adapter workers validate schemes, store hosts, DNS addresses, redirects, and network destinations under documents 12 and 20. Sanitization removes unwanted tracking/secrets while preserving parameters essential to variant identity. External images also require a defined privacy and URL policy; do not accidentally build an unrestricted image proxy.

## 8. Wire representations

| Value | Proposed convention |
|---|---|
| Domain ID | Opaque UUID string |
| Timestamp | ISO 8601 UTC string with explicit `Z` |
| Timezone preference | Separate validated IANA zone name |
| Money | Decimal integer string in minor units, plus explicit currency |
| Unknown fact | `null` with the applicable semantic reason |
| Revision | Explicit concurrency value with representation frozen in document 26 |
| Enum | Stable machine value, separately translated/displayed by clients |

Use decimal strings for money to avoid losing PostgreSQL bigint precision in JavaScript JSON. Document 25 defines bounds and units; document 26 freezes exact shape. Never use zero for an unknown price or unknown delivery charge. Omitted PATCH fields mean unchanged; explicit null means clear only where the contract permits it.

The following is illustrative, not an endpoint response contract:

```json
{
  "amountMinor": "249900",
  "currency": "INR",
  "observedAt": "2026-10-01T08:00:00Z",
  "deliveryChargeMinor": null
}
```

It represents a known amount with an unknown delivery charge. It is not evidence of a real retailer price.

## 9. Success, errors, and status codes

Use a consistent application envelope, proposed as follows:

```json
{
  "data": {},
  "meta": { "requestId": "opaque-correlation-id" }
}
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Review the submitted fields.",
    "details": [{ "path": "name", "code": "REQUIRED" }]
  },
  "meta": { "requestId": "opaque-correlation-id" }
}
```

Document 26 freezes the envelope, optional fields, localization policy, and complete error catalog. Clients branch on codes and typed details, not English text. Details must never echo passwords, tokens, raw unsafe URLs, or OTPs. A successful response can contain an unsupported listing or failed historical attempt as domain data; that is distinct from failure to process the API request.

| HTTP status | Proposed use |
|---|---|
| 200 | Completed read/update/action with response data |
| 201 | Resource created; include its authorized location where appropriate |
| 202 | Durable asynchronous request accepted, completion pending |
| 204 | Explicit bodyless success only; clients must not attempt JSON parsing |
| 400 | Malformed input or failed request schema |
| 401 | Missing, expired, revoked, or invalid authentication |
| 403 | Visible operation disallowed, CSRF failure, or required verification/reauthentication |
| 404 | Route/resource unavailable, including concealed private ownership mismatch |
| 409 | Domain conflict, duplicate action conflict, or stale domain revision |
| 412 | Failed HTTP precondition if the final contract adopts conditional headers |
| 413 / 415 | Body too large / unsupported media type |
| 422 | Well-formed request violates a defined semantic rule |
| 429 | Request/admission rate limit; communicate retry policy |
| 500 / 503 | Unexpected server failure / temporary service inability |

Do not mix domain revision conflicts with HTTP precondition failures unpredictably. The baseline preference is an explicit expected revision and 409; document 26 must freeze one consistent approach. Responses must not duplicate an HTTP status inside a body unless the final contract requires it.

## 10. Lists, filters, history, and bounded work

Prefer cursor pagination for histories and activity feeds, using a stable sort plus unique tie-breaker. Cursor contents are opaque to clients and validated against owner, query scope, and sort. A cursor never grants authorization. Default and maximum limits belong in document 26.

Catalog lists may use the same cursor convention. Do not promise exact total counts without an explicit bounded query and performance decision. Allowlist search fields, filters, and sort orders; define case handling and normalized search behavior.

History requests must bound time range, selected series, point count, and aggregation resolution. Return requested/effective periods, observation coverage, aggregation version, and gaps or exclusions as applicable. Raw pagination and aggregated chart sampling are different products and must have separate contracts. Never silently truncate a chart or label an aggregated bucket as a raw observation.

Mutations invalidating feed order can cause duplicates or gaps across ordinary cursor pages; document 26 must state whether a snapshot or watermark is used. Clients deduplicate by stable IDs where the contract permits. Expired or query-incompatible cursors return a typed error rather than restarting silently.

## 11. Price correctness in read models

Comparison, history summaries, and buying signals are backend read models. Web and mobile render their results rather than implementing competing ranking formulas.

Responses must carry the information needed to explain:

- Listing and variant identity, match eligibility, and source/context.
- Currency, price basis, known/unknown charges, and conditional offers.
- Availability, actual observation time, latest attempt outcome, and freshness.
- Eligible entries, excluded entries and reasons, and no-comparable-price state.
- Historical period, coverage, statistic/calculation version, and insufficient evidence.

Keep collection outcome, availability, freshness, match status, and tracking lifecycle separate. A single ambiguous `status` must not hide these independent facts. Late worker completion cannot make older data appear current. A failed check does not refresh the previous price's timestamp.

Cross-store comparisons require equivalent variants and compatible contexts. The API cannot guarantee a user's personal checkout price or forecast the absolute best future buying time. Document 17 defines reproducible calculations, including weighting; sampling frequency must not accidentally change the meaning of “usual.”

## 12. Mutations, revisions, and idempotency

Mutable catalog items, links, rules, preferences, and destinations need a concurrency policy. Accept an expected revision where required, enforce it atomically, and return the updated revision. On conflict, clients refetch and let the user resolve the edit; they must not silently overwrite newer state.

For retry-sensitive creation/actions, document 26 specifies whether an `Idempotency-Key` is required. Persist its scope, canonical validated-request fingerprint, outcome/resource reference, and expiry according to document 05. Scope includes the owner and operation; another user's key cannot expose a response.

| Repeated request | Required behavior |
|---|---|
| Same key and equivalent validated input | Return the documented existing result without repeating business effects |
| Same key with different input | Typed conflict |
| Concurrent equivalent requests | One atomic admission and a documented replay/in-progress outcome |
| Key after retention expiry | New request possible; durable business invariants still prevent unsafe duplication |

Exact byte-for-byte replay is not automatically appropriate for secret-bearing responses. Authentication/link-code issuance needs its own secure replay policy. Replays recheck account and resource access and must not return credentials after revocation or destination secrets after disconnect.

Mutation, outbox intent, and relevant idempotency outcome commit together. A response lost after commit must be recoverable by the documented retry/status route. Client cancellation does not undo a committed transaction.

## 13. Asynchronous requests and scheduling

A saved link can remain unresolved or unsupported. Saving it means it is in the catalog, not that automated tracking is enabled. Resolution work and the resulting status follow the adapter policy.

If manual check requests are included in the approved release, they use the same adapter admission, shared-target deduplication, backoff, and quota policy as scheduled work. They never bypass store blocking or create arbitrary fetches. Requested intervals and actual observations remain separate.

A 202 response must reference a durable authorized demand/status record and describe what was accepted. That record can attach to shared existing work, be rejected by admission rules, or complete without producing an eligible price. Do not expose a queue-job ID as the sole status record.

Document 26 defines the demand lifecycle, poll interval hints, terminal outcomes, expiry, and what happens when the listing is removed. Document 15 defines work claims and retry policy. No request promises collection at an exact minute.

Use bounded client polling for active pending operations and freshness views initially. Polling retrieves status only; it does not collect prices. WebSockets, server-sent events, and background native polling are not required for external alerts. Telegram delivery remains backend-driven.

## 14. Alerts and notification destinations

Rule requests identify an owned item, selected or all eligible associations, rule condition, and owned verified destinations. The server checks currency, matching scope, historical readiness, and supported channel capabilities. Rule versions preserve the meaning of earlier alert events.

Destination linking uses a short-lived, purpose-bound single-use challenge and verified provider interaction. The client never submits an arbitrary Telegram chat ID as sufficient proof of ownership. Link challenges and disconnect behavior belong in document 18; raw bot credentials never reach clients.

An optional test-notification action is explicit, rate-limited, destination-scoped, and queued. It must not run during page loading, automated contract tests, or ordinary preference reads.

Activity reads distinguish qualification, queued delivery, deferred quiet hours, provider acceptance, failure, uncertainty, cancellation, and expiry according to the exact enums. Provider acceptance is not proof that a human read the message. The API does not promise exactly-once delivery.

Pause, archive, disable, or disconnect blocks unsent work according to the dispatch authorization boundary in document 05. A request already authorized for external submission may still complete. Restoring an item does not silently re-enable alerts.

## 15. Security, quotas, caching, and operations

Define body limits, field lengths, page/range bounds, request deadlines, concurrent-work limits, and per-operation rates in the owning specifications. Combine principal and network-based abuse controls appropriately; auth endpoints need protections before a user principal exists. Proxy trust must be explicitly configured so client-supplied forwarding headers cannot defeat rate limits.

Authenticated account/catalog/history/activity responses default to `Cache-Control: no-store` for browser/intermediary HTTP caching. TanStack Query may maintain authorized in-memory state, which must be cleared on logout/account change. Persisted mobile/offline caches require a separate privacy and ownership design in document 07/24. Service workers must not indiscriminately cache private API traffic.

Capability/store metadata may use a deliberate cache policy. Clients still handle a capability becoming unavailable between display and submission; the server always enforces current policy. ETags and 304 responses are optional future contract choices, not implicit behavior in the initial envelope.

Logs contain bounded correlation IDs, route templates, timing, safe outcome codes, and authorized internal task references. Redact cookies, authorization headers, OTPs, destination values, raw query/body secrets, and sensitive URLs. Correlation headers are length/character validated or regenerated; never trust them as identities.

Readiness reports only deployment-relevant readiness. A blocked optional store need not take the whole API offline; a required database failure is materially different. Detailed health, metrics, and docs exposure are restricted under documents 29–30. Do not publish reset, migration, arbitrary SQL, or unrestricted fetch endpoints.

## 16. Contract generation and client compatibility

Maintain schemas in `packages/contracts/`, request methods in `packages/api-client/`, routes in `apps/api/`, and business logic in `packages/server/`, following document 04. Do not export database schemas as client DTOs.

Generate a reviewed OpenAPI description from the actual compatible route/schema tooling. Select and pin the OpenAPI version supported by the chosen conversion pipeline; OpenAPI 3.1.1 is a candidate reference, not a claim that the current implementation supports it. Verify conversions for nullable fields, decimal strings, unions, refinements, errors, and both auth transports. [S03]

Generated output documents the API; it must not disagree with document 26 or the runtime validators. Stable operation IDs support typed tooling. Security schemes and public/private operations are explicitly described. Examples use synthetic users and prices.

Mobile releases can remain installed after a backend update. Preserve compatible v1 behavior; use expand-and-contract changes and a documented supported-client window. Removing fields, changing money units, tightening accepted input, or adding enum values that clients handle exhaustively can break consumers. Compatibility review must assess actual client behavior, not only JSON syntax.

Introduce a new major API version for incompatible changes that cannot be safely staged. Document retirement conditions and client messaging before retiring a version. No arbitrary support period or minimum app version is invented here.

## 17. Verification and handoff to document 26

| Area | Required evidence |
|---|---|
| Ownership | Cross-user resource, nested ID, cursor, aggregate, and async status attempts fail safely |
| Transport | Cookie/native auth, CSRF, ambiguous credentials, renewal/revocation, and logout behavior |
| Serialization | Large money values, nulls, UTC timestamps, secret exclusion, and typed errors |
| Concurrency | Stale edits, simultaneous admission, idempotency conflicts, and lost-response recovery |
| Background work | Durable acceptance without inline fetch/send; rejection, failure, and expiry observable |
| Price meaning | Failed checks preserve old freshness; exclusions and insufficient history are honest |
| Delivery | Pause/disconnect races and provider uncertainty follow documented boundaries |
| Bounds | Malformed bodies, oversized requests, invalid cursors, history limits, and abuse limits |
| Compatibility | Shared web/native contracts, OpenAPI parity, and supported older-client behavior |

Use Fastify's testable application factory and real PostgreSQL integration tests where transactions/constraints matter. External transports are fakes for normal automated tests; live validation is separate and explicitly authorized. Contract tests must not send real messages or fetch blocked stores.

Document 26 must provide, for every approved endpoint: operation ID, method/path, auth/CSRF policy, ownership rules, inputs, normalization, bounds, exact DTOs, all statuses/errors, revision/idempotency policy, background effects, privacy/cache policy, examples, and requirement references. Documents 13–20 must settle domain/auth decisions before those contracts are called implementation-ready.

Open decisions include viable auth email delivery (Q-002), scheduling/admission bounds (Q-003/Q-005), price/history formulas (Q-006), rule/destination delivery policy (Q-007), retention (Q-008), and performance/conflict/recovery targets (Q-009). Carry them into the decision/blocker records when those implementation documents are authored; do not invent literal values.

Map endpoint contracts and verification to document 02 and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). This document's completion does not mark implementation phases complete.

## 18. Technical references

Official references checked on 2026-10-01:

- **S01:** [Fastify validation and serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) — validation lifecycle and trusted schemas. Consult the version compatible with the pinned Fastify release during implementation.
- **S02:** [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) — HTTP method, status, and conditional-request semantics.
- **S03:** [OpenAPI Specification 3.1.1](https://spec.openapis.org/oas/v3.1.1.html) — machine-readable API description structure.

Resource names, envelopes, ownership policy, async workflow, and client compatibility choices above are proposed project design decisions. These references do not demonstrate an implemented or validated price-tracking service.
