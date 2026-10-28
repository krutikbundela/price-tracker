# 07 — State Management Architecture

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed architecture baseline; client policies and exact contracts to be frozen |
| Server-state cache | TanStack Query 5 |
| UI state | React state, reducers, and narrowly scoped context |
| Forms | React Hook Form with shared Zod contracts |
| Clients | React web and React Native mobile |
| Intended location | `Documents/07_State_Management_Architecture.md` |

## 1. Purpose and authority

This document defines who owns each kind of state, how clients read and change backend data, and how authentication, caching, navigation, and asynchronous work interact. Its purpose is to keep web and mobile consistent without duplicating the backend's catalog, price, and alert logic.

Inputs are [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [structure](04_Project_Structure.md), [database design](05_Database_Design.md), and [API design](06_API_Design.md). This is the price-tracker architecture; reference-project features and completion records do not apply.

Document 26 owns exact DTOs, revisions, errors, pagination, and idempotency contracts. Documents 19–20 own authentication/security, documents 23–24 own platform behavior, and document 17 owns price calculations. This document owns client state boundaries and synchronization rules. No application state implementation is claimed to exist.

## 2. State ownership

| State | Authority | Client mechanism | Persistence baseline |
|---|---|---|---|
| Account identity, verification, session validity | Backend | Auth coordinator and current-account query | Credential handling only; identity must be verified |
| Catalog items, categories, links, matching decisions | Backend | TanStack Query | Memory |
| Observations, availability, comparison, history, signals | Backend | TanStack Query | Memory |
| Rules, destinations, alert activity, delivery status | Backend | TanStack Query | Memory |
| Supported stores/channels and allowed intervals | Backend capability policy | TanStack Query | Memory |
| Unsaved form values and field errors | Current editing session | React Hook Form | Memory |
| Modal, expanded section, selected row, chart hover | Component or feature | React state/reducer | Memory |
| Search, sort, selected period, navigable filters | Navigation state | Web URL or native route/local state | Navigation-specific |
| Theme and device display preference | Specified preference policy | Narrow context | Non-sensitive preference storage where approved |
| Session credentials | Credential transport | HttpOnly cookies / native credential-store wrapper | Protected platform storage |
| Collection schedule, leases, delivery retries | Backend | Read-only status DTOs in clients | PostgreSQL and worker state |

Do not mirror the entire catalog into context, Redux, Zustand, or a second local database. Context distributes small cross-screen concerns; it is not another authoritative entity store.

Some local values are drafts of server preferences. Distinguish the saved preference from the pending edit rather than treating a local change as a completed backend update.

## 3. Data flow and module boundaries

```mermaid
flowchart TD
    U["Screen or component"] --> H["Feature query and mutation hooks"]
    H --> Q["TanStack Query cache"]
    H --> C["Shared typed API client"]
    C --> T["Platform transport and auth coordinator"]
    T --> B["Backend API"]
    B --> T
    Q --> U
```

Feature hooks own TanStack Query integration. The shared API client owns framework-neutral request methods and query-key factories, with an injected transport. It does not import React, TanStack hooks, browser globals, SecureStore, or server code.

Browser transport attaches browser credentials and applies the specified CSRF flow. Native transport attaches the correct credential and coordinates renewal. Components receive safe auth status and typed results; they do not manipulate tokens or call retailer APIs.

Response DTOs come from `packages/contracts/`. UI view models may format and select those DTOs but must not redefine their meaning. Do not put derived authoritative rankings or alert formulas in either client.

## 4. Provider composition and lifetime

Create a stable QueryClient for each authenticated ownership scope. Do not recreate it on ordinary renders. Provide public/bootstrap queries through a separate public scope where needed; never silently share private cached data across identities.

The auth coordinator exists above the authenticated UI/cache boundary so it can gate protected queries and reset that boundary. Its state contains safe lifecycle metadata and an ownership generation, not raw credentials. Theme may live outside this boundary if it is a non-sensitive device preference.

Each successful identity establishment creates or selects a fresh private scope. A scope includes the verified owner and API environment. Changing either replaces the private scope. An ownership-generation value also distinguishes logout/relogin as the same owner, so callbacks from the earlier session cannot mutate the new UI.

Use the structure from document 04:

| Location | Responsibility |
|---|---|
| `apps/web/src/app/query-client.ts` | Web cache construction and query defaults |
| `apps/web/src/app/providers.tsx` | Browser provider composition and authenticated boundary |
| `apps/mobile/src/bootstrap/query-client.ts` | Native cache construction and query defaults |
| `apps/mobile/src/bootstrap/providers.tsx` | Native provider composition |
| `packages/api-client/src/query-keys.ts` | Shared framework-neutral key factories |
| Each client's `features/*` | Query/mutation hooks, forms, and feature-local state |
| Platform transport modules | Credential attachment, request cancellation, auth coordination |
| Native `lib/app-lifecycle.ts` | AppState/connectivity integration and listener cleanup |

Specific auth-provider filenames can be settled in the owning implementation task; do not invent a competing repository layout.

P03-S02-T005 implementation (2026-10-28): `features/auth/` owns the explicitly started browser coordinator/runtime and PrivateAuthBoundary; `app/query-client.ts` constructs one QueryClient per verified environment/owner/generation. Its private prefix is `['private', environment, ownerId, generation]`; feature-owned keys append their resource parameters later. No auth response, CSRF, operation secret or password enters the cache. Retry, automatic mount/focus/reconnect refetch and interval defaults are disabled; mutations use networkMode always with retry false, so this foundation cannot queue an offline sensitive write. Cancellation and cache clearing remain separate from server outcome. A same-owner new session/retired generation receives a fresh client; current verified same-family refresh retains its client. The owning P10 work still supplies complete query families, aggregate admission and application providers. [Primary evidence](Implementation/Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md) records the tested scope and remaining integration.

## 5. Query-key contract

Use deterministic serializable key factories. Private keys include environment and verified owner scope, followed by resource family and all parameters affecting the response. Query keys organize caches; backend ownership checks remain mandatory.

Illustrative keys, not final exported signatures:

```ts
['private', environmentKey, ownerId, 'catalog', 'list', normalizedFilters]
['private', environmentKey, ownerId, 'catalog', 'detail', itemId]
['private', environmentKey, ownerId, 'comparison', itemId, normalizedScope]
['private', environmentKey, ownerId, 'history', itemId, normalizedRangeAndResolution]
['private', environmentKey, ownerId, 'alert-activity', normalizedFilters]
['public', environmentKey, 'capabilities']
```

Include currency/context, listing selection, date range, aggregation resolution, and scope wherever they change the response. Normalize optional filters consistently so equivalent requests use equivalent keys. Use IDs, not display names. Do not use access tokens, passwords, OTPs, destination-link secrets, raw unsafe URLs, or full form payloads in keys.

For infinite queries, cursor/page position belongs in `pageParam`; the key represents the feed's filters and ordering. Single-page and infinite-query shapes must use distinct keys. A query key must never hold two incompatible result types.

Avoid render-time moving timestamps in keys. Compute a stable period at navigation/selection time or use a documented moving-window policy. Relative period selectors must show the actual period represented by the backend response.

## 6. Read lifecycle and freshness

Three clocks have different meanings:

| Clock | Meaning |
|---|---|
| Query fetch/cache age | When the client obtained the API representation |
| Observation time | When the backend observed the store price |
| Latest collection attempt time | When collection was attempted, successfully or otherwise |

TanStack cache staleness is a refetch policy, not a claim about retailer-price freshness. Successfully refetching an old observation does not make that price newly observed. Use backend freshness/eligibility fields and observation timestamps in price UI.

Configure `staleTime`, `gcTime`, focus/reconnect behavior, polling, and retry predicates deliberately. TanStack documents immediate cache staleness by default, separate inactive-cache collection, focus/reconnect refetch behavior, and polling independent of `staleTime`. Do not rely on unchanged defaults as product policy. [S01]

| Query family | Intended policy |
|---|---|
| Current account/auth | Bootstrap and explicit revalidation; failures follow auth policy |
| Catalog/categories | Refetch after relevant writes and when stale on return |
| Comparison/current status | Refetch while relevant; show source freshness independently |
| History | Reuse bounded same-range results; invalidate for observations/corrections/scope changes |
| Active async request | Bounded polling until terminal, expired, detached, or not visible |
| Rules/destinations/activity | Refetch after related mutations and when the view returns |
| Capabilities | Revalidate on return/submission failure; never treat support as permanently static |

Exact client timing values, retry counts, polling ceilings, and response budgets remain Q-009 decisions to freeze in documents 23–24 and implementation configuration. Requested 30-minute/hour collection intervals are backend scheduling options, not client polling intervals.

Protected queries run only after verified identity establishment. Required parent IDs and valid filters must exist before dependent queries start. Prefetching obeys the same authorization scope and resource bounds as visible queries.

## 7. Loading, error, empty, and cached states

Keep query status and fetch status separate. A background fetch can coexist with usable cached data; loss of connectivity can pause a fetch without establishing that the server rejected anything.

| Situation | Required presentation |
|---|---|
| Initial request, no data | Loading state; no fabricated price or empty catalog |
| Successful empty result | Purpose-specific empty state and relevant action |
| Cached data with refetch | Keep content; indicate refresh without full-page flicker |
| Refetch failure with cached data | Preserve authorized content, mark inability to refresh, show retry |
| No cached data and network failure | Error/retry state, not successful empty state |
| No valid observations | Explicit no-price/history state with collection explanation |
| Insufficient history | Unavailable signal and reason from backend |
| Revision conflict | Retain draft, obtain latest state, request explicit reconciliation |
| Auth invalidated | Remove private content and follow auth coordinator |

Do not substitute the previous product's data as placeholder content after navigating to another product. Previous data can remain during same-scope pagination only when visibly identified and contract-safe. Loading-state decisions must use the pinned TanStack version's semantics, rather than assume `isLoading` means every network request.

## 8. Mutations and cache synchronization

Default to server-confirmed updates. Disable duplicate submission for one pending action; preserve the user's draft on failure. Use the returned canonical DTO and revision when safe, then invalidate dependent views. A toast does not establish database or external-delivery success.

| Mutation | Affected cache families |
|---|---|
| Create/edit item | Item detail, catalog lists, dashboard; matching-dependent views if identity changes |
| Archive/delete item | Catalog/dashboard, item detail, links, comparison/history, associated rules |
| Restore item | Catalog/detail and lifecycle-dependent views; alerts remain disabled unless explicitly enabled |
| Create/edit/delete category | Categories, affected item/detail/list projections, category counts if supported |
| Add/edit/detach/pause link | Links, item/list summaries, comparison, history scope, signal, rules, collection status |
| Change matching attributes | Item/link matches, comparison, history eligibility, signals, alert readiness |
| Create/edit/pause rule | Rule lists/detail, item rule summaries, relevant activity/status |
| Link/disconnect destination | Destinations, applicable rules and unsent delivery views |
| Change account preferences | Preferences and read models affected by timezone/display/rule settings |
| Accept manual check request | Own request status and collection summary; prices change only after actual outcome |

This table is a dependency guide, not permission to invalidate all queries after every click. Define family-level invalidation helpers with the actual contracts. Await the necessary reconciliation where the UI promises completion; broader inactive refetches can be deferred.

A resource deleted from the server must be evicted/marked unavailable rather than left as a usable detail indefinitely. Error caches and optimistic values are also private state and must be discarded at the ownership boundary.

## 9. Optimistic updates and concurrency

Use optimistic updates only for a documented reversible interaction whose temporary state cannot mislead about safety or external effects. A local pending badge is often sufficient. Price observations, buying signals, destination verification, delivery acceptance, account security changes, and tracking/alert pause guarantees always need server confirmation.

If a task adopts optimism, document cancellation of competing reads, the precise affected snapshot, rollback, settlement invalidation, and concurrent mutation behavior. TanStack supports cache or UI-based optimistic patterns; rollback and refetch must be designed for the specific action. [S04]

Do not roll back an entire cached list snapshot after another successful mutation has changed it. Serialize edits to the same entity or apply a version-aware/rebasable strategy. Limit the optimistic surface until this is verified.

Forms capture the server revision when editing begins. Background refetches may update the read cache but must not silently replace dirty form fields. Submit the expected revision where document 26 requires it. On conflict, show the latest canonical state and preserve the user's draft for deliberate retry or discard.

Out-of-order responses must not overwrite a newer canonical entity with an older revision. Where responses lack a comparable revision, invalidate/refetch instead of guessing their order. A request finishing after account change is discarded regardless of revision.

## 10. Form and navigation state

React Hook Form owns field values, dirty/touched state, submission state, and field errors. Shared Zod schemas provide contract validation; user-facing form schemas may add presentation checks without weakening the server contract.

Money inputs stay strings while editing. Parse with currency-specific exact minor-unit rules and bounds; do not use floating-point multiplication as the monetary conversion. Format dates/currency for display without changing stored meanings. An unknown delivery fee is not an editable zero.

Reset form defaults on intentional resource replacement or accepted save. Avoid resetting dirty values on each query update. Warn about losing an unsaved edit only for navigation that would discard meaningful changes. Never persist password, OTP, recovery, or destination-link forms.

Web URLs may contain bounded, shareable non-secret filters and IDs. Catalog search text is private user content that URLs can retain in browser history; persist it in a URL only under the documented UX/privacy policy. Credentials, raw retailer URLs, and destination identifiers never belong there. Normalize router values through allowlisted schemas before querying.

Native route params carry navigational identifiers; transient filters may remain feature-local. Deep links resolve to a protected screen after auth bootstrap and backend ownership checks. A deep-link ID is not proof of access, and a URL must not trigger a mutation or notification submission automatically.

## 11. Authentication lifecycle

Use an explicit coordinator lifecycle; final names can differ while preserving these states:

```mermaid
stateDiagram-v2
    [*] --> Bootstrapping
    Bootstrapping --> SignedOut: no valid credential
    Bootstrapping --> SignedIn: identity verified
    Bootstrapping --> Unavailable: verification unavailable
    Unavailable --> Bootstrapping: retry
    SignedOut --> Bootstrapping: login accepted
    SignedIn --> EndingSession: logout or invalidation
    EndingSession --> SignedOut: private scope cleared
```

Unavailable is distinct from signed out. On native cold start, finding a saved credential does not prove the account is still active. A network error while verifying it should show a blocked/retry bootstrap state, not expose an unverified owner's persisted catalog or repeatedly erase a possibly valid credential. Exact credential retention on bootstrap failure belongs in document 19/24.

Verification-required and reauthentication-required outcomes are workflow gates, not automatic generic logout. An ownership-safe account DTO may exist during verification, but ordinary catalog queries remain gated according to the auth contract.

Renewal is handled by the transport/coordinator once, not by every hook. Use a single renewal operation per credential scope and bound replay of the original request. Automatic replay of mutations is allowed only where the final auth/API contract guarantees safe admission or supplies idempotency; never blindly replay all POSTs.

Native credential rotation updates protected storage atomically under the documented recovery strategy. Logout/account change supersedes any renewal in flight; a late result cannot reinstall credentials. Browser multi-tab renewal needs server-compatible coordination; a per-tab promise alone does not settle rotating-credential races. Documents 19 and 23 must freeze that behavior before auth implementation.

## 12. Logout and account isolation

P03-S02-T006's injected native controller shares a FIFO actor across recreations using the same composed vault object. Storage operations check generation before and after awaits; late native writes settle before another owner may install. The single renewal envelope excludes access/private data, and durable non-restored intents fence replacement/erasure. Cold start and foreground resume always require online validation. The separate native lifecycle adapter masks on inactive/background/blur and ignores detached/retired callbacks. Actual native marker/clock and privacy behavior remain P11, so the inert shell does not activate this controller. See [D24](24_Mobile_Application_and_Distribution_Spec.md#p03-controller-implementation-boundary--2026-10-29) and [primary evidence](Implementation/Evidence/P03/P03-S02-T006_Native_Credential_Controller.md).

When logout, account deletion, revoked-session detection, or identity replacement begins:

1. Advance the ownership generation and hide/gate private views immediately.
2. Stop polling, disable protected queries, abort cancellable reads, and detach the old private scope.
3. Clear old query/mutation caches, drafts, selected IDs, destination-link challenges, and private feedback state.
4. Remove local credentials as applicable and attempt the defined server revocation flow.
5. Establish a fresh private scope only after the next identity is verified.

Every query/mutation callback and auth continuation captures the initiating scope and checks that it is still active before cache writes, navigation, toasts, or credential installation. Cache clearing alone does not stop a late callback from setting old data into a new client.

AbortSignal support should propagate through the typed API client to the transport. TanStack supplies query cancellation support, but the transport must consume the signal for the intended cancellation behavior. Cancellation is not proof that a committed server action was undone. [S03]

If logout revocation fails while offline, the device can still clear local access; it must not claim the remote session was revoked. Server expiry/revocation behavior remains document 19's responsibility.

Other web tabs receive a non-secret logout/identity-change signal through the approved browser coordination mechanism and invalidate their private scope. Do not broadcast tokens or catalog payloads. Revalidate identity on appropriate focus/reconnect events; one tab's login must not silently put another tab's old drafts under a new owner.

## 13. Offline and persistence policy

The initial architecture is online-first. Private server data is cached in memory during a verified session. Cached reads may remain available during a temporary connection loss, visibly marked as unable to refresh and with actual observation times. This is not a complete offline product.

No persisted private TanStack cache, automatic mutation queue, background replay of edits, or local replica database is part of the baseline. Offline writes must fail or remain an unsent in-memory draft with an explicit retry action. Configure mutation/network behavior so TanStack cannot silently pause a sensitive write and later send it after the user has left the screen or changed intent.

Before a retry, recheck active owner, lifecycle, revision, and idempotency policy. A failed network response may conceal a committed write; use the same authorized idempotency key or status lookup where the contract provides one. Do not always invent a new key on retry.

Ordinary persistent storage may hold approved non-sensitive device preferences. Native credentials use the credential-store wrapper. Browser localStorage/IndexedDB, native AsyncStorage, service-worker caches, diagnostics, and state devtools must not become accidental private catalog/credential backups.

Persistent offline support would require a separate design: per-owner encryption, storage/key lifecycle, migration/eviction, revocation semantics, conflict handling, safe write admission, and deletion. It cannot be enabled merely by adding a TanStack persistence plugin.

## 14. Platform focus and connectivity

Browser refetch behavior uses configured focus and online signals. Native requires explicit AppState and connectivity integration with TanStack's managers, as described in its React Native guide. Register listeners once and remove them at teardown; guard unknown connectivity states. [S02]

Connectivity indicates a potential network path, not guaranteed API reachability. Show actual request failures and use bounded retries. Returning to the foreground revalidates the relevant authorized views and session policy; it must not refetch every historical range ever visited.

Screen focus and application focus are different. A mounted native stack screen can remain invisible. Active-operation polling must observe route visibility as well as app state so hidden screens do not accumulate redundant timers. Coordinate duplicate observers of the same work record.

Suspend nonessential polling in the background and stop at terminal/expired outcomes. Background OS restrictions do not prevent backend collection or Telegram delivery. Neither client contains retailer collection timers, SMTP/Telegram delivery retries, or queue consumers.

## 15. Errors, retries, and uncertain outcomes

Normalize typed API errors in the shared client while preserving status, stable code, safe field details, request ID, and retry guidance. Display platform-specific messages in feature hooks/components. One failure should not produce duplicate global and local toasts.

| Error class | Client action |
|---|---|
| Schema/semantic validation | Show field/domain feedback; retain safe draft |
| Not found after authorized lookup | Remove stale resource view and offer navigation |
| Expected-revision conflict | Preserve draft and reconcile latest data |
| Auth expiry/revocation | Coordinator policy; no independent hook refresh loop |
| Verification/reauthentication required | Route to the specified workflow |
| Rate limit | Respect bounded retry guidance; avoid focus/poll retry storms |
| Network/temporary server failure | Bounded safe-read retry; manual recovery where needed |
| Mutation outcome uncertain | Reconcile via idempotency/status; do not claim success or definite failure |

Do not retry malformed requests, authorization errors, or revision conflicts as if they were transient failures. Queries and mutations need separate retry policies. Default mutation automatic retry is disabled; any exception requires its operation-specific contract. Suppress retry/polling when the ownership scope ends.

## 16. Shared derivation and backend authority

Client derivations include formatted currency, relative labels, chart selection/hover, selected-row counts, and combining safe display fields. Memoize only where it improves measured rendering or preserves needed identity. Do not copy query results into local state just to derive presentation.

Backend authority includes variant eligibility, current-price selection, currency comparability, historical aggregation/weighting, buying signals, rule qualification, quiet-hour delivery decisions, and latest-observation ordering. Clients must not recompute these from a partial paginated set.

Chart rendering follows backend series, gaps, and aggregation metadata. Theme changes or chart zoom must not change a historical statistic. Formatting a stale observation as “just updated” because an API query completed is prohibited.

## 17. Memory, performance, and diagnostics

Bound catalog pages, history points, retained inactive ranges, and simultaneous polls. Avoid fetching every item detail to render a list when a list projection already provides the necessary fields. Do not prefetch the whole private catalog by default.

Use stable key factories and narrowly scoped context so unrelated screens do not rerender for each form keystroke. Large history/chart responses need deliberate selection/rendering policy while preserving backend semantics. Pagination and aggregation bounds come from document 26; resource budgets remain Q-009.

State/debug tools are development-only and excluded or securely gated in production. Scrub auth, mutation variables, link challenges, raw URLs, and private response contents from telemetry and screenshots. Error reports can retain safe codes and correlation IDs without dumping the cache.

## 18. Required verification

| Scenario | Evidence expected |
|---|---|
| Owner A logs out while reads/mutations/renewal are in flight; B logs in | No A data, callbacks, credentials, toasts, or navigation enter B's scope |
| Same owner logs out and logs back in | Old generation responses cannot affect the new session |
| Native cold start with credential but API unavailable | Retry bootstrap state; no false verified identity |
| Dirty form receives background refetch | Draft stays intact; expected revision produces deliberate conflict handling |
| Two edits or optimistic actions overlap | Older completion/rollback cannot erase newer confirmed state |
| Connection lost during mutation response | Uncertain result reconciles safely without duplicate creation/delivery |
| Offline form submission and reconnect | No invisible delayed write; explicit retry checks current scope |
| Refetch of an old price succeeds | Observation freshness remains old |
| App/screen goes background or request reaches terminal | Polling stops appropriately; resume is bounded |
| Multi-tab logout/identity change | Other tabs remove private state and reverify before new reads |
| Product/period/filter changes | Key separation prevents unrelated placeholder/history leakage |
| Rule pause/destination disconnect | Pending local state does not claim external dispatch cancellation prematurely |

Use deterministic clocks, isolated QueryClients, fake transports, and controlled deferred responses. Web verification uses the selected Vitest/React Testing Library/Playwright tools; native uses the selected Expo/Jest setup and device checks where required. Do not claim real-device focus/storage coverage from browser tests. Backend transaction behavior is verified separately with PostgreSQL.

## 19. Implementation rules and unresolved decisions

Agents must read the current contract and feature specification before creating keys/hooks. Search for existing factories, invalidation helpers, and auth coordination before adding alternatives. Do not create application code from the examples here while the required endpoint contracts are absent.

For each implemented feature, record its state owner, key family, activation conditions, error states, mutation reconciliation, revision/idempotency policy, logout cleanup, and verification evidence. Keep shared API-client exports framework-neutral and platform hooks within their apps.

Document 19/26 must settle renewal replay safety, ambiguous transport handling, and credential rotation races. Documents 23–24 must settle polling/freshness configuration, navigation privacy, multi-tab coordination, bootstrap network failures, and any device-specific cache hiding requirements. Q-009 remains open for numeric timing/memory/performance budgets. Persistent offline writes are deferred unless separately approved and specified.

Trace behavior to FR-CLIENT requirements, applicable AUTH/CAT/COLLECT/HIST/ALERT/NOTIFY requirements, and [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Creating this document does not mark any phase task implemented.

## 20. Technical references

Official TanStack Query v5 references checked on 2026-10-01; requested v5 URLs currently redirect to the latest v5 documentation. Recheck behavior against the pinned patch at implementation:

- **S01:** [Important defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults) — cache lifecycle and refetch options.
- **S02:** [React Native integration](https://tanstack.com/query/v5/docs/framework/react/react-native) — native focus/connectivity managers.
- **S03:** [Query cancellation](https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation) — AbortSignal integration and cancellation behavior.
- **S04:** [Optimistic updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates) — UI/cache patterns and reconciliation.

Ownership generations, cache boundaries, online-first policy, and the feature dependency rules are project design decisions. The references describe library capabilities; they do not prove this application has been implemented or tested.
