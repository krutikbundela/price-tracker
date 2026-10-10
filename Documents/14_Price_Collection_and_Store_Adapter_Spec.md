# 14 — Price Collection and Store Adapter Specification

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date / technical reference check | 2026-10-01 |
| Status | Proposed implementation specification; no live adapter validated |
| Applies to | Store registry, resolution, HTTP transport, optional renderer, extraction, collection finalization |
| Intended location | `Documents/14_Price_Collection_and_Store_Adapter_Spec.md` |
| Budget | Existing server/domain; no required paid collection service |

## 1. Purpose, scope, and authority

Collect attributable product and price facts from individually permitted sources, using one bounded backend pipeline. Separate source-specific extraction from ownership, scheduling, monetary interpretation, historical calculations, and personal alerts.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [project structure](04_Project_Structure.md), [system architecture](09_System_Architecture_and_Data_Flow.md), [store policy](12_Store_Integration_and_Data_Access_Policy.md), and [catalog/matching rules](13_Product_Catalog_and_Variant_Matching.md).

This document owns internal adapter behavior, source manifests, safe acquisition boundaries, metadata/extraction outcomes, fixture evidence, and integration validation. Document 15 owns durable admission, cadence, leases, retries and scheduling controls. Document 16 owns exact price normalization, availability/freshness and quality rules. Documents 17–18 own calculations and alert effects; documents 20/25/26/29/30 own security, persistence, public contracts, deployment and operations.

A successful HTTP response or parser test does not establish permitted access, correct identity, eligible price, or supported store status. Candidate names remain disabled until their relevant gates pass. This specification creates no application code and performs no retailer access.

## 2. Responsibility boundaries and module placement

| Component | Responsibility | Boundary |
|---|---|---|
| Adapter registry | Locate versioned code and reviewed manifest; report capabilities | Cannot grant provider rights or silently enable a store |
| Listing service | Owner-scoped attachment and durable resolution intent | No inline retailer network call |
| Resolution consumer | Resolve source identity/metadata and finalize current binding | Cannot overwrite changed owner intent |
| Collection coordinator/consumer | Admit/claim work, acquire facts, finalize run | Durable control belongs in document 15 |
| Store adapter/parser | Recognize supported locator and extract source-specific facts | No SQL, timers, alerts, personal thresholds or arbitrary fetch |
| Safe HTTP client | Destination, credential, request, byte and deadline enforcement | Only allowed route-scoped requests |
| Optional renderer port | Constrained isolated rendering with protected egress | No arbitrary scripts or retail profiles from clients |
| Normalization/matching services | Validate price meaning and intended equivalence | Shared server rules, not adapter guesses |
| Repository/outbox | Atomic outcome/evidence/work-intent persistence | Network calls outside transactions |

Use the planned paths in document 04:

- `packages/server/src/collection/adapter.ts` and `adapter-registry.ts` for internal contracts/lookup.
- `packages/server/src/collection/collection.service.ts` and `normalization.ts` for shared orchestration/validation.
- `packages/server/src/collection/stores/<validated-store-key>/` for adapter/parser and adjacent tests.
- `packages/server/src/integrations/http/` for safe transport and destination policy.
- `packages/server/src/integrations/browser/` for renderer port/protocol; conditional `apps/browser-worker/` hosts it.
- `packages/server/src/jobs/` and `apps/worker/` for minimal work payloads, consumers and runtime composition.
- `packages/test-support/fixtures/stores/` for permitted sanitized or explicitly synthetic fixtures.

Adapters use injected transport/clock/logger dependencies. Construction/import does not start collection, a browser, or an external request. The API runtime does not initialize the production renderer. Client packages cannot import server adapters or credentials.

## 3. Registry and per-route manifest

Code availability, permission, validation, and operational enablement are separate. Load manifests through validated server configuration; malformed or incomplete enabled configuration prevents that integration from becoming ready.

| Manifest group | Required content |
|---|---|
| Identity/version | Store, marketplace, route, adapter/contract/parser/URL-rule versions |
| Policy | Current evidence record and policy revision; capability outcomes from document 12; expiry/review requirements |
| Recognition | Exact approved input hosts, paths, identifier grammar, significant/irrelevant parameters, short-link policy |
| Acquisition | Explicit API/feed/page endpoints, methods, destination policies, content types and response schemas |
| Credentials/context | Approved account secret reference, scope, region/currency, public context serialization and sharing conditions |
| Extraction | Supported profiles/attributes, selected-variant evidence, seller/offer semantics, price/availability paths and conflict rules |
| Identity freshness | Revalidation triggers, maximum evidence age, fields checked on each collection response |
| Limits | Supported intervals, provider/account quotas, concurrency, complete request/time/byte budgets |
| Rendering | Disabled or individually permitted protocol/resource/egress policy and measured capacity |
| Data use | Cache/retention, attribution, web/native/history/comparison/alert/evidence restrictions |
| Validation | Fixture set, predeclared live procedure, actual results, known coverage and enablement decision |
| Operations | Current disable/suspend/backoff controls, error mapping, metrics and recovery reference |

The registry validates internal compatibility and supplies a safe public capability projection through document 26. It does not expose credential references, private evidence correspondence, raw selectors, or follower identities.

An environment API key alone cannot enable an adapter. Missing required quota, permission, identity-age, destination, or validation configuration leaves it disabled. Every source request reloads/checks current applicable policy and controls; a manifest snapshot in an old job is insufficient authority.

Operator policy/enablement changes need an authoritative durable control revision shared by all worker replicas. Finalization and those lifecycle changes use compatible locking/conditional-write rules under documents 15/25; a process-local flag or a check followed by an unguarded commit cannot enforce suspension. Requests already transmitted may complete, but stale control revisions cannot authorize their publication.

## 4. Internal adapter contract

Use this method boundary for the server-only contract. Supporting types below are domain requirements; implementation must define runtime schemas and exact TypeScript representations together, without exporting this interface as a public API DTO.

```typescript
interface StoreAdapter {
  readonly storeKey: string;
  readonly routeKey: string;
  readonly adapterVersion: string;
  readonly contractVersion: string;

  recognize(input: URL): RecognitionResult;
  resolve(
    request: ResolutionRequest,
    execution: AdapterExecution,
  ): Promise<ResolutionResult>;
  collect(
    request: CollectionRequest,
    execution: AdapterExecution,
  ): Promise<CollectionResult>;
}
```

| Type | Required semantics |
|---|---|
| `RecognitionResult` | Pure recognized/not-recognized/invalid result, safe normalized locator, identity hints and URL-rule version; hints are not proof |
| `ResolutionRequest` | Validated locator, supported public context, expected source hints and resolution identity; no owner product secrets |
| `CollectionRequest` | Established target identity/context snapshots and revisions; no caller-selected arbitrary URL/method |
| `AdapterExecution` | Correlation/attempt identity, policy reference, deadline/cancellation, budgeted HTTP port, optional permitted renderer, injectable clock and redacted logger |
| `ResolutionResult` | Attributable resolved metadata/identity or typed failure/ambiguity; not a price observation commit |
| `CollectionResult` | Structured source facts or typed non-fact outcome; never an already-ranked price or alert |

The safe port constructs credential-bearing requests from approved server route configuration. Adapters cannot accept client-supplied headers, cookies, proxies, scripts or arbitrary secret references. Network-capable provider SDKs require integration with the same controls; hidden retries/redirects/egress are prohibited.

Expected source outcomes use discriminated results. Unexpected exceptions are caught at the consumer boundary, redacted and recorded as internal failures. A rejected promise must not lose the attempt record or leak raw responses. Parser functions operate on bounded already-acquired input and return deterministic facts/errors without network access.

## 5. Resolution and collection are separate operations

**Resolution:** validate an attached locator, acquire permitted metadata, establish selected listing/context identity, and propose matching attributes. It can return known title/attributes with missing fields explicitly unknown. Matching follows document 13.

Resolution finalization checks current owner/account/item/association lifecycle, binding and item identity revisions, source policy and source identity. A changed or detached association cannot be rebound by late work. Equivalent identity creation uses database constraints and collision-safe normalized fields.

When identity evidence needs refreshing, admit permitted metadata revalidation through the same durable resolution/admission boundary. Do not create a second recurring fetch loop or deadlock readiness by requiring a fresh match before the metadata operation needed to establish that match. This bounded operation is distinct from owner-specific recurring price demand.

**Collection:** acquire facts for an already established target/context, verify the response belongs to that identity, and submit a candidate to shared normalization. Private demand must be eligible under documents 13/15; a supported bookmark does not automatically create a recurring schedule.

Baseline resolution does not create price history from an incidental amount on a metadata response. A later optimization combining resolution and collection requires one explicit logical collection run, the same validation/provenance/finalization gates, and synchronized specifications. No hidden second pipeline may publish prices.

Recognition performs no network/DNS lookup. Approved short-link resolution is worker work, with its own bounded request chain. Automatic search/discovery of alternative store listings is outside baseline.

## 6. Source identity and extraction evidence

Every approved adapter specifies how source product, selected variant, seller/offer scope, package attributes and context are established. Source identity cannot be inferred from a generic page title or recommended-product card.

| Concern | Required rule |
|---|---|
| Family page with choices | Establish selected variant; family identifier alone does not prove size/flavor selection |
| Redirected product | Reestablish destination identity under approved rules; never assume equivalent product |
| Seller/default offer | Pin material seller or explicitly identify supported changing/default-offer semantics |
| Embedded data | Select exact matching product/offer node; conflicting nodes require review/failure |
| DOM fallback | Use documented selector scope and cross-check identity; not the first currency string |
| Missing required attributes | Return unknown/ambiguity and exclude qualified matching; do not copy intended values into source evidence |
| Reused identifier/source drift | Quarantine current result and invalidate affected identity decisions; preserve old observations |
| Source cache/version | Preserve known source quote/update/cache evidence; receipt is not necessarily a fresh quote |

Each route defines a versioned precedence rule for its documented response schema, structured data, selected variant state and DOM fields. There is no global rule that structured data always wins. Conflicting critical evidence is not resolved by taking the lowest amount.

If collection relies on cached identity metadata, the route's maximum identity-evidence age and per-response identity checks must be satisfied. Expired identity evidence prevents eligible price publication until permitted revalidation succeeds. A failed request or unchanged URL does not renew that evidence.

Source drift handling affects every dependent owner. Persist invalidation/control and durable bounded reevaluation intent; current read/evaluation gates immediately reject obsolete revisions without waiting for fan-out jobs. Document 15/25 freezes propagation/ordering; documents 16/17 own corrections and historical segments.

## 7. Source fact envelope and time meaning

Collection output contains only bounded attributable facts. The internal envelope must include:

| Group | Required fields/concepts |
|---|---|
| Provenance | Store/marketplace/route, adapter/parser/policy versions, safe evidence reference |
| Identity | Observed retailer/variant/seller identifiers, expected target/context revisions, attributed matching attributes |
| Time | Acquisition start/finish and backend receipt; source quote/update time and cache evidence when established |
| Availability | Explicit source stock/availability fact or unknown; not inferred from request success |
| Amounts | Exact source amount representation, established currency, role/basis and unknown reason where absent |
| Components | Separately attributable fees, unconditional adjustments, conditional offers and applicable constraints |
| Metadata | Source title and permitted image/outbound-link references; unknown fields remain unknown |
| Quality | Ambiguities, evidence conflicts, identity assurance and schema/extraction results |

Record source lexical numeric values or exact integer representations without an intermediate imprecise monetary calculation. If a JSON library has already lost numeric precision, the adapter cannot reconstruct truth from rounding. Currency must be established by the route/context evidence; it is not guessed from a currency-like symbol alone.

MRP/reference price, listing price, shipping, and eligibility-dependent offers remain separate. Do not report a conditional bank/coupon amount as the unconditional listed amount. Shared normalization determines canonical minor units, valid zero-price handling if any, fee totals, availability and eligibility under document 16.

Backend observation time is assigned by the trusted normalization/finalization pipeline according to document 16. Adapters cannot supply arbitrary wall-clock timestamps as authoritative. Source time retains its meaning separately; response `Date`, commit time and client refetch time do not prove quote freshness.

The envelope is not an unrestricted raw-response JSON dump. Documents 25/26 freeze persisted facts and safe public projections; raw material is governed by section 17.

## 8. Typed non-fact outcomes

| Outcome family | Meaning | Orchestration consequence |
|---|---|---|
| Unsupported/disabled route | No permitted available operation | No acquisition; visible capability reason |
| Invalid/unsafe destination | Policy or transport rejected input/hop | Terminal for that input; no bypass |
| Access denied/challenge | Authentication wall, explicit block or CAPTCHA | Suspend/review affected scope; no evasion |
| Credential/entitlement failure | Approved credential missing/revoked or access lost | Disable affected access and operator repair |
| Rate limited/quota exhausted | Provider/account cannot admit now | Bounded deferral/backoff through document 15 |
| Transient network/source failure | Timeout, reset, DNS/TLS failure, retryable server response | Typed attempt failure; retries only through orchestration policy |
| Not found/removed | Confirmed intended source listing unavailable | Record source outcome; no substitute product |
| Invalid response | Wrong type, size/shape bound, malformed data | No eligible observation; diagnostic/review |
| Ambiguous extraction | Required price/identity meaning not established | Preserve unknowns; no fabricated price |
| Identity conflict | Response variant/context differs from expected | Quarantine and invalidate as applicable |
| Cancelled/superseded | Deadline/control/claim/revision no longer valid | No authoritative stale finalization |
| Internal error | Unexpected parser/adapter/program failure | Redacted diagnostic, bounded failure handling |

Provider status and sanitized retry guidance can accompany an outcome. They are evidence, not a direct instruction to sleep, enqueue or change global policy. Document 15 defines actual terminal/retry limits and delay calculations. Unsupported intervals fail validation instead of silently becoming a timing promise.

Availability-only facts are different from failures: an attributable out-of-stock response may become a valid observation with unknown amount. A 404 page, timeout or missing price selector does not automatically mean out of stock. Metadata success alone is not successful price observation.

HTTP 200 can contain a challenge/error. HTTP 304 or a transport-cache hit does not automatically create a new price observation or reset freshness. Conditional revalidation requires separately specified evidence semantics in document 16; it is disabled as a freshness shortcut in this baseline.

## 9. Safe URL and HTTP transport contract

All retailer, robots, image/provenance and renderer-origin acquisition goes through reviewed destination policies. Distinguish user-facing input hosts from actual API hosts and permitted asset hosts. An approved API hostname does not authorize every method/path on that hostname.

The transport must:

1. Parse/normalize URLs consistently; allow approved HTTPS/ports/methods/path patterns only. Reject user-info, IP literals, malformed/obfuscated internal destinations and unapproved schemes.
2. Resolve through the controlled resolver; inspect IPv4/IPv6 and mapped forms. Reject unsafe/internal/loopback/link-local/metadata and other forbidden address ranges defined in document 20.
3. Bind the actual connection to validated address selection while preserving original host/SNI/TLS certificate verification. Avoid a second uncontrolled DNS resolution between check and connect.
4. Reject unsafe answers/selection and revalidate new connections. Connection reuse is limited to the approved origin/policy lifetime; no uncontrolled origin coalescing.
5. Handle redirects explicitly, validate each hop before connection, retain identity-significant parameters and never forward secrets to another origin.
6. Enforce deadline, header/body/byte/request limits during streaming/decompression; `Content-Length` alone is insufficient.
7. Validate allowed response type before parsing, sanitize diagnostic URLs/headers, and close/cancel streams on every terminal path.

OWASP documents destination allowlisting and DNS/address/redirect concerns. [S02] The connection-binding design above is the project's implementation requirement; reading that guidance is not proof the transport satisfies it.

Use the selected bounded Node transport with a pinned, verified connection-control implementation. No claim is made that an ordinary `fetch()` URL check provides these protections. Provider SDKs, Cheerio loaders or plugins cannot create a parallel uncontrolled client. Cheerio provides both already-loaded markup/byte loaders and a network-loading method. [S03] This project parses bounded acquired data and does not use its network loader as a shortcut around safe transport.

## 10. Initial resource ceilings and route-specific limits

These are proposed project ceilings for implementation/measurement, not provider quotas or demonstrated retailer compatibility. A route can configure stricter limits. Raising a ceiling requires measured justification, security/capacity review and synchronized configuration/specification; never raise it automatically after failure.

| Resource | Initial project ceiling |
|---|---|
| Direct HTTP resolve/collect acquisition deadline | 30 seconds total, including DNS, permitted dependencies and redirects |
| Connection establishment | 5 seconds within the total deadline |
| Response-header wait / body idle gap | 10 seconds / 5 seconds, each bounded by total deadline |
| Ordinary redirect chain | 3 redirects, each explicitly validated |
| Robots redirect chain | 5 redirects, each explicitly validated |
| Direct-operation outbound requests | 8 total, including robots/cache refresh and redirect hops; route may need fewer |
| Per-response compressed / decoded body | 2 MiB / 8 MiB; apply both when content encoding is used |
| Aggregate decoded bytes per direct operation | 16 MiB |
| Robots decoded parseable body | At least 500 KiB supported; project body ceiling 1 MiB |
| HTML/parser execution | Bounded input plus 2-second isolated parsing task deadline; terminate/recycle on overrun |

Per-source request/account quotas, concurrency, supported intervals, payload schemas/cardinality/text bounds, evidence age and retention are **required route configuration**, presently unvalidated. Numeric values cannot be inferred from these ceilings. Provider constraints win when stricter; quota admission includes every request rather than counting only successful collection runs.

Use a bounded parser worker/task isolation mechanism for hard CPU cancellation; a timer around a synchronous parser on the same event loop does not preempt it. Bound parser queue/memory in the runtime capacity assessment. No source gets enabled if mandatory resource enforcement is unavailable.

External requests consume the logical attempt's shared budget. No adapter recursion, automatic dependency prefetch, hidden retries or feed pagination may escape it. A route requiring more resources is blocked until explicitly reviewed. Document 15 defines effective deadlines versus claims/lease renewal and admitted concurrency.

## 11. Robots evaluation for otherwise permitted page routes

RFC 9309 distinguishes successful retrieval, unavailable responses, unreachable/network/server errors, parseable rules and caching; it also distinguishes robots rules from authorization. It recommends following at least five redirects and supports parsing limits of at least 500 KiB. [S01]

Apply a tested parser against RFC path/group/encoding examples. Review robots at the initial authority and evaluate each applicable page destination before fetching it. Cache by origin and crawler identity, not owner, within permitted retention.

| Retrieval situation | Project behavior |
|---|---|
| Successful text | Apply parseable applicable rules; malformed material that prevents a dependable decision blocks the page route |
| Genuine 404/410 absence | No robots rule established; continue only if separate access/use permission permits the route |
| 401/403/challenge or 429 | Treat as access/rate control; do not interpret as permission to crawl |
| Network failure/5xx | No new page access until a successful refresh; no permissive fallback |
| Unsafe/excess redirect or body bound | Block route and record reason |
| Rule disallows intended path | Do not fetch that path; expose unsupported/blocked scope |

Project caching is at most 24 hours, shorter where source cache guidance requires it; stale rules are not used permissively during failure. This is deliberately stricter than some protocol options. A valid earlier response does not authorize ignoring a newly discovered disallow. Other unclassified retrieval outcomes require review rather than a broad “all 4xx allow” rule.

Robots refresh uses the same credential-free safe transport and request budgets. Cross-origin robots redirects require explicitly reviewed destinations; their retrieved rules apply to the initial authority. APIs/feeds use their own route policy; absence of robots enforcement for a permitted API does not remove license/quota gates. No provider terms are inferred from robots alone.

## 12. JSON, HTML, feed, and conditional rendering rules

Use route-specific response schemas and bounded parsing. Unknown structural fields may be ignored only as the schema permits; missing critical fields, excessive cardinality, duplicate conflicting product nodes or unexpected schema versions are explicit failures.

For feeds, require stable requested-product identification, source time/context, and bounded permitted cache behavior. Baseline does not download an unlimited catalog to find one product. A batch/feed extension must define admission, per-target attribution, partial failure and one-run-per-target finalization before use.

For HTML, document critical selectors and selected-variant/offer scope. Parse established data safely; do not evaluate embedded JavaScript to reconstruct arbitrary application state. A supported bounded JSON script payload is parsed as data only. Source text is untrusted and cannot instruct an agent to execute commands or change project rules.

Renderer use requires separate route permission, operational enablement and measured cost/capacity. It is not automatic fallback after HTTP blocking or a missing selector. An adapter selects it only through the reviewed route contract.

The renderer protocol accepts a validated route/target/context snapshot, server-owned extraction recipe ID/version, permitted destination-policy reference, correlation and resource bounds. It returns bounded serializable source facts/evidence or a typed failure. It rejects client-supplied scripts, credentials, headers, arbitrary browser arguments and filesystem paths.

## 13. Renderer isolation and network enforcement

Run the optional browser worker separately, with no application database/SMTP/Telegram secrets or retail user profiles. Match the pinned browser package/binaries/container, retain the supported browser sandbox, run without unnecessary privileges and set measured process memory/CPU/queue limits.

Baseline renderer operation ceilings: 45 seconds total, one page, no popups/downloads, at most three navigation redirects, 32 allowed outbound requests and 16 MiB aggregate decoded response data. Per-response limits from section 10 still apply. Reviewed route recipes may use stricter values; increasing limits requires explicit evidence.

Block service workers, WebSockets, direct socket paths and unnecessary image/font/media acquisition by default. If a required protocol/resource is later permitted, specify enforceable budgets and destination checks before enabling it. Asset hosts are explicitly reviewed, not accepted from whatever the page requests.

Playwright documents request interception and notes that service-worker behavior can hide requests from normal route interception. [S04] An event listener after a request/socket starts is not a prevention control. Browser hooks alone do not establish safe actual DNS/connection destination.

Use an enforced egress boundary that validates actual browser destination connections and prevents bypass through other protocols/subresources. The browser process cannot directly reach internal services or arbitrary internet destinations. Test navigations, redirects, subframes, fetch/XHR, workers, sockets, downloads and DNS changes. If complete enforcement/byte accounting cannot be demonstrated for the chosen runtime, keep production rendering disabled. Document 20/29 must freeze the tested mechanism; it cannot be replaced by `page.goto()` hostname validation.

Fresh isolated contexts contain only explicitly allowed transient anonymous state. Clear them after each task, cancel/recycle crashed or overdue tasks, and do not disable security or install stealth/CAPTCHA tooling to make a retailer load. Normal browser E2E tests are independent of production renderer eligibility.

## 14. Collection execution and atomic finalization

1. Load the durable logical run and acquire the current bounded claim under document 15.
2. Register the attempt, resolve current target/context/identity, permitted route and active demand.
3. Verify claim, policy, quotas and budgets before each outbound request. Abort known superseded work.
4. Perform acquisition outside database transactions, recording bounded timings and typed source outcomes.
5. Parse facts; validate identity, normalize price/availability and determine permitted fact acceptance under documents 13/16.
6. In a short transaction, recheck claim generation, target identity/context revision and current source controls. Commit accepted observation when allowed, attempt/run outcome and stable evaluation/invalidation outbox intent together.
7. On failed/superseded work, record the permissible outcome without publishing an authoritative price. Let durable orchestration determine retry/defer/terminal handling.

One logical collection run has at most one accepted observation. Retries reuse that run and have distinct attempts. A later run with the same amount records a new observation time; deduplication by amount would erase real history.

Finalization does not trust queue arrival order. Preserve observation ordering/watermarks so late older results cannot become the current price merely by committing last. A newer out-of-stock fact suppresses an older in-stock amount from current purchasable ranking. Latest attempt, accepted availability and eligible price remain separate read concepts.

Duplicate finalization reconciles the committed run result. If the commit succeeded but the worker lost its response, it must reload before attempting another external acquisition. An expired worker cannot overwrite the result of a new claim generation.

Source suspension or identity change during acquisition can make returned facts unacceptable. Current policy checks govern finalization; discard/protect material according to permitted retention. Pausing one owner does not discard a permissible shared observation still needed by others, but that owner's current scope cannot receive alerts. Pending delivery authority is rechecked under document 18.

## 15. Retry, admission, and cancellation handoff

Adapters perform one budgeted acquisition operation per admitted attempt. They report typed outcomes and sanitized provider guidance. They do not sleep for long periods, run timers, enqueue follow-ups, select faster cadence, or purchase more quota.

Document 15 must freeze provider/account/global quota storage and atomic admission, effective shared cadence, scheduled occurrence keys, manual-check coalescing, retry limits/backoff, claim expiry/renewal, cancellation and shutdown reconciliation. All resolution/manual/retry/robots/renderer dependencies consume applicable quotas.

Shared permitted targets avoid duplicate uncontrolled work; incompatible contexts never share. Queue delivery is not the only business record. Durable run/attempt/outbox deduplication must remain valid after queue retention expiry. No claim of exactly-once retailer requests is made: a process crash can leave an uncertain request outcome, even when accepted observation effects are idempotent.

On shutdown, stop intake, cancel known network/render work, drain only within bounded policy and retain recoverable durable intent. Cancellation is best effort for already transmitted requests; stale finalization is fenced. A process restart cannot clear a permission suspension or justify replaying every missed slot.

## 16. Candidate routes and adapter-specific implementation records

| Candidate | Current implementation record | Enablement |
|---|---|---|
| Amazon India | Document 12 records candidate API/access and unresolved use gates; no executable endpoint/parser manifest frozen here | Disabled |
| Flipkart | Candidate authorized affiliate route requires actual entitlement, schemas, rights and live validation | Disabled |
| Myntra India | Appropriate access evidence and usable authorized route unresolved | Disabled |
| Nutrabay | Separate permitted route/use evidence required under document 12 | Disabled |

Do not create speculative HTML selectors or private mobile endpoints as production defaults. Complete a route record through the assigned task using current applicable official evidence, approved credentials and bounded validation scope.

Each route record must contain actual input/API hosts and anchored paths, URL examples/transforms, stable identifier/context grammar, exact response fields/selectors, representative supported product profiles, conflict/failure mapping, identity-evidence expiry, numeric quotas/budgets, attribution/retention capabilities and evidence results. Unknowns remain named blockers.

Changes to URL rules, aliases, parser schemas or retailer identity semantics carry explicit versions and affected-target revalidation. Parser deployment cannot silently reinterpret old observations. Recovery/re-enable evidence references the repaired failure, and narrower coverage is visible in capabilities rather than hidden.

## 17. Fixtures, diagnostics, and observability

| Fixture artifact | Required metadata |
|---|---|
| Bounded sanitized response or synthetic input | Store/route or synthetic label, format, source/check date, collection method, permission/retention and redaction record |
| Manifest | Scenario ID, expected identity/context, parser/contract versions, relevant allowed headers/status/cache facts |
| Expected extraction | Independently reviewed attributes, amounts/bases, availability, ambiguities and failure family |
| Test result | Test/procedure/version, environment, timestamp, actual output, pass/fail and limitations |

Store scenario files under `packages/test-support/fixtures/stores/<store-key>/<scenario-id>/` with a metadata/expected record and a bounded response file where permitted. These are planned implementation artifacts, not files created now. Sanitization preserves relevant structure while removing secrets, tracking identifiers, retail sessions and personal data. Expired/prohibited raw material is not retained just because it is a fixture.

Logs identify correlation/run/attempt, store/route, version, outcome, request count, durations, bytes, quota delay and invalidation reason. Redact secrets, query tokens, headers, raw page text and private association/destination information. Protect restricted operational evidence; ordinary clients get concise safe reasons.

Metrics cover successes/failures by family, queue/acquisition delay, parser drift, identity conflicts, superseded results, request/byte budgets, source suspension and last accepted observations. Health endpoints report runtime/config readiness without claiming all retailers are currently accessible. A green HTTP process probe is not adapter health.

Raw bodies/screenshots/traces are off by default for production diagnostics. Any permitted capture has purpose, bounds, access, expiry and cleanup/backup rules under documents 12/20/30. Evidence retention expiry also applies to embedded event/outbox/dead-letter material; queue IDs/minimal references are preferred.

## 18. Verification and live enablement gates

| Verification | Required scenarios and evidence |
|---|---|
| Pure recognition/parser | Significant parameters, selected variants, supported/unknown fields, conflicting offers, malformed/oversized/schema-drift input |
| Price/identity correctness | Exact units/amounts, missing fees/currency, conditional offers, range/MRP confusion, out-of-stock versus failure |
| Safe transport | Unsafe schemes/hosts/paths, IPv4/IPv6/mapped addresses, DNS changes, unsafe redirects, credential leaks, decompression and slow-body limits |
| Renderer when included | Full egress/resource enforcement and denied bypass paths, crash/overrun cleanup, no private secrets/profiles |
| Persistence/concurrency | Duplicate attempts/finalization, lost commit response, expired claims, identity/policy changes, late results and shared-owner isolation |
| Admission/recovery | Quota exhaustion, backoff/suspension, manual checks, restart/shutdown and no paid fallback |
| Client state | Support/match/availability/freshness/outcome shown independently and consistently |

Default automated tests use permitted fixtures, fake transports and an isolated real PostgreSQL where transaction constraints matter. Disable live retailer traffic and real notifications in ordinary test commands. Security tests assert no prohibited connection occurred, not merely that parsing failed later.

Before live validation, write a bounded plan stating authorized route/use/account, representative profiles/listings/context, independently verified expected results, sample count/duration, permitted request budget, accuracy and failure thresholds, latency/capacity criteria and stop conditions. Freeze those values before collecting results. There is no arbitrary universal sample count that proves every retailer reliable.

Live validation requires actual attributable selected-variant/amount/availability checks, representative relevant failures and measured resource use within the no-additional-cost route. Fixture success remains separate. Enable only demonstrated capabilities, document limitations, and revalidate on policy/account/route/schema/coverage changes. Full cross-store acceptance needs at least two independently validated equivalent-source integrations; document 10's live alert journey additionally needs authorized end-to-end evidence.

All procedures in this specification are **NOT RUN**. No source credentials, retailer requests, parser implementation, resource measurement, device check, message or production enablement is claimed.

## 19. Requirements, implementation dependencies, and agent workflow

| Requirement/journey group | This document's contribution |
|---|---|
| FR-LINK-002–FR-LINK-005; UJ-009/UJ-010 | Safe recognition/resolution, attributable metadata, identity evidence and visible support |
| FR-COLLECT-001–FR-COLLECT-008; UJ-012/UJ-013 | Permitted acquisition, shared bounded work, attempt/fact separation and current status |
| FR-PRICE-001–FR-PRICE-004; UJ-014 | Attributed exact inputs, conditions/context and quality exclusions |
| FR-HIST-001/FR-HIST-006; UJ-015 | Honest observation periods, identity segments and corrections |
| BR-005–BR-011; UJ-011/UJ-020/UJ-025/UJ-026 | Provenance, private/shared lifecycle, dispatch eligibility and operational evidence |

Phase 00 validates access; Phase 05 builds the first approved route; Phase 06 establishes durable collection; Phase 07 adds independently approved routes. Each task references this specification and its concrete route record. Integration testing accompanies implementation rather than waiting until Phase 12.

Before dependent implementation, documents 15/16/20/25 must freeze run/claim/retry/control schemas, normalization/time/quality behavior, address/egress policies, and exact persisted evidence/revision constraints. Documents 26/29/30 freeze public status DTOs, configured runtime limits and diagnostic retention/recovery. Missing contracts block only dependent work; independent authorized documentation/fixtures can continue.

Agents inspect existing registry, safe transport and parsers before creating modules. Record actual commands/procedures/results under the assigned task evidence, synchronize affected specifications and map to [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Update progress/handoff only when implementation occurs. Do not copy Saar schemas, credentials, source assumptions or completed-phase records into this project.

## 20. Official technical references and limitations

Technical references checked on 2026-10-01:

| ID | Official source | Scope |
|---|---|---|
| S01 | [RFC 9309 — Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html) | Protocol access/error/cache/limit behavior; project restrictions are identified separately |
| S02 | [OWASP SSRF prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) | Destination, address, DNS and redirect risks |
| S03 | [Cheerio document loading](https://cheerio.js.org/docs/basics/loading/) | Parsing existing input versus network-loading methods |
| S04 | [Playwright network documentation](https://playwright.dev/docs/network) | Interception and service-worker limitations |

These sources do not establish retailer permission or validate this project's transport/renderer. Store evidence and revalidation follow document 12; pinned library-specific APIs must be checked during implementation. All numeric project ceilings and component boundaries above are proposed project decisions, not provider guarantees or measured capacity.

## Execution guard update — 2026-10-08

[P00-S03-T001](Implementation/Evidence/P00/P00-S03-T001_Validation_Harness.md) establishes an isolated anonymous-JSON HTTPS prototype under scripts/feasibility, with 54 passing offline checks. Default imports are inert; no source configuration is registered. Approved scope/limits, DNS-answer validation and pinned connection, TLS/actual peer, redirects, deadlines, streaming compressed/decoded bounds, isolated parsing and non-replayable protected receipts are exercised using fake resolvers and run-owned endpoints.

This narrow prototype is not a production adapter, queue, locator resolver or runtime capability contract. Credentials, pages/robots, renderer and provider sends are unavailable; an approved route needing them requires separately reviewed tooling under its validation task. No store-specific adapter folder or production package was created. Section 10 ceilings still apply and approvals can only tighten them.

First/second source checks remain BLOCKED/NOT RUN after [selection no-go](Implementation/Evidence/P00/P00-S02-T006_Candidate_Selection.md). Required data uses, actual entitlement, exact purchase unit/context and independently attributable samples remain missing. Earlier NOT RUN statements describe production/integration procedures and the original authoring snapshot; passing prototype tests do not close them. Reuse safe logic only through later assigned production tasks and their applicable checks.
