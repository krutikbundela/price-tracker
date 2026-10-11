# 16 — Price Normalization and Data Quality

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date / reference check | 2026-10-01 |
| Status | Proposed domain specification; not implemented or live-validated |
| Applies to | Money, price components, source time, availability, quality, comparison and historical eligibility |
| Intended location | `Documents/16_Price_Normalization_and_Data_Quality.md` |
| Budget | Shared self-hosted backend; no required paid data-cleaning service |

## 1. Purpose and authority

Turn attributable source facts into exact, explainable observations. Define when an amount can participate in a comparison, historical calculation or alert, and why other amounts must remain excluded.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [database design](05_Database_Design.md), [system architecture](09_System_Architecture_and_Data_Flow.md), and documents [12](12_Store_Integration_and_Data_Access_Policy.md), [13](13_Product_Catalog_and_Variant_Matching.md), [14](14_Price_Collection_and_Store_Adapter_Spec.md) and [15](15_Scheduling_Queues_and_Retry_Policy.md).

This document owns price meaning, exact normalization, availability, observation/cache time, freshness, anomaly handling, correction and comparison eligibility. Document 13 owns product equivalence. Document 14 owns acquisition/extraction; document 15 owns runs/retries. Documents 17–18 own historical formulas and alert episodes. Documents 20/25/26/30 own security, exact persistence/API and retention/recovery.

Behavior and proposed policy values below are implementation inputs. Exact enums, schemas, bounds and migrations belong in documents 25–26. No new provider support, tested accuracy or savings guarantee is established here.

## 2. Invariants and independent dimensions

1. Missing or failed extraction never becomes a zero-price observation.
2. Preserve currency, product/package, seller/context, price basis, availability, time and provenance with every fact.
3. Never infer universal eligibility for a coupon, bank, membership or personalized price.
4. Unknown fees/tax remain unknown; absent fields do not mean free delivery or included tax.
5. Use exact monetary arithmetic. Display rounding cannot change ranking or thresholds.
6. Compare equivalent purchases and compatible contexts on one explicit price basis.
7. An accepted fact can be unusable for a current comparison without being an extraction failure.
8. A later failed attempt does not refresh or overwrite a prior observation.
9. Current state cannot cherry-pick an older attractive amount over newer contradictory availability or identity evidence.
10. Corrections preserve provenance and invalidate dependent outputs; they do not silently rewrite history.

Keep separate: acquisition outcome, identity match, availability, amount validity, price-basis completeness, quality review, freshness, source rights and private tracking lifecycle. A single `valid` or `status` Boolean cannot explain them all.

## 3. Normalization pipeline and acceptance outcomes

The shared server pipeline processes the adapter envelope in this order:

1. Verify trusted run/attempt/claim and current source/target identity authority.
2. Validate bounded envelope/schema/provenance and selected product/context evidence.
3. Establish currency and source amount roles/locale grammar.
4. Parse exact amounts/components without filling unknowns or double-applying adjustments.
5. Classify availability, conditions and monetary basis.
6. Establish trusted observation/source/cache time and freshness evidence.
7. Apply structural, arithmetic and anomaly checks.
8. Produce attributable accepted facts or a non-fact/review outcome, with reasons and normalization version.
9. Finalize atomically with run/attempt and durable evaluation/invalidation intent under document 15.

| Outcome | Persistence and use |
|---|---|
| Accepted priced fact | Exact attributable amount/context preserved; current/history eligibility still checked separately |
| Accepted availability-only fact | Explicit stock state with unknown amount; never stored as a zero amount |
| Accepted restricted fact | Known conditions/partial components retained where permitted; excluded from incompatible uses |
| Review/quarantine candidate | Bounded evidence retained only if permitted; no eligible canonical price until resolved |
| Invalid/non-fact extraction | Failed attempt/diagnostic only; prior facts are not refreshed |

Preserve useful availability when price extraction fails only if availability and identity are independently dependable. A critical identity conflict invalidates the whole candidate. Document 25 must represent these outcomes and reviews explicitly rather than storing arbitrary untyped payloads.

## 4. Currency and exact money representation

Baseline enabled currency is INR, with two decimal minor-unit places. RBI identifies one rupee as one hundred paise. [S02] Use a versioned explicit currency registry; adding other currencies requires their verified scale, parsing and comparison contracts. No exchange-rate service or currency conversion is included.

Persist canonical amounts as integer minor units with explicit currency; use PostgreSQL `bigint` and server `BigInt` or another exact representation. PostgreSQL documents exact integer/numeric types and inexact floating-point types. [S01] Public JSON uses decimal integer strings, consistent with document 06; clients cannot reinterpret INR `180000` as 180,000 rupees.

For an established two-place INR amount:

`minor units = whole rupees × 100 + exact paise`

Do not use `parseFloat(value) × 100` followed by rounding. Parse validated decimal digits and scale directly. Source-provided integer minor units are accepted only when the route schema explicitly establishes that unit.

| Source amount | Normalized INR minor units | Condition |
|---|---|---|
| `1800` | `180000` | Source field is established as major units |
| `1800.5` | `180050` | One fractional place is padded |
| `1800.50` | `180050` | Exact two-place representation |
| `1800.500` | `180050` | Only trailing zero precision is discarded |
| `1800.505` | No canonical amount | Nonzero excess precision; do not silently round |
| `180000` | `180000` | Only if source field explicitly denotes minor units |

Validate nonnegative finite amounts and configured product/source bounds before storage. Maximum storage representation cannot exceed signed PostgreSQL bigint bounds; document 25 freezes exact application limits, component bounds and quantity scales. Unbounded numeric strings, overflow, `NaN`, infinity, exponent notation and negative payable values are rejected by baseline grammar.

A zero listed/payable amount is quarantined by default. A permitted genuine free-product route requires explicit profile evidence, independent verification and an approved zero-price capability before eligibility. No missing selector, empty string, failed request or “free shipping” text can satisfy that capability. A known zero **fee** is valid when its free/waived status is established.

## 5. Locale-aware parsing and source roles

Each adapter route declares its accepted locale grammar and source-unit roles. Normalize approved whitespace/group separators/currency tokens only under that grammar. Do not remove every nondigit character and assume the remainder is a price.

| Input | Required handling |
|---|---|
| `₹1,799.00` | Accept only with established INR context and compatible grouping grammar |
| `1,23,456.78` | Accept under declared Indian grouping grammar, not an arbitrary global comma rule |
| `1,799` | Interpret only under declared separator/scale convention |
| `1.799,00` | Unsupported unless that route's locale grammar explicitly supports it |
| `From ₹999`, `₹999–₹1,499` | Range/starting price, not one selected-variant payable amount |
| `10% off`, `Save ₹200` | Adjustment/reference evidence, not a product listing price |
| Crossed-out MRP plus current amount | Preserve distinct roles; do not select the lowest numeral indiscriminately |
| `Free delivery` | Known zero delivery only for its established conditions/context |
| Approximate or conflicting currency/amount text | Review/invalid, never guessed |

Preserve the bounded safe source value and interpretation/version where permitted. Numeric JSON conversion must not lose precision before validation; document 14's extraction contract supplies exact lexical/integer meaning. Client-submitted amount fields are not retailer observations.

P02 implements a separate [portable client draft helper](26_API_Contract_Spec.md#portable-inr-draft-helper--p02-2026-10-11). Its deliberately stricter user-commit grammar rejects every fraction longer than two digits, including trailing zeros; it does not replace the source-route precision policy above or grant a source parsing/collection capability. The existing Minor bound remains unchanged.

## 6. Price components and unknown semantics

| Component | Meaning | Required evidence |
|---|---|---|
| Listed product amount | Amount for one intended package/configuration in the supported public offer | Selected variant, quantity and unconditional/conditional status |
| Reference/MRP | Advertised reference value | Role attribution; not a historical baseline |
| Delivery | Charge for the specified supported purchase/context | Known amount or explicit free/unknown/conditional state |
| Mandatory additional fees | Required handling/platform/other charge | Amount, application scope and completeness |
| Tax | Included, separately required, or unknown | Route/context evidence; no legal assumption from country alone |
| Unconditional adjustment | Established universally applied adjustment for that purchase/context | Whether already included in listed amount and exact effect |
| Conditional offer | Amount/discount requiring eligibility/action | Conditions, computation scope, expiry if known and evidence |

Use explicit known value, unknown and not-applicable states. A missing fee field is unknown, not zero. Not-applicable requires evidence that the component cannot apply to this supported purchase. Unknown means “not established,” not necessarily “a charge exists.”

Preserve component scope: item, package, delivery or entire order. A charge quoted for a multi-item basket is not automatically the charge for buying this one product. Do not allocate fees proportionally without an approved calculation contract.

Tax inclusion and mandatory-fee completeness are part of basis/context. Unknown tax treatment cannot be equated with a known tax-inclusive or tax-exclusive amount. Source profiles must establish compatible listed-price semantics before qualified ranking.

## 7. Canonical comparison bases and arithmetic

Support these distinct concepts; document 18/26 freezes which are selectable in the approved release:

| Basis | Eligibility | User-facing meaning |
|---|---|---|
| Unconditional listed product amount | Exact selected purchase, compatible listed/tax semantics, no unresolved qualifying condition | Observed product price; fees may be unknown |
| Known mandatory-fee total | All required components/adjustments/tax treatment established for the supported purchase/context | Observed product-plus-known-required-cost total |
| Conditional offer amount | Eligibility-dependent amount with attributable conditions | Offer information shown separately; not default unconditional ranking/alerts |

For an established net listed amount, calculate:

`known total = net listed amount + required delivery + required extra fees + required tax not already included − unconditional adjustment not already included`

Compute only when every required component and application scope is established. Record how completeness is established; summing available fields alone does not prove no other mandatory charge exists. A provider's complete total can be used only under an approved exact total-basis schema/context, with contradictions checked.

Discounted displayed product price may already include an unconditional adjustment. Never subtract the advertised saving twice. Do not subtract loyalty points, cashback paid later, trade-in value, EMI cost reduction or a conditional coupon from today's unconditional payable amount. Negative results or inconsistent component sums are review failures, not amounts to clamp to zero.

Comparisons, historical series and rules name their basis. Never choose listed amount for one store and total for another within one qualified ranking. No default fallback from unknown total to listed amount can satisfy a total-based rule. Every total remains an observed-context value, not a guaranteed personal checkout price.

## 8. Conditional offers and action requirements

Store separately: offer type, exact effect/amount when established, requirements, source validity period if known, attribution and what remains unknown. Relevant conditions include payment instrument, membership, login, account eligibility, coupon application, minimum basket, quantity, subscription or region.

An advertised coupon that any person might apply is still action-dependent. Baseline does not assume it was applied or the user qualifies. Unknown eligibility cannot satisfy an unconditional target rule. Conditions are never inferred from the owner's private catalog or a product name.

Do not combine offers unless source evidence establishes stacking, order, caps and scope. A bank discount with a maximum amount cannot be computed correctly from its percentage alone. Missing expiry means unknown expiry, not an unlimited offer lifetime; source freshness/rights still apply.

If only a conditional amount is exposed, return that restricted fact with no unconditional amount. Do not calculate an invented “normal price” by reversing a guessed discount. Membership credentials, retail login, private coupons and personalized eligibility collection are outside the baseline access policy.

## 9. Availability and current purchase state

| Descriptive state | Meaning | Current purchase ranking |
|---|---|---|
| Available | Attributable selected offer is publicly orderable under supported conditions | Can qualify if all other gates pass |
| Out of stock | Explicit selected purchase unavailable | Excluded even if an amount is displayed |
| Unavailable/removed | Established listing/offer removal or unsupported purchase state | Excluded |
| Unknown | Stock/orderability not established | Excluded from qualified purchasable ranking |
| Unsupported conditional state | Preorder/backorder/limited eligibility not covered by approved profile | Separately labeled and excluded by default |

Do not infer availability from HTTP 200, an enabled-looking button alone without route evidence, or the absence of an error. A network timeout and a 404 error page are attempt outcomes, not automatically stock facts. Selected variant and supported region/context must match the availability evidence.

An accepted newer out-of-stock or unknown-availability fact prevents an older in-stock price from appearing currently purchasable. The older price can remain visible as “last known price” with its own time/basis where allowed, outside the qualified current ranking.

## 10. Time model and cache evidence

| Time | Meaning |
|---|---|
| Scheduled due | Nominal backend occurrence; never a source observation time |
| Acquisition start/response finish | Trusted transport timing for the accepted response |
| `observed_at` | Backend-recorded successful response completion instant for this fact |
| Received/committed | Server receipt/persistence timing; not a replacement for observation time |
| Source quote/update time | Attributable source event time with its documented meaning |
| Freshness basis | Conservative known/bounded age anchor for current-use checks |
| Use/retention expiry | Source rights/configuration deadline, independent from collection cadence |

Assign observation time from the trusted transport/worker clock tied to the attempt; do not accept arbitrary timestamps from a client or adapter text. It must fall within the authorized acquisition interval with the documented clock allowance. Preserve monotonic duration evidence and flag inconsistent server clock behavior rather than sorting by an untrusted future instant.

Initial backend clock-skew allowance is five seconds against database time, separate from the source-time allowance below. Establish acquisition timing from a database-time reference and monotonic elapsed duration. A slightly future completion estimate within the allowance is capped at trusted receipt time; a larger discrepancy holds the timing evidence for operational review. No accepted observation is assigned a future instant merely to keep it fresh longer.

A route must distinguish an actual quote timestamp from unrelated product-edit time or HTTP response time. Initial maximum accepted future source-time skew is 120 seconds: within that bound preserve the source value with a skew flag, but never move the freshness basis into the future; beyond it require review. Missing timezone or ambiguous date meaning is not guessed.

RFC 9111 describes HTTP response age/freshness using cache evidence such as `Age` and `Date`. [S03] That protocol does not prove the retailer's product quote changed at HTTP response time. Validate response/cache-age handling in transport, preserve known evidence and apply the route's source-data meaning separately.

A current price requires a validated route freshness model: attributable quote time, trustworthy cache-age evidence, or an evidenced bound on how old the returned public data may be. Unknown/unbounded source age cannot be advertised as fresh merely because the fetch just finished. The UI can still label a permitted fact “checked at” while explaining source age is unknown and excluding qualified current use.

Set freshness basis no later than observation time. Where several trustworthy age constraints apply, use the conservative oldest applicable basis/bound. A source quote acquired at 12:20 with known age twenty minutes has freshness basis no later than 12:00, while its actual observation remains 12:20. Do not backdate a new check into a missing historical slot.

HTTP 304, client refetch, projection rebuild, replay or local cache access does not reset observation/freshness times. Conditional revalidation that creates a new freshness event is outside baseline until an explicit source/time contract is approved.

## 11. Freshness policy and boundary rules

For an accepted price fact, snapshot the effective collection interval and route current-price maximum age. Initial cadence-derived allowance is:

`cadence allowance = 2 × interval + 5 minutes`

`stored freshness lifetime = min(cadence allowance, route maximum age, 2 hours)`

The route maximum age is mandatory validated configuration; the two-hour value is a proposed project ceiling, not provider cache permission. Source/data-use expiry and identity-evidence expiry are additional independent gates. A thirty-minute interval permits at most 65 minutes by cadence; an hourly interval is capped at 120 minutes before stricter route limits.

At read/evaluation/dispatch time, a price is fresh only while:

`now < freshness basis + applicable freshness lifetime`

Equality is stale. Future basis is invalid. Current stricter route rules can shorten the stored lifetime; longer cadence, relaxed configuration, slower server capacity or a failed check must not extend an already recorded fact's expiry. A genuinely new acceptable acquisition is needed to renew freshness.

Expose observation age, freshness state/reason and valid-until where appropriate. Cache/client refresh intervals are separate. Source suspension, missing identity evidence, revoked data use or unsuitable availability can exclude a price while its age is still within this lifetime.

Current staleness does not invalidate historical truth. History evaluates whether the fact was dependable at acquisition and remains permitted to retain/use, not whether yesterday's fact is fresh today. Facts already stale/unknown-age when acquired do not silently enter a fresh-observation baseline; document 17 must state any separately labeled use.

## 12. Selecting current facts and preventing fallback errors

Read models identify latest attempt, latest accepted fact/availability and last accepted priced fact separately for each target identity/context segment. They use trusted observation time and deterministic tie-breakers, not commit order.

A current priced candidate must be consistent with the latest authoritative accepted state. Do not search backward for the cheapest eligible historical observation after a newer accepted fact says unavailable, has an unknown payable basis or invalidates identity. Preserve older amounts only as explicitly historical/last-known information.

A transient failed attempt supplies no replacement stock/price fact; an older accepted fact may remain current until its existing freshness/rights gates expire, with the failed check shown separately. Critical parser/identity/policy invalidation immediately excludes affected facts as applicable, even before another accepted observation appears.

Initial same-observation-time tie-break is later durable acquisition-admission sequence, then stable observation ID, provided source quote/version ordering is not contradictory. Document 25 freezes the sequence and indexes; UUID lexicographic order alone does not represent time. A source returning an established older quote/version cannot advance current quote authority over a newer one; document 14's route ordering rules must be preserved.

Late accepted facts may remain historical if permitted, but cannot overwrite newer authoritative current state. Replays do not allocate a new ordering position. Document 17/18 governs late-arrival recalculation; failure or projection refresh must not masquerade as a new qualifying price observation.

## 13. Comparison eligibility, partitions and ties

For one owned item and explicit basis, the server applies these gates:

- Current authorized private association/lifecycle and selected scope.
- Confirmed match for current intended/source identity revisions.
- Permitted source use, usable route and current evidence/controls.
- Equivalent exact purchase/package and supported offer/context semantics.
- Same currency, compatible tax/component basis and material public context.
- Accepted noninvalidated amount with no unresolved critical quality hold.
- Dependable current source age/freshness and available selected purchase.
- Required component completeness and unconditional eligibility for the selected basis.

Partition incompatible contexts rather than force a single cheapest ranking. Document 13's seller/default-offer rules determine which different sellers can represent comparable purchases; shared collection identity need not be equal across two stores, but material comparison context must be compatible.

Rank exact canonical amounts ascending within an eligible partition. Return every lowest-price tie with equal rank; stable store/listing order is only presentation, not evidence that one tied store is cheaper. Different currencies never share a numerical minimum.

Return all tracked rows with exclusions/reasons where authorized, plus eligible count, requested/effective scope, basis and data cutoff. If none qualify, return “No comparable current price.” “Lowest” means lowest eligible observed amount among those tracked listings, not the whole market.

### Required fee example

| Listing | Product amount | Delivery | Listed-price comparison | Mandatory-fee total |
|---|---|---|---|---|
| A | INR 1,750 | Unknown | Can qualify if listed-basis gates pass | Unknown; excluded from total ranking |
| B | INR 1,700 | INR 100, with all other required components established | Lower listed amount than A | INR 1,800 |

The app may show B's known observed total, but cannot claim B has the lowest final cost across A and B because A's required total is unresolved. Labels must identify the comparison population/basis and exclusions. It cannot compare A's INR 1,750 listed amount directly with B's INR 1,800 total and call A cheapest.

## 14. Structural validation and anomaly review

Reject missing/wrong identity, incompatible currency, malformed amounts, impossible/contradictory package attributes, overflow, unsupported price ranges, duplicate conflicting critical fields and inconsistent component arithmetic. Do not automatically replace a disputed field with the value that makes the calculation work.

MRP below current amount is a warning/review according to its attributed role, not proof that the real current amount must equal MRP. A large discount can be real; anomaly checks identify uncertainty, not fraud or guaranteed error.

Initial large-change review policy compares a new amount to the latest accepted dependable nonheld amount for the **same** target/context/currency/basis within the previous 24 hours. Flag a critical hold if both are true:

`absolute change ≥ 50% of the earlier amount`

`absolute change ≥ INR 100`

Implement the percentage boundary with exact integer/rational arithmetic. An absent/zero earlier amount is not divided by; use structural/zero/bounds rules instead. Other currencies/profiles need approved equivalent thresholds before enablement. Do not compare a total to a listed amount or a different package/seller segment.

This is a proposed conservative policy and can delay a real unusually large discount. Preserve an attributable candidate as reviewed/held evidence where rights permit; do not create a bargain alert, use it in a baseline, or fall back to a more attractive interpretation. Mark current comparison as awaiting quality review rather than presenting the older amount as the confirmed current offer.

Persist a versioned quality barrier for the affected target/context/basis when the hold is established. Reads/evaluation apply it immediately; an older accepted amount cannot bypass the barrier just because the held candidate is outside the observation table. A later genuinely acceptable quote may supersede that candidate for current display, but does not retrospectively validate the held candidate. Document 25 freezes ordering and conditional transitions for concurrent quote/review arrival.

Release requires independently attributable evidence that identity, basis and amount are correct, through a documented operator/approved validation procedure. Repeated identical output from the same parser is not independent proof. No automatic extra retailer request bypasses normal admission/budgets. Document 25 must represent the held candidate/review and any later acceptance without violating one accepted observation per logical run.

## 15. Correction, invalidation and normalization versions

Store normalization/rule/profile/adapter versions and the permitted inputs needed to explain the result. A normalization-version change does not silently mutate old observations or reinterpret their currency units.

Reviews identify affected observation/candidate/identity, actor or system authority, reason, evidence, time and version. Operator corrections require attributable source evidence; users cannot type an arbitrary replacement retailer price through catalog editing. Private match reviews follow document 13 and do not modify public source facts.

For a false observation, append an invalidation/correction decision and exclude it immediately from current ranking, baseline and rule evidence. Recompute affected outputs through durable bounded intent. Preserve the original fact and explanation only within permitted retention.

A corrected replacement fact needs explicit provenance and original observation/source-time meaning. It does not count as a new fresh source check merely because review happened today. Never relabel an old flavor/pack as a new target. Reviews/events refer to original identity segments and versions.

Review acceptance does not revive an expired worker claim or rerun acquisition. Use an authorized review transaction with current identity/rights checks and original run provenance. If the run already has an accepted availability-only observation, enrich its interpretation through the correction/review model rather than appending a second accepted observation for that run. A previously unaccepted candidate can acquire at most one accepted observation under the same uniqueness invariant; an aged accepted candidate remains historical if current freshness has expired.

If an alert was already provider-accepted using subsequently invalidated evidence, retain the corrected activity explanation where allowed. Do not claim the external message was undone. Automatic correction messages are outside this specification and require document 18 scope/authorization.

## 16. Historical and alert-use boundaries

History and buying signals consume attributable eligible facts for an explicit identity/context/currency/basis/window. MRP is not “usual price”; unknown fees, conditions, out-of-stock amounts, critical holds and invalidated facts do not silently become an unconditional baseline.

Document 17 freezes sampling/weighting, coverage, aggregation, gaps and whether compatible targets can be combined. A new collection frequency does not redefine usual price by giving one store more weight through more rows. Repeated unchanged amounts from distinct runs remain real observations; document 17 decides their temporal weight.

Rules state basis and currency. Listed-based thresholds use eligible unconditional listed amount even when fees are unknown, with that limitation visible. Total-based thresholds wait for an eligible known total. A missing total, unknown condition, stale fact or changed variant cannot satisfy the rule.

Document 18 owns inclusive/exclusive target boundaries, initial enablement, episode/cooldown, pause/resume and dispatch. Its examples must use these exact canonical amounts and current-use gates. Delivery/evaluation rechecks expiry/rights/identity/current-state evidence; queuing a message is not permission to use it forever.

## 17. API, UI and shared implementation requirements

Place normalization/quality logic in shared server collection/comparison services. Pure exact-money parsing is testable with bounded inputs; authoritative source interpretation, ownership and eligibility remain backend responsibilities. Both clients receive consistent canonical amounts/ranks/exclusions.

| Read-model concept | Required information |
|---|---|
| Money | Exact minor-unit string, explicit currency/basis, known/unknown component state |
| Identity/context | Selected variant/package, seller/public context and match readiness |
| Freshness | Observation/source-age meaning, stale/unknown-age reason, valid-until and latest attempt separately |
| Availability | Current accepted state and last-known amount distinction |
| Quality | Safe hold/invalidated/insufficient-evidence reasons and corrective action |
| Comparison | Scope/partition, eligible count, ties, basis, cutoff and exclusions |
| History | Original series/basis/period, reviews and dependable coverage |

Documents 25/26 freeze fields, machine enums/errors and bounds; this table is not a second DTO schema. Return `null` with semantic reasons for unknown amounts, not an empty string, zero or generic success flag.

Formatting preserves exact value and currency. Different grouping/style across web/native is allowed; arithmetic, thresholds and ranking are identical. Client formatters must avoid converting arbitrary bigints into unsafe JavaScript numbers. If charts use bounded approximate plotting coordinates, exact labels/tooltips/accessible summaries remain authoritative and conversion limits are documented.

Keep freshness/fees/conditions beside the displayed amount. Do not hide unknown costs behind a “best deal” badge. Follow document 08's accessible review/errors and document 07's owner-scoped cache invalidation. Refetching a chart cannot change observation time or release a quality hold.

## 18. Deterministic examples and acceptance evidence

All amounts/stores/times here are synthetic fixtures, not real retailer quotes.

| Case | Expected result |
|---|---|
| INR `1799.00`, `1800.00`, `1801.00` | Exact `179900`, `180000`, `180100`; threshold behavior then follows document 18 |
| Known free delivery versus missing delivery field | Zero established fee versus unknown fee; never interchangeable |
| Product INR 1,800 with “save INR 200” already reflected | Listed amount stays INR 1,800; do not subtract again |
| MRP INR 2,500, unconditional INR 1,800, bank offer INR 1,600 | Preserve three distinct roles; default eligible listed amount is INR 1,800 |
| One 1 kg pack versus two 500 g packs | Product matching excludes substitution despite equal total mass |
| Newer accepted out-of-stock after in-stock price | No currently purchasable ranking from older amount |
| Transient timeout after a fresh fact | Fact keeps original times/expiry; failed attempt shown separately |
| Thirty-minute cadence, no stricter route bound, basis 10:00 | Fresh before 11:05; stale at exactly 11:05 |
| Same fact then changed cadence to hourly | Previously stored expiry is not extended |
| Acquired 12:20, established source age twenty minutes | Observation 12:20; freshness basis at most 12:00 |
| HTTP 304 or client refetch | No new observation/freshness timestamp |
| INR 2,000 to INR 1,000 within 24 hours, otherwise same basis | Exact 50% and ≥ INR 100 boundary triggers quality hold |
| Corrected held fact accepted later | Original acquisition time retained; no new-source freshness claim |
| Equal eligible amounts A/B, C invalid | A/B share lowest rank; C excluded with reason |

Implementation tests must cover locale grammar, exact decimal/unit conversion, overflow/precision/zero cases, double discounts, fee completeness, conditional stacking, source/cache/future time, precise expiry boundaries, newer unavailable/unknown state, late arrivals, anomalies and review release. Real isolated PostgreSQL tests verify one accepted observation per run and concurrent invalidation/read/finalization.

Map to FR-PRICE-001–FR-PRICE-006, FR-COLLECT-005/007, FR-HIST-001–FR-HIST-006, BR-001–BR-005/BR-008, and UJ-010/UJ-013–UJ-017/UJ-020/UJ-025 in [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md). Document 28 owns fixture records and independently calculated expected outputs. Ordinary tests do not fetch retailers or send notifications. All checks in this document are **NOT RUN**.

## 19. Implementation dependencies and agent handoff

| Dependency | Must be frozen before dependent implementation |
|---|---|
| Route evidence | Document 14: actual amount roles/grammar, tax/basis completeness, availability, quote/cache age model and identity revalidation |
| Executable model | Document 25: money/quantity bounds, unknown/component schemas, time/order fields, held candidates/reviews, immutable version/provenance and constraints |
| Public contracts | Document 26: basis/currency selectors, rank partitions, exclusions, exact DTOs/errors and revision/cutoff semantics |
| Historical formulas | Document 17: eligibility-at-acquisition, weighting/coverage, held/conditional/old-age facts and correction recomputation |
| Alert rules | Document 18: supported basis, boundaries/episodes, current evidence and uncertain/corrected-message behavior |
| Retention and operations | Documents 12/20/30: lawful permitted raw/canonical/evidence use, expiry/cleanup, restore and review authority |
| Release settings | Document 31: included currencies/profiles/bases and disclosed quality-review limitations |

The INR registry, freshness ceiling/formula, future-time allowance and anomaly thresholds are proposed project decisions here. Validate source compatibility and measured behavior; revise affected specifications deliberately if approved changes are necessary. Unknown source age or incomplete basis is a named capability blocker, not a prompt to invent defaults.

Agents read this document and owning phase dependencies, reuse established exact-money/normalization/review services, and keep store exceptions inside reviewed route specifications. Record actual evidence, synchronize contracts and trace to [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Update phase/progress/handoff only when implementation is completed and verified. Only this requested document is authored now.

## 20. Official references and limitations

Sources checked on 2026-10-01:

| ID | Official source | Evidence scope |
|---|---|---|
| S01 | [PostgreSQL 18 numeric types](https://www.postgresql.org/docs/18/datatype-numeric.html) | Exact/inexact representations and integer bounds |
| S02 | [RBI currency FAQ](https://www.rbi.org.in/scripts/FS_FAQs.aspx?Id=136&fn=2753) | INR/rupee and hundred-paise subdivision |
| S03 | [RFC 9111 — HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html) | Response age/freshness concepts, distinct from product-quote meaning |

These sources do not prove that a retailer exposes exact fees, fresh prices or usable historical rights. Freshness/anomaly policy and normalization boundaries are project design decisions. No live source, actual normalizer, corrected observation, comparison or notification was validated.
