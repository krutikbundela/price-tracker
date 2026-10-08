# 18 — Alert Rules and Notification Delivery

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed behavioral specification; not implemented or live-validated |
| Applies to | Personal price rules, episodes, preferences, Telegram ownership, dispatch and delivery evidence |
| Intended location | `Documents/18_Alert_Rules_and_Notification_Delivery.md` |
| Budget | Existing backend/PostgreSQL; standard Telegram Bot API messaging, with paid broadcasts disabled |

## 1. Purpose and authority

Notify an owner when one of their tracked, matching products satisfies an enabled price rule. Preserve the difference between a price condition qualifying, work waiting, a provider accepting a message, and a person reading it.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [database design](05_Database_Design.md), [API design](06_API_Design.md), [architecture](09_System_Architecture_and_Data_Flow.md), [acceptance journeys](10_User_Journeys_and_Acceptance_Criteria.md), [store policy](12_Store_Integration_and_Data_Access_Policy.md), [matching](13_Product_Catalog_and_Variant_Matching.md), [scheduling](15_Scheduling_Queues_and_Retry_Policy.md), [normalization](16_Price_Normalization_and_Data_Quality.md), and [history/signals](17_Price_History_and_Buying_Signals.md).

This document owns rule meaning, scope aggregation, episodes, initial/edit/resume behavior, cooldowns, quiet hours, Telegram linking, delivery expiry, retries and uncertainty. Documents 19/20 own account authentication and security; 25/26 freeze exact schemas, enums, endpoints and constraints; 29/30 own deployment, retention and recovery; 31 owns release scope. Names below describe semantic states, not an independently maintained wire-enum contract.

Defaults and limits below are project decisions. Official sources establish provider behavior only. No bot was created, destination linked, message sent, or live retailer capability validated by authoring this file.

## 2. Channel and capability scope

| Channel | Initial decision |
|---|---|
| In-app activity | Required private database-backed activity; visible through either client |
| Telegram | First external channel; one verified private-chat destination per account |
| Email price alerts | Deferred; a viable account-email route does not automatically enable this channel |
| Native/web push | Deferred pending separately specified delivery/distribution constraints |
| WhatsApp/SMS | Unavailable in the initial zero-additional-spend scope |

Telegram currently documents standard bot messaging at no cost, subject to limits, including approximately 30 bulk messages/second and avoidance of more than one message/second in a chat. These are provider guidance, not an unlimited or permanent service guarantee. [S01]

Product alerts require separately validated store collection, identity, current-price and derived-alert usage capabilities. Permitted collection alone does not establish permission to retain history or include source data in Telegram messages. A below-usual rule also requires authorized, ready historical calculations. An unavailable channel does not invalidate a valid price observation or delete a catalog.

Do not purchase Stars, enable paid broadcasts, introduce a paid fallback, or send public campaigns. External alerts work with the clients closed; in-app activity is not a promise of an operating-system notification.

## 3. Rule definition and validation

A rule belongs to one account and catalog item. Persist an immutable semantic version and a separate current lifecycle revision. Record condition, currency, canonical basis, scope, episode-policy version, cooldown, selected destination association and formula version where applicable.

| Setting | Initial behavior |
|---|---|
| Conditions | Target price; below usual |
| Target | Positive exact minor-unit amount and supported currency; at or below qualifies |
| Below-usual threshold | Fixed 10% in the initial release; persist 1,000 basis points and formula version |
| Basis | Default unconditional listed amount; known mandatory-fee total only where fully supported |
| Scope | All applicable tracked listings, or explicitly selected owned associations |
| Cooldown | Default 24 hours; whole-hour choices from 1 through 168 hours |
| New draft | Disabled; enabling is an explicit mutation |
| Rule multiplicity | At most one enabled rule of each condition per item; the two conditions remain independent |
| External routing | Explicit choice of the account's verified Telegram destination; no implicit enrollment |

Money follows document 16: INR amounts use two minor units, integers are exact, and JSON amounts are decimal strings. Reject invalid amounts, mixed/incompatible currency, unsupported bases, foreign associations and unverified routing. A rule may be enabled without external routing for in-app activity; make that choice visible.

Rules may wait for valid current data or sufficient history. Explain the blocker; do not fabricate a baseline or reinterpret a known-total rule as a listed-price rule. Validate all-listing scope against the calculation capacity: initially at most eight applicable associations per evaluation, consistent with document 17's bounded series queries. Selected scope also allows at most eight. Overflow means an explicit scope-limit state, never silently choosing eight from a larger set. Freeze compatible catalog/API validation in documents 25/26.

## 4. Scope aggregation and qualifying candidates

Scope follows private item-to-target associations, not user-supplied global target IDs. All-listing mode includes the item's current attached, tracking-enabled, confirmed equivalent associations. Selected mode includes only the explicitly selected bindings. Unsupported bookmarks do not become comparable listings merely by being saved.

Apply current account/item/association/rule lifecycle, source-use permission, exact identity, context, currency, basis, quality, availability and freshness gates from documents 12–17. An eligible amount must be available to buy in the supported public context. Discounts requiring membership, a bank card, a private coupon or an unknown mandatory fee cannot satisfy an unconditional/known-total rule.

Use **any qualifying listing** for both rule conditions. For below-usual, compare every eligible candidate with its own ready baseline. This alert policy intentionally differs from document 17's default dashboard signal, which assesses the cheapest current listing against its own baseline. A store can qualify for an alert even when a different store is cheaper but has insufficient history; explain the qualifying store and avoid calling it the overall cheapest.

Choose one candidate per rule event: lowest qualifying same-basis amount, then stable store identity and association identity for ties. Do not emit one event per store. Attach a safe app link to inspect all comparisons. Independent target and below-usual rules may each qualify; do not silently combine their versions, cooldowns or outcomes.

| Aggregate condition | Result |
|---|---|
| At least one eligible candidate satisfies the predicate | Qualifying, even if another scoped listing is unknown |
| Scope is nonempty and every scoped comparable listing is eligible and definitively fails the predicate | Nonqualifying; can rearm an episode |
| No qualifying candidate and any required scoped price/baseline is missing, stale, held, unavailable or insufficient | Unknown; cannot establish recovery |
| No applicable scoped bindings, capacity overflow or invalid configuration | Waiting/unavailable; cannot establish recovery |

Treat out-of-stock/unknown data as uncertainty for rearming, rather than evidence that price rose. Repeated failures or loss of history must not manufacture threshold crossings.

## 5. Exact predicates and evidence

For target amount `T` and eligible price `P`, qualifying means `P <= T`.

For the initial below-usual threshold and ready weighted median `B` from document 17, qualifying means `10 * P <= 9 * B`. Calculate using exact integers. Preserve that document's historical window, coverage tests, supported-time weighting and per-target baseline. Chart range and sampling density cannot change the rule formula.

Store a qualifying event's original cutoff, rule/version, episode identity, candidate observation and association, identity/context/basis, exact amount, threshold or baseline, historical readiness/coverage, formula/input versions and allowed rationale evidence. Event history is immutable. Evidence retention must respect source rights; a saved hash is not sufficient to claim exact replay after the inputs have been removed.

Date-driven baseline changes, late facts and corrections may update current displays. They do not independently send a historical bargain alert. Ordinary event creation requires a newly accepted genuine current observation after the applicable activation boundary. Explicit initial enablement or a semantic rule edit may perform one immediate current-state assessment under section 7.

## 6. Episode state and cooldown

An episode is a period of qualifying condition that has not been separated by an established nonqualifying evaluation. Serialize each rule's episode state. The first qualifying evaluation when armed starts one episode; repeated qualifying values, further drops and competing stores remain the same episode.

| Existing state | Evaluation | Required transition |
|---|---|---|
| Armed/no established qualifying episode | Qualifying | Start episode; create one event unless cooldown suppresses it |
| Qualifying episode | Qualifying | Update permitted current status; no additional event |
| Either state | Unknown | Preserve armed/episode state; show uncertainty |
| Qualifying episode | Established nonqualifying | Close episode; cancel its unauthorized pending deliveries; rearm |
| Armed | Nonqualifying | Remain armed; no event |

An event consumes its episode even if no destination exists, quiet hours delay it, delivery fails, or its outcome is uncertain. Delivery trouble is not a second price crossing.

Cooldown starts at the database commit time of event creation, not provider acceptance or reading. Store `next_event_not_before = event_commit_time + cooldown`. At equality a new eligible episode may emit. A new episode inside cooldown is recorded as suppressed and consumes that episode; it is **not** held for a later cooldown-end message. A later sustained qualifying value cannot become a delayed catch-up alert. It must first recover and cross again outside cooldown.

Cooldown applies across semantic edits, disable/re-enable and pause/resume for the same rule identity. It does not postpone retrying that event's existing delivery. Creating a different rule identity remains subject to mutation abuse limits; do not claim cross-rule exactly-once messaging.

Document 25 must freeze uniqueness for rule identity/version/episode and serialized state transitions. Job IDs, price equality and queue retention are not episode identifiers.

## 7. Initial enablement, edits and resume

| Action | Assessment and event behavior |
|---|---|
| First explicit enable | One asynchronous current-state assessment; a still-fresh eligible qualifying price may start an event without a new fetch |
| No eligible price at enable | Wait for a genuine newly accepted current observation; unavailable data cannot trigger |
| Change threshold, basis, currency, scope mode/selection or formula policy | New semantic version; cancel old unauthorized delivery, reset episode to armed and assess current state once; preserve cooldown |
| Change personal display name/category | No semantic reset; no new event |
| Change cooldown | New semantic version; preserve the old already-established cooldown deadline, never shorten it retrospectively; new events use the new duration |
| Change destination or quiet preferences | Routing/preferences revision only; no new price episode or replay |
| Disable, rule pause, item alert pause, tracking pause or global alert pause | Suppress new events; cancel unauthorized pending delivery; retain episode/cooldown knowledge |
| Re-enable/resume after a prior active period | Preserve episode/cooldown; require a genuine current observation collected after the resume commit |
| Archive/delete item or delete account | Suppress current dispatch; cancel pending work under lifecycle policy |
| Restore archived item | Tracking remains paused and alerts require explicit review/resume; no automatic sending |

A fresh post-resume qualifying observation in an already-consumed episode does not send again. If the preserved state was armed, it can start a new episode subject to cooldown. A post-resume nonqualifying observation can establish recovery. Suppressed periods are not replayed.

Association membership/match revisions fence evaluation and cancel unauthorized events whose frozen scope changed. In all-listing mode a newly confirmed tracked association participates in future evaluations without resetting the episode. Selected rules do not inherit replacement bindings. A detach/replacement cannot authorize sending against the former identity. For ordinary triggers on newly attached bindings, require collection after that binding's activation; a copied older observation is not a new price event.

Mutations use expected revisions and server-side idempotency under document 26. Restarting a worker or retrying an enable request cannot perform an additional initial assessment.

## 8. Evaluation consistency and atomic publication

Observation acceptance commits a durable fan-out intent. Enumerate affected private rules in bounded resumable batches; never expose owners to each other. Initial/edit/resume mutations commit their own assessment intents. Workers re-read current scope rather than trusting queue snapshots.

Read bounded calculation inputs with document 17's fixed cutoff and consistent snapshot; calculate outside the transaction. For publication, acquire compatible control/lifecycle locks, serialize the rule state, and revalidate actual input, scope, identity, permission, quality and rule versions. Conflicts require bounded recalculation or a waiting result. Do not make provider calls or long historical calculations while holding these locks.

Persist event, immutable original explanation, destination-revision deliveries, episode/cooldown transition and delivery outbox intents in one transaction. If no external route was selected, commit the event and activity without a delivery. A consumed observation/assessment identity plus state serialization protects against duplicate jobs and competing evaluations.

Out-of-order jobs assess the latest authoritative current facts. An older observation that is no longer current cannot open an episode or regress a newer established state. Only a genuinely newer consumed current observation, or the explicit one-time initial/edit assessment, can drive a new event. Unknown updates may invalidate delivery eligibility but do not rearm. Record actual consumed facts/versions; a maximum sequence number alone is not a committed-knowledge watermark.

Event fan-out, queue submission and consumer completion use document 15's durable outbox and domain deduplication. Provider attempts have the separate limits in section 15; they do not inherit collection deadlines or retry counts.

## 9. Quiet hours and timezone behavior

Quiet hours affect external price messages, not collection, history calculation or private activity. Default is disabled. Require an explicit IANA timezone when enabling; suggest the device zone but do not silently trust it as account configuration. Support one daily local-time window at minute precision, with no weekday schedule initially.

Use half-open local windows. For `22:00–08:00`, local times at or after 22:00 or before 08:00 are quiet; exactly 08:00 is open. Reject equal start/end instead of interpreting it as zero or 24 hours. For a same-day window, `start <= local_time < end` is quiet.

Calculate membership from the actual UTC instant converted to the saved timezone. This naturally includes both occurrences of repeated local times during a DST fallback and skips nonexistent local times during a spring-forward. Compute the next open instant using the timezone database and actual membership, not an assumed fixed UTC offset or exactly 24 elapsed hours. Persist the computed wake time; recompute on preference/tzdata changes without extending event expiry.

**Policy: hold until the next open window, within the original event lifetime, then revalidate current evidence.** If the condition no longer qualifies, cancel. If evidence is stale/unknown but there is remaining lifetime, wait for a genuine fresh observation; do not fetch through the delivery transport or relabel the original price as current. If no suitable evidence arrives before expiry, expire the delivery.

Quiet-preference changes before authorization take immediate effect: closing a window defers an unsent message, and opening it makes the existing event eligible for reconsideration. Neither creates a new event. An explicit test message bypasses quiet hours and product/global alert pauses; the UI must state that the requested test sends immediately, subject to transport limits and account/destination validity.

## 10. Event lifetime and dispatch evidence

The default external price-event lifetime is **24 elapsed hours from event creation**. This is an opportunity to deliver that episode, not a 24-hour assertion that its original observed price remains fresh. Source-use/deletion/evidence deadlines can shorten this lifetime; they cannot be extended by retry, quiet hours, new observations or preference edits.

Every attempt requires a newly checked, eligible current qualifying candidate in the event's frozen association scope and unchanged semantic rule version. It may be a newer observation from the same listing or a different qualifying listing already in that scope. Apply the same lowest-qualifying selection as section 4. New attachments cannot become candidates for an older event.

Persist an immutable **dispatch evidence snapshot** per authorized attempt, separately from the event's original trigger evidence. Include current candidate/source/observation, amount, observation time, formula/baseline versions where required, and why it still qualifies. If the candidate changed, preserve both identities and the change explanation. The outgoing text uses the dispatch snapshot and labels a quiet-hours delay; it does not advertise the original amount with a new timestamp.

| Revalidation result | Pending delivery behavior |
|---|---|
| Current predicate qualifies and all gates pass | May authorize with current snapshot |
| Established aggregate nonqualifying | Cancel for condition ended; rearm rule through serialized evaluation |
| Unknown/stale/insufficient history | Defer for evidence until fixed expiry; leave episode consumed |
| Account/item/rule invalid, scope changed, source use revoked or destination revision changed | Cancel/suppress; never retarget |
| At or after event deadline | Expire; no provider call |

Source rights must permit retaining/using original event evidence and current dispatch evidence. If original evidence loses that permission, suppress the pending message even if another store still qualifies. Current-rule source controls remain checked immediately before authorization. Corrections never rewrite earlier snapshots; activity can mark their evidence subsequently invalidated.

Once expired/canceled, a delivery is terminal. Later quotes in the same episode do not revive it. Missed bargains remain visible in activity and the current catalog; the system does not guarantee a message for every short-lived offer.

## 11. Logical deliveries and states

Create at most one ordinary logical external delivery per event and destination revision. Freeze the destination identity/revision at event creation. Linking later or replacing the chat does not attach old events to the new destination. Telegram is the only initial external route, but the database boundary permits future independently validated channels.

| Semantic state | Meaning |
|---|---|
| Pending | Event exists; no authorized external attempt yet |
| Deferred | Quiet window, rate deadline, retry deadline or missing fresh evidence prevents authorization |
| Authorized/in progress | Attempt authorization committed; outcome not yet durable |
| Provider accepted | Valid successful response/message identity persisted |
| Failed | Definite permanent rejection or safe retry budget exhausted |
| Uncertain | Submission/acceptance cannot be established; no automatic resend |
| Suppressed/canceled | Current lifecycle, scope, rights or condition prevents further submission |
| Expired | Fixed event/test deadline passed without accepted delivery |

Keep attempt outcomes and final delivery states distinct. A historical accepted attempt stays accepted even if the item is later archived. An uncertain attempt stays uncertain even if a later disconnect cancels any remaining permission. Do not overwrite such evidence with a cleaner-looking canceled/failed state.

In-app activity is the event record and permitted outcome metadata, not a second paid notification route. Condition-waiting and cooldown suppression can be represented by bounded latest rule state plus significant transition records; do not append a full alert event for every hourly unknown/unchanged check.

## 12. Locking and the dispatch authorization boundary

A lease claims work; it does not authorize sending. Before a provider call, one short transaction checks all current prerequisites, reserves transport quota, creates the attempt, persists its dispatch snapshot and authorization, and commits. Decrypt destination values only within the trusted transport boundary. Call the provider outside the database transaction; persist outcome separately.

Extend document 15's common order consistently for all modules:

1. Applicable shared source/policy/quality and bot-channel control rows, sorted by stable identity.
2. Target admission/identity guards if required by the operation, sorted.
3. Account and global preference controls.
4. Catalog item, then association controls in stable order.
5. Rule and serialized rule state.
6. Destination ownership/revision controls in stable order.
7. Event/delivery claim, attempt, quota reservations and outbox records under their defined order.

Read scope hints first, acquire the required earlier locks, then verify scope/revisions. If new scope would require an earlier lock, roll back and retry; never acquire it after taking later locks. Transport quota rows belong to the dispatch domain's final stage, not collection quota/admission rows. Document 25 must provide actual rows, modes and conditional predicates for this order before implementation.

Lifecycle operations lock their applicable control row before changing its revision. A dispatch holds compatible protection on every checked control through authorization commit. This permits a small account/global pause to serialize without synchronously editing all deliveries. Do not hold a destination lock and then request the earlier account lock. Rule evaluation, membership changes, quality review, source revocation and deletion must follow the same order where they overlap.

A pause/disconnect/revocation committed **before authorization** prevents submission. After authorization has committed, an external request may still occur or complete. A best-effort later cancellation check may avoid a call, but cannot strengthen that guarantee. Quiet hours and price changes have the same boundary. UI acknowledgment must describe it accurately.

## 13. Telegram linking and destination ownership

Telegram supports private-chat deep links with a `start` payload of up to 64 allowed characters. [S02] The project uses a two-stage account-plus-Telegram proof, followed by explicit routing selection.

1. An authenticated account requests a purpose-bound linking challenge. Generate 32 cryptographically random bytes, base64url encoded without padding; its 43-character payload fits the provider bound. Store only a keyed token digest, owning account, bot identity, expiry and challenge revision. Lifetime: ten minutes; one pending challenge per account; creating a new one cancels the previous one.
2. Return the intended bot deep link through a private, noncached response. The user opens it and sends `/start <payload>` in that bot's private chat. Do not accept a typed chat ID or username as proof.
3. The durable receiver validates exact command structure, bot identity, non-bot sender, ordinary private chat and matching sender/chat identity. Reject forwarded, business/guest, group/channel and unsupported interaction forms. Validate challenge expiry at processing time and plausible provider message time against challenge issue time, allowing at most 60 seconds clock skew. A late update cannot revive an expired challenge.
4. Atomically bind the first valid interaction to a pending proof for that account/challenge. Keep its protected chat/user identifiers and a bounded masked display label. Duplicate updates are harmless; a different chat cannot replace that pending proof. The web/mobile client shows the proposed Telegram identity and requires the authenticated user to explicitly confirm that it is their intended account before the same ten-minute deadline.
5. Confirmation atomically consumes the challenge and creates/revises the destination. The server derives provider identifiers from its pending proof, never from client assertions. Revalidate account/session eligibility, bot, proof, expiry and destination ownership. Declining cancels; retry uses a new challenge.

A link is a temporary bearer secret: sharing it permits someone else to submit a proof. The confirmation screen must explain this and display the proposed identity; it cannot prove personal identity beyond control of the authenticated app account and interacting Telegram account. Confirmation is required even when the client stayed open.

One active private chat per app account and **one app account per private chat for this bot**. Enforce bot-plus-chat ownership uniqueness using a keyed fingerprint and compatible uniqueness reservation. A conflict cannot steal or merge another account's destination; return a generic unavailable-destination result without exposing that owner's identity. Ownership transfer requires the old account to disconnect or complete the documented account-deletion release process. Blocked/unreachable associations retain ownership until that deliberate release.

Relinking/disconnecting increments destination revision and cancels unauthorized old-revision deliveries/tests. Relinking the same chat is idempotent where the verified association already matches; re-verification after a disconnected/invalid state still creates a new revision. Enabling routing for future alerts is explicit; no backlog replay. Raw chat/user identifiers, link tokens and bot credentials never appear in logs, public DTOs or URLs other than the intended private link payload.

## 14. Durable update receiver and linking recovery

Telegram's long polling confirms updates when a higher offset is requested; provider updates are retained for no longer than 24 hours. IDs need not stay sequential after a week without new updates, and polling and webhooks are mutually exclusive. [S03]

Use one active receiver per bot with a durable generation-fenced lease. Initial settings: provider long-poll timeout 25 seconds, HTTP deadline 35 seconds, batch limit 100, explicitly requested update types `message` and `my_chat_member`. Lease 60 seconds, renew every 15 seconds independently of polling. Only one poll may be outstanding per active generation; after failover, wait until the old request deadline plus five seconds before starting another. A stale generation cannot commit inbox/cursor changes.

For every returned batch, validate bounds and atomically persist relevant minimal normalized updates or explicit ignored-update dispositions, deduplicated by bot/update identity, plus the next safe offset. Only then may a later poll acknowledge past that batch. Inbox processing and linkage run from durable state, so a processing error does not require provider redelivery. Do not advance offsets on failed persistence, use negative offsets to skip backlog, or enable `drop_pending_updates` during ordinary recovery.

On normal restart, reuse the durable offset. If the receiver has been offline, or no new update has been ingested, for at least seven days, perform a fenced resynchronization poll with the offset omitted. Persist its returned dispositions/new cursor before acknowledging. This avoids assuming an old numeric high-water mark is meaningful after a randomized ID restart. Validate expiry/message time; never process old link secrets as fresh. An existing webhook is a configuration blocker; do not delete an unrelated webhook automatically.

Persist only update identity, type, bounded provider time, necessary protected proof fields, token digest and processing disposition. Never store unrelated chat text or the raw `/start` secret. Sanitize before persistence. Normalized linking payloads and canceled/expired pending proofs are erased within 24 hours after terminal processing; nonterminal inbox work becomes terminal by 24 hours from ingestion. Keep minimal secret-free deduplication/disposition records for 30 days, subject to stricter deletion policy. This does not replace the challenge's ten-minute validity or assert lossless recovery from an outage longer than provider retention.

Inbox processing has at most five retryable database executions per update, with stored delays of 1, 5, 30 and 60 seconds. Expiry/permanent validation failures terminate immediately; exhausted processing is quarantined with a safe reason. Link confirmation consumes the challenge transactionally even if inbox processing repeats. An authorized `my_chat_member` blocked/unblocked update changes reachability for the currently matching destination under revision/time checks; unblocking alone does not reactivate routing or replay work. Require explicit user review/reverification.

No automatic bot reply is required for the linking baseline. Return-to-app instructions and confirmation come from the client. Unsupported messages are ignored; their arrival cannot authorize a price message or operator action.

## 15. Transport limits, attempts and retry policy

The Bot API documents successful/unsuccessful `ok` responses, `sendMessage` text length 1–4,096 characters after entity parsing, optional link preview control, paid-broadcast opt-in, and flood-control `retry_after`. `sendMessage` lists no request idempotency key. [S03] The project's uncertainty policy follows from that interface and its own crash boundaries.

| Project setting | Initial value |
|---|---|
| Bot submission spacing | At least 100 ms between authorizations, all replicas/messages combined |
| Private-chat spacing | One in-flight attempt per bot/chat; next authorization at least one second after the prior attempt's resolved/recovered finish |
| Concurrent outbound calls | Maximum four across workers for a bot |
| Authorization start window | Start the call within two seconds of authorization, and before event/evidence/use deadlines |
| Send deadline | Ten seconds total, including connection and response |
| Delivery claim lease | 30 seconds; heartbeat every ten seconds |
| Attempts | Maximum five authorized provider-call attempts per logical delivery/test |
| Safe retry delays | After failed attempt 1–4: 30, 60, 120, 240 seconds plus stored uniform 0–20% jitter |
| Product-event expiry | 24 elapsed hours from creation, shortened by applicable source/lifecycle limits |
| Explicit test expiry | Five minutes from accepted test intent |
| Test admission | One per rolling minute and at most five per rolling 24 hours per account/destination |
| Link challenge admission | Five per rolling hour per account; network abuse bounds finalized in document 20 |

Durable quota reservations include tests and every retry. Unknown submissions are not refunded. Queue re-delivery, quiet/rate deferral and evidence-only revalidation do not consume a provider-call attempt. Paid broadcasting is explicitly false in the transport's allowlisted request builder; untrusted payloads/configuration cannot turn it on.

Use a fixed, verified HTTPS Telegram API origin, POST JSON and no automatic HTTP retries or redirects. Source/client input cannot select the transport host. Bound send responses to 256 KiB and polling responses to 2 MiB; oversized/malformed send responses are uncertain. An oversized polling response blocks acknowledgment and requires bounded operator diagnosis rather than dropping pending proof. Never log the credential-bearing request path.

Persist the authorization start deadline and send deadline, checking both with a monotonic local deadline before transmission. If the original worker can prove it never started an expired authorization, persist definite non-submission and reconsider within the remaining attempt budget. Recovery without that proof remains uncertain. A paused process must not resume and submit using a long-expired authorization. Hold the chat/concurrency reservation until durable resolution or the bounded recovery deadline; a replacement worker cannot submit the unresolved attempt.

| Outcome | Decision |
|---|---|
| Valid `ok: true` with the expected chat and returned message identity | Persist provider acceptance; never automatically resend |
| Proven connection failure before any request transmission | Definite non-submission; safely retry within budget/lifetime |
| Valid `ok: false` rate rejection with usable `retry_after` | Retry no earlier than provider delay and local backoff/quota deadlines |
| Valid `ok: false` classified transient server rejection | Safe bounded retry; retain redacted classification evidence |
| Definite blocked/unreachable private destination | Terminal failure; mark destination actionable/invalid and fence unsent work |
| Definite malformed request or unsupported chat form | Terminal failure; operator/code correction, no automatic payload experiments |
| Invalid bot credential or bot-wide configuration failure | Pause that channel and require operator repair; preserve other app functions |
| Timeout/reset after possible transmission, malformed response, unclassified gateway failure, or success-response mismatch | Uncertain; no automatic retry |

Do not classify by an English description substring alone. Freeze code/structured-response classifiers and fixtures against the provider version; unknown classifications take the conservative uncertain path. The next retry deadline is the maximum of local backoff, provider not-before and all rate/quiet gates. If at or beyond expiry, terminate as expired instead of submitting. Do not ignore a long `retry_after` to meet a desired delivery speed.

After an attempt authorization exists, lease loss/crash cannot authorize a second worker to resend it. Once the saved latest send deadline plus a five-second safety margin has elapsed, recovery records an unresolved attempt as uncertain unless durable provider-result evidence proves its outcome. The latest send deadline is no later than authorization time plus the two-second start window plus ten seconds. A crash between authorization and actual transmission may therefore lose a message; this is preferable to disguising potential duplicates as guaranteed retries.

Outcome persistence retries database work only, not the provider call. Record a late response as attributable evidence even if its claim expired; it cannot resurrect dispatch rights or initiate a replacement call. Terminal-state reconciliation follows the saved attempt evidence and remains monotonic about known acceptance.

## 16. Message composition and safe links

Use plain UTF-8 text without `parse_mode` or entity markup initially. Telegram-specific formatting becomes a separately tested serializer if later approved. Remove control characters and misleading bidirectional overrides, normalize untrusted names, and insert them only into bounded labeled fields. Break or omit URL-like text in untrusted display fields so automatic link detection cannot introduce additional destinations; only the serializer's approved link fields may contain actionable URLs. No source HTML, user-controlled templates, remote images or link previews.

Required price-message content:

- Personal product name plus material variant/pack details.
- Qualifying store and current observed amount/currency, with exact basis label.
- Observation timestamp and timezone; explain a quiet-hours delay where relevant.
- Target threshold, or this store's ready weighted baseline, period and below-usual reason.
- Relevant exclusions/conditions, including unknown delivery charges for listed-price alerts.
- Safe product-detail app link and, if supported within bounds/rights, a sanitized canonical store link.

Example, using fictional values and a ready baseline:

```text
Price alert — Nutrabay whey, 1 kg, chocolate
Store: Example Store
Observed listed price: INR 1,620.00
Observed: 2026-10-01 08:05 Asia/Kolkata
Reason: 10% below this store's recorded usual INR 1,800.00.
Baseline: completed UTC days, 2026-09-01–2026-10-01.
Delivery charges unknown. Confirm variant and checkout total before buying.
Open your product: <safe app product URL>
```

The real baseline label must use its actual effective period and coverage, including shortened periods. Do not call a candidate cheapest unless a current authorized full-scope comparison establishes that claim. Do not say guaranteed deal, best future price, purchased, delivered or read.

The app URL uses the configured public HTTPS origin and an owned item identifier; opening it requires normal authentication/ownership. It contains no session token or destination secret. Store URLs follow adapter-approved canonical variant-preserving rules; strip tracking/secrets, reject unsafe schemes and avoid shorteners. The message transport does not fetch these URLs.

Project text cap: 3,000 Unicode scalar values and 3,000 UTF-16 code units, whichever is reached first, leaving headroom below the documented provider limit. Serialize and bound before authorization. Truncate optional name/detail text safely at grapheme boundaries; preserve amount, variant, reason, timestamp and app link. Drop an optional store URL rather than truncating it into a different destination. If required content cannot fit, fail composition without a provider attempt. Use `link_preview_options.is_disabled = true`; omit business, guest, topic, ephemeral and paid message features.

## 17. Explicit tests, repair and resend

A test requires deliberate authenticated user intent, an owned currently verified destination, account validity, expected destination revision and request idempotency. Commit a durable test intent; API handlers do not send inline. Use the common transport/claim/retry/uncertainty machinery, but no product rule or fabricated price evidence.

Clearly label the text “Requested connection test,” with request time and app name. Admission limits apply across clients and worker replicas. Tests bypass quiet hours/product pauses only because that behavior is disclosed with the user action. They do not bypass disconnection, account deletion, provider suspension or quotas. Show pending, accepted, failed, uncertain or expired; a successful test is evidence of that attempt, not blanket integration readiness.

Safe definite-failure retries reuse the same delivery identity and attempt budget. A repaired channel does not replay expired, suppressed or accepted work. Pending nonexpired deliveries must revalidate current evidence and destinations under all gates. Bot/destination replacement never silently transfers older work.

No automatic or one-click operator redrive of uncertain price messages in the initial release. If a future explicit resend feature is approved, it requires a new attributable resend intent, an explanation that a duplicate may arrive, current evidence, current ownership/revisions, new rate admission and exact API/UI contracts. It cannot erase or relabel the original uncertain outcome.

## 18. Private activity, status and user controls

Clients display rule condition separately from episode and delivery state. Useful explanations include waiting for collection, insufficient history, variant review required, scope limit exceeded, already notified for this episode, cooldown suppressed, held during quiet hours, waiting for fresh evidence, condition ended, destination disconnected, provider rejected and acceptance uncertain.

Show original qualification and current dispatch evidence separately when a message was refreshed/deferred. Include attempt count, safe next reconsideration time, fixed expiry, channel and masked destination label where retained/authorized. “Accepted by Telegram” is the strongest standard success label; do not infer human reading, phone display, sound or successful purchase.

Owner-scoped cursor pagination and bounded filters follow document 26. Never expose raw provider payloads, chat IDs, another owner's state or unrestricted worker diagnostics. Account/rule/item ownership must be checked on reads, mutations, background work and app links. Shared store observations never make rules or destinations shared.

Clients use document 7's query/cache ownership and logout protections. Mutations invalidate affected rule, product, preference, destination and activity views. Pending states can be polled with bounds; opening a page does not send tests or initiate external delivery. Product, global and individual-rule pause controls explain their scope and authorization boundary.

## 19. Operations, observability and recovery

Keep receiver, evaluation, collection and delivery concurrency pools bounded and independent. Provider failure cannot monopolize collection capacity. Circuit-breaking channel outages suppress external calls while activity/catalog/auth remain usable where their dependencies are healthy.

Initial bot-channel breaker: three definite transient provider rejections within five minutes open a 15-minute pause, then allow one generation-fenced half-open attempt from existing authorized user intent, subject to fresh evidence, expiry and attempt budget. Acceptance closes it; another definite transient rejection reopens it. Uncertain outcomes terminate their own deliveries and never trigger a resend probe. A flood-control delay sets a durable conservative bot-wide not-before deadline, without consuming a new attempt while waiting. Credential/configuration failure suspends the channel until operator repair; it is not an automatic half-open case. Persist controls across replicas/restarts and do not generate unsolicited test messages as probes.

Initial delivery reconsideration scan: every 30 seconds, maximum 100 due rows per batch, indexed by state/next-action/deadline with bounded continuations. A quiet boundary is a not-before deadline, not an exact-time delivery promise. Never create one timer per rule. Document 15's queue/outbox settings still govern transport to workers, while this document governs domain attempts and expiry.

Measure queued/deferred age, expired/suppressed counts, safe retries, uncertain outcomes, provider acceptance/rejection, destination invalidation, receiver lease/cursor age, inbox failures and scope/history waiting states. Log correlation IDs, internal event/attempt IDs and safe reason codes; redact bot-token URL paths, tokens, destination values, private names and message bodies. No price-catalog content in metric labels.

Document 30 must settle numeric event/activity/attempt retention, tombstones, deletion deadlines, storage capacity and alerting. Source permission and account deletion can require earlier erasure. Transport deduplication/terminal markers must outlive the admitted retry/redelivery horizon without retaining forbidden source content or private destinations. A final schema must not depend on erased evidence for replay claims.

Restore starts with outbound collection, linking mutation and notifications paused. Reconcile account/destination/rule revisions, consumed challenges, revoked sessions and terminal/uncertain attempts before enabling effects. Do not resend restored authorized/accepted/uncertain attempts or restart old cooldown episodes from missing memory. Record unrecoverable provider-update gaps and request new linking challenges rather than inventing proof.

## 20. Deterministic boundary examples

These are required expected results, not executed acceptance evidence. Assume INR, eligible equivalent in-stock listed prices and ready history unless stated otherwise. `t0` is event commit time; cooldown is 24 hours.

| Case | Expected result |
|---|---|
| New target INR 1,800; first explicit enable at current INR 1,800 | One initial episode/event; INR 1,801 would not qualify |
| INR 1,799 and INR 1,800 in successive checks | Same qualifying episode; one event |
| Two stores qualify concurrently | Serialized rule emits one event, selecting the lowest qualifying candidate |
| Current becomes INR 1,801 across all scoped eligible listings | Established nonqualifying; rearm and cancel unauthorized pending delivery |
| Recovery then crossing at `t0 + 23h59m` | New episode suppressed by cooldown; no catch-up at 24 hours |
| Later recovery then crossing exactly at `t0 + 24h` | New event allowed |
| One store above target, another stale | Unknown, not recovery; no rearm |
| Price keeps falling but remains qualifying for three days | No repeated ordinary message in that episode |
| Baseline INR 1,800; price INR 1,620.00 | Exactly 10% below usual; qualifies |
| Same baseline; price INR 1,620.01 | Below 10%; does not qualify |
| Cheaper store lacks history; more expensive store qualifies against its own ready baseline | Below-usual alert may use the latter; no overall-cheapest claim |
| Semantic edit qualifies inside previous cooldown | New version/episode assessed, but suppressed; no cooldown bypass |
| Resume within a consumed qualifying episode; fresh qualifying quote | No second event; older pre-resume data cannot trigger |
| Quiet 22:00–08:00; event 23:00 | Held; at 08:00 revalidate current evidence, or wait within fixed lifetime if stale |
| Original INR 1,600; fresh qualifying INR 1,650 after quiet end | Dispatch snapshot/message uses INR 1,650 and its actual observed time; original event remains INR 1,600 |
| Same event; all scoped prices now exceed target | Cancel before authorization; no old bargain message |
| No fresh quote before 24-hour event deadline | Expire; later same-episode quotes do not revive delivery |
| Quiet membership at exactly 22:00 and 08:00 | Quiet and open respectively |
| Window 01:00–02:00 on a fall-back date | Both repeated 01:30 occurrences are quiet |
| Duplicate/replayed/expired link update | No second association or expired proof; provider-supplied identity remains required |
| Pending proof from unexpected chat | Website confirmation may reject; another chat cannot overwrite proof |
| Same chat already owned by another app account | Reject generically; no destination transfer |
| Pause/disconnect commits before authorization | No provider submission |
| Pause/disconnect commits after authorization | Request may complete; report that boundary accurately |
| Safe rejection, queue retry and worker restart | Same logical delivery; bounded additional attempt only when policy permits |
| Timeout after possible submission or acceptance before database crash | Uncertain; no automatic duplicate send |
| Valid accepted result, then repeated queue job | Accepted outcome retained; no new provider call |

## 21. Required verification and traceability

| Area | Requirements/journeys | Required evidence |
|---|---|---|
| Rule schema, ownership and exact boundaries | FR-ALERT-001–003; UJ-016/017 | Integer predicates; compatible bases; foreign binding rejection; history readiness |
| Episodes and edits | FR-ALERT-004; AC-016-04/05 | Concurrent stores, initial/edit/resume, unknown/recovery, cooldown equality and duplicate jobs |
| Pause, quiet hours and expiry | FR-ALERT-005/006; UJ-018 | Overnight/DST clocks; no stale send; both authorization race orderings |
| Private activity | FR-ALERT-007; UJ-020 | Owner isolation; trigger versus dispatch evidence; accepted/uncertain distinctions |
| Linking and test/disconnect | FR-NOTIFY-001/002; UJ-019 | Two-stage proof, single use, expiry, forwarding, collision, relink revision, test admission |
| Payload and delivery | FR-NOTIFY-003–005; UJ-020 | Safe text/links/Unicode bounds; rate reservation; classified retries; unknown outcomes |
| Channel outages | FR-NOTIFY-006; UJ-020 | Catalog/history/collection remain independently usable; bounded backlog/expiry |
| Live capability | Q-007; AS-014 | Separately authorized real private-chat linking/test receipt and supported-store alert path |

Unit tests use controlled clocks and transport fixtures. Database integration tests must exercise actual locking/uniqueness, event/outbox atomicity, rollback/replay, receiver inbox-before-offset commit and claim fencing. Inject crashes before/after authorization, after provider response and before outcome persistence. Verify paid-broadcast opt-in is unreachable through client/source/config injection.

Provider fixtures prove state behavior, not receipt. Production/live tests require explicit authorization, a dedicated intended chat, current provider configuration and safe evidence. Do not contact real users from ordinary CI. Traceability and implementation progress remain NOT RUN/NOT STARTED until applicable evidence exists.

## 22. Module boundaries and implementation dependencies

Keep pure predicate/episode decisions, scope resolution, preference policy, evidence loading, event publication, linking, receiver ingestion and delivery transport separate in `packages/server`. Shared client contracts/API client expose safe DTOs only. API handlers authenticate/validate and call services; they do not send messages. Store adapters never evaluate private rules, route destinations or implement their own retry loops.

| Dependency | Required before implementation completion |
|---|---|
| Store and derived-use capabilities | Documents 11/12/14 and authorized per-store evidence; candidate integrations remain unvalidated |
| Price/history semantics | Documents 16/17, exact input versions and correction barriers |
| Account/security policy | Documents 19/20: eligible account states, confirmation authentication, encryption keys, deletion/release and abuse controls |
| Exact model | Document 25: ownership FKs, event/episode uniqueness, destination fingerprint uniqueness, control lock modes, inbox/cursor/lease records, dispatch snapshots and retention tombstones |
| Exact API | Document 26: expected revisions, idempotency, rule enable/pause, preferences, link proof/confirm, destination test/disconnect and private activity DTOs/errors |
| Runtime and operations | Documents 29/30: bot provisioning, network/secret redaction, time health, backups and safe restore |
| Release and phased work | Documents 31/32 and Implementation files: accepted limitations, task/test mapping and actual evidence |

Agents must read this specification and those dependencies before implementing alert work. Do not use reference-project health-app contracts, mark a mocked channel live, infer missing endpoint/DDL details, or change episode policy merely to make a test pass. Material changes require synchronized specifications and the implementation decision log when that workflow is authored.

## 23. Official references and review record

Official documentation checked on **2026-10-01**. Recheck before live integration and when provider behavior/configuration changes. The API page reported Bot API 10.3; this specification relies on the ordinary private-chat methods listed below, not new paid/business/rich-message features.

| ID | Source | Used for |
|---|---|---|
| S01 | [Telegram Bots FAQ — broadcasting](https://core.telegram.org/bots/faq#broadcasting-to-users) | Standard no-cost messaging and rate guidance |
| S02 | [Telegram Bot Features — deep linking](https://core.telegram.org/bots/features#deep-linking) | Private `/start` payload mechanism and bound |
| S03 | [Telegram Bot API](https://core.telegram.org/bots/api), specifically [updates](https://core.telegram.org/bots/api#getting-updates), [getUpdates](https://core.telegram.org/bots/api#getupdates), [sendMessage](https://core.telegram.org/bots/api#sendmessage), and [ResponseParameters](https://core.telegram.org/bots/api#responseparameters) | Acknowledgment, retention, ID restart, responses, text/options and flood-delay semantics |

Project-specific proof confirmation, ownership uniqueness, cooldowns, quiet-hour refresh, lifetimes, attempt ceilings and conservative uncertainty handling are design decisions. Provider documentation does not establish that these mechanisms have been implemented, that Telegram will always remain free, or that any retailer permits this application's derived notifications.
