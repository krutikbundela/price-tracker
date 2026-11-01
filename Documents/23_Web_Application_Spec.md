# 23 — Web Application Specification

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-02 |
| Status | Proposed web baseline; browser, security, performance and live-service acceptance NOT RUN |
| Intended location | `Documents/23_Web_Application_Spec.md` |
| Application | `apps/web/` — React, TypeScript, Vite, React Router declarative routing |
| Data | Shared backend through same-origin `/api/`; TanStack Query memory cache |
| Presentation | Documents 08, 21 and 22; Tailwind semantic tokens, approved Radix controls, Recharts |
| Production hosting | Static build and Caddy reverse proxy on the existing server/domain |
| Initial delivery | Online-first website; no private offline database or browser notification requirement |

## 1. Purpose and authority

Define the browser experience for maintaining a private recurring-shopping catalog, attaching store links, comparing equivalent products, inspecting recorded history and managing personal Telegram alerts. Web and native clients use the same backend facts and permissions; this document defines web routes, screens, browser policy, refresh behavior and acceptance.

Read [AGENTS.md](../AGENTS.md), [documentation index](README.md), [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [structure](04_Project_Structure.md), [state architecture](07_State_Management_Architecture.md), [UX](08_UI_UX_Guidelines.md), [tokens](21_Design_Tokens.md), and [components](22_Component_Documentation.md). The supplied Saar files are structural examples, not this application's requirements or completed work.

| Subject | Authority |
|---|---|
| Journeys and expected outcomes | [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md) |
| Store/cost feasibility | [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md), [12_Store_Integration_and_Data_Access_Policy.md](12_Store_Integration_and_Data_Access_Policy.md) |
| Catalog identity and matching | [13_Product_Catalog_and_Variant_Matching.md](13_Product_Catalog_and_Variant_Matching.md) |
| Collection/scheduling | [14_Price_Collection_and_Store_Adapter_Spec.md](14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](15_Scheduling_Queues_and_Retry_Policy.md) |
| Price meaning and history | [16_Price_Normalization_and_Data_Quality.md](16_Price_Normalization_and_Data_Quality.md), [17_Price_History_and_Buying_Signals.md](17_Price_History_and_Buying_Signals.md) |
| Rules and Telegram delivery | [18_Alert_Rules_and_Notification_Delivery.md](18_Alert_Rules_and_Notification_Delivery.md) |
| Authentication and privacy | [19_Authentication_and_Account_Management.md](19_Authentication_and_Account_Management.md), [20_Security_Privacy_and_User_Isolation.md](20_Security_Privacy_and_User_Isolation.md) |
| Exact records and endpoints | Documents 25/26 |
| Native behavior | Document 24 |
| Deployment, tests, scope, evidence | Documents 27–32 and implementation files |

A route table is not an API contract. Document 26 must freeze endpoint schemas, auth metadata, field bounds, revisions, errors and idempotency before real integration. Planned document links do not establish that those files exist. No implementation or release acceptance is claimed here.

## 2. Release boundaries

Include the web workflows for account access, owner dashboard, catalog/categories, product detail, links/matching, comparison/history, rules/activity, Telegram linking, notification preferences, sessions and account security. Capabilities remain gated by backend policy and the final scope in document 31.

Candidate stores remain unvalidated until their access gates pass. Saving a link does not mean collection is available. Restricted email/password registration and verification/recovery require a viable no-additional-cost mail route. Telegram is the initial external price-alert channel.

Do not add public deal feeds, automatic cross-store search, checkout/payments, browser extensions, push prompts, phone/Google login, SMS/WhatsApp routing, purchase logs or persistent offline edits merely to fill a screen. Public product pages and shared private catalogs are outside baseline. A full marketing site is not required; the public entry can be concise.

## 3. Web module composition

Follow document 04's `apps/web/src/` structure: `app/` for router/providers/query client, `layouts/` for public/authenticated shells, `features/` for pages/hooks/components, `components/` for reusable controls/feedback/charts, `lib/` for transport and safe utilities, and `theme/` for presentation preferences.

`main.tsx` initializes the public frame and providers. The auth coordinator sits above the private QueryClient boundary. Feature hooks use framework-neutral methods/query keys from `packages/api-client/`; safe DTOs come from `packages/contracts/`. Page components do not access retailer APIs, session cookies, Telegram transport or scheduling queues.

Use React Router declarative route composition, consistent with document 03. It supports route/layout composition; exact APIs must match the pinned compatible package version. [S01] Do not silently switch to a framework server, data-router architecture or React Router's latest major to use a convenient hook. Navigation blocking must work in the selected mode or use the bounded draft fallback in section 22.

Lazy-load major private feature groups and the chart renderer. Route-level fallback and error boundaries show useful safe feedback without losing unrelated authorized content. No new global entity store, SSR server or React Server Components dependency is required.

## 4. Route inventory

Paths below are the proposed web navigation contract. Dynamic identifiers use contract-validated opaque resource IDs; they are not permissions. Static routes such as `new` take precedence over parameter routes.

| Path | Access | Screen/purpose |
|---|---|---|
| `/` | Public entry | Harmless entry; explain app and start auth bootstrap without private content |
| `/sign-in` | Public auth flow | Email/password sign-in |
| `/sign-up` | Capability-gated public flow | Restricted registration guidance and signup |
| `/verify-email` | Active in-memory flow required | Current signup proof; otherwise restart guidance |
| `/recover-access` | Capability-gated public flow | Generic recovery request |
| `/reset-password` | Active in-memory flow required | Code and proposed new password |
| `/app` | Verified active owner | Canonical redirect to `/app/dashboard` |
| `/app/dashboard` | Verified active owner | Catalog summary and actionable issues |
| `/app/catalog` | Verified active owner | Catalog, filters, archived view |
| `/app/catalog/new` | Verified active owner | Product creation |
| `/app/catalog/:itemId` | Verified owner + resource check | Product detail; comparison, history, tracking and rules |
| `/app/catalog/:itemId/edit` | Same | Edit intended product/presentation |
| `/app/catalog/:itemId/links/new` | Same | Attach a supplied store link |
| `/app/catalog/:itemId/rules/new` | Same | Configure a new disabled rule draft |
| `/app/categories` | Verified active owner | Owned categories; create/edit/delete |
| `/app/alerts` | Verified active owner | Rule list |
| `/app/alerts/:ruleId/edit` | Verified owner + resource check | Rule editor with owning item context |
| `/app/alert-activity` | Verified active owner | Owned events and delivery outcomes |
| `/app/alert-activity/:eventId` | Same | Original trigger and dispatch/delivery detail |
| `/app/settings/account` | Verified active owner | Bounded profile, login identity display, account actions |
| `/app/settings/security` | Same | Password change, sessions/revocation, deletion flow |
| `/app/settings/notifications` | Same | Telegram, quiet hours, product-alert pause/preferences |
| `/app/settings/display` | Same | Device-local theme; display guidance |
| Unknown path | Safe frame | App not-found view; no redirect loop or resource enumeration |

Product-detail sections can use an allowlisted fragment such as `#history`, `#tracking` or `#rules`. Readiness and resource authorization are required before revealing content. Fragment navigation scrolls/focuses a suitable section but never enables a rule, links a destination or checks a store.

Link detach/review and focused confirmations can be dialogs within product detail; complex edit forms use the dedicated routes. A separate route is not needed for every button. Categories remain part of catalog organization, not a competing catalog or matching profile.

## 5. Protected entry and return navigation

At cold load, render no private cache or page. Obtain the appropriate same-origin browser context/current session state, validate the active owner, then create a fresh owner/environment/generation QueryClient scope. Unknown network state is “Unable to verify session,” not authenticated or invalid password.

If signed out, navigate to sign-in and retain only a bounded allowlisted intended app destination in tab memory. Never accept an arbitrary `returnTo` URL, external origin, protocol-relative URL, JavaScript scheme or automatic action instruction. An intended route does not include email, product search text, retailer URL, proof, destination ID or sensitive form payload.

On successful sign-in, recheck the destination/resource with current backend ownership and then navigate. If unavailable or foreign, show the same resource-unavailable experience used for absent records and offer Catalog. No resource name is loaded before that check. Hard reload can lose the in-memory destination; Dashboard is a valid fallback.

A direct route to `/verify-email` or `/reset-password` without its active flow cannot reconstruct a secret from a URL. Offer deliberate restart; do not invent a mailbox-link token contract. External incoming navigation may initially omit Strict cookies; the harmless entry and subsequent same-origin bootstrap resolve state without weakening document 19's cookie policy.

## 6. Auth coordinator and browser transport

Implement the browser transport from document 19: host-only Secure/HttpOnly/SameSite=Strict cookies; memory-only CSRF context; exact Origin/Referer/Fetch Metadata checks; unsafe JSON requests; separate preauth context and durable browser auth coordination context. Raw access/renewal secrets never appear in JavaScript DTOs or storage.

The coordinator's safe state distinguishes starting, signed out, active verified owner, unavailable verification, required workflow/proof, ending session and invalidated scope. Document 26 must supply safe current owner, session/rotation/deadline and timing metadata adequate for this policy; do not read inaccessible cookies or invent response fields to infer it.

Every private request asserts its expected verified owner through the exact document 26 mechanism. This is a mismatch guard, not authorization. If another tab changes ambient cookies, an old tab's draft cannot become a write to the newly logged-in owner. Owner mismatch closes the old scope and requires explicit account review/continuation; do not silently attach old fields to the new owner.

Renewal is single-flight per tab/generation and coordinated across tabs with Web Locks where supported. BroadcastChannel can share nonsecret operation/version notifications; neither API is a secret store or authorization mechanism. [S02, S03] Use the server's settling/conflict policy as fallback; do not trust a localStorage lease as an exclusive lock.

A benign rotation conflict waits/revalidates cookie state rather than clearing cookies or declaring compromise. Same-operation replay is bounded by document 19's 60-second server window. A losing tab must not invent a new endless rotation loop. Safe reads may replay once after verified renewal; mutations require their exact replay/idempotency guarantee. Late Set-Cookie can install revoked/older cookies despite client generation checks; server revocation/revalidation remains mandatory.

Default renewal is demand-driven by a visible request or the visible auth-check schedule, not a hidden timer that keeps an unused session alive. At the current access deadline, gate private content until revalidation. Client clocks/deadline estimates can only narrow access, never establish authorization past server policy.

P03-S02-T005 implementation (2026-10-28): the explicit browser runtime requires a secure context, uses relative /api/v1, same-origin credentials, exact typed responses and a20-second transport deadline. It reads no credential cookie or storage. The origin-scoped Web Lock is `pt.web.auth-renewal.v1`, with bounded30-second acquisition and no localStorage lease. After acquisition, bootstrap again before deciding whether any rotation is needed. Missing lock support uses the server conflict/settling fallback; a benign response permits one cookie-state recheck and a coalesced read, never an endless rotation loop or cookie clearing. Respect bounded settling/rate guidance before another POST. Other request admission remains server-enforced.

BroadcastChannel `pt.web.auth.v1` and storage-event key `pt.web.auth-signal.v1` carry only `{version:1,type:'rotation'|'invalidate',eventId:UUID}`. No owner, session, operation identifier, CSRF, proof or catalog data is broadcast. Messages only gate/reverify and are strict, deduplicated and bounded; they never install identity or reset uncertain-operation recovery authority. The coordinator caps automatic auth checks at30 per rolling minute, including initial start; the complete shared read budget/reserved priority slots remain owning P10 integration. Ordinary private requests here have at most one safe GET replay; no password or mutation replay.

Initialize the receiving document's Storage object when attaching the optional storage listener, inside a failure guard. Discard any preexisting hint value; it is not a pending operation or authorization source. This was required for actual storage-event delivery in the tested WebKit27.2 receiver, which had not previously used localStorage. The [HTML storage broadcast algorithm](https://html.spec.whatwg.org/multipage/webstorage.html#the-storage-interface) identifies equivalent Storage objects as recipients; this observed compatibility fix makes no claim about all Safari versions. Blocked optional messaging storage does not bypass the separate required pending-logout gate. The runtime is single-use after close, and must be constructed again for a new application lifetime.

Trusted response serverTime and the full measured round trip establish a conservative deadline capped by both access and CSRF expiry. Monotonic and wall elapsed time can only shorten it; rollback/invalid clocks and malformed auth replies gate. A continuously visible temporary network outage may retain dated memory until the original deadline, with unavailable refresh state. Hidden/return and pagehide/pageshow gate presentation before verification; pagehide discards the private generation/cache and invokes the injected synchronous global/portal mask. A verified current owner is required before a boundary renders again. Actual application-wide mask/provider integration remains S04/P10; browser/OS snapshot limitations below remain unchanged.

Saved renewal operation/start remain in dedicated memory across advisory hints and lifecycle pauses. A gate-only60-second timer or an elapsed-time check erases expired recovery material and requires fresh sign-in; it sends no request. Hints cannot reopen that expired recovery. A successful current-cookie check, deliberate successful login or confirmed logout resolves the relevant controller state. Durable logout-pending storage and online/offline revocation belong to S03-T004; this coordinator requires its injected pending gate, refuses unknown/pending restoration and cannot clear a marker. The production shell remains inert until its owning integration. [Primary evidence](Implementation/Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md) distinguishes source, synthetic runtime and full qualification.

Account-review and verification-workflow gates remain latched across valid hints, visibility changes and page restoration. A preexisting valid cookie or a switch back to the earlier owner does not silently close that required review. Deliberate account continuation obtains a new current bootstrap; successful deliberate sign-in or confirmed current logout resolves the appropriate workflow. Late callbacks, ordinary retries and advisory messages cannot act as those acknowledgements.

## 7. Signup, verification and recovery screens

| Screen | Required behavior |
|---|---|
| Sign-in | Email and current password; manager/paste support; enumeration-safe errors; one explicit attempt |
| Sign-up | Explain restricted registration without publishing allowlist; proposed password under document 19 |
| Verify email | Current flow's eight-digit string code; server expiry/attempt/resend feedback; normal sign-in after proof |
| Recovery request | Generic accepted result and active bounded flow; no account existence or receipt claim |
| Reset password | Current code and proposed new password submitted as the specified combined proof operation |

Use components from document 22. No silent password trimming/truncation, code integer coercion, automatic submit on the eighth digit or code on every ordinary login. Mail acceptance does not prove receipt. If mail/registration capability is unavailable, expose the capability state without fake codes, default credentials or Telegram recovery.

No auth/proof form persistence. Flow material lives only in its bounded controller and dedicated transport, outside general query/mutation caches, routes, logs, devtools and error payloads. Leaving or completing a flow clears app-owned sensitive values. Reload/reopen requires a deliberate new flow; a generic accepted response must not authorize a private screen.

A resend follows the current challenge/candidate policy and the documented cadence; it cannot install a different password or silently reset the account. Recovery alone does not revoke active sessions. Successful password replacement does, and the UI returns to normal sign-in after clearing private state.

## 8. Authenticated shell and navigation

Wide layouts use persistent Dashboard, Catalog, Alerts and Settings navigation; Activity remains reachable from Alerts and product detail. Narrow layouts use an accessible compact navigation pattern with visible current destination and a usable close/return path. Apply document 21's content-driven breakpoints, not device-name checks.

The shell has a skip link, meaningful main landmark, stable navigation labels and page heading. Route changes update focus and a concise route announcement; do not announce every background refresh. Browser titles are generic section names such as “Product details — Personal Price Tracker,” without product names, search text, email or destination identity in tab/history metadata.

Back to Catalog restores the same-scope scroll/filter context in memory where possible. Direct detail entry has an explicit Catalog link. At narrow widths cards preserve price basis, freshness and variant context rather than shrinking desktop tables. Sticky actions cannot obscure focus or validation.

Public and private error boundaries never dump raw responses. A resource 404/ownership failure shows a uniform unavailable view; a whole-service outage is not a successful empty catalog. No user-facing operator dashboard is introduced.

## 9. Dashboard

Use owner-scoped backend summary projections for saved items, tracking issues, eligible signal summaries and delivery/destination issues. Counts have defined scope and cannot be inferred from the first catalog page.

Show useful tracked items and attention states. An empty catalog explains how to save a product and add links. A quiet account is valid; do not add random discount cards or synthetic records to appear active. A store-wide outage can appear once with affected entries still identifiable.

Summary links open appropriate catalog/activity filters. “Below recorded baseline” follows document 17's candidate/readiness; it is not guaranteed savings or a universal purchase recommendation. No “money saved” total exists without approved purchase evidence and calculation contracts.

## 10. Catalog, filtering and categories

Catalog renders a backend list projection with owned item identity, distinguishing attributes, category, canonical price summary/no-price reason, freshness and tracking/alert summaries. Use cards/rows or a table according to available content space, with the same meanings.

Search is an explicit private in-memory draft/filter. Submit Search or a deliberate filter action; no autosending every keystroke. Search text is never placed in URLs, history state, browser titles or persistent storage. Navigational category/status/sort IDs may use the allowlisted URL policy in section 21.

Filter/sort changes reset pagination and retain the old authorized scope visibly only while a safe same-scope replacement request runs. Do not display previous-product/detail data as a placeholder. Show active filters and Clear filters. Archived is a deliberate lifecycle view; empty filtered results differ from no saved products.

Default page size is 25 **only if** document 26 permits it; otherwise use its frozen smaller bound. This is a client request preference, not a new database/catalog limit. No fetch-all, bulk editing or prefetching every detail. Pagination follows actual cursor contracts rather than invented totals or page jumps.

Categories are private labels. Create/edit/delete uses revision-aware server mutations; deleting a category explains that items become uncategorized, not deleted. Category rename cannot change a matching profile. Do not convert unmatched select text into a fabricated category ID.

## 11. Product creation and editing

Product forms separate personal name/category, intended matching profile/attributes and source links. The user can save an incomplete item where permitted, with readiness feedback; incomplete identity cannot qualify for comparison or alerts.

A name does not initiate retailer discovery. Attach supplied links through the explicit workflow. Backend metadata suggestions are proposals that require review, not automatic overwrites of dirty or existing fields. Brand, flavor, size, quantity dimension, pack structure and other profile-required distinctions stay visible.

For multistep creation, save the item then attach each submitted link under its actual contract. Keep success/failure per step. If the item saved but one attachment failed, show that partial result and retry only the failed attachment after reconciliation. Do not create a second item by blindly resubmitting the entire wizard after a lost response.

Edit captures the canonical revision and safe draft. Background reads update the cache without replacing dirty fields. Identity changes have domain match/history implications; cosmetic name/category changes do not become new observations. Submit requires the current owner scope and expected revisions. Conflict opens the review flow in section 23.

## 12. Product detail, store links and matching

Product detail prioritizes intended identity, eligible current comparison, source evidence and independent collection/matching/alert state. Comparison, History, Tracking and Rules can be sections/tabs, with an allowlisted fragment for intentional navigation.

Attach links through the safe backend intake. Client parsing can provide input help; it cannot approve DNS, redirects, store permissions or SSRF. There is no browser fetch of retailer HTML, unrestricted metadata preview or generic image proxy.

Review displays intended versus source attributes and provenance. Missing material evidence remains uncertain; known mismatch remains excluded. Only permitted explicit server actions can confirm a match. Never add a Force equivalent button to bypass the domain policy.

Detaching/replacing/pausing a listing are distinct revision-aware actions. Preserve permitted old history with its segment identity; a replaced 2 kg source cannot silently become the current 1 kg comparison. Saved unsupported links remain clearly untracked where storage is allowed. Internally shared source facts expose no other owner's activity.

Archive/delete/restore confirmations state the separate consequences. Restoration leaves tracking paused and alerts requiring explicit review/resume. Do not automatically send or check a retailer when a dialog closes.

## 13. Price comparison and buying signals

Render the backend ranking, ties and exclusions with source, variant/seller context, exact formatted amount, currency/basis, availability and observation time. Unknown charges stay unknown; conditional offers are separate. A lower incompatible or stale raw amount is not the winner.

If no eligible entry exists, show “No comparable current price” and reasons. A dated old amount can remain as permitted historical evidence with clear stale/failed-check context. Re-fetching the tracker API never changes its retailer observation timestamp.

Buying-signal panels display backend readiness, effective period, baseline/statistic and explanation. Insufficient data is an unavailable computation, not a calculated zero/neutral score. Dashboard's cheapest eligible candidate and a particular rule's qualifying candidate may differ; preserve each documented policy.

Open-store actions navigate externally to sanitized HTTPS listings without tracker credentials. Display enough context for the user to verify checkout conditions. Default production referrer intent is no-referrer; document 29 freezes the exact enforcing header. Remote product imagery remains disabled until separately validated; local placeholders do not block the workflow.

## 14. History screen behavior

Initial period selection is 30 trailing days; offer document 17's 7/30/90-day presets. Custom ranges are at most 366 days and subject to authorized retained data and API bounds. Range changes do not alter the alert baseline policy. Do not imply there is historical coverage before collection began.

Use backend series, gaps, support/aggregation metadata and effective range. Default aggregate rendering requests the API's appropriate bounded resolution; raw detail is a separate paginated/detail request where supported. Do not fetch every raw observation just to draw a line.

At most eight target series can be selected under document 17. Preserve stable identity/color/dash/marker slots, visible legends, disclosed axes, coverage and accessible text/table detail. No smoothing, invented backfill, null-gap connection or client statistical recomputation.

Period/series changes cancel obsolete reads and prevent out-of-order responses from replacing current selection. The renderer is lazy-loaded with its own safe loading/error state. Theme changes update presentation without a data request. Chart selection and tooltip state are cleared on item/owner replacement.

## 15. Tracking and requested frequency

Show saved per-association pause/lifecycle state, requested supported interval, actual last success/attempt and estimated next check. The requested 30-minute/hour options appear only when validated policy allows them. They are backend scheduling requests, not browser timers or promises of an exact time.

Pause/resume/change interval waits for canonical confirmation. An uncertain response remains pending reconciliation, not a green stopped/saved badge. Explain capacity/backoff/source failure while retaining permitted dated evidence. Closing the browser does not stop backend tracking.

A manual-check control is conditional on approved scope/capability. If supported, its response can admit a request rather than return a new price. Poll only the owned operation and show its final collection outcome; retry does not create another request unless the exact contract authorizes it.

## 16. Alerts and activity

Alert lists show owned saved rules, enabled/paused state, condition, basis/currency, scope and evaluation/routing readiness. Rule editors use exact money strings for targets, supported choices for below-baseline conditions and stable association IDs for selected scope.

New rules save as disabled drafts; enabling is a separate deliberate action with the domain's initial assessment behavior. Semantic edits, pause/resume and cooldown/episode consequences follow document 18. Clients never detect crossings or create delivery events themselves. All-listing capacity waiting is visible; do not silently select the first eight links.

Activity distinguishes original event evidence, authorized dispatch evidence, provider acceptance, failure, uncertainty, cancellation and expiry. “Accepted by Telegram” is not read/receipt. Destination replacement does not retarget old events. Uncertain product submission has no automatic resend or generic send-again button.

Activity/detail routes enforce current ownership and evidence-use policy. Old accepted/uncertain attempts remain honest historical outcomes after archive or disconnect; current permission to send is a separate matter.

## 17. Telegram and notification settings

Notifications settings shows one canonical verified Telegram destination or its unlinked/blocked/readiness state. Link requests a short-lived challenge only on explicit action. Keep the deep-link secret in the active secure flow, never the page URL, query keys, history, screenshots or general caches.

After bot interaction, show the safe proposed private identity and obtain deliberate confirmation with the action-specific fresh proof required by document 19. Provider interaction alone cannot make the UI Verified. Polling stops at consumption, cancellation or expiry; reopening settings does not issue another challenge automatically.

Disconnect/replace uses current destination revision/proof and precise confirmation. A message already authorized may still arrive. Later provider unblock does not automatically resume routing. An explicit test message has pending and provider outcome feedback; merely mounting settings or finishing onboarding cannot send one.

Quiet hours uses the saved IANA timezone and local start/end drafts; equal start/end is invalid and overnight/DST handling follows document 18. Save commits the preference; unsaved controls are not operational. Quiet hours and global product-alert pause are separate, and quiet hours do not pause collection. Deferred channels are hidden/unavailable with accurate copy.

## 18. Account, security and sessions

Account settings exposes bounded display profile and the existing timezone/preferences. Login email is displayed safely but changing it is deferred. No user role, owner ID or verification flag is editable.

Security settings uses current password for a purpose-bound fresh grant when changing password, deleting the account, revoking another session, logout-all or changing Telegram ownership. Grants remain in the active controller and are consumed by the exact action; no generic client reauthenticated flag.

The owned session inventory shows safe client labels, issuance/last-use times and current-session indication. Explain the ten-family cap from document 19. No digests, raw secrets, unrestricted IP trail or another owner's session appears.

Successful password replacement and logout-all revoke the specified families and clear the current private scope as required. Deletion first commits logical shutdown, then independent cleanup; explain configured retention/backup limits without claiming instant erasure everywhere. A lost sensitive response is reconciled before obtaining a new proof or retrying.

## 19. Theme, storage and first paint

Implementation note (2026-10-10, P02-S01-T004): the inert foundation now uses the device-local theme adapter and self-hosted first-paint initializer described below. Built Chromium checks run with the enforcing D29 CSP, including real cross-tab updates, blocked storage and React-unavailable first paint. [Task evidence](Implementation/Evidence/P02/P02-S01-T004_Implement_Web_Theme_Resolution_And_Semantic_Styling.md) limits this acceptance to the foundation shell; feature workflows and assistive-technology review remain open.

**Web theme is device-local in this baseline.** Store only `system`, `light` or `dark` under the origin-local key `pt.web.theme.v1`. It applies to that browser profile/origin, independent of account; changing it does not send an account mutation or synchronize to native. Document 24 owns native preference behavior.

Resolve System through the browser preference, default to Light when unavailable, and subscribe to changes. Use document 21's complete semantic maps in controls, charts and portals. `storage` events can synchronize this nonsecret preference between tabs. A missing/invalid/blocked value falls back to System and never blocks authentication. localStorage can be unavailable or raise an exception; catch failures. [S04]

For first paint use compiled CSS color-scheme fallback and a small self-hosted external initialization module/script before rendering private content, with no inline-script CSP exception. Read only the theme enum; apply a validated theme attribute. The actual compiled ordering and no-flash behavior must be verified under document 29's enforcing CSP.

| Storage | Allowed | Forbidden |
|---|---|---|
| Memory | Verified owner cache, safe drafts, bounded active proof/controllers | Cross-owner reuse or indefinite secret retention |
| localStorage | Theme enum, documented nonsecret logout-pending/coordination metadata | Credentials, CSRF, catalog, destinations, product search, proof or mutation bodies |
| sessionStorage | Minimal logout-pending fallback if localStorage unavailable | Private caches or sensitive forms |
| Browser URL/history state | Allowlisted route/filter IDs only | Secrets, retailer URLs, search text, private names/labels |
| Service worker/IndexedDB | None required by baseline | Private offline cache or automatic write queue |

No persisted TanStack cache or service worker registration is included. A static SPA is not automatically an installable/offline PWA. Browser-managed credential autofill remains supported but is not application storage or a guarantee that the browser itself stores nothing.

## 20. Logout, multi-tab and page lifecycle

Logout immediately masks/removes private UI, increments generation, stops polling, cancels reads, clears owner caches/drafts/portals/toasts and attempts server family revocation using the protected browser operation. No logout effect occurs from a GET, image load or route alone.

If revocation is uncertain/offline, JavaScript cannot erase HttpOnly cookies. Write a minimal nonsecret logout-pending marker under `pt.web.logout-pending.v1` and check it before any future private-scope restoration. Its version, pending flag and random local intent ID contain no account identity or credential. A stale completion cannot resolve a newer marker. Because localStorage has no cross-tab compare-and-delete primitive, keep one bounded acknowledgement at `pt.web.logout-confirmed.v1`, containing only version 1 and the confirmed random intent ID. Resolve a pending marker only when that ID matches, reading the marker again after its acknowledgement to detect concurrent replacement. Do not compare then delete/overwrite the pending marker. An older acknowledgement may conservatively reopen a gate, never acknowledge a newer intent. Each store retains at most one marker and one acknowledgement, with no owner or secret. A minimal same-origin CSRF/context acquisition for this revocation is permitted while the private gate stays closed; document 26 must freeze that safe contract. Do not restore an owner cache or treat that acquisition as login. If localStorage fails use a tab-scoped sessionStorage marker under the same key and disclose the narrower guarantee. Read both stores before restoration, and resolve only matching confirmed intents in both. A deliberate new login first resolves pending logout; do not erase its marker merely because a sign-in response arrived. If neither is available, keep this running tab gated and report that reload persistence/server revocation is unconfirmed, rather than promising durable sign-out.

Other tabs receive nonsensitive invalidate/logout/account-change signals and gate their old scope before new reads/writes. Use BroadcastChannel with storage-event fallback where available; messages contain no catalog, owner email, proof or session secret. A signal is an instruction to reverify, not a new identity credential. Server expected-owner/context revisions remain the safety boundary when notifications are lost.

On becoming hidden, mask private content and stop nonessential polls. Preserve only permitted in-memory running state; do not copy it to storage. On return to visible, gate private presentation until a same-origin current-owner check succeeds. Verification failure presents Retry rather than revealing a potentially changed owner's screen. A continuously visible verified session may retain dated memory-only reads during a temporary outage until its current access deadline; hidden-to-visible and cold-load entry are stricter.

On `pagehide`, synchronously apply the app privacy mask before asynchronous React cleanup, then discard private scope plus active secret forms; `pageshow` restores only a public/gated frame until revalidation, including back/forward-cache restoration. `pageshow` can occur for restored pages; page visibility is a useful lifecycle signal. [S05, S06] No `unload` send or `sendBeacon` is relied upon for revocation or sensitive mutations.

Event handling reduces app-owned exposure but cannot guarantee prevention of OS/browser screenshots, frozen earlier previews or a frame displayed before JavaScript runs. Verify actual supported browser behavior and record limits. Do not claim `Cache-Control: no-store` alone disables every back/forward snapshot.

## 21. Navigation and URL privacy contract

Allow only schema-validated route IDs plus approved enum/ID filters. Proposed web query names are `category`, `lifecycle`, `sort` on Catalog and `view`/`status` on rule/activity lists. Their values come from actual permitted options; these are browser navigation names, not invented API parameters. Unknown keys are ignored/removed safely without performing a request with them.

Keep search text, editing values, item names, category labels, email, raw retailer links, destination identifiers, grants and proof out of query strings/fragments/history state. Canonical filter changes use replace where suitable to avoid a history entry per keystroke; explicit page navigation uses ordinary history. Pagination cursor and detail selections stay in bounded owner-scoped memory unless document 26 establishes a safe shareable representation.

Copying a product route shares an opaque private resource locator, not access. Another account receives uniform unavailable behavior. Browser/edge access logs may retain path IDs; document 30's retention/privacy policy must cover this. User controls or browser history can retain visited routes even after logout; the application cannot erase browser-managed history by clearing QueryClient.

Discard auth-flow query parameters supplied externally rather than treating them as secrets. No deep-link action automatically attaches a listing, enables a rule, tests Telegram or deletes an account.

## 22. Safe drafts and unsaved navigation

Keep one active ordinary safe form draft per tab/owner generation in memory outside the route's disposable view, keyed by feature/resource and captured revision. This stores draft fields, not a second catalog mirror. Saving, explicit discard, resource replacement or owner shutdown clears it. Starting another form requires deliberate resolution/discard of the current draft.

Application-initiated links/actions that would discard it offer Stay or Discard and leave. If a supported blocking API in the pinned declarative router handles SPA Back/Forward, use it with tests. Otherwise Back/Forward may navigate while retaining that same draft in memory; returning offers its unsaved fields and original revision, followed by current-state reconciliation. Do not monkey-patch browser history or silently change router architecture to pretend every navigation is interceptable.

Router blockers do not cover hard reload/external navigation; browser beforeunload warnings have reliability limitations and use generic text. Register a warning only while meaningful safe unsaved work exists, remove it after resolution, and do not claim mobile tab closure always fires it. [S07, S08] Hard reload/tab closure can lose a draft; persistent recovery is outside baseline.

Auth, password, OTP and destination-link flows do not enter this safe-draft holder. Leaving them clears their sensitive state and explains deliberate restart where appropriate. Logout, access revocation and account replacement bypass draft prompts and clear private state immediately. A dirty form is never allowed to veto a security boundary.

## 23. Mutations, conflict and uncertainty

Capture owner generation, resource identity, expected revision and valid draft at user submission. Default to canonical server-confirmed UI changes. Prevent duplicate pointer/keyboard/form activations through controller admission, not only a disabled-looking button.

On ordinary validation rejection keep safe fields and focus useful feedback. On revision conflict keep the user's draft and latest canonical state separate; offer review/rebase or discard, never silent overwrite. Out-of-order older DTOs cannot regress newer revisions. After a canonical success update the appropriate owned cache projections and invalidate documented dependent families.

A lost response can mean the backend committed. Reconcile using the exact operation/entity/idempotency contract before resubmitting. Secrets and consumed grants are not reusable cache outcomes. When safe reconciliation is unavailable, show outcome unknown with a deliberate reload/review path rather than reporting failure or success.

Mutations use no generic automatic retry, no persisted queue and no delayed reconnect replay. TanStack network modes can pause/retry work; configure explicit user writes to execute/fail under a controller admission policy rather than become a hidden deferred mutation. [S09] Use `networkMode: 'always'` with retry disabled for admitted writes and a bounded transport deadline; do not treat a navigator connectivity hint as authorization or certainty about server reachability. Browser `onLine` is only a heuristic. [S10]

Canceling a fetch or leaving a route cannot undo a submitted mutation. The coordinator retains safe operation status where needed until resolved or owner shutdown. Product-alert uncertainty never turns into a resend control; server jobs/delivery retries remain exclusively backend responsibilities.

## 24. Query and refresh baseline

These are proposed **web client** configuration values for Q-009. They do not change observation freshness, backend collection intervals, provider quotas or source rights. Validate them under the workload in section 26 before release; native and server budgets remain separate.

| Query family | `staleTime` | Inactive `gcTime` | Visible automatic refresh |
|---|---:|---:|---|
| Dashboard/catalog summaries | 30 seconds | 5 minutes | 60 seconds while current route visible |
| Product identity/listings/comparison | 30 seconds | 5 minutes | 60 seconds while detail visible |
| History selected range | 60 seconds | 2 minutes | No interval; invalidate for relevant observation/scope changes and recheck on return |
| Rules/destinations/preferences/activity | 15 seconds | 5 minutes | 30 seconds for the current activity/notification view; otherwise on return/invalidation |
| Capabilities | 30 seconds | 5 minutes | On visible entry and after capability-relevant rejection; no permanent static cache |
| Current auth identity/deadline | No reusable positive gate across return | Auth coordinator, not general private query retention | One check per 60 visible seconds, plus entry/return/reconnect/identity change |
| Active owned work/link flow status | 0 | Remove at flow/owner end | Every 5 seconds, bounded below |

TanStack's cache staleness, interval refresh, inactive retention and default retries are independent settings; override them deliberately and verify against the pinned v5 patch. [S11] `staleTime` never means a price is fresh or a user is authorized.

Additional admission rules:

- At most two current operation-status pollers per tab, deduplicated by owned operation; more flows wait for a slot rather than adding timers.
- Stop polling when hidden, detached, expired, terminal, owner-invalidated or after ten elapsed minutes since that user flow began, whichever occurs first. After the client limit, show Refresh status; backend work can continue within its own bounds.
- Admit at most 30 automatic backend read dispatches per rolling minute per tab, including polling/retries/auth checks. Reserve two slots for auth/gating; defer lower-priority refresh instead of starving security checks. Explicit mutations are not queued behind this read budget and remain subject to server abuse limits.
- At most four backend requests in flight per tab, with one expensive history request. Priority is auth/lifecycle, deliberate current action, current route read, then optional refresh. No hidden-route prefetch baseline.
- Coalesce focus/reconnect/return signals over one second and run one auth gate before stale private refetches. Only refetch current active stale families, not the whole catalog.

Ordinary read automatic retry is at most one additional attempt for a typed transient failure or network failure, with a two-second base delay and up to 20% positive jitter. Auth, permission, owner mismatch, contract decode, validation, 404 and revision errors do not use this retry. Status poll queries have no independent retry; the next eligible interval is their bounded follow-up. A 429 pauses the affected automatic read schedule until valid bounded server guidance, without retry storms; no unverifiable automatic deadline means explicit user retry.

No request overlaps itself. Standard client read/write transport deadline is 20 elapsed seconds per admitted request, while server/API ceilings remain authoritative and may be shorter. Abort signals cancel obsolete reads, not assumed committed writes. Auth/proof transport uses the same bounded client ceiling unless document 26 explicitly freezes a stricter operation-specific limit. Safe reads get at most one renewal replay separately, with at most three GET dispatches for one logical read across initial dispatch, transient retry and renewal replay combined; do not multiply nested retry loops. Auth/proof operations keep document 19's separate dedicated policy and do not enter this generic read-retry loop.

## 25. Offline, stale and clock behavior

The web client is online-first. During a verified continuously visible session, authorized memory data may remain available through a temporary outage with “Unable to refresh” and actual observation time. At the current access deadline or after hidden/cold entry, gate until online identity verification.

No browser-stored private database, offline login, queued edit or automatic background mutation exists. User-requested retry is deliberate and revalidates current scope/revision. A failed network response is not an empty catalog, out-of-stock fact, fresh observation or saved preference.

Backend timestamp/deadline metadata and a conservative monotonic timing estimate drive local expiry presentation. Local clocks may drift; mark unknown/expired conservatively when the estimate cannot be trusted, never extend validity from a UI refresh. Actual server enforcement and document 16's stored freshness remain authoritative. Document 26 must provide the safe timing context required by the coordinator.

Relative observation labels can update without a request. Their change does not mutate history. Countdown displays for code/quiet/cooldown times are advisory; only the backend decides proof validity and dispatch eligibility.

## 26. Proposed performance and workload gate

Freeze actual server hardware, concurrent users and browser versions in the phase evidence before measurement. The following is the initial personal-deployment **test workload**, not a account capacity promise or inferred production history:

| Dimension | Proposed baseline |
|---|---|
| Test owners | 10 isolated synthetic accounts |
| Catalog per owner | 100 synthetic items, four associations per item, categories and mixed lifecycle/readiness states |
| Active foreground load | Five signed-in clients across at least two owners; include three tabs sharing one browser context |
| Visible catalog page | Requested 25 items where the contract allows |
| History case | Eight targets, 90-day requested window, output within document 17/26 aggregate bounds, explicit gaps |
| Connectivity profiles | Existing test network plus throttled 10 Mbps downstream / 100 ms round-trip profile |
| Desktop viewport cases | 320, 640, 1024 and 1440 CSS pixels plus breakpoint boundaries and zoom |

Targets for the stated workload: core initial JS+CSS transfer no more than 500 KiB compressed, with the chart chunk deferred; cached route feedback within 200 ms at p95; usable cold public/auth shell within three seconds at p95 under the defined profile; ordinary private read round-trip within two seconds at p95 excluding explicit retry/renewal; chart update within 500 ms at p95 after bounded data receipt. Report sample counts, cold/warm cases and actual environment.

These targets are planning gates, not measured achievements or guarantees about mobile networks. Backend/server and permitted live-adapter load are evaluated separately under documents 11/15/30. Synthetic browser results cannot establish retailer support. If the server cannot support the measured workload within the zero-cost constraint, revise scope/cadence through the owning documents rather than buying infrastructure or silently reducing test coverage.

Bound inactive query variants to ten per history item and ten catalog filter/page variants per owner/tab; evict inactive least-recent variants beyond the limit while preserving active observers. Do not truncate a response, drop required chart points or evict a dirty form as a performance shortcut. Heap growth and server quota use are measured; exact overall memory ceilings remain to be frozen with actual devices/server evidence rather than invented from row counts.

## 27. Browser and accessibility coverage

Proposed release matrix is below. Exact versions and existing test-device access must be recorded at release; this table does not claim machines, browsers or devices have been tested.

| Target | Coverage intent |
|---|---|
| Chrome on Windows/Linux | Current and previous stable major at validation |
| Edge on Windows | Current and previous stable major at validation |
| Firefox on Windows/Linux | Current stable and current ESR at validation |
| Safari on macOS | Current and previous major supported on the available OS |
| Chrome on Android | Current stable on an existing supported real device |
| Safari on iOS | Current supported release on an existing real device |

Automated Chromium/Firefox/WebKit checks are helpful but do not prove real Edge/Safari/mobile behavior. If required device access is missing within the no-spending constraint, leave acceptance open and resolve release coverage in document 31; do not claim universal web support from a Chromium-only build. Feature-detect required capabilities and provide tested fallbacks rather than browser-brand authorization.

Target WCAG 2.2 AA for complete web processes. Test keyboard-only use, focus restoration, semantic labels/error summaries, non-color status cues, contrast in both themes, text spacing/enlargement, forced colors, password-manager/paste use and chart data alternatives. Ordinary content reflows at 320 CSS pixels; genuinely two-dimensional data needs contained handling and an accessible alternative. [S12]

Screen-reader evidence includes an available Windows reader/browser combination and VoiceOver/Safari when Apple coverage is included. Test route announcements, modals, navigation, form errors and live notices without repeated polling announcements. Motion reduction disables decorative/chart entrance effects but retains clear progress. No screenshot alone establishes this gate.

## 28. Browser security and static delivery

Serve production web/API on one validated HTTPS origin. Caddy sends `/api/` to Fastify before SPA fallback; unknown API paths remain API errors, missing asset paths remain asset 404s and eligible page routes resolve the shell. Caddy documents SPA reverse-proxy/static patterns. [S13] Do not serve `index.html` as a successful JSON response or missing chunk.

Vite produces static assets; its development/preview server is not the production application server. Build compatibility targets require explicit supported-browser verification, not a claim that transpilation solves every missing API. [S14] Client environment variables are bundled public configuration; `VITE_` values contain no database, SMTP, Telegram, encryption or session secret. [S15]

Document 29 freezes the enforcing CSP and headers specified in document 20: self-hosted scripts/connections/fonts, no script unsafe-inline/eval, no untrusted executable HTML/SVG/Markdown, protected frame/form/base policies and reviewed style-attribute handling for charts/positioning. Actual chart, dialog, routing and theme behavior must pass under enforcement, not only report-only.

Private/API/auth/status responses are no-store and never proxy-cached. The public SPA shell contains no owner-specific HTML; use revalidation/no-store policy as frozen by document 29. Content-hashed public assets can be immutable-cacheable with correct content type and deployment retention. Referrer, nosniff, HSTS and Permissions-Policy settings remain deployment-owned; no production auth fallback to plain HTTP.

No third-party analytics, ad script, remote fonts or live-store image request is included. Safe diagnostics retain codes/correlation IDs, not catalog contents, rejected URLs, proof bodies or cookie headers. Public source maps are disabled by default; any restricted debugging artifact follows the secret/privacy and deployment policy.

## 29. Build update and error recovery

A deploy serves one coherent shell/asset release and preserves enough previous hashed assets for supported open tabs as defined by document 29. An old tab should not fetch HTML in place of its missing JS chunk. Do not auto-reload during a dirty edit or sensitive proof operation.

If a lazy chunk fails, show safe retry/reload guidance. Distinguish network outage from a known build mismatch when reliable version metadata exists. Give the user a deliberate Reload action that follows draft/secret cleanup policy; do not spin a refresh loop. Reload never replays a mutation or Telegram test.

A safe build/version marker can be public. It is not a server permission or proof of account identity. Installed mobile compatibility and wire-version support remain document 24/26 concerns; web deployment cannot silently make older clients submit a changed contract.

## 30. Web acceptance and traceability

All checks below are **NOT RUN**. This document's authoring does not close a phase, validate source access or resolve Q-009 for native/server/recovery behavior.

| Gate | Required evidence |
|---|---|
| Entry/routes | Cold direct route, safe return destination, foreign/missing resource equivalence, auth-flow reload and API/asset fallback |
| Auth/session | Preauth/CSRF, Strict cookies, deadlines, renewal loss/conflict, simultaneous tabs, late Set-Cookie, owner assertion and logout-pending fallback |
| Catalog/form | Incomplete identity, categories, partial link-save success, long text, exact money, dirty refetch, Back/draft fallback and conflict |
| Price/history | Unknown fees, mismatches, stale evidence, ties, partial coverage, chart gaps/aggregation, eight-series accessible alternative |
| Rules/destinations | Disabled draft, enable/resume differences, capacity waiting, quiet timezone, proposed Telegram identity confirmation, uncertain no-resend |
| Lifecycle/privacy | Logout/A-to-B switch clears query/forms/portals; hidden return and back/forward restore gate; storage denied; no secret/history leakage |
| Refresh/offline | Bounded dispatch/poll/retry, hidden stop, 429/expiry, no overlapping jobs, no reconnect mutation replay or fake fresh timestamps |
| Accessibility/platform | Actual stated browser/device matrix, complete keyboard/reader flows, forced colors, zoom/scaling, reduced motion and focus visibility |
| Performance/build | Defined workload measurements, cache-variant eviction, transfer/chunk budgets, enforcing CSP, coherent deploy and safe chunk recovery |
| Live dependencies | Authorized permitted stores, no-cost mail flow and Telegram receipt where release requires them; fixture evidence kept distinct |

Map `FR-CLIENT-001`–`FR-CLIENT-006`, applicable AUTH/CAT/LINK/PRICE/HIST/ALERT/NOTIFY requirements and `NFR-001`, `NFR-002`, `NFR-004`, `NFR-006`, `NFR-007`, `NFR-008`, `NFR-009`, `NFR-012`, `NFR-014`, `NFR-015` to [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Use document 10's journeys and document 28's procedures with recorded phase/task evidence.

Implementing agents must first read missing-contract/dependency rules, inspect existing code and reuse components. Freeze exact schemas/browser APIs against the lockfile before wiring feature calls. Update affected docs, decision records and progress only from actual outcomes; a mocked route or build pass is not live acceptance.

## 31. Remaining decisions and official references

| Decision/dependency | Owner | Release effect |
|---|---|---|
| Exact endpoints, auth/timing metadata, revisions, status and query bounds | Documents 25/26 | Blocks real integration; do not derive schemas from route names |
| Actual browser versions/device access | This matrix, documents 24/28/31 | Blocks untested coverage claims |
| Measured server/client memory and capacity | Documents 11/28/30, Q-005/Q-009 | Blocks performance/cost closure |
| Enforcing headers, static release retention, local cookie setup | Document 29 | Blocks production security/deployment acceptance |
| Store/mail/Telegram feasibility | Documents 11/12/18/19 | Blocks corresponding live features |
| Final included/conditional scope | Document 31 | Resolves limitations explicitly rather than hiding missing workflows |

Official sources checked on 2026-10-02. Routes, theme storage choice, URL privacy, draft fallback, read budgets and performance targets are project decisions. Latest documentation can move beyond the selected package line; consult the actual pinned version before depending on an API.

| ID | Source | Scope |
|---|---|---|
| S01 | [React Router declarative routing](https://reactrouter.com/start/declarative/routing) | Route/layout composition |
| S02 | [MDN Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) | Browser coordination mechanism |
| S03 | [MDN BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API) | Nonsensitive cross-tab signals |
| S04 | [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) | Preference storage and availability limits |
| S05 | [MDN pageshow](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event) | Restored-page lifecycle |
| S06 | [MDN visibilitychange](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event) | Hidden/visible lifecycle signal |
| S07 | [React Router useBlocker](https://reactrouter.com/api/hooks/useBlocker) | SPA navigation behavior; validate mode/version compatibility |
| S08 | [MDN beforeunload](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event) | Warning limits and cleanup |
| S09 | [TanStack network modes](https://tanstack.com/query/v5/docs/framework/react/guides/network-mode) | Avoid unintended paused writes |
| S10 | [MDN navigator.onLine](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine) | Connectivity hints are not reachability proof |
| S11 | [TanStack important defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults) | Explicit cache/refetch/retry settings |
| S12 | [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Narrow ordinary content and two-dimensional exceptions |
| S13 | [Caddy common patterns](https://caddyserver.com/docs/caddyfile/patterns#single-page-apps-spas) | Static SPA/API separation |
| S14 | [Vite production build](https://vite.dev/guide/build) | Static build and browser targets |
| S15 | [Vite environment variables](https://vite.dev/guide/env-and-mode) | Public client configuration boundary |


P03-S03-T004 logout controller (2026-11-01): the dedicated pending gate now reads both required stores and rejects invalid/oversized/duplicate-key metadata. It synchronously clears presentation through the auth coordinator, then writes only the documented version/pending/random intent before bootstrap or logout dispatch. Matching acknowledgement logically resolves only its captured intent IDs, without comparing then deleting raw markers; stale responses cannot resolve a new intent. The existing bootstrap is used solely for CSRF/context while private presentation remains gated, with one bounded context-conflict retry. No private owner/cache is installed from it. Report origin/tab/memory durability. If a required store is unreadable, cold reconstruction stays closed; confirmed revocation may release unknown-storage gating only for the current document. This is not a reload/origin-wide durability claim. Future login/screens must resolve this gate first. Synthetic built-browser checks and actual API/TLS evidence are separately attributed in [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md); full D23 and manual review remain open.
