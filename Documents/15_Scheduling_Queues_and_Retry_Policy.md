# 15 — Scheduling, Queues and Retry Policy

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date / technical reference check | 2026-10-01 |
| Status | Proposed execution policy; not implemented or load/recovery tested |
| Applies to | Backend admission, shared schedules, durable work, outbox, claims, quotas, retries and recovery |
| Intended location | `Documents/15_Scheduling_Queues_and_Retry_Policy.md` |
| Budget | Existing server/domain and PostgreSQL; no required Redis or hosted queue |

## 1. Purpose and authority

Run permitted product checks while clients are closed, preserve useful work across restarts, and prevent failures from creating uncontrolled retailer requests or duplicate business effects.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [database design](05_Database_Design.md), [system architecture](09_System_Architecture_and_Data_Flow.md), [access policy](12_Store_Integration_and_Data_Access_Policy.md), [matching rules](13_Product_Catalog_and_Variant_Matching.md), and [adapter specification](14_Price_Collection_and_Store_Adapter_Spec.md).

This document owns effective cadence, missed-slot behavior, durable work identity, claims, acquisition admission, retry orchestration, outbox recovery and operational bounds. Document 14 owns request/parser budgets and typed source outcomes. Document 16 owns observation time, quality/freshness and current-price ordering. Documents 17–19 own calculation, alert/delivery and account-message policies. Documents 20/25/26/29/30 freeze security, exact records/API, runtime configuration and recovery runbooks.

All defaults below are proposed project settings, not measured server capacity, provider quotas or store support. Concrete enabled-source limits remain required before live operation. No application implementation or progress completion is claimed.

## 2. One durable scheduling authority

PostgreSQL application records own target schedules, logical runs, attempts, source controls, quotas, work expiry and outbox intent. pg-boss transports small wake-up jobs to consumers. It is not the sole record of whether a product check or notification has completed.

pg-boss documents PostgreSQL-backed work processing and scheduling/retry features. [S01] Pin its exact release and verify queue creation, acknowledgement, expiry, migration and retry APIs in Phase 01. The behavior specified here must not depend on a guessed option name or moving upstream default.

Use one application coordinator algorithm. Do not create a recurring pg-boss job for every target alongside an independent due-schedule table. A process timer or a queue timer may wake the coordinator, but cannot own product cadence. Multiple worker replicas use the same transactional algorithm and do not multiply effective frequency.

Store times in UTC; use trusted database time for durable due/expiry comparisons and a monotonic local deadline for running operations. User timezones affect quiet hours through document 18, not thirty-minute/hour collection cadence. Do not use client device clocks to allocate occurrences.

## 3. Work families, payloads and responsibility

| Internal work family | Durable authority | Consumer responsibility |
|---|---|---|
| Listing resolution/revalidation | Current private binding or established source target, resolution work identity | Acquire permitted metadata and finalize current revisions |
| Price collection | Target schedule/run and attempt records | Acquire/normalize one logical check and finalize it |
| Rule evaluation | Current rule version/state and committed fact/control intent | Evaluate eligible current scope, serialize episodes |
| Price delivery | Logical delivery/destination revision and authorization attempt | Apply current policy, call transport, record outcome |
| Account email | Purpose-bound challenge/account delivery | Apply document 19 expiry/abuse/delivery rules |
| Maintenance/reconciliation | Durable due/expired/undispatched records | Bounded repair, cleanup, control propagation |

Internal queue envelopes contain a payload schema version, work identity, wake/admission revision and correlation reference. Store minimal IDs; reload authoritative records. No retail cookies, API keys, OTP plaintext, Telegram chat IDs, large HTML, full price histories or client-submitted owner identity belong in queue payloads.

Work families have independently bounded consumer pools. Price acquisition cannot consume every database connection or block cancellation, authentication or delivery progress. Document 04 owns file placement; document 29 freezes pool allocation within the existing server's measured resources.

Public manual-check requests save/coalesce durable work through services. API handlers never fetch a retailer or push a job outside the business/outbox transaction and call that operation durable.

## 4. Eligible demand and effective shared cadence

Active demand requires a live owner/account, active unarchived item, active association, current confirmed match and usable target/context, permitted enabled collection route, and a requested interval supported by source/capacity policy. Rule-only pause does not remove collection demand; item/association tracking pause does.

For equivalent permitted collection context, choose:

`effective interval = minimum requested interval among current eligible active associations`

For example, eligible thirty-minute and hourly followers share a thirty-minute target cadence. The hourly user may view the newer shared observations; the interval is a collection request, not a restriction on which permissible facts they can see. Per-owner alert rules/cooldowns remain separate. Incompatible variants, sellers, locations, currencies, entitlements or source-sharing rights produce different targets.

If no eligible follower remains, stop new recurring collection and cancel/supersede unsent collection intent. Keep private catalog/history and other owners' valid work under retention policy. Do not delete subscriptions merely because capacity or source access is unavailable.

Requested interval, effective interval, source backoff and actual observation cadence are separate values. If a requested option is no longer supported, suspend the affected demand with an explanation; do not silently rewrite it. Reduced capacity causes visible delay/backpressure, not an undetected faster/slower subscription change.

Material demand changes commit private state and durable reconciliation intent. Every admission and outbound request checks current eligibility, so delayed demand projections cannot authorize stale work. Reconciliation may update shared scheduling state, but source facts and private alert eligibility never depend solely on a cached follower count.

## 5. Schedule anchor, generation and occurrence identity

Each enabled target schedule has a stored UTC anchor, effective interval, generation and next-due position. For one generation, nominal occurrence `n` is:

`due(n) = anchor + n × interval`, for integer `n ≥ 0`.

On first eligibility, set the anchor to activation time plus a stable target-derived offset from 0 to 30 seconds. Store the selected offset/anchor; do not reroll jitter on every poll or restart. It spreads initial admission slightly without delaying the first check by a full interval.

Use a durable logical occurrence key containing target identity, schedule generation and occurrence index. Preserve identity fields, not only a hash. Retries and broker redelivery keep that run identity. Database uniqueness prevents concurrent coordinators from creating two runs for the same occurrence.

Changes to effective interval or material schedule policy advance generation. For a cadence change with valid unchanged target identity, set the new first due time no earlier than the last collection admission plus the new interval; if that time has already passed, use the current database time. With no prior admission, use the first-activation rule. This prevents a subscription edit from forcing repeated immediate checks.

A cadence-only change does not automatically invalidate an already admitted valid run. It still owns the target until terminal/expired and uses its recorded expiry. Identity/context or permission changes do invalidate relevant acquisition/finalization authority. Old queued generation work not already admitted cannot start after replacement.

Re-enable/resume starts a new schedule generation with one current eligible check, respecting last admission, source cooldown and quotas. It never reconstructs observations for periods when tracking was stopped.

## 6. Downtime, missed slots and queue delay

Use **skip/coalesce**, not historical catch-up. At coordinator time `now`, identify the greatest due occurrence index at or before `now`. Admit at most that one current check and advance next nominal due to the following future occurrence. Record the missed/coalesced interval/count without creating fake price observations.

Example: an hourly schedule anchored at 09:00 resumes at 12:20 after missing checks. It admits the 12:00 occurrence once, labels the eventual fact with its actual observation time, and sets next nominal due to 13:00. It does not fetch four pages and label them 09:00, 10:00, 11:00 and 12:00.

If a nonterminal run already owns the target, do not admit another acquisition run. Coalesce newly due positions into visible skipped/delayed schedule state. If backpressure prevents admission entirely, leave the schedule due, record a bounded delay reason, and retry admission fairly. Never advance next due as though a check had been admitted when no durable work/intention exists.

At dequeue, expired or superseded work is finalized without source access. A later regular occurrence or explicit allowed manual request creates new current work under the same limits. Queue delay is not observation freshness and cannot update the last valid price timestamp.

## 7. Coordinator transaction and concurrent replicas

The coordinator reads a bounded candidate set ordered by due time and stable target ID. Treat that read as a hint, then transactionally recheck each candidate's current control, target, demand and schedule.

For queue-like target acquisition rows, use `FOR UPDATE SKIP LOCKED` to avoid different replicas waiting on the same candidate. PostgreSQL documents skipped locked rows as suitable for queue-like processing, while warning that this gives an inconsistent view for general queries. [S02] Do not use this mechanism for ordinary catalog reads or presume it guarantees fairness.

Within a short admission transaction:

1. Acquire/check applicable source control and target/schedule rows in the documented lock order.
2. Recompute eligible demand/cadence and check backpressure/cooldown.
3. Expire/reconcile any obsolete owning run as allowed; otherwise coalesce rather than allocate parallel work.
4. Insert/find the unique occurrence run and collection outbox intent, including expiry and admission revision.
5. Advance due position and persist coalesced/delay state consistently.
6. Commit before queue submission or network acquisition.

Use uniqueness and conditional transitions even when locks are present. `SKIP LOCKED` is not business deduplication. Bounded starvation review periodically examines oldest delayed targets and source groups; user-triggered work cannot indefinitely jump ahead of recurring work.

Shared worker transaction lock order is source-control rows, quota/admission rows when needed, target guards, schedule/work/run rows, then attempt/outbox rows; sort within each class by stable key. Candidate selection must not first lock a schedule and then acquire earlier classes. Private lifecycle transactions should not hold private locks while synchronously acquiring conflicting worker locks; commit lifecycle plus intent and reconcile separately. Document 25 freezes actual row design and cross-module order, including document 18 dispatch locks.

No provider access happens with these locks held. PostgreSQL documents row locking and deadlock risks; [S03] retry only eligible database transactions under section 14, not the external side effect.

## 8. Manual checks, resolution and coalescing

An authorized manual check requires an owned eligible association. It does not bypass disabled store, pause, identity, context, quotas, cooldown or request limits.

If a nonterminal run already exists for that target, return/coalesce to it. Otherwise create a current manual run with a stable admission identity and the applicable target guard; concurrent requests converge on one run. Document 26 freezes owner-scoped idempotency, response and retry feedback. Another follower is not revealed.

Initial project manual-check spacing is at least 60 seconds between target acquisition admissions, with any stricter source rule applied. It is not a guarantee that an accepted manual request will run in 60 seconds. Update last admission and postpone a regular check that would fall inside that spacing; do not produce an immediate scheduled duplicate after a manual check.

Resolution has durable work identity based on the private binding/revision and safe locator/context, or an established target/identity revision for revalidation. Equivalent safe acquisition may be shared, but each private binding finalizes against its own current revisions. Unknown identity does not justify merging different locator contexts.

Metadata revalidation can run when the current match has expired and needs fresh evidence. It requires permitted resolution scope and bounded admission, not a confirmed price-ready match. It cannot create a parallel uncontrolled recurring loop. Once a target is established, metadata and price acquisition use the same target guard; unresolved locators use an equivalent normalized locator/context guard until resolution.

## 9. Outbox dispatch and queue acknowledgement

Business mutations and outbox intent commit atomically. The dispatcher claims bounded eligible outbox rows with a lease/generation, builds a minimal versioned envelope, and submits through the pinned queue wrapper outside the transaction.

Mark dispatched only after queue submission is confirmed or the wrapper positively establishes that an equivalent retained job already exists. A timeout or a deduplication-related empty return is not assumed to mean success without verified API semantics. On uncertain submission, reconcile/resubmit the same stable work/wake key; consumer guards protect effects.

Each domain wake revision has a stable key derived from work identity and admission/retry revision. A later intentional retry can have a new wake revision while retaining the same logical run. Repeated transport dispatch of that revision never creates a new business run. Do not generate random broker keys on every send.

If submission succeeded but recording completion failed, the next dispatcher may submit again. If a queue job disappeared/expired before completion, reconciliation can reissue a bounded wake for still-eligible work. Queue retention and singleton settings are supplementary optimizations, not the only deduplication record.

Consumers acknowledge only after a durable terminal, safely deferred, or already-owned/completed outcome is established. Persist a future wake intent before acknowledging a retryable domain deferral. Unexpected failures without a safe committed transition use bounded broker failure/redelivery, then durable reconciliation. No source or message call belongs inside the outbox transaction.

## 10. Work states, claims and fencing

| Descriptive state | Meaning |
|---|---|
| Pending/deferred | Durable work exists; may start only at current not-before time |
| Claimed | One current claim generation owns execution until lease/deadline |
| Succeeded | Applicable result/effects committed |
| Failed/exhausted | Terminal reason or budget exhausted; visible and not silently retried |
| Cancelled/superseded | Current lifecycle/identity/policy no longer authorizes work |
| Expired | Too old for its intended current operation |

Document 25 freezes enums and fields. Source suspension is a separate durable control; a failed run does not alone decide all future source access.

Claim transactionally checks state, not-before, expiry, target/work guard and current revisions. Increment claim generation; record owner, lease expiry and acquisition attempt as applicable. Renewal/finalization require the current generation and nonexpired lease. Use database time, not a worker's claimed current timestamp.

Initial acquisition lease: 90 seconds, heartbeat every 20 seconds. Direct/renderer/parser deadlines from document 14 must complete within that authority. Renewal is bounded by operation/work expiry and stops when controls/identity/ownership change. After failed renewal or uncertain database connectivity, cancel local work and perform no new source request. An expired owner cannot revive its lease with a late heartbeat.

On expiry, a reconciler closes/marks the abandoned attempt and makes eligible work recoverable with a new generation. An old network request may still finish; only the current claim can publish authoritative effects. Logical single ownership is not a guarantee that a retailer never sees overlapping/duplicate requests after a process stall or crash.

Finalization locks/checks current target/control/run authority and commits accepted observation, attempt/run result and evaluation/invalidation intent atomically. At most one accepted observation per run is database-enforced. Reload committed state after an uncertain commit before any further external request.

## 11. Quotas and outbound request admission

Use durable PostgreSQL quota/concurrency state shared across every worker replica and work family that calls that source. A per-process counter or a separate allowance per user is insufficient.

For each request, lock relevant provider-account/store/route limit records in stable order, advance their documented time windows, check current controls and reserve capacity atomically. Provider fixed windows, rolling windows or other documented semantics must be represented faithfully. A token bucket is allowed only when it conservatively satisfies the actual applicable limit.

Every initial request, redirect hop, retry, robots refresh, API dependency and renderer resource consumes the corresponding quota/resource allowance. Cache hits avoid source requests only within permitted cache semantics; they do not create new observation freshness.

Record request reservation with work/attempt/request identity so a database retry does not double-reserve. Commit reservation before network transmission. A crash between reservation and send conservatively spends that request unit unless absence of transmission is established; uncertain/in-flight requests are never refunded automatically. Reservations do not authorize later transmission after expiry/control changes.

Concurrency uses durable expiring permits, bounded by running operation deadlines and current claim authority. Release known completed permits; reconcile expired ones. Required global, provider-account, store/route and target bounds are distinct. Reclaiming a permit cannot retract an already transmitted request, so provider hard limits need conservative margins and measured failure handling.

Quota unavailable means defer without holding SQL locks or a worker sleeping for minutes. Persist the earliest known admissible time plus required source cooldown. If no safe time can be determined, suspend/review the relevant route. Provider backoff applies across users and manual requests, not only the worker that observed it.

## 12. Initial limits, expiry and backpressure

| Setting | Proposed initial value / policy |
|---|---|
| Coordinator / outbox poll | 5 seconds / 2 seconds; nonoverlapping loops per process |
| Candidate / dispatch batch | At most 50 / 50 records per pass |
| Total concurrent retailer acquisition operations | At most 4 across all replicas; narrower source/account bounds required |
| Concurrent acquisitions per target/established locator guard | One current logical claim |
| Production rendering | Disabled until validated; when included at most 1 renderer task globally initially |
| Acquisition lease / heartbeat | 90 seconds / 20 seconds |
| Current collection/resolution work lifetime | 15 minutes from admission; identity/control changes can end it earlier |
| Collection/resolution acquisition attempts | At most 3 authorized acquisition attempts, including initial and uncertain started work |
| Expired-claim recoveries per work identity | At most 5; then terminal operational review |
| Pending/claimed nonterminal acquisition work | At most 1,000 globally, counted by durable work authority |
| Manual target admission spacing | At least 60 seconds, stricter source spacing wins |
| Reconciler pass / batch | Every 30 seconds / at most 100 records |
| Worker shutdown grace | At most 60 seconds; no forced live replay on restart |

For a collection run, expiry is also no later than the next nominal regular occurrence established at admission; a later cadence edit does not extend old work. Resolution has its own bounded lifetime. Deferral that would occur after expiry closes work with a visible expired/deferred reason, rather than retaining an obsolete check indefinitely.

Quota waiting before acquisition authorization does not consume an acquisition attempt. Once the first outbound request is authorized, conservatively count that attempt even if a crash prevents confirmation of transmission. Individual requests within the adapter operation use document 14's separate request/byte budgets. Claim recoveries and lifetime bound pre-acquisition crash loops.

Backpressure checks durable admission gates atomically; several coordinators cannot each add 1,000 items based on a stale count. Reserve/release count capacity with transitions and reconcile drift. Do not scan all queue payloads as the only count mechanism.

At capacity, preserve subscriptions and delay admission. Bound due scanning fairly across source groups, permit bounded cleanup/cancellation/evaluation progress, and expose age/delay. Queue transport backlog and domain backlog are monitored separately. Work-family/database pool bounds and concrete provider quotas must be configured and measured before dependent release.

## 13. Acquisition retry and source cooldown policy

Retries reuse the original logical work identity, current source policy and applicable expiry. Every retry rechecks identity, demand, claims, resource limits and quota. It cannot revive a paused/detached binding or renew an obsolete fact.

For retryable acquisition failures, use three total authorized attempts with exponential jittered delay: after failed attempt `k`, base delay is `min(60 × 2^(k−1), 300)` seconds; select/store a delay between that base and 1.5 times it. Do not reroll the stored delay on every poll. With three total attempts, only the first two failure delays normally apply.

Sanitized provider retry guidance is a lower bound when applicable: next attempt is no earlier than the maximum of jittered delay, provider not-before, shared cooldown, quota availability and current scheduling controls. Malformed guidance uses the conservative source policy; it is not permission for immediate repeated requests. If the resulting time reaches/exceeds work expiry, expire that work rather than shorten provider guidance.

| Source outcome | Policy |
|---|---|
| Timeout/reset/retryable 5xx | Bounded same-work retry; preserve prior accepted facts |
| Provider rate limit | Shared cooldown and quota correction; never retry earlier than required |
| Credential/entitlement loss | Suspend affected acquisition; operator repair/revalidation |
| Explicit denial/CAPTCHA/challenge | Suspend affected access scope immediately; no proxy/renderer evasion |
| Unsafe destination/policy disallow | Terminal for input/route; no alternate uncontrolled endpoint |
| Identity conflict | Quarantine/invalidate, require permitted metadata review; no price fallback |
| Missing/ambiguous critical extraction | No blind same-parser retry; require new/repaired evidence or parser review |
| Explicit attributable out-of-stock | Valid availability outcome; not a retryable request failure |
| Cancelled/superseded/expired | Terminal current work; no retry |

Initial operational source breaker: three consecutive qualifying transient failures for the same route/established identity scope impose a 15-minute cooldown. Scope narrowly where evidence isolates a listing; source-wide denial or entitlement failure applies to the relevant account/route. Count once per logical failed run/terminal resolution work, not once for each broker duplicate. A genuine validated successful result resets the relevant consecutive transient count; restart does not. Critical schema/parser ambiguity suspends the affected extraction scope for review immediately rather than waiting for this transient counter.

After transient cooldown, admit one bounded eligible recovery check per affected scope. Success can return that scope to ordinary admission; failure renews the cooldown. Permission, credential and explicit access suspensions require repaired evidence/operator action and do not automatically half-open. Parser/schema drift requires correction/revalidation, not an endless fifteen-minute probe loop.

## 14. Database and broker retries are different

Retry database transactions only for identified retryable concurrency failures. Initial limit: three total transaction executions with a stored/request-local delay of 50–250 milliseconds between retries. Re-read current state and repeat the whole transaction safely; uniqueness conflicts may instead require returning/reconciling an existing identity.

Do not repeat retailer acquisition or message submission because its finalization transaction deadlocked. Retain the acquired permissible candidate/outcome and retry only finalization while claim/policy authority remains. If commit outcome is unknown, reload by stable work/attempt identity before deciding what remains.

Broker envelope delivery has a separate initial maximum of three transport deliveries before broker failure/dead-letter handling. Domain retries are persisted not-before/outbox wake transitions, not a second independent pg-boss exponential retry loop. The pinned wrapper maps these semantics to actual upstream options and verifies expiry/acknowledgement behavior.

For a duplicate job whose work is terminal or owned elsewhere, record/reconcile a safe no-op. It does not consume another acquisition attempt or create a new rule episode. Unexpected consumer failure without a committed domain transition may use bounded broker redelivery; durable reconciliation still decides whether the work is eligible.

Outbox dispatch initially permits ten total submission attempts per wake intent with exponential jitter from a one-second base capped at sixty seconds, bounded by work expiry. Exhaustion records a visible dispatch failure and stops automatic submission; the operator/reconciler can repair and issue an audited new wake revision only if domain work remains eligible. Do not reset the same submission counter on restart.

## 15. Alert evaluation and external delivery handoff

Observation/invalidation/lifecycle commits create durable evaluation intent. Serialize per-rule state/version under document 18. Duplicate or out-of-order wakes evaluate the documented current data cutoff and cannot produce competing copies of the same qualifying episode. A client opening a chart never acts as the evaluator.

Alert delivery and account email use the common durable transport pattern but do **not** inherit collection's three-attempt budget, fifteen-minute expiry or transient breaker blindly. Documents 18/19 must freeze their channel limits, message/challenge expiry, quiet-hour behavior, attempt budgets and ambiguous-submission policy before use.

Delivery claim and dispatch authorization recheck account/item/rule/scope/destination revision, source-use rights and expiry with compatible lifecycle locks. Persist authorization/attempt, commit, then call the provider and record outcome. Pause/disconnect committed before authorization suppresses the call; after authorization an already permitted external call may complete.

Provider acceptance is different from user receipt/read. A timeout after possible submission is uncertain; do not label it “not sent” or blindly resubmit. SQL fencing prevents stale state publication but cannot undo a message already accepted externally. No exactly-once external delivery is promised.

## 16. Pause, suspend, identity changes and restart

| Trigger | Durable behavior |
|---|---|
| Owner item/association pause, archive, detach/remove | Current private scope immediately ineligible; withdraw demand via reconciliation; others continue |
| Resume/restore | Revalidate scope/permissions and follow new-current-check policy; no historical replay |
| Material item identity edit | Invalidate private matches; pending resolution/alerts use revision checks |
| Source identity/context drift | Advance/quarantine shared authority, invalidate dependent decisions and obsolete work |
| Source permission/operational disable | Versioned durable control stops applicable requests/finalization; retained facts follow rights policy |
| Worker restart | Reload durable controls, due work, leases, counters and pending intents; no reset to enabled |
| Database unavailable | Stop new external effects that need durable authority; cancel running work on lost authority and recover honestly |

Known cancellations abort local HTTP/render operations where possible. Recheck current authority at finalization even if cancellation signal delivery failed. Already transmitted requests are not retractable.

Changing worker replica count does not change global limits, schedule generation or provider allowances. Telegram inbound long polling remains a separate single-receiver/durable-inbox responsibility under document 18; starting several collection consumers does not authorize several uncoordinated bot receivers.

## 17. Reconciliation, dead letters and retention

The reconciler performs bounded passes over expired claims/permits, eligible work without a confirmed wake, uncertain outbox submissions, stuck domain states, quota/admission count drift and obsolete identity/control work. It applies the same transitions, expiry, locks and limits as ordinary consumers.

It may repair missing transport intent with an audited new wake revision for still-eligible domain work. It cannot fabricate observations, clear access suspension, reset acquisition budgets, silently reenable alerts or redrive expired messages. Exhausted work needs an explicit repair decision or a later legitimate new occurrence.

Dead letters contain sanitized work IDs, versions, error family and timing, not raw source payloads or destination secrets. A broker dead letter is an operational symptom; the domain record explains whether work is complete, deferred, exhausted or obsolete. Operator redrive calls application repair services, not unrestricted queue-table SQL.

Retention follows document 12/20/30. Durable business deduplication must survive transport retention while replay is possible. Store terminal keys/tombstones or validate that deleted work cannot be recreated from old envelopes; exact retention is frozen in document 25/30. Expiry/removal of evidence must not leave queued content usable beyond its rights.

Restoring a backup starts with outbound retailer/message acquisition disabled, reconciles expired/revoked/deleted state and compatible queue/application versions, then resumes only under document 30's runbook. Do not redrive old prices/alerts merely because a restored queue says pending.

## 18. Observability and bounded shutdown

Measure nominal due-to-admission delay, queue-to-start delay, actual observation cadence, work/attempt age, quota deferrals, cooldown/suspension, active claims/permits, retry/exhaustion, outbox age, dead letters and missed/coalesced positions. Last successful observation and last source attempt remain separately visible.

User views expose safe reasons such as paused, waiting for review, source unavailable, quota-delayed or check failed. Next-check time is scheduled/estimated and accounts for known cooldown/backlog. It is not a guarantee of successful collection or checkout price. Restricted logs use correlation/work IDs with sensitive fields redacted.

On shutdown: stop admission/intake; stop new external requests; cancel or boundedly drain already running operations; finalize known outcomes where authority permits; leave durable intents recoverable. Do not hold shutdown open indefinitely to sleep through provider backoff. After sixty seconds, termination/recovery relies on expired claims and fencing.

Readiness includes compatible queue schema/configuration and required durable controls. Source health is separate. Alerting thresholds, terminal record retention, database/WAL/backup space and measured backlog capacity belong in document 30; a generic green HTTP health endpoint cannot establish scheduling correctness.

## 19. Deterministic examples and acceptance checks

| Scenario | Expected behavior |
|---|---|
| A hourly, B thirty-minute, equivalent context | One thirty-minute target schedule; private rules stay isolated |
| B pauses, A remains eligible | Reconcile to hourly without stopping A or deleting facts |
| Equivalent targets but different region/currency | Separate work/context and quotas still aggregate at provider account |
| Hourly downtime until 12:20 | One latest due occurrence; no fabricated historical slots |
| Two coordinators admit same occurrence | Unique run/outbox authority; no parallel logical acquisition |
| Same amount in two valid runs | Two observations with their actual times |
| First retryable failure at 10:00, sampled delay 75 seconds | Same run next authorization no earlier than 10:01:15, subject to other gates |
| Provider guidance extends beyond run expiry | Expire/defer visibly; no early retry |
| Claim expires while old response arrives | New generation may recover; old owner cannot finalize authoritative facts |
| Commit succeeds but worker loses response | Reload completed run; do not fetch again to discover whether it succeeded |
| Outbox send succeeds, completion write fails | Same wake key can be submitted again; durable consumer deduplication holds |
| Queue entry expires but domain work remains valid | Bounded reconciliation can restore a wake without allocating a new run |
| Third qualifying transient failed run | Shared scoped cooldown; one later recovery check, no bypass |
| Global acquisition admission cap reached | Delay visibly; preserve subscriptions and independent control/cleanup progress |

Required tests use fake clocks/jitter/transports and real isolated PostgreSQL for races/constraints. Verify multiple coordinator/worker replicas, lock order and deadlocks, quota windows/reservation crashes, claim renewal loss, superseded work, manual-resolution overlap, outbox uncertain outcomes, backlog fairness, shutdown and restart. Security/live-source tests remain separately bounded under document 14/28.

Map to UJ-009–UJ-013, UJ-016–UJ-018, UJ-020–UJ-021 and UJ-025–UJ-026 in [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md), plus FR-COLLECT-001–FR-COLLECT-008, FR-CAT-005/006, BR-005–BR-010 and applicable FR-ALERT/FR-OPS/NFR requirements. All scenarios here are **NOT RUN**; tables specify expected behavior, not results.

## 20. Implementation handoff and unresolved executable contracts

| Dependency | Required specification/evidence |
|---|---|
| Exact application model | Document 25: schedule/run/attempt/outbox keys, revision/claim fields, target/locator guards, quotas/permits, atomic capacity counters, retention and indexes |
| Queue binding | Phase 01/29: pinned pg-boss API/options, acknowledgement/expiry/retry mapping, schema migration owner and replica-safe startup |
| Source limits | Document 14 route records: actual quota windows/account scopes, intervals, public contexts, permissions and request budgets |
| Correct facts/read ordering | Document 16: observation/source time, availability/freshness and late-result handling |
| Evaluation and messages | Documents 17–19: cutoffs, episodes, quiet hours, delivery/challenge expiry and uncertain-effect policies |
| Lifecycle lock compatibility | Documents 20/25: account/item/source/destination changes versus worker authorization and reconciliation |
| Public actions/status | Document 26: manual-check and resolution correlation/idempotency, reason/status fields and interval validation |
| Capacity/recovery | Documents 29/30: measured pools/concurrency/backlog/storage, retention, safe isolated restore and alerts |

Logical quota, locator/target guard, resolution and admission-control records above extend the conceptual inventory where needed; document 25 must explicitly model them. Do not insert fields into arbitrary JSON or assume pg-boss owns these application invariants.

Phase 06 owns integrated scheduling reliability, while earlier collection/catalog tasks implement their necessary durable intent and revision boundaries. Agents read assigned dependencies, inspect existing services/queue wrapper, implement satisfied tasks, record actual evidence and synchronize contracts. Map to [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md) and update phase/progress/handoff only for completed verified work. Missing source quotas or contracts remain blockers rather than invented operational defaults.

## 21. Official technical references

Sources checked on 2026-10-01:

| ID | Official source | Use |
|---|---|---|
| S01 | [pg-boss repository](https://github.com/timgit/pg-boss) and [maintainer documentation](https://pgboss.io/) | Queue capability context; exact pinned API binding remains implementation work |
| S02 | [PostgreSQL 18 SELECT locking clauses](https://www.postgresql.org/docs/18/sql-select.html) | Queue-like `SKIP LOCKED` selection and its limits |
| S03 | [PostgreSQL 18 explicit locking](https://www.postgresql.org/docs/18/explicit-locking.html) | Row locks, transaction boundaries and deadlock considerations |

Scheduling formulas, counters, leases, retry limits and initial capacity settings are project design decisions. These sources do not prove retailer entitlement, tested application idempotency, exactly-once external effects or this server's capacity. Store and cost gates remain governed by documents 11–14.
