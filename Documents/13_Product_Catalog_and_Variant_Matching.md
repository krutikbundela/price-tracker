# 13 — Product Catalog and Variant Matching

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed domain specification; not implemented or live-validated |
| Applies to | Private catalog, categories, supplied store links, identity, review, comparison eligibility |
| Intended location | `Documents/13_Product_Catalog_and_Variant_Matching.md` |
| Budget | Existing server/domain; no required paid matching or discovery service |

## 1. Purpose and document authority

Define what a user is tracking and establish whether each supplied store listing represents the same intended purchase. A lower amount matters only when it belongs to the correct product, variant, and price context.

This document owns catalog behavior, matching attributes, deterministic decisions, review authority, duplicates, and identity-change consequences. It follows [AGENTS.md](../AGENTS.md), [02_Features_and_Requirements.md](02_Features_and_Requirements.md), and [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md).

| Boundary | Owning document |
|---|---|
| Permitted access and data uses | [12_Store_Integration_and_Data_Access_Policy.md](12_Store_Integration_and_Data_Access_Policy.md) |
| Store identifiers, URL transformations, metadata extraction | 14 — Price Collection and Store Adapter Spec |
| Scheduling demand and retries | 15 — Scheduling, Queues and Retry Policy |
| Monetary basis, freshness, availability, quality | 16 — Price Normalization and Data Quality |
| Historical periods, aggregation, buying signals | 17 — Price History and Buying Signals |
| Rule scope, episodes, cancellation, resume | 18 — Alert Rules and Notification Delivery |
| Ownership, retention, removal | 20 — Security, Privacy and User Isolation |
| Exact persisted fields, constraints, enums | 25 — Data Model Spec |
| Exact endpoints, DTOs, bounds, errors | 26 — API Contract Spec |

Numbered references include planned documents that may not yet exist. This specification does not invent their schemas or claim dependent implementation is ready. It defines project behavior rather than new claims about retailer APIs. No store becomes enabled through a match decision.

## 2. Scope and non-negotiable rules

The baseline supports owner-created items, flat private categories, multiple supplied links per item, structured variant matching, review, lifecycle controls, and explainable exclusions.

1. A catalog item describes one intended purchasable variant and package configuration.
2. Personal names/categories do not rewrite source facts.
3. Every private mutation/read is owner-scoped on the backend.
4. A URL, title similarity, equal amount, or same store name is insufficient proof of equivalence.
5. Unknown attributes remain unknown; they are not wildcards matching every value.
6. Known material contradictions exclude the listing and cannot be bypassed by a confirmation button.
7. Identity changes invalidate affected decisions before comparison or delivery can use them.
8. Collection sharing never shares private names, thresholds, review decisions, or followers.
9. Old observations retain their original source identity and context.
10. Both clients render the backend decision; neither implements an independent matching policy.

Automatic cross-store search, fuzzy substitutes, alternative pack optimization, currency conversion, replenishment prediction, bulk merging/import, and public catalogs are outside baseline. Future inclusion requires document 31 and corresponding contracts/acceptance updates.

## 3. Domain vocabulary and ownership

| Concept | Meaning | Ownership and identity rule |
|---|---|---|
| Catalog item | User's intended product, personal display name, identifying attributes, lifecycle | Private; independent from retailer records |
| Category | Organizational label such as “Supplements” | Private; does not establish a product's matching profile |
| Tracked listing | Item-to-source association, saved link, decision, requested interval, lifecycle | Private; decisions apply to this owner/item revision |
| Store listing | Retailer's product/selected variant/seller identity where material | Internally reusable only under source permissions |
| Collection context | Normalized public market/currency and supported material conditions | Reusable only for equivalent permitted contexts |
| Collection target | Listing plus context; durable collection identity | Separate targets for materially different contexts |
| Match evidence | Attribute values, provenance, rules and revisions behind a decision | Private decision may reference permitted source evidence |
| Observation | Attributed price/availability fact for a target and logical run | Never a user-editable catalog field |

The item is the private comparison scope. No global cross-store product master or separate bookmark entity is required. The same source target may serve two owners whose intentions match it, without exposing that another follower exists.

## 4. Catalog item content and readiness

An item contains a required nonblank personal display name, optional owned category, matching profile, structured identity attributes, lifecycle, and concurrency/identity revision concepts. Exact fields and string/array bounds belong in documents 25–26.

Keep these groups separate:

| Group | Examples | Effect |
|---|---|---|
| Presentation | Personal display name, category assignment | Does not invalidate a match by itself |
| Intended identity | Brand, product line, flavor, size, pack structure, model | Material changes invalidate affected matches |
| Tracking controls | Pause, requested supported interval, association selection | Changes demand/eligibility, not source identity |
| Source facts | Retailer title, selected attributes, identifiers, images | Attributed metadata; not overwritten from the personal name |

Save progressive drafts with incomplete attributes where the profile allows them, but label them incomplete and prevent qualified comparison/alerts. A fully identified item without links is valid and shown as not tracking. A missing field that is required for readiness is an actionable validation issue; it must not silently become “any flavor” or “any size.”

The user can type an Amazon product name as a personal name. That does not initiate retailer search. A permitted supplied-link resolution may suggest attributes, which the user reviews before they become intended identity. Source suggestions must not silently overwrite a dirty draft or existing identity.

## 5. Matching profiles and required attributes

Use a versioned backend profile registry to identify material attributes. Organizational category names do not choose rules implicitly: renaming “Protein” to “Fitness” must not change identity. Store the selected profile separately from the category.

| Profile | Attributes needed to establish equivalence | Additional distinctions when applicable |
|---|---|---|
| Packaged supplement/consumable | Brand, product line/type, flavor or explicit unflavored state, net quantity, quantity dimension, package count/structure | Formulation/version, dietary variant, concentration, bundle contents |
| Apparel/footwear | Brand, style/model identity, selected size and its system, color/variant | Fit, gender/age variant, width, material/version where distinguishing |
| Electronics/appliance | Brand, model/version, configuration | Capacity, generation, region edition, included components, condition |
| Other supported product | Explicit profile-defined identity and selected variant | Package/condition/model details needed to distinguish the purchase |

These are project profiles, not evidence that particular stores expose all fields. Document 14 must show how each approved adapter establishes them. A generic title-only fallback cannot mark arbitrary products confirmed.

If no safe profile covers an item, it remains a saved item/link with matching unavailable. An implementation agent adds a profile only with material-field rules, permitted evidence, fixtures, and synchronized contracts. Do not replace missing profiles with an undocumented similarity threshold.

## 6. Attribute representation, normalization, and provenance

Preserve the original safe display value alongside normalized comparison meaning where necessary. Each matching input distinguishes known value, unknown, and explicit not-applicable. An empty string, missing source field, or failed extraction does not establish not-applicable.

| Attribute | Normalization rule |
|---|---|
| Brand/product line | Conservative whitespace/text normalization; only reviewed versioned aliases establish identity equivalence |
| Flavor/color/formulation | Explicit normalized values/aliases; do not collapse “chocolate” and “chocolate hazelnut” |
| Mass/volume/count | Exact dimension-aware values and documented conversions; preserve package structure |
| Apparel size | Value plus size system and relevant fit; do not assume two stores' “M” means the same measurements |
| Model/identifiers | Preserve significant punctuation, leading zeros, configuration and region/version components |
| Condition | New/refurbished/used or unknown; materially different conditions cannot be equivalent |
| Not-applicable | Explicit profile-supported fact; never an inference from missing text |

Use exact arithmetic for normalized quantities under document 25. Examples: 1 kg and 1,000 g can denote the same mass; 1 L and 1 kg do not denote the same dimension. A rounded label such as “about 1 kg” cannot be promoted to exact equality without evidence.

Two 500 g containers and one 1 kg container have equal total mass but different package structures. Baseline matching excludes that substitution. Two individually identical units and a two-pack are also different purchases. Unit-price display, if later approved, does not automatically make them equivalent or satisfy a whole-pack threshold.

Evidence records identify provenance, source identity/context, extraction time/version, and any user review. Keep user-declared intent separate from source-established attributes. A fingerprint is useful for lookup but cannot replace retained comparison inputs, provenance, and collision checks. Retain only evidence allowed by document 12.

## 7. Deterministic decision procedure

For each association, the backend applies the following order:

1. Verify current owner/item/association lifecycle and load the intended identity revision.
2. Resolve attributable source listing, selected variant, context, and their current revisions through an approved route.
3. Select the applicable matching profile and normalization/rule version.
4. Normalize relevant item/source attributes while preserving unknowns and conflicts.
5. Identify known material contradictions. Any such contradiction yields a mismatch.
6. Check whether all required material attributes and selected source identity are established. Missing or ambiguous evidence yields review needed or matching unavailable.
7. If every required comparison is equal under documented rules and no unresolved material distinction remains, establish a confirmed match with its evidence/revisions.
8. Persist the outcome only if the relevant revisions are still current; otherwise discard authority of the stale result and request reevaluation.

No numeric confidence score is required. A title similarity score cannot bypass steps 5–6. Retailer identifiers are store-scoped; equal-looking identifiers on different stores are not automatically the same product. A reputable common product identifier may be corroborating evidence but does not override contradictory package/variant facts.

Each source is compared directly to the item's intended identity. Do not infer equivalence transitively because A resembles B and B resembles C. Do not infer product quality or authenticity from a match; the tracker has not certified the seller or product.

## 8. Decision outcomes and evidence freshness

| Descriptive outcome | Meaning | Qualified comparison/alerts |
|---|---|---|
| Pending resolution | Selected source identity is not established yet | Excluded |
| Review needed | Evidence is ambiguous or required intent needs clarification | Excluded |
| Mismatched | At least one established material difference | Excluded |
| Confirmed automatically | Required evidence agrees under the versioned deterministic rules | Identity gate satisfied only |
| Confirmed after review | Allowed review resolved ambiguity; all required evidence now satisfies the same rules | Identity gate satisfied only |
| Matching unavailable | Unsupported profile/route or insufficient obtainable evidence | Excluded |
| Invalidated | Previously confirmed decision no longer applies to current revisions/evidence | Excluded pending reevaluation |

These are behavioral concepts. Document 25/26 freezes the exact enum and DTO representation without conflating match, store support, lifecycle, availability, and freshness.

Bind decisions to item identity revision, association binding revision, listing/target identity/context revision, profile/rule version, and evidence references. A price refresh that confirms unchanged identity can renew identity evidence; a timeout does not renew it. Document 14/16 must define source-specific identity recheck and maximum evidence age before production enablement. A permanently cached match cannot establish that today's response still represents the selected variant.

## 9. Review authority and user workflow

Only the authenticated owner may change that item's intended identity or submit its private review. Operators may maintain adapters, source metadata corrections, profiles and policies; they cannot forge an owner's confirmation. Client input never sets a server-confirmed status directly.

The review view shows intended attributes beside attributable source attributes, highlights differences/unknowns, and offers appropriate actions:

| Situation | Allowed resolution |
|---|---|
| Personal intended flavor missing; source flavor established | Owner supplies intended flavor; server reruns matching |
| Source uses a recognized alias | Reviewed rule/alias or attributable metadata resolves the ambiguity |
| Source has several choices but selection is unclear | Correct the selected-variant link or obtain permitted attributable selected-variant evidence |
| Source quantity contradicts intended quantity | Correct the link or deliberately edit intended identity; no override |
| Critical source field remains unknown | Remain excluded; a blind “same product” confirmation cannot supply source proof |
| Extraction bug or disputed source metadata | Mark for technical review; correction requires provenance and affected-decision invalidation |

Owner confirmation can resolve intended identity or acknowledge established noncontradictory evidence. It cannot rewrite shared source facts, turn an unknown source size into a verified size, override access policy, or approve an undocumented data acquisition method.

The baseline has no arbitrary file-upload evidence pipeline. If independently attributable supplemental evidence is supported, document 14/20/25 must first define its trusted provenance, ingestion, retention and review authority. Until then, unresolved source facts remain unresolved. Evidence/profile changes rerun matching; old confirmations are not reusable across different revisions.

## 10. Store-link attachment and resolution

The item persists independently of link success. Attachments are individually validated, normalized, and owner-scoped. Multiple supplied links may be processed as separate actions or a bounded partial-success operation; document 26 freezes the transport and per-input correlation contract.

1. Validate link syntax/scheme and safe destination recognition without an inline retailer fetch.
2. Preserve selected-variant/seller parameters under the adapter's versioned URL rules.
3. Detect duplicate active associations for this item.
4. Save the safe association and explain its support/resolution state.
5. If a permitted resolution capability exists, commit durable bounded resolution intent with relevant revisions.
6. Worker resolution establishes source identity/context and proposed metadata/match facts.
7. Finalize transactionally only against current owner/lifecycle/binding/identity/policy state.

Unknown safe external HTTPS links may be kept as bookmarks only through the defined unsupported-link contract. Unsafe schemes, user-info secrets, IP/internal destinations, or other rejected inputs are not a bookmark escape hatch. Documents 12/20 own actual connection, DNS, redirect and image/subresource checks.

One invalid input must not erase successful attachments. Do not report atomic all-or-nothing success for partial results. Pending resolution has no invented metadata/price. A resolved target can remain attached for status/review while excluded from this owner's recurring collection demand until matching/tracking eligibility is satisfied. Other permitted followers may already be collecting that target.

## 11. Listing identity, seller, and context

Use store identity plus stable retailer product/selected-variant identity and seller where it changes the offered purchase. A product family page with selectable variants is not necessarily a single variant identity. Source-specific identifier extraction and path/query normalization belong in document 14.

Seller is an offer/context distinction even when the physical variant is equal. Where the approved source genuinely exposes a default or changing offer rather than a pinned seller, label that scope, preserve observed seller provenance where available, and define its identity policy. Unknown seller must not act as a wildcard for combining incompatible offers.

Collection context includes market/currency and supported material public price conditions. Personalized delivery addresses, retail sessions, membership credentials, or private coupons are outside baseline. Different location/context targets must not be silently merged because the base URL is equal.

Product equivalence, collection-context equality, and price comparability are separate checks. A seller/context change that affects target identity or offer meaning triggers the documented revision/segment handling. A fee, discount amount, or stock change is an observation outcome; it must not automatically mutate the catalog identity.

## 12. Duplicate handling and concurrent creation

| Case | Required behavior |
|---|---|
| Similar personal names only | No automatic merge; optionally surface a weak candidate clearly as such |
| Same owner, normalized intended identity | Show possible duplicate and allow opening the existing item or deliberately retaining a separate item |
| Same active item-to-target binding | Prevent a second active association; return the existing owned association or typed duplicate result |
| URLs differ only in approved irrelevant parameters | Resolve to the same identity under source rules; do not create duplicate target work |
| Same family page, different selected flavor/size | Keep distinct identity; never deduplicate by URL path alone |
| Same target in different items/accounts | Private associations stay distinct; permitted equivalent collection work may be shared |
| Concurrent requests resolve to the same identity | Database constraints resolve the race; safely bind/reconcile one reusable target |

Item duplicate candidates are suggestions, not uniqueness violations, because separate private items may be intentional. Active duplicate association prevention is a durable invariant, not only a disabled client button. If two unresolved links converge on the same target within one item, reconcile into one active association and preserve safe references/evidence without losing the owner's settings. The exact conflict/setting resolution must be frozen in document 25/26 before implementation; never silently choose the faster interval or transfer rule scopes.

Idempotency distinguishes retry of the same operation from intentional second creation. Scope request keys by owner/operation and retain business constraints after replay-record expiry. No existence message can reveal another owner's item or subscription.

## 13. Categories, search, filters, and sorting

Baseline categories are flat, owner-scoped, with at most one assigned category per item; an item may be uncategorized. Hierarchies, tags, and multiple categories are future scope.

Preserve readable category names; trim surrounding whitespace and use a documented Unicode normalization and case-insensitive key for same-owner duplicate detection. Do not remove meaningful accents/punctuation or treat approximate spellings as equal. Document 25/26 must freeze the exact normalization/case-folding algorithm and bounds consistently for validation and uniqueness.

Renaming preserves category identity. Removing a category atomically leaves its items uncategorized and does not delete them, alter identity, pause tracking, or change another owner's data. Concurrent assignment to a removed category fails/reconciles explicitly rather than resurrecting it.

Search the owner's personal product name, brand/product line and documented distinguishing textual attributes. Category and store are explicit filters. Do not search notification destinations, raw retailer pages, or other owners' metadata. Baseline search can use bounded normalized text matching; fuzzy global search is unnecessary.

Support category/uncategorized, lifecycle, store, and documented tracking-readiness filters. Default view excludes archived/removed items; paused items remain accessible. Default ordering is creation time descending with stable ID tie-breaker; baseline alternatives are personal name and update time with stable tie-breakers. Price sorting requires an explicit eligible-price/null-order contract before inclusion.

Documents 25/26 define indexes, bounded query/pagination and cursor consistency; name/search normalization must be compatible with them. Documents 23/24 define exact controls. No-results and no-catalog states are distinct and filters are clearable.

## 14. Mutations, revisions, and stale work

Separate general resource revision from material identity revision conceptually. Exact representation belongs in document 25. Rename/category edits advance the appropriate resource revision without invalidating a still-applicable match. Material normalized identity/profile changes advance identity revision and invalidate affected decisions atomically. Equivalent formatting such as 1 kg to 1,000 g need not change identity when the profile and normalized package meaning are identical.

A material edit immediately removes old decisions from current comparison/alert eligibility. Queue reevaluation through the durable outbox; correctness cannot depend on when that job runs. Rule versions/evidence remain attributable to their original scope. Document 18 defines reconfiguration/episode behavior; no historical message replay follows from an identity edit.

Resolution/collection work carries expected binding/identity/policy versions. After network access, finalization checks current versions and work ownership. A completed old request cannot attach a previous flavor to an edited item, reactivate a detached association, or relabel source facts.

Shared source drift invalidates affected shared identity evidence and all dependent private decisions/read models. It is not repaired only for the first follower who notices. Quarantine questionable responses, preserve past identities, and create/reclassify source identity segments under documents 14–16 rather than overwriting historical identity in place.

Expected-revision conflicts preserve the client's safe draft. The client reviews current server data and deliberately retries; no silent last-write-wins or automatic resubmission after reconnect.

## 15. Pause, archive, restore, detach, replace, and remove

| Action | Catalog/history effect | Collection and notification effect |
|---|---|---|
| Pause item | Retain details and accessible permitted history | Withdraw this owner's active demand; suppress new unsent dispatch under the authorization boundary |
| Resume item | Recheck current identities, policies and matches | Restore only eligible demand; alert enablement/episode behavior follows document 18 |
| Archive item | Hide from active view; retain archived item/history | Withdraw demand and suppress alerts |
| Restore item | Return to active view in paused state | Explicit tracking resume and alert review; no silent alert reenablement |
| Detach link | Retire private binding; retain permitted historical reference with a detached label | Exclude from current scope/demand and suppress unsent effects for that binding |
| Replace link | Retire old binding and resolve a new one | New binding must qualify independently; no inheritance of old confirmed match |
| Remove item | User confirms documented consequences; private removal follows retention policy | Revoke active scope/demand first; preserve other owners' shared facts/work |

Where only alerts are paused, collection can remain active; item tracking pause and rule/global alert pause are distinct controls. Shared work continues if another valid active follower needs it. No-follower targets stop unnecessary collection under document 15; they do not cause arbitrary cascading deletion of public history.

Replacement never rewrites old series as the new variant. The same target reattached later still needs a current private decision/binding. Explicit selected-listing rule scopes must not automatically adopt a replacement; all-eligible scopes follow document 18 after the new binding qualifies. Unsafe/invalid replacement input must not destroy the old binding. A valid replacement awaiting resolution is shown as pending with its consequences; the API freezes the atomic retirement/create contract.

Detach/remove/identity invalidation suppress delivery if committed before dispatch authorization. Already authorized external calls may complete. Historical activity remains labeled by original identity and outcome, subject to permitted retention; it cannot be presented as current eligibility.

## 16. Comparison, history, and alert eligibility

A confirmed match satisfies only the identity gate. Qualified current comparisons additionally require current private membership/lifecycle, permitted source use, usable collection scope, compatible currency/context/price basis, valid freshness/quality, and acceptable current availability under document 16.

Return independent dimensions and reason codes so the UI can explain several exclusions at once. For example, a matching 1 kg chocolate listing can be stale and its integration suspended. Do not compress those facts into “matched = cheapest.” Unknown fees remain unknown, and a bank offer cannot become an unconditional target price.

Historical series use source target/identity segments and explicitly identified scope. Shared permitted history may predate the owner's attachment; label the actual collection period and personal tracking start separately. Never claim this owner tracked the product during that earlier period. Document 17 freezes inclusion/aggregation and rights-aware availability; neither source history nor detached history is an unrestricted anonymous endpoint.

After a material intended-identity edit, earlier observations remain available only as clearly separated previous-identity history when permitted. They are excluded from the new variant's baseline unless a documented correction proves the same identity and preserves provenance. Do not connect different-size/flavor series into a continuous price trend.

Uncertain/mismatched links cannot trigger an item-level target or below-usual alert. A live observation, queued evaluation, or delivery retry rechecks current applicable identity and private scope under documents 16–18. Review/resume is not permission to replay old qualifying observations as new purchases or notifications.

## 17. Backend, clients, and contract handoff

Implement catalog/matching services in the shared server package, with owner-scoped repositories, versioned profile rules, and attributable evidence. API handlers validate/authenticate and call services. Adapters supply facts; workers resolve and finalize them. Do not put matching SQL, retailer fetches or source exceptions into React components.

| Contract group | Required content before implementation |
|---|---|
| Item mutations | Required/optional attributes by profile, draft readiness, expected revisions, idempotency, lifecycle effects |
| Category mutations | Ownership, normalization/uniqueness, assignment/removal concurrency |
| Link mutations | Safe normalization, partial success, duplicate resolution, replace/detach semantics, asynchronous status |
| Review action | Submitted intent/evidence references, authorized resolutions, immutable provenance, revision conflicts |
| Detail/list reads | Independent readiness/support/lifecycle/match/quality dimensions, safe explanations, stable pagination |
| History reads | Authorized current/detached/previous-identity scope and actual source/personal periods |

Documents 25/26 freeze machine fields, enums, error codes and schemas. Clients cannot write observed prices, source identity facts, confirmed status, owner IDs, or adapter/policy versions. Client-safe DTOs contain no credentials or private operational diagnostics.

Under document 07, mutations invalidate the applicable owned lists/details, comparison/history summaries and rule views. Keep dirty drafts intact on background refetch. Show pending server work honestly, reconcile uncertain mutation responses, and do not persist a private offline mutation queue by default.

## 18. UI and accessibility requirements

Follow [08_UI_UX_Guidelines.md](08_UI_UX_Guidelines.md). Catalog rows/cards show personal name, distinguishing variant, category, tracking/readiness and a qualified summary or meaningful unavailable state. Product details retain the intended identity beside source entries.

Forms expose separate size/unit/pack controls where the profile requires them. Display source suggestions as suggestions. Review presents attribute labels and textual differences, not only colored badges. Explain why an apparent lower price is excluded and provide correction/review actions.

Use explicit actions such as “Save product,” “Review variant,” “Replace store link,” and “Restore paused product.” Removal confirmations name consequences. Warn about material identity edits before saving without implying cosmetic name edits erase history.

Loading, incomplete item, no links, unsupported bookmark, pending resolution, mismatch, unknown evidence, blocked store, paused/archive, stale data, conflict, failed save, and successful ready state all require testable behavior. Labels, focus order, errors and review tables/cards work with keyboard and screen readers on included platforms.

## 19. Deterministic examples and acceptance checks

Use synthetic Product P and Store A/B/C; these examples are not retailer data or live validation. Product P is Brand P, Whey Line P, chocolate, one 1 kg container, new, with any applicable profile fields established.

| Example | Expected identity decision |
|---|---|
| A: same attributes, one 1,000 g container | Confirmed after exact unit normalization |
| B: same product, one 2 kg container | Mismatched size |
| C: same 1 kg product, vanilla | Mismatched flavor |
| Same total mass as two 500 g containers | Mismatched package structure |
| Title says chocolate; attributable selected variant says vanilla | Mismatch/conflicting evidence; never title-based confirmation |
| All names look equal; selected size unknown | Review needed/excluded |
| User clicks confirm while source size remains unknown | Still excluded |
| Different known brand/model or used condition | Mismatched |
| Same product with different material seller/location context | Product may match; distinct target/context and separate price eligibility |
| Same confirmed variant but stale/out-of-stock/conditional-only amount | Identity can remain confirmed; current-price gate excludes under document 16 |

Implementation checks must cover the following:

| Check | Expected result | Journey/requirement |
|---|---|---|
| Create draft and complete item without links | Persist privately; explicit readiness/no-tracking state | UJ-006; FR-CAT-001 |
| Rename versus change flavor/profile | Source facts unchanged; only material changes invalidate matching | UJ-008; FR-CAT-002 |
| Category delete/assignment race and cross-owner IDs | Items remain; no resurrected category or foreign access | UJ-004/UJ-007; FR-CAT-003 |
| Combined filters/stable pagination | Owned documented results, distinct empty/no-match states | UJ-007; FR-CAT-004 |
| Repeated/concurrent equivalent link attachment | One active binding; no lost rule/settings and no duplicate uncontrolled work | UJ-006/UJ-009; FR-CAT-007/FR-LINK-001 |
| Mixed valid/invalid/unsupported links | Partial success retained; unsafe fetch absent | UJ-009; FR-LINK-001/002/005 |
| Hard contradictions/unknowns/review | No bypass; evidence and explanations attributable | UJ-010; FR-LINK-003/004 |
| Material edit/detach while resolver is in flight | Stale work cannot bind, restore eligibility or relabel history | UJ-008/UJ-010/UJ-011 |
| Shared source drift across two owners | All dependent current decisions invalidated; private data isolated | UJ-010/UJ-012; BR-006/007 |
| A detaches/pauses while B still follows | A effects suppressed; B collection/history preserved | UJ-011/UJ-018; BR-009 |
| Archive and restore | Return paused; no silent alerts or backlog replay | UJ-021; FR-CAT-005/006 |
| New variant replacement | Distinct binding/history meaning and rule-scope review | UJ-011; FR-LINK-006 |
| Same backend data on both clients | Equal identity/eligibility explanations with platform-specific presentation | UJ-014/UJ-023; FR-PRICE-006 |

Acceptance procedures and IDs follow [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md). Document 28 owns the fixtures and test layers; real PostgreSQL race/ownership checks are needed where constraints/transactions determine behavior. Adapter live evidence remains separate under document 14. All checks here are **NOT RUN**.

## 20. Implementation dependencies and agent completion rules

Phase 04 implements the private catalog/link flows; phases 05–08 integrate attributable metadata, shared collection and comparison/history. Phase 09 consumes the resulting rule scope. Phase plans must break these into tasks with references, dependencies and evidence; this document does not mark phases complete.

Before dependent implementation, freeze these contracts:

| Dependency | Owning document and completion condition |
|---|---|
| Source/profile evidence | 14: actual per-store selected-identity fields, aliases, URL rules, permitted resolution and identity recheck bounds |
| Quantity/profile registry | 25/26: exact values, dimensions, package structure, unknown/not-applicable rules, normalization versions and limits |
| Concurrent duplicates | 25/26: unique active binding, unresolved convergence, settings/rule conflict and idempotency outcomes |
| Revision/control propagation | 15/25: atomic invalidation, fencing, shared-drift fan-out and demand reconciliation |
| Current-price qualification | 16: compatible contexts, quality/freshness/availability, conditional amounts |
| Historical scope | 17/20: pre-attachment/detached/previous-identity access, retention and calculations |
| Alerts after edit/replace/resume | 18: scope versions, episode/reset behavior and current-state dispatch checks |
| Release profile/store coverage | 31: included profiles/stores/platforms and explicitly accepted limitations |

These are executable detail/dependency gates, not permission to choose contradictory defaults. Store access remains disabled until document 12's enablement evidence exists. A title-only mock cannot demonstrate supported cross-store tracking.

Agents read this document with the assigned task and relevant authorities, inspect existing shared services/constraints, implement only satisfied dependencies, and record unresolved blockers. Map tests/evidence to [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md), phase tasks and progress/handoff when implementation occurs. Do not borrow Saar reference schemas or completion records. Only this requested specification is authored now.
