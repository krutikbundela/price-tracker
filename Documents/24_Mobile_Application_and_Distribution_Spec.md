# 24 — Mobile Application and Distribution Specification

> Project: Personal Price Tracker — working title  
> Version: 1.0.0  
> Date: 2026-10-02  
> Status: implementation specification; application and distribution verification not performed  
> Placement: `Documents/24_Mobile_Application_and_Distribution_Spec.md`

## 1. Purpose and authority

Specify the React Native phone application, its secure interaction with the shared backend, and a release route compatible with the user's existing server/domain and no additional spending. A native application must let an authenticated owner maintain their shopping catalog, compare equivalent listings, inspect recorded history, configure alerts, and manage their account.

This document owns native navigation, lifecycle behavior, credential-storage integration, device acceptance, builds, installation, and mobile compatibility. It does not redefine price calculations, account security, notification evaluation, or store access.

| Subject | Existing authority |
|---|---|
| Requirements and acceptance journeys | Documents 01, 02, and 10 |
| Technology, folders, shared backend | Documents 03, 04, and 09 |
| State ownership | Document 07 |
| Interaction, tokens, reusable components | Documents 08, 21, and 22 |
| Budget and permitted collection | Documents 11, 12, 14, and 15 |
| Catalog, variant equivalence, money, history | Documents 13, 16, and 17 |
| Alerts and Telegram ownership | Document 18 |
| Authentication and private-data boundaries | Documents 19 and 20 |
| Corresponding web behavior | Document 23 |

Documents 25–32 and implementation-control files are planned dependencies where not yet authored. In particular, [25_Data_Model_Spec.md](25_Data_Model_Spec.md) owns exact types, and [26_API_Contract_Spec.md](26_API_Contract_Spec.md) owns endpoint paths, schemas, authorization, errors, revisions, and idempotency guarantees. Screen names below are not API paths. Agents must not infer missing wire contracts from this document.

“Must” defines required behavior. Proposed release coverage and performance targets require a recorded implementation decision and evidence before a supported-release claim. All device/build acceptance items in this document start **NOT RUN**.

## 2. Release objective and cost boundary

The leading native release route is a locally built, signed Android APK, manually installed on the owner's existing compatible device and downloaded from the existing HTTPS domain. Android registration and device authorization must be validated for the actual country, device, and distribution route. Free does not mean unrestricted or setup-free. [S06]

An iOS implementation can share domain code and native components, but production installation is conditional on existing compatible Mac/Xcode access, signing resources, and a viable no-additional-cost distribution route. Free Apple Personal Team provisioning is temporary development access, not the default durable iOS release. [S07, S08]

| Item | Baseline decision |
|---|---|
| Backend, database, workers | Shared services on existing server; no mobile-specific duplicate backend |
| Native client | React Native with Expo, locally built release artifact |
| First durable native target | Android, subject to signing, device, and verification gates |
| iOS | Conditional native target; separate build/device/distribution evidence |
| Alerts | Backend Telegram delivery plus in-app activity; Telegram app controls its own phone notifications |
| Updates | Manual signed APK replacement; bundled application code |
| Build services | No required paid cloud builder or dependence on an expiring free quota |
| Public app stores | Not required for the baseline; any existing eligible account must be evidenced |
| Purchase execution | Open a validated store link; payment and checkout remain with the store |

The responsive website is a useful phone fallback when native distribution is blocked. It does not complete the React Native requirement. Report a conditional or blocked native platform honestly; do not mark both platforms complete because shared code compiles.

## 3. Scope and platform parity

The native release exposes the same included account, category, catalog, listing, comparison, history, rule, delivery-preference, activity, and security workflows as the web release. Layout and input controls may differ; authoritative results must agree for the same backend data and settings.

Included mobile capabilities are manual product/link entry, owner-scoped browsing and editing, backend-controlled tracking settings, price-history inspection, alert management, Telegram connection management, and ordinary account maintenance.

Deferred capabilities include automatic listing discovery, share-sheet intake, barcode scanning, store-session capture, offline writes, local collection jobs, native push delivery, biometric account authentication, and automatic over-the-air JavaScript updates. These need separate scope, security, cost, and acceptance decisions. Do not request their permissions in the baseline build.

The app must not collect prices by opening hidden store pages, running background WebViews, or scheduling phone jobs. Collection and alert evaluation continue on the backend while the app is closed, killed, or uninstalled, subject to server/store capabilities and the owner's enabled rules. A phone refresh requests backend data; it does not certify a fresh store observation.

## 4. Framework and device matrix

Use the stack family selected in document 03. Official Expo documentation checked on 2026-10-02 lists SDK 57 with React Native 0.86, React 19.2.3, and minimum Node 22.13.x. Its platform floor is Android 7+ and iOS 16.4+, with Xcode 26.4+ for the stated SDK. These are framework requirements, not project test coverage. [S01]

Use the project's selected Node 24 LTS toolchain and pin compatible package patches in the lockfile. Resolve native dependencies through the selected Expo SDK compatibility tooling. Do not silently upgrade framework families while implementing a screen.

| Layer | Proposed coverage or prerequisite | Evidence needed |
|---|---|---|
| Android release scope | Android 12+ as the initial project support floor | Existing owner hardware and dependency compatibility; freeze before release |
| Android primary device | Owner's actual phone, exact OS/model recorded | Signed release install, core journeys, lifecycle, upgrade, accessibility |
| Android additional coverage | Emulator at the declared floor and a current stable OS | Record exact image/API level; do not call this physical-device evidence |
| iOS conditional scope | iOS 16.4+ only if actual hardware/toolchain qualifies | Existing Mac/Xcode, real device, provisioning, native acceptance |
| Simulator | Useful UI and logic development | Does not prove real signing, keychain, installation, or background behavior |
| Expo Go | Optional early demonstration where supported | Does not qualify as the distributable application or prove native configuration |

If the existing Android phone is older than the proposed project floor, assess it before freezing coverage. Changing the support floor requires compatible dependencies and recorded device tests, not an arbitrary exclusion or a promise to cover every OS supported by Expo. Record unsupported versions in release notes.

## 5. Native architecture and module boundaries

Follow document 04. `apps/mobile` owns the native entry point, Expo configuration, routes, native platform bindings, and screens. Shared packages own contracts, safe formatting, validated pure utilities, and design tokens. Backend business services remain server-side.

| Area | Responsibility |
|---|---|
| `apps/mobile/src/app/` | Expo Router route modules and layouts only |
| `src/bootstrap/` | Installation check, credential coordinator, auth gate, owner-scope setup |
| `src/features/` | Domain screens/controllers for catalog, history, alerts, settings, account |
| `src/components/` | Native implementations of document 22 interfaces |
| `src/lib/api/` | Fixed-origin native transport, contract adapters, cancellation and error mapping |
| Native platform services | SecureStore, lifecycle/privacy, safe links, nonsecret preferences |
| Shared contracts | Generated or maintained from documents 25/26; no native framework imports |

Keep helper modules outside the route directory because Expo Router treats route files as navigation entries. Root layouts compose providers; route groups organize screens without becoming URL segments. [S10]

Native charts use the selected native SVG approach; native controls must not import Recharts, DOM components, browser-only Radix primitives, or browser storage adapters. Avoid a second general-purpose state architecture: use document 07's server-state/query approach and scoped UI state.

A screen never obtains backend credentials directly from a storage library. It calls the dedicated authentication controller. The transport never accepts an arbitrary API origin supplied by a product link, deep link, or user preference.

## 6. Screen and route inventory

The route organization below is a logical navigation contract. Final filenames follow document 04 and Expo Router conventions; no route contains email, password, OTP, renewal token, Telegram linking secret, or destination identity.

| Navigation area | Screens and behavior |
|---|---|
| Public/authentication | Sign in, register, verification, forgotten password, reset password |
| Bootstrap gate | Neutral startup, storage unavailable, network retry, update-required state |
| Dashboard tab | Owner summary, actionable catalog/delivery states, recent activity |
| Catalog tab | Search/filter, category management, add product, existing product list |
| Product stack | Detail, edit, listing add/edit/remove, variant review, comparison/history, tracking settings, rules |
| Alerts tab | Owner activity, delivery details, rule list and rule editing |
| Settings tab | Notification preferences, timezone, Telegram, device theme, account/security, app/build information |
| Account/security stack | Password change, session list/revocation, logout-all, account deletion |

Use `(auth)` and `(signed-in)` groups, with four primary signed-in tabs: Dashboard, Catalog, Alerts, Settings. Product detail uses an opaque identifier route such as `products/[productId].tsx`; validate identifiers against the eventual contract. Categories are managed from Catalog rather than adding a fifth primary tab.

Nested routes retain expected native Back behavior. A not-found route, unavailable owned resource, or denied link renders a safe state with navigation to a permitted parent. Do not reveal that another owner possesses a requested item.

Protected routes are a client usability boundary. Expo Router protection does not enforce backend ownership or authenticate the user. Every private request still needs server authorization. [S11]

## 7. Installation identity and cold start

Cold start must complete these steps before rendering private content:

1. Load the build's fixed environment/API configuration and validate supported configuration shape.
2. Read the nonsecret installation marker and local logout-intent state.
3. If this is a fresh installation, clear all app-owned credential entries before creating the new marker.
4. Read and validate the single protected renewal envelope through the serialized credential coordinator.
5. Recover a pending renewal only under document 19's bounded recovery policy; otherwise renew/validate the current family.
6. Establish the authenticated owner and auth generation from a successful server response.
7. Create the owner-scoped query state and admit the validated pending navigation intent.

A stored token or install marker is never proof of identity. Missing credentials route to Sign in. A network or temporarily unavailable secure-storage service routes to Retry without exposing private data or deleting a potentially valid credential merely because the service is unreachable.

The installation marker must be app-private, nonsecret, durable across ordinary updates, removed on uninstall, and excluded from backup and device transfer. An ordinary preference key that is restored by the OS is insufficient. The native integration/config plugin must implement and verify these properties on the pinned build.

iOS Keychain entries can survive uninstall/reinstall; Android SecureStore values become unusable or disappear with application removal. Fresh-install clearing prevents unintended reuse of surviving iOS credentials. [S02] If clearing or marker creation fails, remain gated; do not bypass the check to make startup look successful. Package/environment namespaces prevent a development build from adopting production credentials.

## 8. Protected credential storage

Document 19 owns secret lifetimes and the rotation protocol. Native access credentials live only in memory. Store the renewal secret and minimal recovery metadata in one versioned `expo-secure-store` envelope. Do not persist an access token, auth response body, private catalog, password, OTP, or reauthentication grant.

SecureStore uses Android Keystore-backed encrypted storage and iOS Keychain. Its documented backup and payload behavior must be verified in the actual SDK build. The currently published package guidance identifies the SDK 57 package family, but documentation alone does not establish crash-safe writes on a tested device. [S02]

| Storage concern | Required policy |
|---|---|
| Key identity | Stable application/environment namespace; one active renewal-envelope key |
| iOS accessibility | Use `WHEN_UNLOCKED_THIS_DEVICE_ONLY`; no shared keychain access group |
| Biometric prompt | Not required in baseline; no implication of backend MFA |
| Android backup | Exclude SecureStore entries from cloud backup and device transfer |
| Custom backup configuration | Explicitly preserve SecureStore exclusions in both applicable Android rule formats |
| Install/logout markers | Nonsecret, app-private, non-restored storage; never a bearer credential |
| Envelope shape | Version, renewal secret, minimal family/rotation metadata, optional pending-operation metadata |
| Payload | Proposed project budget of 1,024 UTF-8 bytes; validate serialization against real issued credentials |
| Malformed/unsupported envelope | Gate access and offer safe sign-in/recovery; no blind token migration |

The payload budget is an application design choice, not a SecureStore guaranteed limit. Capture storage errors without logging the payload. Changes to envelope shape need a tested upgrade path. Never split the transition across multiple keys and assume transactions exist. [S02]

## 9. Credential coordination and response loss

Use one coordinator for login installation, renewal, logout, cleanup, and credential migration. Serialize **all** secure-store mutations. Capture owner/auth generation and check it before and after every awaited operation; an older callback cannot write into a newer scope.

Document 19 specifies a single renewal per active generation, an operation identifier with at least 128 bits of randomness, and a 60-second bounded replay window. Persist pending state containing the old renewal secret, operation ID, and request-start timestamp in the single envelope before transmitting. On success, replace the same envelope with the new renewal/rotation state before installing the access credential in memory.

| Interruption | Required behavior |
|---|---|
| Login issued credentials but secure persistence fails | Keep private scope closed; safely attempt revocation of only that newly issued family |
| Crash before transmitting pending renewal | On next start, only attempt the saved operation while recovery remains eligible |
| Server commits, response is lost | Recover the same operation inside the bounded window; do not create a new rotation operation |
| Recovery cutoff passes | Require password sign-in; do not retry consumed secrets indefinitely |
| New envelope cannot be safely committed | Fail closed; do not install unpersisted access state as a normal signed-in session |
| Logout/account switch supersedes renewal | Ignore stale response/navigation/cache effects and converge storage to the current intended state |
| Credential write completes after cancellation | Reconcile under the coordinator; cancelling a promise does not undo native storage writes |

Request-start plus 60 seconds is the conservative local cutoff; the server's commit-time deadline remains authoritative. A wall-clock rollback or uncertain recovery timing must fail conservatively. Typed benign rotation conflicts do not automatically mean compromise or justify erasing a newer credential.

If storage outcome is uncertain, keep the scope closed and block new credential installation until reconciliation establishes the latest intended state. Do not claim generation checks alone can undo a completed write. Validate crash, timeout, delayed-write, and account-switch races on real devices.

After renewal, replay at most one safe read within the request budget. Mutation replay requires an exact document 26 guarantee and stable idempotency binding; ordinary POST/PATCH requests are not replayed automatically.

### P03 controller implementation boundary — 2026-10-29

P03-S02-T006 implements the injected storage/protocol controller, not native account screens or device qualification. Its version1 ASCII envelope is limited to1,024 UTF-8 bytes and binds application/environment namespace, fixed HTTPS origin, installation, login intent, owner, family, rotation, original absolute expiry, renewal secret and optional recovery metadata. Access credentials, response bodies and private data stay out of storage. Preserve the committed operation/start metadata with a replacement until the conservative replay cutoff: a crash after durable replacement but before memory installation must recover the same operation, rather than create a settling-window conflict. An expired pending operation requires sign-in; an expired committed operation may use the confirmed replacement for a new renewal. Server authority still decides eligibility.

Recovery requires an injected trustworthy monotonic clock-continuity epoch. A new JavaScript performance clock is not proof of continuity across process death. Missing/different continuity or rollback forbids pending replay. The baseline shell supplies no install/logout journal or trusted epoch, so authentication activation remains closed. P11 must implement and verify the non-restored native marker and clock route; ordinary AsyncStorage is not a substitute.

One FIFO actor owns the vault object, shared across recreated in-process coordinators. Every awaited storage/random operation checks generation before and after; an invalidated native write must settle before a newer scope can mutate storage. No timeout/cancellation releases an outstanding native write. Login replacement and local erasure use confirmed nonsecret intents; stale responses clean up only their captured newly issued family. A failed local erase leaves its logout intent for bootstrap. This low-level erasure is not the S03-T004 remote logout/session-control acceptance.

The SDK57 adapter pins SecureStore57.0.4/Crypto57.0.4, uses device-only unlocked keychain accessibility without biometric/shared-group options, and uses asynchronous native random bytes without the synchronous helper's development fallback. The pinned SecureStore plugin prepares Android backup/extraction exclusions with no Face ID permission. This is configuration/source evidence only; actual keychain persistence, uninstall/update, backup/transfer, native clock continuity, privacy cover and process-kill behavior remain unverified P11 obligations. [Primary evidence](Implementation/Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) and [setup](Implementation/BROWSER_AUTH_SETUP.md) own the procedures and results.

## 10. Native authentication transport and forms

Use the fixed HTTPS API origin configured for the build. Ordinary requests carry the intended in-memory access credential; renewal uses only the dedicated renewal transport. Do not use ambient browser cookies, a WebView login session, or a cookie jar shared with store navigation. The backend's native-transport validation is part of document 19 and must be tested independently from browser auth.

API redirects must not forward credentials to another origin. Product images, store links, Telegram intents, and update downloads use separate public handling and never receive API bearer headers. No arbitrary API-server input is exposed in production Settings.

P03-S02-T003 implements the server/API native login and access-only discovery boundary plus injected portable client methods. The marker is never identity; browser metadata/app auth cookies, prior bearer on public login and swapped token purposes/transports are refused. Client calls use a fixed HTTPS base, credentials omit, redirect error, exact expected status and strict response DTOs; uncertain password submission is not automatically retried. These methods store nothing and do not establish SecureStore, install marker, runtime header behavior or device qualification. [Task evidence](Implementation/Evidence/P03/P03-S02-T003_Native_Transport_Separation.md) and [transport setup](Implementation/BROWSER_AUTH_SETUP.md) separate actual PG/API/TLS checks from future controller/P11 obligations.

Password and OTP behavior follows document 19: accept password-manager paste/autofill, preserve meaningful whitespace, apply the specified NFC policy, and never truncate silently. Password constraints are 15–128 Unicode scalars and at most 512 UTF-8 bytes after the required normalization. OTPs are eight-digit strings, preserving leading zeroes; explicit submit is required.

Registration/recovery flow secrets and credentials stay in bounded authentication-controller memory, outside route parameters, persisted state, query keys, analytics, and ordinary mutation caches. Server response deadlines govern expiry, attempt counts, and resend eligibility. Countdown visuals do not grant another attempt or extend a challenge.

Email/password remains the release login flow. Email delivery and limited-registration policy must pass Q-002 before live signup/recovery claims. Phone/SMS and Google login are not implemented merely because the phone has those accounts. No native SMS permission or OTP-reading plugin is required.

Password change/reset revokes all sessions, including the current device, according to document 19. Return to normal sign-in after success. Fresh action-specific proof is required for sensitive actions; a component's local “recently authenticated” flag cannot replace it.

## 11. Foreground, background, and privacy

Use React Native AppState plus appropriate native focus/blur events. Initial unknown state is gated. iOS inactive interruptions and Android blur events can occur without the same state transitions; test the notification drawer, task switcher, lock/unlock, and external-app handoff. [S12]

| Transition | Behavior |
|---|---|
| Active to inactive/background | Mask private content; stop polling; cancel obsolete reads; clear displayed password/OTP inputs |
| Android window blur | Apply privacy mask even if AppState remains active |
| Return to foreground/focus | Coalesce events; revalidate session before unmasking private views; then refresh necessary stale queries |
| App process killed | Lose in-memory queries and drafts; next launch follows full bootstrap |
| Temporary visible outage | Already verified memory reads may remain visibly stale only until the access deadline |
| Hidden app returns while offline | Keep private views gated until foreground authorization can be established |

Do not cancel a submitted backend mutation merely because the app backgrounds. Its outcome can be unknown. Reconcile via document 26's defined resource/status/idempotency contract on return; never resubmit automatically or claim cancellation reversed a server commit.

Use an opaque neutral privacy cover and native app-switcher protection. Proposed baseline: Android applies SecureStore-independent screen protection using `preventScreenCaptureAsync()` on private and secret-bearing screens; iOS uses `enableAppSwitcherProtectionAsync()` with the documented native blur API alongside the opaque application cover. These platform mechanisms differ. [S13]

Android protection also restricts ordinary screenshots of those screens; explain that behavior in support guidance. iOS switcher protection is not an assurance that an owner cannot capture an active screen. Do not promise universal capture prevention across OS features, compromised devices, or external cameras.

Returning from Telegram or a store revalidates API session/data as appropriate. External-app return is not proof that linking, checkout, or any other action completed. Retain only safe same-owner in-memory drafts; reauthentication/password inputs require fresh entry after interruption. A bounded Telegram linking flow may retain its short-lived controller state until its authoritative deadline, but remains hidden and is cleared on scope loss.

## 12. Logout and account-scope isolation

An online logout revokes the current family and clears the matching local credential/private scope. Other-device revocation and logout-all use document 19's fresh-proof policy. Every logout/account switch increments auth generation, cancels owner reads, discards drafts, and destroys or resets the private query scope.

An offline native logout immediately hides and clears local private state, removes credentials, and displays: “Signed out on this device; server revocation was not confirmed.” It must not imply that a remote copied credential has been revoked. Do not retain the renewal secret in a background retry queue.

Record a durable **nonsecret** local logout intent before credential deletion, in non-restored app-private storage checked during bootstrap. After confirmed removal, it can be cleared. If deletion fails, the intent prevents reuse of the envelope on the next launch. If even durable intent cannot be written, remain fail-closed in the current process, expose the storage failure, and do not claim logout has been durably completed; platform recovery must be validated before restoring normal login. No plaintext secret fallback is allowed.

The credential coordinator prevents an account A logout/cleanup from deleting account B's installed credentials. Late storage results must converge to the latest intended state before allowing a new scope. Signing in again as the same account still creates a new generation; matching owner ID alone is insufficient.

No private-data persistence plugin, SQLite catalog mirror, filesystem export, or restored navigation state containing product titles is included. A cold launch cannot display a previous owner's catalog while validating credentials.

## 13. Navigation, edits, and safe links

Native Back, modal dismissal, and navigation away from an unsaved ordinary edit require an explicit discard/keep-editing choice. Store at most one active ordinary feature draft in same-owner memory. Auth/proof forms are excluded. Process death loses the draft; explain this without offering unapproved offline persistence.

Background refetch does not reset an active edit. Record the original resource revision and local draft revision. On a contract-defined conflict, preserve safe entered values and offer reload/review; do not silently overwrite newer server data. Successful callbacks clear only the draft revision they submitted, never a later edit.

Manual “Paste link” is an explicit user action. Do not monitor the clipboard on startup or navigation. Share-sheet and automatic capture remain deferred.

Open validated HTTPS store URLs in the system browser or an appropriate OS handler after an explicit tap. Never execute arbitrary schemes from extracted content, render a store login WebView, attach API credentials, or infer purchase success. Unsupported/malformed links show a safe error.

## 14. Deep-link policy

The baseline always supports ordinary HTTPS web links as a fallback. App-owned custom-scheme navigation can be added with a unique configured scheme and a strict allowlist of read-only navigation destinations. A custom scheme is not proof of sender identity and can be intercepted; never put secrets or action grants into it. [S14]

Verified Android App Links and iOS Universal Links are conditional enhancements. They require actual domain association, package/bundle identities, signing fingerprints/entitlements, and device verification before being advertised. An intent filter alone does not prove verified association. [S14]

| Link state | Required result |
|---|---|
| Cold start with valid product identifier | Keep only the nonsecret navigation intent; authenticate; fetch owner-authorized resource |
| Signed-in same-owner view | Navigate after identifier/route validation; backend decides ownership |
| Signed out or different auth generation | Gate intent; no product preview before authorization |
| Duplicate cold/warm delivery | Deduplicate navigation; never repeat writes |
| Unknown route, bad identifier, unsafe scheme | Neutral rejection/fallback; no URL execution |
| Delete, rule enable, Telegram confirm, logout URL | Never mutate merely because the link was opened |

Bound pending intents to the current bootstrap/auth attempt; discard on explicit logout or account switch. Do not maintain a secret-bearing or indefinitely replayable navigation queue. A Telegram bot link is part of document 18's explicit external linking flow, not a mobile sign-in credential.

## 15. Dashboard and catalog experience

Dashboard shows backend owner-scoped counts and actionable states: products tracked, known current observations, stale/unsupported listings, paused tracking, and delivery problems. Avoid a misleading “saved money” total without a separately defined actual-purchase contract.

Catalog uses a virtualized list with stable IDs, category/filter controls, explicit search submission, visible refresh state, and pagination defined by document 26. A proposed page size of 25 is a client preference only if the contract allows it; it is not an account product limit.

Search text and category selection stay in current-owner memory. Do not persist private searches in analytics, external links, or navigation history snapshots. Loading, empty catalog, empty filtered result, stale cached read, recoverable error, and unsupported capability have distinct messages.

Add/edit product exposes the canonical product identity and relevant variant attributes, category, optional notes, store links, and requested tracking options. Use keyboard-aware forms and an explicit Save button. Listing creation can lead to pending validation or an unsupported result; it must not immediately invent a price or claim an equivalent match.

Categories remain owner-private. Category rename/removal follows the eventual revision and reassignment contract. Product deletion and listing removal state the documented effect on rules/history before confirmation; clients do not guess cascade behavior.

## 16. Product comparison and history

Product detail separates canonical variant identity, attached listings, current observations, buying signal, history, tracking status, and rule actions. Equivalent variant eligibility is determined according to document 13; rejected, uncertain, and review-required listings are visible without entering a misleading cheapest-price comparison.

Display exact-money values through shared contract adapters and document 16 formatting. Preserve currency, quantity/unit context, known versus unknown delivery charges, conditional offers, availability, source, and observed-at timestamp. Never replace unknown charges with zero or claim a guaranteed personal checkout total.

Requested checking frequency, last attempt, last successful observation, actual freshness, and current backend integration status must remain distinguishable. “Check now” submits only the documented backend request when capability permits; queued, rate-limited, accepted, completed, and failed are separate outcomes.

History defaults to 30 days, offers 7/30/90-day presets, and supports a custom period only within document 17's bounds, up to 366 days where supported. Render no more than eight comparison series at once. Preserve missing-data gaps, currency/matching exclusions, aggregation meaning, and provenance; no simulated production history.

Use accessible series selection, pan/scroll behavior that does not trap the screen, and a textual observation/summary alternative. Tooltips provide amount, source, time, and relevant context. Chart coordinates may convert validated exact values to bounded display numbers; business arithmetic remains exact and server-authoritative.

Buying signals consume backend status, comparison period, qualifying sample information, and reasons. Insufficient history remains insufficient. The documented below-usual percentage and target crossings are not recalculated using a different mobile formula. Never call a signal a prediction or guaranteed best time to buy.

## 17. Tracking, rules, and delivery activity

Tracking settings offer only backend-advertised options. Requested 30-minute/hourly schedules remain conditional; the UI cannot promise exact intervals or override a blocked store. A pause/resume request remains pending until acknowledged and reconciled.

Rule forms cover the release's target-price and below-usual behavior, selected eligible listings/context, enabled state, cooldown/quiet-hour implications, and validation from documents 17/18. Display effective behavior from the committed backend rule rather than inferring it from a local toggle.

Alert activity separates trigger evaluation, logical alert creation, queueing, attempts, provider acceptance, and failure according to document 18. Provider acceptance does not establish that the phone displayed or the user read a message. An event row opens an owner-authorized detail view and a safe product link.

Manual notification tests, if in the approved release contract, require an explicit user action, a verified destination, limits, and clear outcome states. Automated mobile tests use fixtures and must not send Telegram messages.

## 18. Telegram and account preferences

Telegram connection follows the backend's challenge, expiry, destination proposal, and explicit confirmation workflow. Display the proposed destination safely; require the appropriate fresh action-specific proof before confirmation/replacement/release. Opening the bot or returning to the app does not finish linking.

The application shows connected/disconnected/pending/expired/failed states and re-reads authoritative status on foreground return. Linking secrets are short-lived controller state, never route/query/cache/log values. Cancelling or leaving the flow cleans up according to document 18 and its server contract.

Notification channel preferences, enabled rules, quiet hours, and timezone are account settings shared with web. Do not silently change the account timezone when the device timezone changes. Display the selected timezone and permit deliberate update.

Baseline alerts do not require Android notification permission, APNs credentials, FCM, or Expo push tokens because the backend sends Telegram messages. The user's Telegram installation and OS notification/privacy settings control phone delivery and lock-screen previews. No free SMS/WhatsApp promise is included.

Theme is a separate device-local preference with `system`, `light`, and `dark` choices. Store only this nonsecret enum in a small namespaced preference adapter, separate from web's local theme key and from account settings. Native theme selection does not synchronize to web or imply catalog persistence.

P02 implementation note (2026-10-10): the inert foundation uses AsyncStorage 2.2.0 from Expo 57's bundled dependency map, behind an injected enum-only adapter. Its current key is `pt.mobile.foundation.theme.v1`; development/production namespaces are separate explicit adapter choices, not authentication or database selectors. Writes are serialized; delayed initial reads cannot overwrite a newer local choice. Missing, invalid or failed reads resolve to System, and failed writes leave the in-memory choice usable. Numeric StyleSheet mappings, live OS intent, navigation colors, status-bar icon intent and safe-area-aware scrolling are implemented. Actual Android chrome, large text and TalkBack inspection remain pending at the user's direction; [T005 evidence](Implementation/Evidence/P02/P02-S01-T005_Implement_Native_Token_And_Theme_Adaptation.md) records the partial acceptance boundary. No credential storage or feature setting endpoint is established.

## 19. Query scheduling, budgets, and offline behavior

Use document 07's query keys containing environment, authenticated owner, and generation where required. Public store-observation sharing on the backend does not make owner catalog responses public on the client. A query result with an older generation is discarded even if cancellation did not stop transmission.

The following proposed mobile defaults align with document 23. Freeze or lower them after workload testing; any increase needs server-capacity evidence.

| Data | Stale time | Automatic refresh while actively visible |
|---|---|---|
| Dashboard, catalog, product summary | 30 seconds | At most every 60 seconds |
| History | 60 seconds | No fixed polling; range change/explicit refresh/invalidation |
| Activity/settings status | 15 seconds | At most every 30 seconds where status can change |
| Capabilities | 30 seconds | On entry or relevant invalidation |
| Session status | Server token deadline applies | At most every 60 seconds and on foreground return |
| User-started bounded job/status | Contract governs | At most every 5 seconds; no more than two active pollers |

Use at most 30 automatic API reads per minute, reserving two slots for auth/status, and four concurrent reads, including no more than one history request. All tab re-entry, focus, reconnect, and invalidation mechanisms share this scheduler. Coalesce foreground events within one second; do not enable overlapping query-library default polling/refocus behaviors outside the scheduler.

Ordinary owner queries have a proposed five-minute memory retention; history has two minutes. These limits do not override access expiry, logout, or scope destruction. Bound job polling to ten minutes or the earlier contract-defined terminal/expiry deadline, then present manual refresh; stopping polling does not cancel backend work.

Use a proposed 20-second client request deadline compatible with the API's documented server ceilings. Permit one bounded transient GET retry with a two-second base and positive jitter up to 20%; cap the logical read at three transmissions including permitted renewal replay. Poll retries must share the same budget. Honor typed rate-limit/backoff guidance; do not continually poll a 429 response.

Mutations have no automatic retry or reconnect queue. Admit a user write only when the controller permits it, use the query library's deliberate immediate-execution configuration, and never allow paused offline mutations to replay invisibly on reconnect. Connectivity signals are hints; only an API response proves reachability or authorization.

| Network situation | User-visible behavior |
|---|---|
| First launch offline | Neutral unavailable/retry; no stored private catalog |
| Visible authenticated session loses network | Clearly stale memory reads, timestamp, disabled writes; gate at access expiry |
| Reconnect | Revalidate session and stale reads under the shared budget; no automatic writes |
| Write times out after transmission | “Outcome unknown”; reconcile through exact contract, not blind resubmission |
| Backend unreachable but internet reachable | Backend unavailable state; no claim that collection succeeded |

## 20. Native UX, accessibility, and permissions

Implement document 21 tokens and document 22 component behavior natively. Use at least 48 logical units for native interactive targets, scalable text, safe-area insets, keyboard-aware scrolling, legible amount/currency grouping, and consistent status language. Respect device theme and reduced-motion preferences.

Set native accessibility labels, roles, states, and announcements. Do not copy DOM ARIA attributes as a substitute for native support. Test TalkBack and, for an included iOS release, VoiceOver on real devices. [S15]

Forms require visible labels, associated validation messages, a usable password reveal control, and focus movement to the first relevant error. Avoid announcing countdown changes every second. Loading/success announcements must not repeatedly steal focus.

At large system text sizes, tabs and buttons retain meaningful accessible names; forms, dialogs, prices, and long product names must not clip essential information. Charts include non-color cues and text alternatives. Validate both themes and document 21 contrast rules, not a screenshot at default font size only.

The baseline requests no camera, contacts, location, microphone, photos, SMS, tracking, or native push permissions. Audit the generated Android manifest and iOS property list because dependencies/plugins can add permissions. Declare only permissions justified by included behavior; test first-launch and denied-permission behavior. [S16]

Do not add screenshot-detection listeners or media-library access to implement privacy masking. Review platform screen-protection configuration separately. Store images are untrusted public content; any backend image fetching remains subject to document 20's network policy.

## 21. Build configuration and local toolchains

Use Expo configuration and versioned config plugins as the source of generated native configuration. Under the project's prebuild approach, changes to generated Android/iOS files alone are not durable. Record any deliberate departure from generated-native management in the architecture decisions before changing that policy.

Freeze a unique Android application ID and, conditionally, iOS bundle ID before distributing the first release. The user has not supplied these values or the concrete production domain here; record actual values in implementation configuration rather than treating invented examples as production identities.

| Build path | Prerequisites and boundary |
|---|---|
| Android native local build | Existing computer, compatible Java/Android SDK/Gradle tools, pinned dependencies, release keystore |
| iOS native local build | Existing compatible Mac, Xcode, signing/provisioning, device or simulator |
| Optional EAS local build | Follow its supported local host/tooling requirements; not required for baseline |
| Windows Android development | Native supported toolchain may be used; do not claim WSL makes EAS local officially supported |
| Existing server | Hosts backend/artifact; does not imply Android build resources or an iOS toolchain exist |

Expo documents local development and local EAS builds separately. Native release variants and debug demonstrations must not be confused with correctly signed production distributions. EAS local supports macOS/Linux requirements; Windows/WSL local EAS coverage is not officially supported. [S03, S04]

Lock dependencies, record Node/package-manager/native-tool versions, and run required checks before release. Produce the actual signed artifact using the selected native production workflow. No Metro server, development URL, Expo Go installation, cloud build quota, or paid EAS subscription may be required to run the installed baseline APK.

Build-time public configuration can include the HTTPS API origin, release channel label, app version, and support/documentation links. It must not include database credentials, Telegram bot tokens, email provider secrets, signing passwords, private deployment keys, or privileged backend API keys. Treat all bundled values as extractable by an app recipient.

## 22. Signed Android artifact and first installation

The direct-install artifact is a signed release **APK**. An Android App Bundle is not the baseline install file. Preserve the same application ID and signing identity for compatible updates and use a strictly increasing version code. Android verifies signing continuity for normal upgrades. [S05]

Required release record:

- Source revision, lockfile identity, framework/toolchain versions, build procedure, and verification outcome.
- Version name/code, package ID, release API environment, minimum supported OS, artifact size, SHA-256 digest, and signing-certificate fingerprint.
- Secrets inspection, manifest/permission review, included feature/capability list, and known limitations.
- Device/country installation route and any required developer/device registration evidence.

The user deliberately downloads the APK over the existing trusted HTTPS origin and permits installation through the applicable OS flow. Explain the source and signing identity. Do not automate installation permission changes, disable protection, instruct users to bypass explicit blocking, or claim every device permits this route.

Install the signed release on the actual target phone, then test network/auth, core catalog/history flows, Telegram handoff with fixtures or separately authorized live validation, and kill/relaunch. Debug-build success is insufficient.

## 23. Android developer verification and distribution limits

Official guidance checked on 2026-10-02 describes a free **limited-distribution** account for eligible personal/hobby use, with up to **20 explicitly authorized devices**. It requires a Google account, two-step verification, a payments profile with legal name/address, registered package identity, and an authorization handshake; the limited route does not require government-ID verification. Availability and enrollment must be confirmed for this actual project. [S06]

This device ceiling is not a limit of 20 backend accounts or 20 products. Do not turn the personal release route into an unrestricted public-distribution promise. Distribution beyond its eligibility requires a fresh cost/policy decision.

The guidance identifies initial protections in Brazil, Indonesia, Singapore, and Thailand from 2026-09-30. India is not listed in that initial group. That does not establish a permanent exemption: check current country/device requirements immediately before release. [S06]

Google Play's ordinary new developer registration currently has a one-time US$25 fee. It is outside the no-additional-spending baseline unless an already eligible account exists and its applicable publishing obligations are met. Do not enroll or pay merely to unblock an agent task. [S09]

## 24. iOS development and conditional distribution

Apple's free Personal Team permits personal-device testing through Xcode but has seven-day App ID/device/provisioning limits, including up to ten App IDs, three test devices, and three apps per device. Rebuilding/reprovisioning is required as the temporary profiles expire. Treat this as explicitly accepted development testing if available, not durable production installation. [S07]

The standard Apple Developer Program enrollment price is US$99 per membership year, with regional pricing and eligibility differences. An applicable waiver or existing membership must be established; neither is assumed. [S08]

| iOS route | Project disposition |
|---|---|
| Simulator on existing Mac | Development evidence only |
| Free Personal Team on existing real device | Conditional temporary testing; disclose expiry/reinstallation burden |
| Existing eligible paid/waived membership | Assess allowed provisioning/distribution and existing resources before release |
| New paid membership or rented Mac/build service | Outside baseline spending constraint |
| App Store/TestFlight | Not assumed available without the required membership and release obligations |
| Public unsigned/direct IPA link | Not a baseline installation solution |

If no durable permitted route exists without new spending, leave durable iOS distribution **BLOCKED**, while continuing independent Android and shared-code tasks. An Android acceptance gate cannot be waived by an iOS simulator demonstration, and an iOS framework floor is not proof of provisioning eligibility.

## 25. Hosting, manual updates, and API compatibility

Host release APKs and a small release manifest on the existing HTTPS domain under a stable app-download page. It may be public because the artifact contains no user data or server secrets; downloading it grants no account access. Verify server bandwidth/storage capacity and do not add a paid CDN as a silent dependency.

The manifest records version, supported OS, artifact URL/size/hash, signing identity, and release notes. The OS signature remains the installation trust boundary; a hash served beside a compromised artifact is not independent authentication. Validate any update URL against the configured release origin.

The app may read a public release/capability descriptor to display “Update available.” The user chooses download/install through the OS. No silent installer, arbitrary remote-code loader, or baseline OTA patch channel is included. Updates replace bundled native/JavaScript code through a signed artifact.

Because installed mobile clients can remain old, define a server/mobile compatibility window before the first release. Record the oldest supported client version, API version/capability requirements, deprecation notice period, and update-required behavior in documents 26/29. Do not invent a fixed window without the release plan.

Prefer additive compatible changes. Required-update handling displays a safe public notice and trusted download link without exposing private cached data or retrying incompatible requests indefinitely. Block dangerous writes when compatibility cannot be established. Keep logout/local credential cleanup usable from the gate.

Rollback must consider Android version-code and signing rules: do not promise users can install a lower-code APK over the existing installation without data loss. Prefer a corrected build with a higher version code and preserved identity. Backend rollback/forward recovery must preserve contracts for supported installed clients.

## 26. Signing-key custody and operational readiness

Keep release signing keys/passwords outside Git, bundled configuration, logs, screenshots, documentation, and agent handoff text. Store encrypted backups on an existing approved independent location with a recorded recovery procedure. A backup on the same machine alone does not establish recovery from device loss.

Separate development and release signing identities. Record certificate fingerprint, authorized custodian, backup location reference, and expiry/recovery evidence without publishing secret material. A certificate fingerprint is public metadata; a private key is not.

Do not rotate signing identity, uninstall an existing user build, reset app data, publish artifacts, or distribute a live release as part of this document-authoring task. Future implementation/release tasks follow the repository's authorization and deployment workflow. Installing a build is not authorization to send live notifications.

If the owner has no usable build computer, device, or independent backup location, record the missing resource. An existing web server/domain alone is insufficient evidence of a complete no-cost native build/recovery route.

## 27. Device verification and performance targets

The test plan must distinguish deterministic component/controller tests, emulator/simulator checks, and physical signed-release checks. Automated tests use redacted synthetic owners and fixture APIs, not production personal data or store access.

Proposed workload fixture: 100 owner catalog products, four attached listings each, page size 25 where permitted, and backend-aggregated history up to eight series within the documented history response bounds. This is a measurement fixture, not a quota or a promise of store support. Record exact device, backend resources, network conditions, and concurrent users/jobs.

| Measurement | Proposed acceptance target |
|---|---|
| Tap/navigation feedback | Visible response within 100 ms under measured normal load |
| Cold start to public/gated UI | Within two seconds at the 95th percentile on the declared primary device |
| Private-screen load | Within three seconds at the 95th percentile on the defined healthy backend/network fixture |
| Catalog scrolling | No sustained frame stalls or inaccessible rows on the declared dataset/device |
| Background network activity | No continuous client polling or session renewal after hiding the app |
| Resource behavior | No unbounded query, chart, draft, or auth-controller growth across repeated journeys |

Freeze measurable native memory/frame thresholds in document 28 after device baseline measurements. Cold private bootstrap includes network authorization and must be reported separately from the first neutral paint. Offline startup cannot meet a private-data load target and must show its honest unavailable state instead.

Required device cases include small portrait layout, landscape where supported, large text, both themes, keyboard visibility, interrupted authentication, notification-drawer blur, app switcher preview, lock/unlock, store/Telegram return, process kill, reboot, install/update, uninstall/reinstall, and OS backup/transfer behavior. Record any untested case as open.

## 28. Acceptance matrix

All entries below are required future checks, **NOT RUN** at document creation. Evidence belongs in implementation task records and the planned test/traceability documents, not fabricated screenshots or checked task boxes.

| ID | Requirement mapping | Acceptance scenario |
|---|---|---|
| MOB-01 | FR-CLIENT-001 | Every included web workflow has a usable native screen and successful/failure journey |
| MOB-02 | FR-CLIENT-002 | Dashboard/catalog show only current-owner data and honest empty/degraded states |
| MOB-03 | FR-CLIENT-003 | Web changes appear after native revalidation and vice versa; conflicting edits do not silently overwrite |
| MOB-04 | FR-CLIENT-004 | Offline/unknown write outcomes never appear committed; no queued writes replay on reconnect |
| MOB-05 | FR-CLIENT-005 | Account timezone/preferences agree across clients; local theme remains device-local |
| MOB-06 | FR-CLIENT-006, NFR-009 | Native accessibility, large text, keyboard, small screen, states, and both themes pass |
| MOB-07 | FR-AUTH-003, FR-AUTH-005, NFR-004 | Login/renewal/logout use secure native transport/storage and do not persist access secrets |
| MOB-08 | NFR-002, NFR-004 | Account-switch/late response/storage races cannot expose or replace another generation's state |
| MOB-09 | NFR-004 | Crash recovery, delayed writes, unavailable SecureStore, reinstall, backup, and transfer fail safely |
| MOB-10 | NFR-004 | Background/app-switcher/blur privacy and foreground authorization gate pass on actual device |
| MOB-11 | FR-PRICE-006, NFR-006, NFR-007 | Equivalent listings, exact money, exclusions, signals, and observation freshness match backend/web |
| MOB-12 | NFR-012 | Deep links cannot mutate, bypass ownership, leak secrets, or select an arbitrary API origin |
| MOB-13 | NFR-001 | Signed release builds/runs without Metro/cloud payment and actual installation route meets cost gate |
| MOB-14 | NFR-014 | Same-identity higher-code update preserves intended state; supported older client remains compatible |
| MOB-15 | NFR-008 | Defined workload meets frozen performance and request-budget targets on declared device |
| MOB-16 | NFR-001, NFR-015 | Android/iOS results, costs, blockers, and distribution evidence are reported separately |

Controller tests must specifically cover pending-renewal crash recovery, local cutoff expiry, lost response, benign rotation conflict, login storage failure, delayed old write after logout, logout deletion failure, and account A→B→A races. Single happy-path storage mocks are insufficient for native release acceptance.

## 29. Release gates and unresolved decisions

| Gate | Required resolution | Current state |
|---|---|---|
| Q-004 native feasibility | Existing hardware/OS/toolchain; signed Android install and conditional iOS route | Unverified; no release claim |
| Q-002 email delivery | Approved live verification/recovery delivery route and registration policy | Dependency on document 19 feasibility gate |
| Exact API/model | Documents 25/26 finalized for assigned native task | Planned documents; do not invent contracts |
| Application identities | Owner-approved package/bundle IDs, API/download origins, release signing identity | Actual values not supplied here |
| Android distribution | Country/device rules, free-route eligibility/enrollment, authorization flow | Must be validated before installation/distribution |
| iOS durability | Existing signing entitlement and Mac/device or accepted temporary-test-only scope | Conditional; not assumed available |
| Secure storage | Single-record behavior, non-restored markers, backup rules, logout durability | Requires pinned-build real-device evidence |
| Compatibility | Oldest supported version, capability/error contract, deprecation policy | Freeze with documents 26/29 |
| Performance/support floor | Owner device and workload measurements; proposed targets/floor confirmed | Not measured |
| Recovery | Independent key backup, artifact retention, server capacity | Existing resources must be evidenced |

Recheck provider/platform guidance at the actual release date. Current documentation is feasibility evidence, not an indefinite guarantee. When a route becomes unavailable, show a clear blocker or use an already approved alternative; never introduce an automatic paid fallback.

## 30. Implementation-agent instructions

Read root [AGENTS.md](../AGENTS.md), the document index, the assigned phase/task, and applicable domain documents before editing. This file does not authorize implementation outside an assigned task or replace the planned agent protocol.

Implement native foundations first: pinned build, configuration identities, privacy/lifecycle, credential coordinator, owner-scope reset, and exact API adapters. Only then attach private screens. Build shared-safe contracts/utilities once; keep native and browser credential transports separate.

Before a screen task, inspect document 22 and existing native components. Reuse established tokens/controllers rather than adding arbitrary styles, secret storage, query keys, polling, or business formulas. Preserve user changes and keep one active task.

For a distribution task, first resolve device/country/cost/signing gates, then build and test the actual signed artifact. Record physical-device evidence separately from emulator/fixture evidence. Leave blocked live flows open even when mocks pass.

Map MOB acceptance IDs to phase task IDs, original FR/NFR IDs, tests, and evidence in the planned [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Update progress only when requirements, implementation, verification, and records agree. This document creation does not mark any mobile phase complete.

## 31. Official references and review date

Official sources below were reviewed on **2026-10-02**. Platform facts cited above come from these sources; app architecture, proposed support coverage, payload/request budgets, privacy policy choices, and acceptance targets are project decisions. Verify source changes before using them for a release.

| Reference | Official source | Relevant scope |
|---|---|---|
| S01 | [Expo SDK reference](https://docs.expo.dev/versions/latest/) | SDK 57 compatibility and platform/toolchain floors |
| S02 | [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) | Native storage, accessibility, backup and persistence caveats |
| S03 | [Expo local app development](https://docs.expo.dev/guides/local-app-development/) | Local native builds and development workflow |
| S04 | [EAS local builds](https://docs.expo.dev/build-reference/local-builds/) | Local-host requirements and limitations |
| S05 | [Android app signing](https://developer.android.com/studio/publish/app-signing) | Signing identity and update continuity |
| S06 | [Android limited distribution](https://developer.android.com/developer-verification/guides/limited-distribution) | Free personal route, device authorization and initial regional protections |
| S07 | [Apple developer account basics](https://developer.apple.com/help/account/basics/about-your-developer-account) | Personal Team testing and seven-day limitations |
| S08 | [Apple Developer Program enrollment](https://developer.apple.com/programs/enroll/) | Membership cost and eligibility |
| S09 | [Google Play registration](https://support.google.com/googleplay/android-developer/answer/6112435) | New-account registration fee |
| S10 | [Expo Router core concepts](https://docs.expo.dev/router/basics/core-concepts/) | File routes, groups and layouts |
| S11 | [Expo Router protected routes](https://docs.expo.dev/router/advanced/protected/) | Client routing guard scope |
| S12 | [React Native AppState](https://reactnative.dev/docs/appstate) | Foreground/background and focus/blur behavior |
| S13 | [Expo screen capture](https://docs.expo.dev/versions/latest/sdk/screen-capture/) | Platform capture/switcher protection differences |
| S14 | [Expo linking overview](https://docs.expo.dev/linking/overview/) | App schemes and verified-link configuration |
| S15 | [React Native accessibility](https://reactnative.dev/docs/accessibility) | Native roles, labels, states and assistive technology |
| S16 | [Expo permissions](https://docs.expo.dev/guides/permissions/) | Native manifest/property-list permission configuration |

References to planned engineering owners: [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md), [29_Deployment_and_Environment_Standards.md](29_Deployment_and_Environment_Standards.md), [30_Monitoring_Backup_and_Recovery.md](30_Monitoring_Backup_and_Recovery.md), and [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md). These filenames describe the agreed plan, not completed artifacts or permission to invent their contents.

## P00 physical-build prerequisite update — 2026-10-08

[Local inventory](Implementation/Evidence/P00/P00-S01-T003_Native_Resource_Inventory.md) records actual tools and current official compatibility/distribution sources. Java 8 and installed Android platforms 32–34 do not prove a compatible selected Expo/native build; the reviewed current SDK matrix identifies API 36. The phone model/OS/region, protected signing custody and direct installation target remain unspecified.

[P00-S03-T006](Implementation/Evidence/P00/P00-S03-T006_Android_Build_Validation.md) is BLOCKED/NOT RUN. Its prepared procedure requires compatible pinned tooling and an inert private prototype, actual signed release installation/launch, plus same-key update continuity on the confirmed physical phone. No Expo Go/emulator/build result, signing key or mobile application shell exists from this session. Android 12+ remains the initial project target pending owner-device validation; iOS stays separately conditional. Product parity/security/distribution acceptance remains later P11/P12/P13 work.

P03-S03-T004 shared controller disposition (2026-11-01): logout fences presentation immediately, writes the existing nonsecret logout journal and confirms vault removal through its serialized generation actor before a single captured-access server attempt. No renewal secret or offline retry queue is retained. It exposes separate local-cleared/server-acknowledged/current-generation outcomes and the documented unconfirmed-revocation/storage-failure text. A late old acknowledgement cannot erase newer credentials; a failed erasure leaves the journal intent blocking reuse on reconstruction. This is deterministic injected storage/controller coverage, not actual SecureStore, non-restored marker, emulator or physical-device validation. Those remain P11 and [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) records the limits.
