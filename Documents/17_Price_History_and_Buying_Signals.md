# 17 — Price History and Buying Signals

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed calculation specification; not implemented or live-validated |
| Applies to | History queries, coverage, baselines, charts, buying signals and decision evidence |
| Intended location | `Documents/17_Price_History_and_Buying_Signals.md` |
| Budget | Existing PostgreSQL/backend; no required analytics service or prediction API |

## 1. Purpose and authority

Explain how recorded prices changed and whether a currently eligible price is below a dependable recorded baseline. Show scope, missing coverage and uncertainty rather than predicting an absolute best future purchase time.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [database design](05_Database_Design.md), [architecture](09_System_Architecture_and_Data_Flow.md), [store policy](12_Store_Integration_and_Data_Access_Policy.md), [matching](13_Product_Catalog_and_Variant_Matching.md), [collection](14_Price_Collection_and_Store_Adapter_Spec.md), [scheduling](15_Scheduling_Queues_and_Retry_Policy.md), and [normalization](16_Price_Normalization_and_Data_Quality.md).

This document owns historical scope, supported-time intervals, weighted baseline, coverage/readiness, summaries, chart aggregation, current buying-signal calculations and reproducibility. Document 18 owns rule thresholds/settings, episodes, cooldowns and delivery. Documents 20/25/26/30 own privacy, exact records/API, retention and recovery.

Formula and bounds below are proposed project decisions. They are not evidence that a retailer permits history or that a recommendation was tested. Exact schemas and release inclusion are frozen in documents 25/26/31 before dependent implementation.

## 2. Questions the feature answers

| Question | Supported answer |
|---|---|
| What prices have we recorded? | Attributable observations with source, identity, basis, time and coverage |
| Which current tracked listing is cheapest? | Document 16's eligible same-basis comparison, with ties and exclusions |
| Is this store's current price below its usual recorded level? | Comparison with that target's time-weighted historical median, if ready |
| Is this a recorded low? | Scoped observed minimum over an explicit retained period |
| Should I buy now? | An explainable current evidence signal; checkout remains external |
| Will the price fall tomorrow? | No prediction or guaranteed answer |

Do not substitute MRP, advertised discount percentage, all-market claims, another user's private catalog or synthetic data for historical evidence. Missing history produces an unavailable signal, not a neutral numerical score that looks computed.

## 3. Series identity, ownership and historical scope

A series is one source target/identity segment, currency and canonical price basis. Distinguish listed amount from known mandatory-fee total. Conditional offers may have separately labeled detail, but are not the unconditional baseline. Different package/flavor/model/seller segments and materially incompatible public contexts cannot become one continuous series.

An owner accesses a series through an authorized private association or explicitly retained detached/previous-identity scope. No public history-by-target-ID endpoint is assumed. Shared permitted history may predate the owner's attachment; display source collection start and personal tracking start separately. It does not mean this owner tracked the product earlier.

Identity edits/replacements keep older segments clearly separated. A graph selection can overlay compatible store series, but cannot relabel the old 2 kg series as today's 1 kg item. Permission and retention gates apply to every source/derived use, including old detached associations and imported data if separately approved.

Baseline is **per target**, not a pooled list of rows across stores. A newly added cheaper store cannot make another store's past price suddenly become that new store's “usual.” Product-level presentation identifies which listing's baseline is being assessed.

## 4. Time windows, query cutoff and knowledge version

Use half-open windows `[start, end)`, UTC instants, and one fixed data cutoff per calculation. UI labels may use the owner's timezone, but UTC baseline-day boundaries are explicit. DST does not change baseline day duration.

Initial history presets are trailing 7, 30 and 90 days. Custom range is at most 366 days, subject to retained authorized data and query bounds. A requested range is not proof that collection existed throughout it. Return requested/effective scope, first/last actual observation and missing portions without inventing records.

Current buying signals are evaluated as of the backend cutoff `t`, separately from the user's chart selection. Changing the chart from seven to ninety days does not silently change a rule's baseline or today's default signal.

Read bounded multi-query history/calculation inputs within one short read-only Repeatable Read transaction, or one equivalent single-statement snapshot. PostgreSQL documents the stable snapshot behavior of Repeatable Read. [S01] This is a read consistency choice, not a substitute for lifecycle locks during alert writes/dispatch.

Close the transaction after loading bounded permitted inputs, then calculate from that immutable set. Record observation/review/policy/scope versions represented by the snapshot. A wall-clock cutoff or maximum generated sequence alone does not reconstruct what was committed/known: later backfilled observations or corrections may change results. Exact replay requires saved input/version evidence under section 16.

Before returning a private result or committing a derived effect, recheck applicable current ownership, rights, identity and invalidation revisions against those loaded. A conflicting revocation/correction requires bounded recalculation or suppression with a typed changed-state reason, not publication as current. Document 18 still applies its separate serialized rule/dispatch authorization boundary; a read snapshot cannot lock policy indefinitely.

## 5. Historical input eligibility

Historical price inputs must have established identity/context/currency/basis, exact accepted amount, attributable availability, dependable source age at acquisition, and no applicable critical invalidation/quality hold. They must remain permitted to retain and use for the requested calculation.

| Condition | Treatment |
|---|---|
| Currently stale but dependable when acquired | Can remain valid history within rights/retention |
| Already stale or unknown/unbounded source age when acquired | Separately labeled information; excluded from default baseline |
| Out-of-stock/unknown availability | Show availability/gap where permitted; exclude priced baseline |
| Conditional-only or incomplete total | Exclude from an unconditional/known-total baseline |
| Invalidated/held/identity-conflicting fact | Exclude; preserve allowed diagnostic explanation |
| Repeated same amount in distinct runs | Keep real observations; weight by supported time, not row count |
| Retry/replay of one run | One accepted observation, not added weight |
| Manual/imported/test data | Outside default automated-store baseline unless separately specified and attributed |

Current source collection suspension does not automatically erase permitted historical display. Historical rights and current-price eligibility are separate. Review/retention changes may remove calculation inputs even when their amounts were technically valid.

## 6. Supported-time interval construction

For one target/basis, order accepted facts and relevant barriers by trusted observation/event time and document 16's deterministic ordering. Treat a valid price as a **bounded model of supported time**, not proof that the retailer held that amount continuously between checks.

For eligible fact `i`, with amount `p_i` and observation time `o_i`, construct:

`interval start = o_i`

`interval end = minimum(next authoritative fact/barrier time, recorded freshness expiry, applicable evidence/use boundary, query end)`

Clip to the requested/effective window and retain only positive duration. Use the recorded freshness lifetime/basis from document 16; a source's old quote age may leave only a short support interval after acquisition. No support is assigned before the fact was actually observed.

A newer unavailable/unknown-basis fact, quality barrier, identity change or invalidation ends earlier support as applicable. A failed transient attempt supplies no replacement price; earlier support can continue only to its existing expiry, with failure metadata visible. Critical parser/policy/identity barriers end usable support, not just the next plotted point.

Look back before window start only far enough to load a qualifying boundary fact still supported at that start. That fact can contribute clipped support, but remains an observation outside the window and is not invented as a new point at the boundary. The history response distinguishes carried support from in-range observations.

Coalesce adjacent intervals with identical amount and compatible evidence meaning for calculation efficiency, preserving contributing IDs. Never extend across a gap/barrier. Denote covered duration as the union of valid intervals; overlapping same-target intervals cannot count twice.

More frequent unchanged checks partition/renew bounded evidence. If their supported union is unchanged, they do not change price weight. Different actual evidence/coverage or cadence-dependent expiry can legitimately change support; the algorithm does not claim every differently sampled dataset has identical information.

## 7. Baseline window and readiness requirements

The default formula version is conceptually `time-weighted-median-v1`. Its requested lookback is thirty complete UTC days, excluding the current UTC day so today's new price does not immediately lower its own reference.

Let:

- `E` be UTC midnight starting the day containing evaluation cutoff `t`.
- `R = E − 30 days` be requested baseline start.
- `F` be the first eligible automated observation time in the current target/basis identity segment under available permitted history.
- `S = min(E, max(R, first UTC midnight at or after F))` be effective baseline start; if no eligible `F` exists, use `S = E`.

The effective baseline is `[S, E)`, empty when `S = E`. An exact midnight first observation can start that day; a midday first observation begins full-day baseline coverage the next UTC midnight. Disclose any shortening from the requested thirty days. No earlier rows are manufactured.

Baseline is ready only if **all** requirements hold:

| Requirement | Proposed threshold |
|---|---|
| Effective full-day span | At least 7 complete UTC days |
| Valid supported duration / effective span | At least 70% |
| Qualifying complete days | At least 7 UTC days, each with at least 50% valid supported duration |
| Recent completed-period coverage | At least 50% valid support over `[E − 48 hours, E)` |
| Correctness and rights | Same target/context/currency/basis; usable inputs, versions and permitted historical derivation |

Compute percentages from exact durations, not rounded display percentages. A 69.999% coverage value does not meet 70%. Unknown data is not “time above average” or “time unavailable at a high price”; it contributes no price weight and remains uncovered.

Report full requested-window coverage as well as effective-window coverage. Seven well-covered effective days can permit a signal, but the UI must say it uses seven recorded full days rather than implying thirty days of evidence. Old gaps/retention cannot be hidden by relabeling every last surviving day as a complete long history.

If no ready baseline exists, observations/minimum/maximum can still be viewable. Return explicit reasons and readiness measurements; do not auto-replace the median with MRP, sample mean or another store's baseline.

## 8. Exact time-weighted median

For clipped eligible intervals, group by exact canonical amount. Let `w(p)` be total supported duration at amount `p`, and `W` the sum of all durations.

Sort amounts ascending. The baseline `B` is the smallest amount for which:

`2 × cumulative duration at amounts ≤ B ≥ W`

This defines the **lower weighted median** when exactly half the duration lies at a lower amount. The choice is explicit and deterministic; do not average two adjacent amounts or let a library choose a different median convention.

Use exact integer durations at the model's frozen timestamp precision and exact money. BigInt/rational arithmetic prevents row-count bias or floating-point boundary changes. Grouping does not lose source/evidence references needed for replay. If `W = 0`, no median exists.

### Formula-only example

| Amount | Supported time |
|---|---|
| INR 2,000 | 12 hours |
| INR 1,800 | 36 hours |
| INR 1,900 | 24 hours |

Total weight is 72 hours. INR 1,800 has exactly half the weight, so the lower weighted median is INR 1,800. Adding a thousand identical rows inside the same supported INR 2,000 interval does not increase its twelve-hour weight.

This three-day example tests the formula only and **does not satisfy seven-day signal readiness**. A computed internal median is not automatically a publishable ready baseline.

## 9. Observed summaries and recorded lows

For a requested authorized series/window, return eligible **in-range observed** minimum, maximum, count and their source/time references. Keep attempt counts, coverage duration and availability counts separate. No eligible observation means null summaries with reasons, not zero.

Min/max are exact extrema; they are not weighted statistics. An isolated valid observation can establish a recorded minimum even when coverage is insufficient for a usual-price signal. State the period, scope and evidence limitation.

Supported-time median and observed extrema use distinct semantics. A carried boundary value may influence the time model without being an observation inside the requested range; disclose that distinction. Do not relabel modeled duration as a sequence of actual historical observations.

For a current fact, a **new recorded low** means strictly below all eligible earlier observed amounts for that same series/basis in the named retained comparison period. An equal amount is a tie with a recorded low. Exclude the current observation itself from the “earlier” test, and use documented ordering for same-time facts.

No prior observations means “first recorded price,” not “new all-time low.” Cross-store minimum over compatible selected series can be displayed as a scoped recorded summary with its winning source; it is not a pooled baseline. Baseline default low comparison period is thirty days ending at current observation cutoff, distinct from the complete-day median window.

Never claim “lowest ever” from a selected 30/90-day range or incomplete retained data. Retention, gaps and source additions remain visible even if the current amount is the smallest stored amount.

## 10. Current buying-signal formula and states

Let `P` be document 16's eligible current unconditional amount for one target/basis, and `B` its ready baseline from section 8. Conditions/unknown fees remain visible according to the basis. No signal exists from an ineligible current fact or an unready baseline.

`relative reduction = (B − P) / B`

Initial default meaningful-below-usual threshold is 10%, inclusive:

`10 × P ≤ 9 × B`

Amounts are positive under the baseline normalization policy. No division by unknown/zero baseline is performed. Configurable alert thresholds, if approved, use the same exact predicate with their versioned threshold under document 18.

| Descriptive result | Condition and explanation |
|---|---|
| Current price unavailable | No eligible current amount; report quality/freshness/availability/context reasons |
| Insufficient history | Current amount exists but baseline readiness fails |
| At recorded baseline | `P = B` |
| Above recorded baseline | `P > B` |
| Below baseline, below signal threshold | `P < B` but reduction is less than 10% |
| Meaningfully below baseline | Reduction at least 10%; identify target, basis, period, coverage and threshold |

Recorded-low classification is separate. A new low can be only 1% below baseline; a price 10% below baseline can still exceed an earlier unusually low observation. Do not combine these meanings into an unexplained deal score.

For positive reduction display, truncate to two decimal percentage places, using exact arithmetic; for example basis points can be `floor((B − P) × 10000 / B)`. Classification never uses the formatted value. Above-baseline percentage uses the positive excess in its own labeled branch.

Example: baseline INR 1,800 and current INR 1,620 meet exactly 10%. INR 1,620.01 is below that threshold and displays 9.99%, not a rounded 10.00% that falsely implies qualification. The app informs a choice, not a guaranteed saving or future price forecast.

## 11. Product presentation and multiple stores

First compute the current comparable ranking under document 16. The product detail's default buying signal assesses the current lowest eligible listing against **its own** baseline. It cannot compare one store's current price with another store's past amounts.

If the current lowest listing has no ready history, show that the cheapest observed listing is known but its below-usual assessment is unavailable. Do not substitute a more expensive store's baseline and present it as proof that the cheaper one is a bargain.

For lowest-price ties, show ties and per-listing readiness/results. A ready tied listing can have a source-specific signal while another tied listing lacks history; do not claim a single cross-store usual price. Stable presentation ordering does not create a uniquely cheapest winner.

Other tracked listings can show their own signals independently. Document 18 must freeze whether a product alert assesses only lowest-current candidates or any selected eligible listing; the candidate policy is explicit/versioned and uses these per-target calculations. It must not quietly pool histories or borrow a baseline from a different variant/source.

Multiple-series history shows source-specific prices/gaps. No synthetic per-time cross-store minimum baseline is included in this version. A future composite model needs fixed membership/context, missing-source policy and independent acceptance examples before use.

## 12. Charts, gaps and aggregation

Plot actual observations with identity/source/basis/currency and actual observation time. Provide supported-time/coverage metadata separately. A line segment or step hold is a disclosed visual convention, not a newly observed amount at every instant.

Break connections across unsupported intervals, unavailable states, identity barriers and gaps beyond permitted support. Do not smooth, interpolate, extend to before collection, or connect a known outage as continuous fresh history. The chart can show actual points alongside gap/availability markers; any optional supported-time band is explicitly labeled as a bounded model.

Collection gaps and unsupported model time are distinct. A failed expected check can be shown as a collection gap even while a prior fact retains a short supported interval; failure markers/gap metadata cannot disappear merely because the statistical model carries that prior amount to expiry.

For bounded aggregated views, use UTC-aligned bins. Each bin reports actual-observation min/max/last with their original times/references, observation count, supported/uncovered duration, availability/hold indicators and whether internal gaps exist. Empty bins have no monetary value. “Last” means the latest observed value in that bin, not its average or a quote at the bin boundary.

Initial allowable bin widths are 1 hour, 6 hours, 1 day and 7 days. Select the smallest width meeting the total bucket cap. Return requested/effective range and bin width; do not silently discard excess observations. Partial edge bins are clipped and labeled.

Aggregated min/max bands retain extremes without manufacturing smooth midpoints. An internal outage remains indicated even when a large bin also contains valid points. Exact underlying gap/detail data is fetched through a separately bounded detail/raw query; a bucket is not represented as complete if only its endpoints are present.

Baseline/signal calculations always use eligible full-resolution input intervals, not downsampled chart min/max/last. Clients render the same backend results; they do not compute authoritative baselines from chart points.

## 13. Query bounds and performance

| Concern | Initial proposed bound/policy |
|---|---|
| Selected compatible series per history request | At most 8 |
| Custom raw/aggregated time range | At most 366 days |
| Raw page | Default 100, maximum 500 observations, stable cursor |
| Aggregated response | At most 1,000 total bins across series; up to three observed monetary summary values per bin |
| Calculation/query scan | At most 100,000 observation/barrier input records per request/calculation |
| Baseline lookback | Thirty complete UTC days; supporting boundary lookback bounded by recorded freshness ceiling |

These are resource limits, not permission to retain data that long. Documents 25/26/29 freeze exact wire bounds, query timeouts and index/pool configuration after representative measurement. Oversized input yields a typed narrow-scope/resource result; never calculate a biased baseline from the first 100,000 rows and pretend the input was complete.

Raw cursors bind owner, series/basis/range/order and compatible knowledge scope. Ordinary pagination is not an unlimited live snapshot; document 26 must freeze cursor invalidation/review-change behavior. Recheck ownership on every page.

Start with indexed bounded PostgreSQL reads and shared server calculation. No separate time-series database or mandatory rollup table is needed. Add a derived cache only after measured benefit, with key containing target/identity/basis/formula/window/knowledge/rights versions, explicit invalidation and reproducible rebuild.

A cache refresh does not renew source observation time, missing coverage or rights. Alert writes use document 18's serialized current-state validation even if their statistical inputs were loaded from a consistent snapshot/cache.

## 14. Corrections, late arrivals and scope changes

An invalidated observation is removed from eligible inputs and any dependent interval/coverage/minimum/baseline. Recompute affected outputs; retain allowed prior decision evidence with its original version and corrected status. Do not change source identity or amount in place without document 16's correction model.

Late accepted historical facts can change the calculation known **now** for an earlier period. That does not prove an old user-facing decision had those inputs at its original cutoff. Label revised results and preserve replay evidence where permitted.

Historical correction/backfill alone does not generate a retrospectively delivered bargain alert. Document 18 defines how current reevaluation, episode state and next legitimate qualifying observations respond. Never replay every historic crossing after a parser repair or restore.

New store/association/variant or changed basis establishes its own scope/readiness. Item name/category changes do not alter source history. A changed intended variant does not inherit the old variant's usual price or minimum. Removed/expired data can reduce coverage and make a previously ready baseline unavailable.

Retained historical rights can differ from current acquisition rights. Source policy changes apply at calculation/read time; disable an affected derived use promptly instead of waiting for a nightly cache rebuild.

## 15. User-facing explanation and accessibility

Each signal explains current amount/source/basis, median value, requested/effective baseline dates, coverage/readiness, threshold, formula version and relevant limitations. Unknown delivery means the listed-price signal says fees are excluded/unknown; it cannot imply a known checkout total.

Use wording such as “10% below this listing's recorded baseline” and “Lowest observed in the selected period.” Avoid “Guaranteed best time,” “Lowest on the internet,” or hidden confidence scores.

Charts show currency, visible date range/timezone, source-distinguishable markers/line styles, aggregation and gaps. Keyboard/touch users have equivalent detail access to hover. Include accessible text and an observation/summary table alternative under document 08.

No observations, early limited history, insufficient coverage, current unavailable, review pending, retention-truncated history and request-limit errors are distinct states. A missing buying signal does not hide usable catalog or raw history. Web/native conclusions match; layout and chart rendering are platform-specific.

## 16. Decision evidence, retention and replay levels

Store enough permitted evidence for the promised replay level:

| Evidence group | Required content |
|---|---|
| Decision scope | Owner-authorized item/rule scope reference, target/identity/context/basis/currency and candidate policy |
| Current candidate | Observation/review/version references, amount, freshness/availability/quality used at cutoff |
| Window/model | Cutoff and knowledge/scope versions, requested/effective endpoints, formula/threshold versions |
| Historical inputs | Contributing observation/barrier/review references and allowed values, interval endpoints/weights, normalization and rights versions |
| Result | Baseline, exact comparison terms, observed summary, covered/effective/recent durations, qualifying-day count and reasons |
| Lifecycle | Creation/revision/correction, permitted expiry, retention/replay capability |

A fingerprint alone cannot reconstruct deleted rows. Exact input references work only while referenced facts, reviews and rules remain available. Compact interval/weight snapshots can reproduce statistics only when they preserve the required allowed data and calculation semantics; they do not magically recreate missing acquisition proof.

Expose replay levels honestly:

- **Full decision replay:** retained permitted inputs/versions support reconstructing eligibility, intervals and calculation at the original decision knowledge state.
- **Decision summary only:** permitted saved current/baseline/result/coverage can explain the recorded decision, but original raw eligibility or complete historical inputs cannot be fully replayed.
- **Unavailable after expiry/removal:** relevant evidence/content can no longer be retained/displayed; do not claim exact replay or silently keep it in events/backups.

No blanket thirty-day evidence retention overrides provider/user deletion rules. Documents 12/20/25/30 freeze allowed durations, reference/snapshot storage, deletion and restore treatment before release. Derived summaries need their own permitted use. Source/owner revocation is not avoided by copying data into an alert snapshot.

## 17. Independent calculation examples

These examples are synthetic and separate formula correctness from readiness/live validation.

| Example | Independently expected result |
|---|---|
| Twelve hours at 2,000; thirty-six at 1,800; twenty-four at 1,900 INR | Lower weighted median 1,800; three-day signal still insufficient |
| Same supported union with 1,000 extra unchanged rows | Same weights and median |
| Seven-day effective span, six qualifying days | Insufficient even if aggregate coverage reaches 70% |
| Seven-day span, seven qualifying days, exactly 70% support and ≥50% recent-48h coverage | Ready if other gates pass |
| Same span, coverage just below 70% | Unready; display rounding cannot pass the gate |
| Baseline 1,800; current 1,620 INR | Exactly 10% below; meaningful-below-baseline predicate true |
| Baseline 1,800; current 1,620.01 INR | Predicate false; truncated reduction 9.99% |
| No earlier prices and one current observation | First recorded price; no new all-time-low claim |
| Current equals prior minimum | Tied recorded low, not a strictly new low |
| Current cheapest A has no history; B has ready higher current amount | A's assessment unavailable; B baseline is not borrowed for A |
| Latest accepted unavailable state after lower old quote | Current signal unavailable; historical old quote remains separately eligible if permitted |
| Window starts inside a still-supported earlier fact | Clipped boundary support can weight baseline; no invented in-range observation |
| Source correction removes lowest observation | Recompute minima/median/coverage, preserve allowed corrected decision evidence |

Document 28 must define exact timestamped fixtures, source freshness/rights, barriers, snapshots and expected intervals. An artificial multi-hour support example may be composed of many valid same-price observations; it must not assign one fact a lifetime exceeding document 16's ceiling.

## 18. Verification and acceptance mapping

| Verification area | Required checks |
|---|---|
| Time intervals | Window clipping, before-start boundary fact, exact expiry, adjacent equality, gaps, unavailable/hold barriers |
| Statistics | Weighted-median half boundary, zero support, duplicate rows/runs, exact money/durations and extrema semantics |
| Readiness | Seven-day/day-count/70%/recent-48h boundaries, first midday observation, current-day exclusion |
| Comparisons/signals | Exact 10% boundary, ties, missing cheapest baseline, conditional/total/currency/variant exclusions |
| Charts/queries | Empty/partial bins, internal gaps, min/max/last provenance, point/range/scan bounds, no silent truncation |
| Corrections/replay | Late input knowledge, review invalidation, source rights expiry, full versus summary-only evidence |
| Consistency/privacy | Bounded snapshot, current-state write recheck, cross-owner/raw-cursor denial and web/native agreement |

Map to FR-HIST-001–FR-HIST-006, FR-PRICE-001/002/006, FR-ALERT-002, BR-001–BR-005/BR-008/BR-011 and UJ-014–UJ-017/UJ-020/UJ-023/UJ-025–UJ-026 in [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md). Real isolated PostgreSQL verifies snapshots/reviews/ownership; fake clocks and exact fixture arithmetic verify formulas. Live retailer/history-use and alert evidence remain separate.

All acceptance checks are **NOT RUN**. A planned formula or synthetic calculation does not demonstrate a production buying signal or permitted permanent history.

## 19. Implementation ownership and dependencies

| Dependency | Required handoff |
|---|---|
| Input facts | Documents 14–16: actual selected identity, exact basis, source-age/freshness, availability and quality barriers |
| Executable model | Document 25: precision/order, observation/review/barrier keys, evidence/snapshots and permitted retention |
| History/API | Document 26: raw/aggregate selectors, limits/cursors, readiness/result DTOs and cutoff/version semantics |
| Alert behavior | Document 18: candidate selection, configurable threshold, episodes, corrections and expiry/dispatch rules |
| Client rendering | Documents 22–24: chart/detail interfaces, accessible gaps/text, platform formatting and states |
| Operations/rights | Documents 12/20/29/30: data-use capability, bounded resource measurement, cleanup and replay/restore |
| Release scope | Document 31: included bases/formula version, history limits and explanation of model/readiness |

Phase 08 owns integrated history/signals, with normalization/query foundations implemented by earlier tasks. Phase 09 consumes these calculations for alerts. Agents inspect existing services, implement only satisfied contracts, use independently computed expectations and update actual evidence/traceability/progress under the agent protocol.

Synchronize approved formula changes with rule/evidence versions, clients and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). No LLM predictor, paid analytics subscription, synthetic backfill or undocumented composite score is introduced. Only this requested specification is authored now.

## 20. Policy decisions and limitations

This version proposes a per-target lower time-weighted median, thirty complete-day lookback with disclosed effective shortening, seven-day/coverage gates, current-day exclusion and ten-percent default signal threshold. These choices require representative tests and user-facing clarity; they are not universal measures of fair value.

The time-support model bounds assumptions between observations. It does not observe every price change, establish a complete market history, account for all personal checkout conditions or guarantee savings. Slow collection, blocked sources, anomaly review, source rights and insufficient coverage can make signals unavailable.

Custom chart periods are informational and do not override alert calculation versions. Permitted historical summaries may survive current-price staleness but cannot survive prohibited retention/use by implication. A purchasing recommendation remains a current evidence statement; the user opens the original store and verifies its checkout price.

## 21. Technical reference

**S01:** [PostgreSQL 18 transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html), checked 2026-10-01, supports the short consistent read-snapshot approach. Repeatable Read does not by itself enforce cross-transaction lifecycle authorization or provide an everlasting historical knowledge snapshot.

Weighted-median conventions, support intervals, coverage/threshold settings, chart bounds and replay levels are project design decisions defined here. No external recommendation model, retailer entitlement, deployed implementation or live outcome is claimed.
