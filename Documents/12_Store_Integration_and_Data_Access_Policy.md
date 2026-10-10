# 12 — Store Integration and Data Access Policy

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date / research check | 2026-10-01 |
| Status | Proposed project policy; no store approved or live adapter validated |
| Applies to | Source research, adapters, scheduling, persistence, clients, notifications, and agents |
| Budget | Existing server/domain; no required additional spending |
| Intended location | `Documents/12_Store_Integration_and_Data_Access_Policy.md` |

## 1. Purpose and authority

Enable only store integrations with an evidenced permitted access route, appropriate data-use conditions, and reliable bounded operation. Keep unsupported links useful as private catalog entries where allowed, without implying automated collection exists.

[11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md) owns budget/feasibility assessment. This document owns per-source access decisions, capability restrictions, evidence records, enablement, suspension, and revalidation policy. Documents 13–18 own identity, extraction, scheduling, normalization, historical calculation, and delivery. Documents 20, 25, 26, and 30 own security, executable records/API, and retention/recovery details.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [architecture](09_System_Architecture_and_Data_Flow.md), and [acceptance journeys](10_User_Journeys_and_Acceptance_Criteria.md). This document implements BR-006–BR-011, applicable FR-LINK/FR-COLLECT/FR-PRICE/FR-HIST/FR-NOTIFY/FR-OPS requirements, NFR-001–NFR-004, NFR-011–NFR-014, and Q-001/Q-003/Q-005/Q-006/Q-008.

Published source restrictions inform project decisions; this policy does not declare all price tracking legally permitted or prohibited. Documentation research is not proof of an account entitlement or usable production integration. Approval here means a recorded project integration decision under the existing authorization/workflow, not an assumed provider endorsement.

## 2. Mandatory integration rules

1. A supplied product link does not enable network access or create a supported adapter.
2. Validate the actual store, region, access method, account, and use case independently.
3. Do not equate technical accessibility with permitted acquisition, historical storage, reuse, or messaging.
4. Prefer documented APIs/feeds or directly authorized sources; use public extraction only when its conditions permit the intended use.
5. Do not bypass authentication, CAPTCHA, access controls, explicit blocking, or source restrictions.
6. Do not use paid proxies, scraping services, CAPTCHA services, or trial-dependent access as required fallback.
7. Do not collect users' retail passwords, payment details, personal retail cookies, or private app traffic.
8. Every integration has bounded requests, validated destinations, attributable facts, and a kill switch.
9. Invalid or unavailable prices are never fabricated or stored as zero.
10. Source-use restrictions apply throughout persistence, clients, derived outputs, and notifications, not just the fetch function.

Agents may continue independent documentation, fixtures, or core implementation when a store is blocked. A block does not authorize changing the user's budget or reporting simulated store behavior as live support.

## 3. Access-route classification

| Route | Eligibility for this project | Required evidence |
|---|---|---|
| Documented public/partner API or feed | Preferred candidate | Entitlement, intended use, retention, quotas, exact API and account conditions |
| Direct retailer-provided endpoint/feed | Candidate | Recorded authorization and explicit covered scope/conditions |
| Public HTML or embedded structured data | Conditional candidate | Applicable terms/directives and intended data use permit collection; validated safe access |
| Browser-rendered public content | Conditional candidate | Same access/use gate plus renderer-specific resource/network evidence |
| Undocumented mobile/private endpoint | Not an assumed route | A separately established authorized integration; app discovery alone is insufficient |
| Retail-user authenticated session | Outside baseline | Requires a separately approved product/security design; not enabled here |
| Another tracker/aggregator's data | Conditional separate integration | Usable authorized API/data license, provenance, cost, and privacy conditions |
| User manual price input | Optional future scope | Documented provenance/eligibility; not automated-store validation |

Do not enable the next route automatically when the preferred route fails. A feed-to-HTML or HTTP-to-browser fallback requires its own evidenced scope and configuration before use.

## 4. Separate permission, validation, and operational states

Maintain distinct concepts rather than one ambiguous store `status`:

| Dimension | Descriptive states | Meaning |
|---|---|---|
| Access/use decision | Unreviewed, unresolved, permitted within scope, disallowed route, expired/revoked | Whether the route and particular use are evidenced as permitted |
| Technical validation | Not tested, fixture-only, live validation pending, validated for scope, invalidated | What has actually been demonstrated |
| Operational control | Disabled, enabled, degraded/backoff, suspended | Whether work may currently be admitted/executed |
| Personal association | Saved/unresolved, review needed, eligible, paused, detached | Owner-specific link/matching/lifecycle state |

These labels describe behavior; documents 25–26 freeze actual fields/enums. An integration can be permitted but unavailable, or technically successful but not permitted. Both prevent unsupported automated work.

Production enablement requires a current access/use decision, sufficient technical evidence, appropriate capability scope, cost/capacity checks, and explicit operator configuration. A bounded permitted live validation can be allowed before production enablement through a separate recorded validation scope.

Unknown or expired acquisition permission prevents new source access until resolved. Whether previously obtained facts may still be retained/displayed depends on their applicable rights and expiry; suspension alone does not automatically authorize indefinite reuse or require indiscriminate deletion.

## 5. Required per-integration record

Each implementation task must create/update an integration record in the agreed evidence/specification workflow. No extra file is created by authoring this document. The record is the input to the versioned adapter registry and operational configuration.

| Field group | Required content |
|---|---|
| Identity | Stable store key, locale/marketplace, route key, source/API version, responsible owner |
| Evidence | Official URLs, applicable document/version dates, check timestamp, permission references, unresolved questions |
| Scope | Covered listings/categories, region, public context, seller/variant/currency/availability coverage |
| Access | Approved schemes/hosts/paths, method, credential type, redirect/short-link and renderer policy |
| Data uses | Current display, private web/native, comparison, history, derivation, sharing, alerts, images, evidence/fixtures |
| Restrictions | Retention/cache expiry, attribution, disclaimers, deep-link rules, client restrictions, deletion obligations |
| Limits | Provider quotas, project concurrency/request limits, retry/backoff, timeouts/size, supported intervals |
| Costs | Account eligibility, billing defaults, no-cost conditions, expiry/renewal, prohibited paid paths |
| Validation | Fixtures/provenance, bounded live procedure, independently checked outputs, measured results and limitations |
| Runtime | Policy revision, adapter version, capability scope, enablement, pause/kill-switch and recovery behavior |
| Revalidation | Last check, next review requirement, expiry if applicable, invalidation triggers |

Private permission correspondence and credentials are protected evidence/configuration. Public documentation can reference a sanitized evidence ID without publishing personal account details. Record scope precisely; “API access approved” is insufficient to establish every use above.

## 6. Data-use capability matrix

Each route has explicit allowed/conditional/not-established/disallowed outcomes for these uses. Missing outcomes default to unavailable for that use; do not default every Boolean to true.

| Use | Question to resolve before enabling |
|---|---|
| Acquisition | May this backend access this route at the intended cadence/context? |
| Metadata resolution | May titles, attributes, identifiers, and image references be retrieved/stored? |
| Current web display | May source facts appear in this private authenticated website? |
| Native display | Are mobile approval and client caching requirements satisfied? |
| Cross-store comparison | Is the comparison-product use covered? |
| Historical retention | May dated amounts/context remain after refresh/cache deadlines? |
| Historical derivation | May summaries/baselines and saved decision evidence persist? |
| Internal reuse | May equivalent public observations serve multiple private accounts? |
| External alert content | May source amounts/text/links be sent through Telegram or another included channel? |
| Images | May images or URLs be cached, proxied, rendered, and retained? |
| Fixtures/raw evidence | What source material may be kept for tests and diagnostics? |

An integration allowed only for current display is not full history/alert support. The API/UI must expose the narrower scope and document 31 must state any approved release limitation. Do not silently satisfy a historical requirement using data whose retention right is unresolved.

Core observations remain append-only only within lawful/permitted retention. Retention deadlines, corrections, and removal are separate controlled operations under documents 16, 20, and 30. A different database table or a “derived” label does not settle a source-use restriction.

## 7. Candidate-store records as of this document

| Candidate | Route assessment | Unresolved gates | Default operational state |
|---|---|---|---|
| Amazon India | Creators API documented; onboarding/continued access and India license apply. [S01–S04] | Account entitlement, full private web/native use, history, comparison, alerts, caching | Disabled |
| Flipkart | Registered-affiliate product/offer API documented; page-access restrictions published. [S05, S06] | Obtainable account/API, current endpoints, scope, retention/use rights, live reliability | Disabled |
| Myntra India | Indian terms URL returned maintenance/error. [S08] | Relevant policy, usable authorized route, rights, quotas, validation | Disabled |
| Nutrabay | Terms include prohibited scraping/crawling. [S07] | Separate authorized route and all relevant data uses | Disabled |

### Amazon India

The current introduction lists Associates enrollment, API credentials, and ten qualifying sales in the past thirty days; rate documentation ties continued API access to referring sales. [S01, S02] This is not an unconditional personal-data API.

The Creators API license guidance directs India users to the local agreement. [S03] The retrieved agreement sets content-cache restrictions, excludes own-use purchases from qualifying purchases, and requires written approval for price tracking/alerting in an approved mobile application. [S04]

**Project decision:** keep this integration disabled until entitlement and the entire intended use are established. Ask for recorded clarification/approval where required through the authorized operator process. Do not assume permanent historical storage, mobile cache, or Telegram redistribution is covered by an API key. Do not treat refresh of today's value as permission to retain yesterday's value indefinitely.

### Flipkart

Official affiliate documentation describes product/offer APIs for registered affiliates. [S05] Its published terms restrict page scraping and automated acquisition outside purposely provided means. [S06]

**Project decision:** investigate an authorized API route, not a blanket HTML fallback. Documentation availability does not prove account registration acceptance, endpoint operation, desired-product coverage, or suitable price-history rights. Record those outcomes individually.

### Myntra India

The checked India terms URL returned maintenance/error rather than policy text. [S08] Relevant access and data-use conditions remain unresolved. Do not substitute Myntra Global or careers/blog policies as proof for this marketplace, and do not infer absence of an API from unsuccessful retrieval.

### Nutrabay

The published prohibited-use section includes scraping/crawling. [S07] **Project decision:** generic automated page extraction is not an enabled route. A directly authorized feed/API can be evaluated if obtained, with retention/alerts/cost scope documented. No provider outreach or access entitlement is claimed here.

## 8. Source policy review and revalidation

Use primary applicable provider documentation. Record retrieved facts separately from inference and project decisions. Identify marketplace and account-specific terms, effective dates, and any written permission that changes the ordinary scope. A document's old update date must remain visible; checking it today does not mean its text was updated today.

Revalidation is required before first enablement, release, new route/region/context, new data use/channel, credential/account change, material workload increase, or changes to source terms/behavior. Each approved record defines its review schedule and any hard expiry; numeric cadence belongs in the integration spec rather than a guessed global value.

Conflicting or incomplete conditions block the affected use until resolved. An operator's enable switch cannot create provider permission. If an issue affects only one capability, constrain that capability rather than falsely claiming the entire integration remains fully supported.

Policy updates are versioned, audited, and propagated to runtime. Jobs carry/refer to relevant policy/identity versions and reload current permission/control before access or effects. Already fetched material is handled under the permitted retention/display policy; it is not automatically eligible just because an old job was admitted.

## 9. Robots directives and public-page access

For an otherwise permitted crawler route, honor applicable robots directives using RFC 9309 semantics. The RFC explicitly separates those directives from access authorization. [S09] An allowed path, missing file, or public response does not override applicable source terms or supply a historical-data license.

Document 14 must specify the robots retrieval/cache/error handling appropriate to the approved route. Distinguish standard protocol behavior from any stricter project behavior; do not claim that every robots retrieval failure has one universal RFC meaning.

If required access evidence/directives cannot be established, suspend the affected public-extraction route rather than probe aggressively. Use an accurately identified crawler where the source permits it. Do not disguise automation or manipulate identity/location to bypass restrictions.

APIs/feeds still need their own access/license/quota review. Robots logic is not a reason to send product-page probes before that review has permitted a bounded validation.

## 10. URL recognition, normalization, and resolution

URL recognition is deterministic and separate from fetch permission. Accept only routes matching the versioned supported/recognizable-store policy; an unknown link may be saved only through the specified unsupported-link flow without network access.

The baseline automated transport uses approved HTTPS destinations. Reject unsafe schemes, user-info credentials, IP literals, malformed hosts, and internal/private destinations. Any HTTP-to-HTTPS canonicalization or special short-link support must be explicitly tested and permitted; never follow arbitrary redirects during form validation.

Normalize hosts and URLs with standard parsing and exact/anchored allowlists, including internationalized-name handling. A host containing a retailer's name is not that retailer. Path/identifier rules prevent a known store host from becoming an unrestricted arbitrary endpoint.

Remove only known irrelevant URL parts. Preserve variant selectors, seller/context identifiers, required source-issued link parameters, and signed parameters where the route requires them. Store canonical collection identity separately from a provider-required outbound link when necessary. Document 13/14 freezes each transformation and identity rule.

Short links and redirects use bounded permitted resolution under the same destination checks. A supported input host does not authorize every host it redirects to. Resolve source-returned images/links with their own policy before network access or rendering.

## 11. Network and renderer boundaries

Every server-side URL fetch uses the approved safe transport. The implementation must validate the actual connection destination, not just a URL string checked earlier. Control DNS/address selection, redirects, private/loopback/link-local/metadata ranges, IPv4/IPv6 handling, timeouts, content type, compressed/decompressed size, and request count.

OWASP's SSRF guidance discusses allowlisting, address validation, DNS behavior, and redirect risks. [S10] Exact mechanisms and tests belong in documents 14 and 20, including protection against resolution changes between checking and connecting.

Credentials attach only to their intended provider endpoint and must not leak on a redirect. TLS certificate validation remains enabled. Network egress restrictions supplement application checks; neither layer alone replaces the other.

The optional renderer must enforce the same destination policy for navigation, subresources, frames, downloads, WebSockets, and background requests. Add explicitly needed asset hosts to the reviewed scope; do not permit all internet hosts merely because a page loads them. Disable unnecessary capabilities and isolate resource limits from API/database roles.

Renderer jobs accept a constrained protocol, not arbitrary scripts supplied by clients. Do not install stealth plugins, reuse a user's retail profile, or escalate from a CAPTCHA/block page to evasive rendering. If a legitimate page cannot run within the validated safe policy, record the integration limitation.

## 12. Credentials and public price context

Provider-issued API keys/partner credentials are different from users' retail login credentials. The former may be used under the integration contract; the latter are outside this baseline. Keep approved secrets in role-specific server configuration with rotation/revocation procedures, never in DTOs, client bundles, fixture metadata, or logs.

An approved public locale/location context can be represented only as the source contract permits. Anonymous transient cookies needed for that public route require explicit bounded handling and must not become stored personal retail sessions. Do not infer bank eligibility, memberships, or logged-in checkout prices.

Sharing requires equivalent listing, variant, seller, currency, and other material context. Source entitlement or context restrictions may prevent reuse across accounts; the capability record must state that. Private thresholds, catalogs, destinations, and follower identities never become public source metadata.

## 13. Request admission, quotas, and cadence

The source record defines supported intervals, provider/account quotas, per-store and global concurrency, resource limits, bounded retries, backoff, and terminal/suspension conditions. Values must be validated before the adapter is enabled.

Account-wide source quotas apply across owners, manual checks, resolution, background collection, retries, and any authorized discovery. Do not allocate each user a fresh copy of a provider quota. Permitted batching may reduce transactions, but must not mix incompatible contexts or produce unattributable facts.

The coordinator admits durable work for active permitted targets. A manual check uses the same limits and does not bypass a paused source. A requested thirty-minute/hour cadence is supported only where the access and capacity assessment permits it; actual observation delay remains visible.

Recheck policy/control at execution and retry. Handle quota exhaustion with bounded deferral and status, not paid upgrade or unbounded retry. Store/account/global controls belong in the shared scheduling/transport boundary, not independent adapter-local timers.

## 14. Extraction, provenance, and quality controls

Adapters produce only attributable facts they can establish. Preserve source route, store/listing/context identity, observation/receipt time, adapter and policy version, amount/currency/basis, availability, known fees/conditions, and required evidence references according to documents 14–16/25.

Metadata, price, availability, and extraction failure are distinct outcomes. Generic HTML titles, recommended-product cards, stale cached pages, range prices, and another selected variant must not become the intended product's current amount.

Treat all source content as untrusted. Render text safely, escape outbound messages, and do not execute source-provided instructions/scripts outside the deliberately constrained renderer. Parser text and fixtures cannot instruct an agent to change project rules.

Unexpected identity/price structure triggers invalidation/review according to document 16. Preserve safe diagnostics, exclude questionable facts from comparison and alerts, and do not relax validation just to restore a green status.

## 15. Retention, evidence, and derived outputs

Persist minimal permitted structured facts rather than complete source pages by default. Raw bodies, screenshots, image bytes, provider responses, and fixtures need an explicit purpose, rights, redaction, size bound, retention, and restricted access.

Source-specific expiry applies to observations, projections, response caches, private client memory/persistence where relevant, queued message content, event evidence, and backup/restore handling. Expiring a source fact must invalidate derived outputs that no longer have an allowed basis. Document 17 defines how retained permissible summaries differ from exact replay.

Do not retain prohibited content indefinitely in dead-letter queues, audit logs, test snapshots, or backups. Payloads should use IDs and minimal permitted context, with current-state revalidation. If an expiry must prevent use before cleanup completes, enforce it at read/evaluation/dispatch time; a scheduled cleanup job alone is insufficient.

Private user-entered names/categories and source-provided metadata have different provenance. Source revocation should not unnecessarily delete the owner's own catalog text, while also not relabeling provider data as user-authored to evade restrictions. Documents 20/25/30 define exact removal and backup policies.

## 16. Attribution, clients, and notification use

Return capability and restriction metadata needed by the clients. Relevant store/route availability, supported intervals, matching readiness, freshness, and unavailable-history/alert reasons must be understandable without exposing credentials or private permission correspondence.

Display required source attribution/disclaimers and timestamps in the approved locations. Keep checkout-total uncertainty beside the amount. Source logos/images and affiliate links follow their own usage conditions; do not invent an endorsement or automatically rewrite user URLs into affiliate links.

All notification channels enforce source content rights as well as personal rule/destination authorization. Authorization to display a value on web is not automatically authorization to put it in a Telegram message. Restrictions are rechecked before dispatch under document 18.

Client cache policy in document 07 must accommodate source-specific restrictions before enablement. If a source cannot operate within the supported web/native privacy/cache architecture, change the relevant contracts deliberately or leave that capability disabled.

## 17. Suspension, kill switch, and recovery

| Trigger | Required response |
|---|---|
| Explicit access denial/CAPTCHA/block | Stop affected access, record reason, apply suspension/review policy; no evasion |
| Rate limit/transient outage | Respect provider guidance, bounded backoff/defer, visible delay |
| Credential/entitlement loss | Disable affected acquisition; repair through authorized account process |
| Parser/variant drift | Quarantine invalid results; disable affected scope if needed |
| Permission revoked/expired or conflicting terms | Disable affected uses and reconcile retention/display/dispatch |
| Unexpected charge path | Stop affected path; no automatic purchase or paid fallback |
| Resource saturation | Bounded admission/backpressure without silent subscription deletion |

The operator can disable a store, route, or capability without deleting private catalogs. Admission, worker access, comparison/evaluation, and delivery each apply the relevant current control. An API-only switch is insufficient if existing workers continue fetching.

In-flight calls may complete after suspension; finalization must apply policy/claim/identity checks and avoid accepting disallowed facts/effects. Already submitted external messages cannot be represented as retractable. Exact handling follows documents 15–18.

Recovery requires the failed gate to be repaired and the relevant checks rerun. Do not blindly replay missed slots, historical events, or old messages. Resume under the documented current eligibility/missed-work policy. A process restart alone does not clear a recorded policy suspension.

## 18. Integration validation and acceptance

Perform bounded live validation only after a recorded permitted validation scope exists. User authorization for project work is respected; this policy is not a requirement to ask again for every routine test. Real provider outreach/messages and destructive actions follow their separate authorization rules.

| Check | Evidence before production enablement |
|---|---|
| Access/use | Applicable primary policy/permission, exact route/account/locale, capability restrictions |
| Cost/limits | Sustainable no-additional-cost conditions, quota handling, paid paths disabled |
| Identity | Correct product/variant/context across representative cases; mismatch/unknown behavior |
| Quality | Independently verified amounts/basis/availability, missing/conditional values, failure separation |
| Security | Unsafe URLs/redirects/DNS/image/subresource cases; no secret leakage or retail credentials |
| Durability | Repeat attempts, duplicate work, expired claims, late finalization, policy-revision changes |
| Scope/capacity | Measured representative workload, agreed bounds, supported intervals, meaningful freshness |
| Lifecycle | Disable/revoke/expiry/re-enable effects across collection, display, history, alerts, and cleanup |
| Clients | Accurate unsupported/degraded/capability states on included web/native flows |

Document 14/28 freezes representative inputs, sample counts/duration, expected outputs, environment, and pass thresholds before execution. Record timestamps and limitations. Do not choose success thresholds after seeing results or use fixture expectations copied from the parser as independent evidence.

Fixture tests are deterministic, sanitized, and permitted to retain. Source-account credentials and full private responses are excluded. Live checks prove only the observed scope/time, not permanent reliability. Full cross-store acceptance still requires at least two validated equivalent-source integrations.

## 19. Integration record template

Complete this within the owning task's documentation/evidence; it is not a pre-filled approval:

```yaml
store_key: <stable-store-key>
marketplace: <locale-and-region>
route_key: <approved-route-identity>
policy_revision: <versioned-reference>
access_decision: <unresolved-or-evidenced-scope>
technical_validation: <actual-evidence-state>
operational_control: disabled
official_sources: <urls-and-check-dates>
permission_evidence: <protected-reference-or-not-established>
credential_reference: <secret-reference-only-or-none>
destination_policy: <reviewed-host-path-redirect-reference>
capability_matrix: <explicit-per-use-outcomes>
retention_and_attribution: <reviewed-restrictions-reference>
quotas_and_cost: <provider-and-project-limits-reference>
adapter_version: <pinned-code-version-or-not-implemented>
fixture_evidence: <sanitized-permitted-evidence-reference>
live_evidence: <authorized-procedure-results-or-not-performed>
revalidation: <triggers-review-date-and-any-hard-expiry>
unresolved_questions: <specific-gates>
enablement_decision: <actor-date-scope-and-evidence-or-not-enabled>
```

This is a conceptual template. Document 25/14 freezes executable policy/configuration schema and required validation. No secrets or literal production credentials belong in this record.

## 20. Agent workflow and specification handoff

Before building/enabling an adapter, agents read this policy, the current integration record, document 11, the assigned phase/task, and documents 13–16/20/25 as applicable. Search for existing safe transport, identity, registry, and test utilities. Do not create competing ad hoc fetchers.

Document 14 must define registry/configuration interfaces, allowed URL/host paths, extraction outputs, policy-version propagation, permitted renderer protocol, and fixture layout. Document 15 must define quota/admission/backoff/claims and durable control propagation. Document 16 must define normalization/quality. Documents 17–18 must define rights-aware calculations/evidence/notifications. Documents 20/25/26/30 must freeze security, persistence, capability DTOs, and cleanup/recovery.

Missing policy or required capability permission remains a named blocker. No adapter auto-enables based on a candidate store name, successful parser test, environment key, or user-pasted link. An approved limitation must synchronize document 31, the integration record, client capability contract, and traceability rather than disappear from the requirements.

Map to UJ-009–UJ-015, UJ-020, UJ-025–UJ-026 in document 10 and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Record actual evidence and update task/progress/handoff under the agent protocol when implementation occurs. Only this policy document is created now.

## 21. Official references and research limitations

Official sources checked on 2026-10-01:

| ID | Source | Evidence scope |
|---|---|---|
| S01 | [Amazon India Creators API introduction](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/introduction) | API and onboarding prerequisites |
| S02 | [Amazon Creators API rates](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/concepts/api-rates) | Quota and continued-access conditions |
| S03 | [Amazon Creators API license guidance](https://affiliate-program.amazon.in/creatorsapi/docs/en-us/license-agreement) | Locale-specific license reference |
| S04 | [Amazon India operating agreement](https://affiliate-program.amazon.in/help/operating/agreement) | Retrieved agreement includes cache/mobile/qualifying-purchase restrictions; page identifies November 2021 update |
| S05 | [Flipkart Affiliate API overview](https://affiliate.flipkart.com/api-docs/af_overview.html) | Registered-affiliate product/offer API documentation |
| S06 | [Flipkart published terms](https://affiliate.flipkart.com/terms-of-use) | Automated page-access restrictions |
| S07 | [Nutrabay terms and conditions](https://nutrabay.com/terms-and-conditions) | Prohibited-use section |
| S08 | [Myntra India terms URL](https://www.myntra.com/termsofuse) | Returned maintenance/error; relevant policy text not reviewed |
| S09 | [RFC 9309: Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html) | Robots rules and distinction from authorization |
| S10 | [OWASP SSRF prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) | Destination/address/redirect security considerations |

No live source access, account credentials, provider permission correspondence, policy-specific retention clarification, or adapter validation was obtained. Default states above remain disabled. Runtime capability design, review workflow, and conservative project restrictions are design decisions rather than claims of provider approval.

## Execution assessment update — 2026-10-08

The following independent public-policy records supersede reliance on undated candidate assumptions for this session. They do not establish actual entitlement, full-use permission, live validation or production enablement.

| Candidate | Current disposition | Dated evidence |
|---|---|---|
| Amazon India | Current public API/account and use conditions reviewed; actual full-use entitlement unestablished | [P00-S02-T002](Implementation/Evidence/P00/P00-S02-T002_Amazon_Access_Record.md) |
| Flipkart | Documented affiliate route assessed; actual account/endpoint/full-use entitlement unestablished | [P00-S02-T003](Implementation/Evidence/P00/P00-S02-T003_Flipkart_Access_Record.md) |
| Myntra India | Retrieved terms returned maintenance; permitted route/required-use scope unestablished | [P00-S02-T004](Implementation/Evidence/P00/P00-S02-T004_Myntra_Access_Record.md) |
| Nutrabay | Generic scraping restriction observed; separate authorized route not supplied | [P00-S02-T005](Implementation/Evidence/P00/P00-S02-T005_Nutrabay_Access_Record.md) |

Primary sources, check dates, rights dimensions, unknown quotas/retention and budget conditions are in each record. No retailer product request, account login, permission outreach or raw page fixture retention occurred. [Selection](Implementation/Evidence/P00/P00-S02-T006_Candidate_Selection.md) assigns neither source role nor an invented product. [BLK-006](Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md#blk-006--no-independently-qualifying-source-pair-or-exact-purchase-unit) remains open.

All candidate production routes remain disabled. Public page visibility/API documentation is insufficient. Reassess affected source records after actual entitlement, permission, endpoint/limits, policy or intended-use changes; required history/derivation/Telegram uses need independent permission. Additional candidates require separately scoped assessment.
